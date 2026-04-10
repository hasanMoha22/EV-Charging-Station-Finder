package com.evcharging.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Station entity representing an EV Charging Station location.
 * Contains geographic coordinates, charger types, and real-time slot tracking.
 */
@Entity
@Table(name = "stations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Station {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false)
    private String name;

    @NotBlank
    @Column(nullable = false, length = 500)
    private String address;

    @NotNull
    @DecimalMin("-90.0") @DecimalMax("90.0")
    @Column(nullable = false)
    private Double latitude;

    @NotNull
    @DecimalMin("-180.0") @DecimalMax("180.0")
    @Column(nullable = false)
    private Double longitude;

    @Column(length = 1000)
    private String description;

    @Column
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private StationStatus status = StationStatus.ACTIVE;

    // Charger type support flags
    @Column(nullable = false)
    @Builder.Default
    private boolean supportsCCS = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean supportsCHAdeMO = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean supportsType2 = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean supportsLevel2 = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean supportsDCFast = false;

    // Capacity and pricing
    @Min(1)
    @Column(nullable = false)
    private int totalSlots;

    @Builder.Default
    private int availableSlots = 0;

    @Column
    private Double pricePerKwh;

    @Column
    private Double pricePerHour;

    // Operating hours
    @Column
    private String operatingHours; // e.g., "24/7" or "06:00-22:00"

    @Column
    private String amenities; // Comma-separated: WiFi, Parking, Restroom, etc.

    @Column(nullable = false)
    @Builder.Default
    private Double averageRating = 0.0;

    @Column(nullable = false)
    @Builder.Default
    private int totalReviews = 0;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "station", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<Booking> bookings = new ArrayList<>();

    @OneToMany(mappedBy = "station", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<Review> reviews = new ArrayList<>();

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum StationStatus {
        ACTIVE, INACTIVE, MAINTENANCE
    }
}
