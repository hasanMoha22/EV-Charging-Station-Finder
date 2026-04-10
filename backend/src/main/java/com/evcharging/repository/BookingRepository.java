package com.evcharging.repository;

import com.evcharging.entity.Booking;
import com.evcharging.entity.Booking.BookingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    Page<Booking> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Page<Booking> findByStationIdOrderByCreatedAtDesc(Long stationId, Pageable pageable);

    Optional<Booking> findByConfirmationCode(String confirmationCode);

    @Query("""
        SELECT COUNT(b) FROM Booking b
        WHERE b.station.id = :stationId
        AND b.status IN ('CONFIRMED', 'ACTIVE')
        AND b.startTime < :endTime
        AND b.endTime > :startTime
        """)
    long countOverlappingBookings(
        @Param("stationId") Long stationId,
        @Param("startTime") LocalDateTime startTime,
        @Param("endTime") LocalDateTime endTime
    );

    @Query("""
        SELECT b FROM Booking b
        WHERE b.station.id = :stationId
        AND b.status = 'CONFIRMED'
        AND b.startTime BETWEEN :now AND :future
        ORDER BY b.startTime ASC
        """)
    List<Booking> findUpcomingBookings(
        @Param("stationId") Long stationId,
        @Param("now") LocalDateTime now,
        @Param("future") LocalDateTime future
    );

    long countByStatus(BookingStatus status);

    @Query("SELECT SUM(b.estimatedCost) FROM Booking b WHERE b.status = 'COMPLETED'")
    Double calculateTotalRevenue();

    @Query(value = """
        SELECT DATE(created_at) as day, COUNT(*) as count
        FROM bookings
        WHERE created_at >= :since
        GROUP BY DATE(created_at)
        ORDER BY day DESC
        """, nativeQuery = true)
    List<Object[]> getBookingsByDay(@Param("since") LocalDateTime since);

    // Find bookings that need status update (auto-complete)
    @Query("SELECT b FROM Booking b WHERE b.status = 'CONFIRMED' AND b.startTime <= :now")
    List<Booking> findBookingsToActivate(@Param("now") LocalDateTime now);

    @Query("SELECT b FROM Booking b WHERE b.status = 'ACTIVE' AND b.endTime <= :now")
    List<Booking> findBookingsToComplete(@Param("now") LocalDateTime now);
}
