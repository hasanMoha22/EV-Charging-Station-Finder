package com.evcharging.dto.request;

import com.evcharging.entity.Booking.ChargerType;
import jakarta.validation.constraints.*;
import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingRequest {
    @NotNull(message = "Station ID is required")
    private Long stationId;

    @NotNull(message = "Start time is required")
    @Future(message = "Start time must be in the future")
    private LocalDateTime startTime;

    @NotNull(message = "End time is required")
    private LocalDateTime endTime;

    @NotNull(message = "Charger type is required")
    private ChargerType chargerType;

    private String vehicleModel;
    private String notes;
}
