package com.evcharging.controller;

import com.evcharging.dto.request.BookingRequest;
import com.evcharging.dto.response.ApiResponse;
import com.evcharging.dto.response.BookingResponse;
import com.evcharging.dto.response.PageResponse;
import com.evcharging.entity.User;
import com.evcharging.service.BookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/bookings")
@RequiredArgsConstructor
@Tag(name = "Bookings", description = "Slot booking management")
@SecurityRequirement(name = "bearerAuth")
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    @Operation(summary = "Create a new booking")
    public ResponseEntity<ApiResponse<BookingResponse>> createBooking(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody BookingRequest request) {
        BookingResponse response = bookingService.createBooking(currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Booking created successfully", response));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Cancel a booking")
    public ResponseEntity<ApiResponse<BookingResponse>> cancelBooking(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser,
            @RequestParam(required = false) String reason) {
        BookingResponse response = bookingService.cancelBooking(id, currentUser.getId(), reason);
        return ResponseEntity.ok(ApiResponse.success("Booking cancelled", response));
    }

    @GetMapping("/my")
    @Operation(summary = "Get current user's bookings")
    public ResponseEntity<ApiResponse<PageResponse<BookingResponse>>> getMyBookings(
            @AuthenticationPrincipal User currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success("Bookings fetched",
                bookingService.getUserBookings(currentUser.getId(), page, size)));
    }

    @GetMapping("/code/{code}")
    @Operation(summary = "Get booking by confirmation code")
    public ResponseEntity<ApiResponse<BookingResponse>> getByCode(@PathVariable String code) {
        return ResponseEntity.ok(ApiResponse.success("Booking fetched",
                bookingService.getBookingByCode(code)));
    }

    @GetMapping("/station/{stationId}")
    @Operation(summary = "Get bookings for a station")
    public ResponseEntity<ApiResponse<PageResponse<BookingResponse>>> getStationBookings(
            @PathVariable Long stationId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success("Station bookings fetched",
                bookingService.getStationBookings(stationId, page, size)));
    }
}
