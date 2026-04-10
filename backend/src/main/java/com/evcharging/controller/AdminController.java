package com.evcharging.controller;

import com.evcharging.dto.request.StationRequest;
import com.evcharging.dto.response.*;
import com.evcharging.service.AdminService;
import com.evcharging.service.BookingService;
import com.evcharging.service.StationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin", description = "Admin management endpoints")
@SecurityRequirement(name = "bearerAuth")
public class AdminController {

    private final AdminService adminService;
    private final StationService stationService;
    private final BookingService bookingService;

    @GetMapping("/analytics")
    @Operation(summary = "Get dashboard analytics")
    public ResponseEntity<ApiResponse<AnalyticsResponse>> getAnalytics() {
        return ResponseEntity.ok(ApiResponse.success("Analytics fetched",
                adminService.getDashboardAnalytics()));
    }

    @GetMapping("/users")
    @Operation(summary = "Get all users")
    public ResponseEntity<ApiResponse<PageResponse<UserResponse>>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success("Users fetched",
                adminService.getAllUsers(page, size)));
    }

    @PostMapping("/stations")
    @Operation(summary = "Create a new charging station")
    public ResponseEntity<ApiResponse<StationResponse>> createStation(
            @Valid @RequestBody StationRequest request) {
        StationResponse response = stationService.createStation(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Station created", response));
    }

    @PutMapping("/stations/{id}")
    @Operation(summary = "Update a charging station")
    public ResponseEntity<ApiResponse<StationResponse>> updateStation(
            @PathVariable Long id,
            @Valid @RequestBody StationRequest request) {
        StationResponse response = stationService.updateStation(id, request);
        return ResponseEntity.ok(ApiResponse.success("Station updated", response));
    }

    @DeleteMapping("/stations/{id}")
    @Operation(summary = "Deactivate a charging station")
    public ResponseEntity<ApiResponse<Void>> deleteStation(@PathVariable Long id) {
        stationService.deleteStation(id);
        return ResponseEntity.ok(ApiResponse.success("Station deactivated", null));
    }

    @GetMapping("/bookings")
    @Operation(summary = "Get all bookings")
    public ResponseEntity<ApiResponse<PageResponse<BookingResponse>>> getAllBookings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success("All bookings fetched",
                bookingService.getAllBookings(page, size)));
    }
}
