package com.evcharging.dto.response;
import com.evcharging.entity.Booking.BookingStatus; import com.evcharging.entity.Booking.ChargerType;
import lombok.*; import java.time.LocalDateTime;
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class BookingResponse {
    private Long id; private Long userId; private String userName;
    private Long stationId; private String stationName; private String stationAddress;
    private LocalDateTime startTime; private LocalDateTime endTime;
    private BookingStatus status; private ChargerType chargerType;
    private String confirmationCode; private Double estimatedCost;
    private String vehicleModel; private String notes; private LocalDateTime createdAt;
}
