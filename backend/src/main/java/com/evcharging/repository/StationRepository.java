package com.evcharging.repository;

import com.evcharging.entity.Station;
import com.evcharging.entity.Station.StationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StationRepository extends JpaRepository<Station, Long> {

    List<Station> findByStatus(StationStatus status);

    /**
     * Haversine formula to find stations within a given radius (km).
     */
    @Query(value = """
        SELECT *, (
          6371 * acos(
            cos(radians(:lat)) * cos(radians(latitude)) *
            cos(radians(longitude) - radians(:lng)) +
            sin(radians(:lat)) * sin(radians(latitude))
          )
        ) AS distance
        FROM stations
        WHERE status = 'ACTIVE'
        HAVING distance <= :radius
        ORDER BY distance ASC
        LIMIT :limit
        """, nativeQuery = true)
    List<Station> findNearbyStations(
        @Param("lat") double latitude,
        @Param("lng") double longitude,
        @Param("radius") double radiusKm,
        @Param("limit") int limit
    );

    @Query("""
        SELECT s FROM Station s WHERE s.status = 'ACTIVE'
        AND (:ccs = false OR s.supportsCCS = true)
        AND (:chademo = false OR s.supportsCHAdeMO = true)
        AND (:type2 = false OR s.supportsType2 = true)
        AND (:level2 = false OR s.supportsLevel2 = true)
        AND (:dcfast = false OR s.supportsDCFast = true)
        AND (:minSlots = 0 OR s.availableSlots >= :minSlots)
        """)
    List<Station> findByFilters(
        @Param("ccs") boolean ccs,
        @Param("chademo") boolean chademo,
        @Param("type2") boolean type2,
        @Param("level2") boolean level2,
        @Param("dcfast") boolean dcfast,
        @Param("minSlots") int minAvailableSlots
    );

    long countByStatus(StationStatus status);
}
