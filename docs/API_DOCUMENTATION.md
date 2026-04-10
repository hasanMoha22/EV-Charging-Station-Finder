# EV Charging Station Finder — API Documentation

**Base URL:** `http://localhost:8080/api`  
**Auth:** JWT Bearer Token in `Authorization` header  
**Format:** All responses wrapped in `ApiResponse<T>` envelope

```json
{
  "success": true,
  "message": "...",
  "data": { ... },
  "timestamp": "2024-01-15T10:30:00"
}
```

---

## 🔐 Authentication

### POST `/auth/register`
Register a new user account.

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Smith",
  "email": "john@example.com",
  "password": "securepass123",
  "phoneNumber": "+12025551234"
}
```

**Response `201`:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "tokenType": "Bearer",
    "userId": 5,
    "email": "john@example.com",
    "firstName": "John",
    "lastName": "Smith",
    "role": "USER"
  }
}
```

---

### POST `/auth/login`
Authenticate with email and password.

**Request Body:**
```json
{ "email": "john@example.com", "password": "securepass123" }
```

**Response `200`:** Same as register response.

---

### POST `/auth/refresh?refreshToken={token}`
Refresh expired access token using refresh token.

**Response `200`:** New token pair.

---

## 🗺️ Stations

### GET `/stations`
Get paginated list of all stations.

**Query Params:** `page=0`, `size=10`

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "content": [
      {
        "id": 1, "name": "SoMa EV Hub",
        "address": "100 Howard St, San Francisco, CA",
        "latitude": 37.7882, "longitude": -122.3967,
        "status": "ACTIVE",
        "supportsCCS": true, "supportsCHAdeMO": true, "supportsType2": true,
        "supportsLevel2": false, "supportsDCFast": true,
        "totalSlots": 8, "availableSlots": 6,
        "pricePerKwh": 0.35, "pricePerHour": null,
        "operatingHours": "24/7",
        "amenities": "WiFi,Restroom,Coffee Shop,Covered Parking",
        "averageRating": 4.5, "totalReviews": 12,
        "estimatedWaitMinutes": 0,
        "createdAt": "2024-01-01T00:00:00"
      }
    ],
    "pageNumber": 0, "pageSize": 10,
    "totalElements": 8, "totalPages": 1, "last": true
  }
}
```

---

### GET `/stations/{id}`
Get a single station by ID. Includes real-time wait prediction.

**Response `200`:** Single `StationResponse` object.

**Response `404`:** Station not found.

---

### GET `/stations/nearby`
Find stations within a radius using Haversine formula. **Public endpoint.**

**Query Params:**
| Param | Type | Required | Description |
|---|---|---|---|
| `latitude` | double | ✅ | User's latitude |
| `longitude` | double | ✅ | User's longitude |
| `radius` | double | ❌ | Search radius in km (default: 10, max: 100) |

**Response `200`:** List of `StationResponse` with `distanceKm` field populated, sorted by distance.

---

### GET `/stations/filter`
Filter stations by charger type and availability. **Requires auth.**

**Query Params:**
| Param | Type | Default |
|---|---|---|
| `ccs` | boolean | false |
| `chademo` | boolean | false |
| `type2` | boolean | false |
| `level2` | boolean | false |
| `dcfast` | boolean | false |
| `minSlots` | int | 0 |

**Response `200`:** List of matching `StationResponse` objects.

---

## 📅 Bookings

All booking endpoints require **JWT authentication**.

### POST `/bookings`
Create a new slot reservation.

**Request Body:**
```json
{
  "stationId": 1,
  "startTime": "2024-02-01T14:00:00",
  "endTime": "2024-02-01T16:00:00",
  "chargerType": "CCS",
  "vehicleModel": "Tesla Model 3",
  "notes": "I'll arrive 5 mins late"
}
```

**Charger Types:** `CCS`, `CHAdeMO`, `TYPE2`, `LEVEL2`, `DC_FAST`

**Validations:**
- `startTime` must be in the future
- `endTime` must be after `startTime`
- Duration cannot exceed 12 hours
- Station must have available slots for the time window
- Station must support the requested charger type

**Response `201`:**
```json
{
  "success": true,
  "message": "Booking created successfully",
  "data": {
    "id": 7,
    "userId": 2, "userName": "John Smith",
    "stationId": 1, "stationName": "SoMa EV Hub",
    "stationAddress": "100 Howard St, San Francisco, CA",
    "startTime": "2024-02-01T14:00:00",
    "endTime": "2024-02-01T16:00:00",
    "status": "CONFIRMED",
    "chargerType": "CCS",
    "confirmationCode": "EV-A1B2C3D4",
    "estimatedCost": null,
    "vehicleModel": "Tesla Model 3",
    "notes": "I'll arrive 5 mins late",
    "createdAt": "2024-01-15T10:30:00"
  }
}
```

**Errors:**
- `400` — Invalid time range, charger not supported, duration > 12h
- `400` — No slots available for the selected time window

---

### DELETE `/bookings/{id}?reason={reason}`
Cancel a booking. Can only cancel your own bookings more than 1 hour before start.

**Response `200`:** Updated `BookingResponse` with `status: CANCELLED`.

**Errors:**
- `400` — Less than 1 hour until start time
- `400` — Booking already cancelled or completed
- `400` — Not your booking

---

### GET `/bookings/my`
Get all bookings for the authenticated user, newest first.

**Query Params:** `page=0`, `size=10`

**Response `200`:** Paginated list of `BookingResponse`.

---

### GET `/bookings/code/{code}`
Look up a booking by confirmation code (e.g., `EV-A1B2C3D4`).

**Response `200`:** Single `BookingResponse`.

---

### GET `/bookings/station/{stationId}`
Get all bookings for a specific station.

**Query Params:** `page=0`, `size=10`

**Response `200`:** Paginated list of `BookingResponse`.

---

## ⭐ Reviews

### POST `/reviews`
Submit a review for a station. One review per user per station.

**Request Body:**
```json
{
  "stationId": 1,
  "rating": 5,
  "comment": "Excellent station, very fast chargers!"
}
```

**Response `201`:** Created `ReviewResponse`.

---

### PUT `/reviews/{id}`
Update your own review.

**Request Body:** Same as POST.

**Response `200`:** Updated `ReviewResponse`.

---

### DELETE `/reviews/{id}`
Delete your own review.

**Response `200`:** Success message.

---

### GET `/reviews/station/{stationId}`
Get paginated reviews for a station, newest first.

**Query Params:** `page=0`, `size=10`

**Response `200`:**
```json
{
  "data": {
    "content": [
      {
        "id": 1, "userId": 2, "userName": "John Smith",
        "stationId": 1, "stationName": "SoMa EV Hub",
        "rating": 5, "comment": "Excellent!",
        "createdAt": "2024-01-10T09:00:00"
      }
    ],
    "pageNumber": 0, "totalElements": 12, "totalPages": 2
  }
}
```

---

### GET `/reviews/my`
Get all reviews by the authenticated user.

---

## 👤 Users

### GET `/users/me`
Get the authenticated user's profile.

**Response `200`:**
```json
{
  "data": {
    "id": 2, "firstName": "John", "lastName": "Smith",
    "email": "john@example.com", "phoneNumber": "+12025551234",
    "role": "USER", "createdAt": "2024-01-01T00:00:00"
  }
}
```

---

## ⚙️ Admin (ADMIN role required)

### GET `/admin/analytics`
Get platform-wide dashboard analytics.

**Response `200`:**
```json
{
  "data": {
    "totalStations": 8, "activeStations": 7,
    "totalBookings": 45, "confirmedBookings": 20,
    "cancelledBookings": 5, "totalUsers": 3,
    "totalRevenue": 182.50,
    "bookingsByDay": { "2024-01-14": 6, "2024-01-13": 8 },
    "bookingsByStatus": { "CONFIRMED": 20, "CANCELLED": 5, "COMPLETED": 18, "ACTIVE": 2 }
  }
}
```

---

### GET `/admin/users`
Get all users. **Query Params:** `page=0`, `size=20`

---

### POST `/admin/stations`
Create a new charging station.

**Request Body:**
```json
{
  "name": "New EV Station",
  "address": "456 Oak Ave, San Francisco, CA 94118",
  "latitude": 37.7850,
  "longitude": -122.4100,
  "description": "Brand new fast-charging hub",
  "totalSlots": 6,
  "supportsCCS": true,
  "supportsCHAdeMO": false,
  "supportsType2": true,
  "supportsLevel2": true,
  "supportsDCFast": true,
  "pricePerHour": 4.00,
  "pricePerKwh": null,
  "operatingHours": "24/7",
  "amenities": "WiFi,Parking"
}
```

**Response `201`:** Created `StationResponse`.

---

### PUT `/admin/stations/{id}`
Update an existing station. Same body as POST.

**Response `200`:** Updated `StationResponse`.

---

### DELETE `/admin/stations/{id}`
Deactivate a station (sets status to `INACTIVE`). Does not delete existing bookings.

**Response `200`:** Success message.

---

### GET `/admin/bookings`
Get all bookings across all users. **Query Params:** `page=0`, `size=20`

---

## 🔌 WebSocket (Real-time)

Connect via STOMP over SockJS at: `ws://localhost:8080/api/ws`

**Subscribe to station updates:**
```javascript
client.subscribe('/topic/station/{stationId}', (message) => {
  const update = JSON.parse(message.body);
  // update = { stationId, availableSlots, estimatedWaitMinutes }
});
```

Updates are broadcast whenever:
- A booking is confirmed/cancelled
- The scheduled sync task runs (every 30 seconds)
- A booking transitions status (CONFIRMED → ACTIVE → COMPLETED)

---

## 🚨 Error Responses

All errors follow this format:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "data": null,
  "timestamp": "2024-01-15T10:30:00"
}
```

**Validation errors** include a `data` map of field → error:
```json
{
  "success": false,
  "message": "Validation failed",
  "data": {
    "email": "Please provide a valid email",
    "password": "Password must be at least 8 characters"
  }
}
```

| Status | Meaning |
|---|---|
| `200` | Success |
| `201` | Created |
| `400` | Bad Request / Validation Error |
| `401` | Unauthorized (missing or invalid JWT) |
| `403` | Forbidden (not enough role permissions) |
| `404` | Resource Not Found |
| `409` | Conflict (e.g., duplicate email, duplicate review) |
| `500` | Internal Server Error |
