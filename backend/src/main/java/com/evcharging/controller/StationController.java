package com.evcharging.controller;

import com.evcharging.dto.response.ApiResponse;
import com.evcharging.dto.response.PageResponse;
import com.evcharging.dto.response.StationResponse;
import com.evcharging.service.StationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/stations")
@RequiredArgsConstructor
@Tag(name = "Stations", description = "EV Charging Station endpoints")
public class StationController {

    private final StationService stationService;

    @GetMapping
    @Operation(summary = "Get all stations (paginated)")
    public ResponseEntity<ApiResponse<PageResponse<StationResponse>>> getAllStations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success("Stations fetched",
                stationService.getAllStations(page, size)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get station by ID")
    public ResponseEntity<ApiResponse<StationResponse>> getStation(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Station fetched", stationService.getStation(id)));
    }

    @GetMapping("/nearby")
    @Operation(summary = "Find nearby stations using geolocation")
    public ResponseEntity<ApiResponse<List<StationResponse>>> getNearby(
            @RequestParam double latitude,
            @RequestParam double longitude,
            @RequestParam(defaultValue = "10") double radius) {
        return ResponseEntity.ok(ApiResponse.success("Nearby stations fetched",
                stationService.findNearbyStations(latitude, longitude, radius)));
    }

    @GetMapping("/filter")
    @Operation(summary = "Filter stations by charger type and availability")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<ApiResponse<List<StationResponse>>> filterStations(
            @RequestParam(defaultValue = "false") boolean ccs,
            @RequestParam(defaultValue = "false") boolean chademo,
            @RequestParam(defaultValue = "false") boolean type2,
            @RequestParam(defaultValue = "false") boolean level2,
            @RequestParam(defaultValue = "false") boolean dcfast,
            @RequestParam(defaultValue = "0") int minSlots) {
        return ResponseEntity.ok(ApiResponse.success("Filtered stations",
                stationService.filterStations(ccs, chademo, type2, level2, dcfast, minSlots)));
    }
}
