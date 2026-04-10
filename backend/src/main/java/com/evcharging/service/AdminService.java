package com.evcharging.service;

import com.evcharging.dto.response.AnalyticsResponse;
import com.evcharging.dto.response.PageResponse;
import com.evcharging.dto.response.UserResponse;
import com.evcharging.entity.Booking.BookingStatus;
import com.evcharging.entity.Station.StationStatus;
import com.evcharging.entity.User;
import com.evcharging.repository.BookingRepository;
import com.evcharging.repository.StationRepository;
import com.evcharging.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final StationRepository stationRepository;
    private final BookingRepository bookingRepository;

    public AnalyticsResponse getDashboardAnalytics() {
        long totalStations = stationRepository.count();
        long activeStations = stationRepository.countByStatus(StationStatus.ACTIVE);
        long totalBookings = bookingRepository.count();
        long confirmedBookings = bookingRepository.countByStatus(BookingStatus.CONFIRMED);
        long cancelledBookings = bookingRepository.countByStatus(BookingStatus.CANCELLED);
        long totalUsers = userRepository.countRegularUsers();
        Double totalRevenue = bookingRepository.calculateTotalRevenue();

        // Bookings by day (last 7 days)
        List<Object[]> byDayRaw = bookingRepository.getBookingsByDay(LocalDateTime.now().minusDays(7));
        Map<String, Long> bookingsByDay = new LinkedHashMap<>();
        byDayRaw.forEach(row -> bookingsByDay.put(row[0].toString(), ((Number) row[1]).longValue()));

        // Bookings by status
        Map<String, Long> bookingsByStatus = Map.of(
            "CONFIRMED", confirmedBookings,
            "CANCELLED", cancelledBookings,
            "COMPLETED", bookingRepository.countByStatus(BookingStatus.COMPLETED),
            "ACTIVE", bookingRepository.countByStatus(BookingStatus.ACTIVE)
        );

        return AnalyticsResponse.builder()
                .totalStations(totalStations)
                .activeStations(activeStations)
                .totalBookings(totalBookings)
                .confirmedBookings(confirmedBookings)
                .cancelledBookings(cancelledBookings)
                .totalUsers(totalUsers)
                .totalRevenue(totalRevenue != null ? totalRevenue : 0.0)
                .bookingsByDay(bookingsByDay)
                .bookingsByStatus(bookingsByStatus)
                .build();
    }

    public PageResponse<UserResponse> getAllUsers(int page, int size) {
        Page<User> userPage = userRepository.findAll(PageRequest.of(page, size));
        List<UserResponse> content = userPage.getContent().stream()
                .map(this::toUserResponse).collect(Collectors.toList());
        return PageResponse.<UserResponse>builder()
                .content(content).pageNumber(userPage.getNumber()).pageSize(userPage.getSize())
                .totalElements(userPage.getTotalElements()).totalPages(userPage.getTotalPages())
                .last(userPage.isLast()).build();
    }

    private UserResponse toUserResponse(User u) {
        return UserResponse.builder()
                .id(u.getId()).firstName(u.getFirstName()).lastName(u.getLastName())
                .email(u.getEmail()).phoneNumber(u.getPhoneNumber())
                .role(u.getRole().name()).createdAt(u.getCreatedAt())
                .build();
    }
}
