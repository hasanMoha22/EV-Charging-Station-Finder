package com.evcharging.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StationRequest {
    @NotBlank(message = "Station name is required")
    private String name;

    @NotBlank(message = "Address is required")
    private String address;

    @NotNull @DecimalMin("-90.0") @DecimalMax("90.0")
    private Double latitude;

    @NotNull @DecimalMin("-180.0") @DecimalMax("180.0")
    private Double longitude;

    private String description;
    private String imageUrl;
    private boolean supportsCCS;
    private boolean supportsCHAdeMO;
    private boolean supportsType2;
    private boolean supportsLevel2;
    private boolean supportsDCFast;

    @Min(1) @NotNull
    private Integer totalSlots;

    private Double pricePerKwh;
    private Double pricePerHour;
    private String operatingHours;
    private String amenities;
}
