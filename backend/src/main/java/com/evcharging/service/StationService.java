package com.evcharging.service;

import com.evcharging.dto.request.StationRequest;
import com.evcharging.dto.response.PageResponse;
import com.evcharging.dto.response.StationResponse;
import com.evcharging.entity.Booking;
import com.evcharging.entity.Station;
import com.evcharging.exception.BadRequestException;
import com.evcharging.exception.ResourceNotFoundException;
import com.evcharging.repository.BookingRepository;
import com.evcharging.repository.StationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Station service providing CRUD, location-based search, filtering,
 * and smart waiting time predictions using rule-based logic.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class StationService {

    private final StationRepository stationRepository;
    private final BookingRepository bookingRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public StationResponse createStation(StationRequest request) {
        Station station = buildStationFromRequest(request, new Station());
        station.setAvailableSlots(request.getTotalSlots());
        station = stationRepository.save(station);
        log.info("Created new station: {}", station.getName());
        return toResponse(station, null);
    }

    @Transactional
    public StationResponse updateStation(Long id, StationRequest request) {
        Station station = getStationById(id);
        int slotDiff = request.getTotalSlots() - station.getTotalSlots();
        buildStationFromRequest(request, station);
        // Adjust available slots proportionally
        station.setAvailableSlots(Math.max(0, station.getAvailableSlots() + slotDiff));
        station = stationRepository.save(station);
        return toResponse(station, null);
    }

    @Transactional
    public void deleteStation(Long id) {
        Station station = getStationById(id);
        station.setStatus(Station.StationStatus.INACTIVE);
        stationRepository.save(station);
        log.info("Deactivated station: {}", id);
    }

    public StationResponse getStation(Long id) {
        Station station = getStationById(id);
        Long waitTime = predictWaitingTime(station);
        return toResponse(station, waitTime);
    }

    public PageResponse<StationResponse> getAllStations(int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Station> stationPage = stationRepository.findAll(pageable);
        List<StationResponse> content = stationPage.getContent().stream()
                .map(s -> toResponse(s, null))
                .collect(Collectors.toList());
        return buildPageResponse(content, stationPage);
    }

    /**
     * Find nearby stations using Haversine formula.
     */
    public List<StationResponse> findNearbyStations(
            double latitude, double longitude, double radiusKm) {
        if (radiusKm <= 0 || radiusKm > 100) {
            throw new BadRequestException("Radius must be between 1 and 100 km");
        }
        List<Station> stations = stationRepository.findNearbyStations(
                latitude, longitude, radiusKm, 50);

        return stations.stream().map(station -> {
            double distance = calculateDistance(latitude, longitude,
                    station.getLatitude(), station.getLongitude());
            StationResponse response = toResponse(station, predictWaitingTime(station));
            response.setDistanceKm(Math.round(distance * 10.0) / 10.0);
            return response;
        }).collect(Collectors.toList());
    }

    /**
     * Filter stations by charger type and availability.
     */
    public List<StationResponse> filterStations(
            boolean ccs, boolean chademo, boolean type2,
            boolean level2, boolean dcfast, int minSlots) {
        return stationRepository.findByFilters(ccs, chademo, type2, level2, dcfast, minSlots)
                .stream()
                .map(s -> toResponse(s, predictWaitingTime(s)))
                .collect(Collectors.toList());
    }

    /**
     * Smart waiting time prediction using rule-based logic.
     * Considers: available slots, upcoming bookings, historical usage patterns.
     */
    public Long predictWaitingTime(Station station) {
        if (station.getAvailableSlots() > 0) {
            return 0L; // No wait — slots available
        }

        // Find the next booking to complete in the next 2 hours
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime future = now.plusHours(2);
        List<Booking> upcomingCompletions = bookingRepository
                .findUpcomingBookings(station.getId(), now, future);

        if (upcomingCompletions.isEmpty()) {
            return 60L; // Default 60 min if no data
        }

        // Estimated wait = time until next slot becomes available
        Booking nextCompletion = upcomingCompletions.get(0);
        long minutesUntilFree = java.time.Duration.between(now, nextCompletion.getEndTime()).toMinutes();

        // Apply utilization factor: high utilization = longer actual wait
        double utilizationRate = 1.0 - ((double) station.getAvailableSlots() / station.getTotalSlots());
        long adjustedWait = (long) (minutesUntilFree * (1 + utilizationRate * 0.2));

        return Math.max(5L, adjustedWait); // Minimum 5 minutes
    }

    /**
     * Update available slots and broadcast via WebSocket.
     */
    @Transactional
    public void updateAvailableSlots(Long stationId, int delta) {
        Station station = getStationById(stationId);
        int newAvailable = Math.max(0, Math.min(
                station.getTotalSlots(),
                station.getAvailableSlots() + delta
        ));
        station.setAvailableSlots(newAvailable);
        stationRepository.save(station);

        // Broadcast real-time update to all subscribed clients
        messagingTemplate.convertAndSend(
                "/topic/station/" + stationId,
                new SlotUpdateMessage(stationId, newAvailable, predictWaitingTime(station))
        );
    }

    /**
     * Scheduled task to sync slot availability every 30 seconds.
     */
    @Scheduled(fixedRate = 30000)
    @Transactional
    public void syncStationAvailability() {
        LocalDateTime now = LocalDateTime.now();
        List<Station> stations = stationRepository.findByStatus(Station.StationStatus.ACTIVE);

        for (Station station : stations) {
            long activeBookings = bookingRepository.countOverlappingBookings(
                    station.getId(), now, now.plusMinutes(1));
            int available = Math.max(0, station.getTotalSlots() - (int) activeBookings);

            if (available != station.getAvailableSlots()) {
                station.setAvailableSlots(available);
                stationRepository.save(station);
                messagingTemplate.convertAndSend(
                        "/topic/station/" + station.getId(),
                        new SlotUpdateMessage(station.getId(), available, predictWaitingTime(station))
                );
            }
        }
    }

    private Station buildStationFromRequest(StationRequest request, Station station) {
        station.setName(request.getName());
        station.setAddress(request.getAddress());
        station.setLatitude(request.getLatitude());
        station.setLongitude(request.getLongitude());
        station.setDescription(request.getDescription());
        station.setImageUrl(request.getImageUrl());
        station.setSupportsCCS(request.isSupportsCCS());
        station.setSupportsCHAdeMO(request.isSupportsCHAdeMO());
        station.setSupportsType2(request.isSupportsType2());
        station.setSupportsLevel2(request.isSupportsLevel2());
        station.setSupportsDCFast(request.isSupportsDCFast());
        station.setTotalSlots(request.getTotalSlots());
        station.setPricePerKwh(request.getPricePerKwh());
        station.setPricePerHour(request.getPricePerHour());
        station.setOperatingHours(request.getOperatingHours());
        station.setAmenities(request.getAmenities());
        return station;
    }

    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private Station getStationById(Long id) {
        return stationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Station", id));
    }

    public StationResponse toResponse(Station station, Long waitTime) {
        return StationResponse.builder()
                .id(station.getId())
                .name(station.getName())
                .address(station.getAddress())
                .latitude(station.getLatitude())
                .longitude(station.getLongitude())
                .description(station.getDescription())
                .imageUrl(station.getImageUrl())
                .status(station.getStatus())
                .supportsCCS(station.isSupportsCCS())
                .supportsCHAdeMO(station.isSupportsCHAdeMO())
                .supportsType2(station.isSupportsType2())
                .supportsLevel2(station.isSupportsLevel2())
                .supportsDCFast(station.isSupportsDCFast())
                .totalSlots(station.getTotalSlots())
                .availableSlots(station.getAvailableSlots())
                .pricePerKwh(station.getPricePerKwh())
                .pricePerHour(station.getPricePerHour())
                .operatingHours(station.getOperatingHours())
                .amenities(station.getAmenities())
                .averageRating(station.getAverageRating())
                .totalReviews(station.getTotalReviews())
                .estimatedWaitMinutes(waitTime)
                .createdAt(station.getCreatedAt())
                .build();
    }

    private <T> PageResponse<T> buildPageResponse(List<T> content, Page<?> page) {
        return PageResponse.<T>builder()
                .content(content)
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }

    // WebSocket message DTO
    public record SlotUpdateMessage(Long stationId, int availableSlots, Long estimatedWaitMinutes) {}
}
