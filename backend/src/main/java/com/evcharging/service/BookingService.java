package com.evcharging.service;

import com.evcharging.dto.request.BookingRequest;
import com.evcharging.dto.response.BookingResponse;
import com.evcharging.dto.response.PageResponse;
import com.evcharging.entity.Booking;
import com.evcharging.entity.Booking.BookingStatus;
import com.evcharging.entity.Station;
import com.evcharging.entity.User;
import com.evcharging.exception.BadRequestException;
import com.evcharging.exception.ResourceNotFoundException;
import com.evcharging.repository.BookingRepository;
import com.evcharging.repository.StationRepository;
import com.evcharging.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingService {

    private final BookingRepository bookingRepository;
    private final StationRepository stationRepository;
    private final UserRepository userRepository;
    private final StationService stationService;
    private final EmailService emailService;

    @Transactional
    public BookingResponse createBooking(Long userId, BookingRequest request) {
        // Validate times
        if (!request.getEndTime().isAfter(request.getStartTime())) {
            throw new BadRequestException("End time must be after start time");
        }
        if (request.getStartTime().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Start time must be in the future");
        }
        long durationHours = java.time.Duration.between(request.getStartTime(), request.getEndTime()).toHours();
        if (durationHours > 12) {
            throw new BadRequestException("Booking duration cannot exceed 12 hours");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        Station station = stationRepository.findById(request.getStationId())
                .orElseThrow(() -> new ResourceNotFoundException("Station", request.getStationId()));

        if (station.getStatus() != Station.StationStatus.ACTIVE) {
            throw new BadRequestException("Station is not available for booking");
        }

        // Check slot availability for the requested time window
        long overlapping = bookingRepository.countOverlappingBookings(
                station.getId(), request.getStartTime(), request.getEndTime());
        if (overlapping >= station.getTotalSlots()) {
            throw new BadRequestException("No slots available for the selected time period");
        }

        // Check charger type support
        validateChargerType(station, request.getChargerType());

        // Calculate estimated cost
        Double estimatedCost = calculateCost(station, request.getStartTime(), request.getEndTime());

        Booking booking = Booking.builder()
                .user(user)
                .station(station)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .chargerType(request.getChargerType())
                .confirmationCode(generateConfirmationCode())
                .estimatedCost(estimatedCost)
                .vehicleModel(request.getVehicleModel())
                .notes(request.getNotes())
                .status(BookingStatus.CONFIRMED)
                .build();

        booking = bookingRepository.save(booking);

        // Update available slots if booking starts now/soon
        if (request.getStartTime().isBefore(LocalDateTime.now().plusMinutes(15))) {
            stationService.updateAvailableSlots(station.getId(), -1);
        }

        log.info("Booking {} created for user {} at station {}", booking.getConfirmationCode(), userId, station.getId());
        emailService.sendBookingConfirmation(user, booking, station);

        return toResponse(booking);
    }

    @Transactional
    public BookingResponse cancelBooking(Long bookingId, Long userId, String reason) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking", bookingId));

        if (!booking.getUser().getId().equals(userId)) {
            throw new BadRequestException("You can only cancel your own bookings");
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Booking is already cancelled");
        }
        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw new BadRequestException("Cannot cancel a completed booking");
        }
        if (booking.getStartTime().isBefore(LocalDateTime.now().plusHours(1))) {
            throw new BadRequestException("Cannot cancel booking less than 1 hour before start time");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancelledAt(LocalDateTime.now());
        booking.setCancellationReason(reason);
        booking = bookingRepository.save(booking);

        // Restore the slot
        stationService.updateAvailableSlots(booking.getStation().getId(), 1);

        emailService.sendBookingCancellation(booking.getUser(), booking, booking.getStation());
        log.info("Booking {} cancelled", bookingId);

        return toResponse(booking);
    }

    public PageResponse<BookingResponse> getUserBookings(Long userId, int page, int size) {
        Page<Booking> bookingPage = bookingRepository.findByUserIdOrderByCreatedAtDesc(
                userId, PageRequest.of(page, size));
        List<BookingResponse> content = bookingPage.getContent().stream()
                .map(this::toResponse).collect(Collectors.toList());
        return buildPage(content, bookingPage);
    }

    public PageResponse<BookingResponse> getStationBookings(Long stationId, int page, int size) {
        Page<Booking> bookingPage = bookingRepository.findByStationIdOrderByCreatedAtDesc(
                stationId, PageRequest.of(page, size));
        List<BookingResponse> content = bookingPage.getContent().stream()
                .map(this::toResponse).collect(Collectors.toList());
        return buildPage(content, bookingPage);
    }

    public BookingResponse getBookingByCode(String code) {
        return toResponse(bookingRepository.findByConfirmationCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + code)));
    }

    public PageResponse<BookingResponse> getAllBookings(int page, int size) {
        Page<Booking> bookingPage = bookingRepository.findAll(PageRequest.of(page, size));
        List<BookingResponse> content = bookingPage.getContent().stream()
                .map(this::toResponse).collect(Collectors.toList());
        return buildPage(content, bookingPage);
    }

    /** Auto-activate and complete bookings on schedule */
    @Scheduled(fixedRate = 60000)
    @Transactional
    public void updateBookingStatuses() {
        LocalDateTime now = LocalDateTime.now();

        List<Booking> toActivate = bookingRepository.findBookingsToActivate(now);
        toActivate.forEach(b -> {
            b.setStatus(BookingStatus.ACTIVE);
            b.setActualStartTime(now);
            bookingRepository.save(b);
            stationService.updateAvailableSlots(b.getStation().getId(), -1);
        });

        List<Booking> toComplete = bookingRepository.findBookingsToComplete(now);
        toComplete.forEach(b -> {
            b.setStatus(BookingStatus.COMPLETED);
            b.setActualEndTime(now);
            b.setActualCost(b.getEstimatedCost());
            bookingRepository.save(b);
            stationService.updateAvailableSlots(b.getStation().getId(), 1);
        });

        if (!toActivate.isEmpty() || !toComplete.isEmpty()) {
            log.info("Auto-updated: {} activated, {} completed", toActivate.size(), toComplete.size());
        }
    }

    private void validateChargerType(Station station, Booking.ChargerType type) {
        boolean supported = switch (type) {
            case CCS -> station.isSupportsCCS();
            case CHAdeMO -> station.isSupportsCHAdeMO();
            case TYPE2 -> station.isSupportsType2();
            case LEVEL2 -> station.isSupportsLevel2();
            case DC_FAST -> station.isSupportsDCFast();
        };
        if (!supported) {
            throw new BadRequestException("Station does not support charger type: " + type);
        }
    }

    private Double calculateCost(Station station, LocalDateTime start, LocalDateTime end) {
        double hours = java.time.Duration.between(start, end).toMinutes() / 60.0;
        if (station.getPricePerHour() != null) {
            return Math.round(station.getPricePerHour() * hours * 100.0) / 100.0;
        }
        return null;
    }

    private String generateConfirmationCode() {
        return "EV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    public BookingResponse toResponse(Booking b) {
        return BookingResponse.builder()
                .id(b.getId())
                .userId(b.getUser().getId())
                .userName(b.getUser().getFullName())
                .stationId(b.getStation().getId())
                .stationName(b.getStation().getName())
                .stationAddress(b.getStation().getAddress())
                .startTime(b.getStartTime())
                .endTime(b.getEndTime())
                .status(b.getStatus())
                .chargerType(b.getChargerType())
                .confirmationCode(b.getConfirmationCode())
                .estimatedCost(b.getEstimatedCost())
                .vehicleModel(b.getVehicleModel())
                .notes(b.getNotes())
                .createdAt(b.getCreatedAt())
                .build();
    }

    private <T> PageResponse<T> buildPage(List<T> content, Page<?> page) {
        return PageResponse.<T>builder()
                .content(content).pageNumber(page.getNumber()).pageSize(page.getSize())
                .totalElements(page.getTotalElements()).totalPages(page.getTotalPages())
                .last(page.isLast()).build();
    }
}
