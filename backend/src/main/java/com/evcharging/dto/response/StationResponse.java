package com.evcharging.dto.response;
import com.evcharging.entity.Station.StationStatus;
import lombok.*; import java.time.LocalDateTime;
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class StationResponse {
    private Long id; private String name; private String address;
    private Double latitude; private Double longitude; private String description;
    private String imageUrl; private StationStatus status;
    private boolean supportsCCS; private boolean supportsCHAdeMO;
    private boolean supportsType2; private boolean supportsLevel2; private boolean supportsDCFast;
    private int totalSlots; private int availableSlots;
    private Double pricePerKwh; private Double pricePerHour;
    private String operatingHours; private String amenities;
    private Double averageRating; private int totalReviews;
    private Double distanceKm; private Long estimatedWaitMinutes;
    private LocalDateTime createdAt;
}
