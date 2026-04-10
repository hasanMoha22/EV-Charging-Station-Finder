package com.evcharging.dto.response;
import lombok.*; import java.util.Map;
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class AnalyticsResponse {
    private long totalStations; private long activeStations;
    private long totalBookings; private long confirmedBookings; private long cancelledBookings;
    private long totalUsers; private Double totalRevenue;
    private Map<String, Long> bookingsByDay;
    private Map<String, Long> bookingsByStatus;
    private Map<String, Long> popularStations;
}
