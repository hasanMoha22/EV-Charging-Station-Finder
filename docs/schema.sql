-- ============================================================
-- EV Charging Station Finder - Complete MySQL Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS ev_charging_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ev_charging_db;

-- ─── USERS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  first_name    VARCHAR(50)  NOT NULL,
  last_name     VARCHAR(50)  NOT NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,
  phone_number  VARCHAR(15),
  role          ENUM('USER','ADMIN') NOT NULL DEFAULT 'USER',
  enabled       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME,
  INDEX idx_users_email (email),
  INDEX idx_users_role  (role)
);

-- ─── STATIONS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stations (
  id               BIGINT AUTO_INCREMENT PRIMARY KEY,
  name             VARCHAR(150)  NOT NULL,
  address          VARCHAR(500)  NOT NULL,
  latitude         DECIMAL(10,7) NOT NULL,
  longitude        DECIMAL(10,7) NOT NULL,
  description      VARCHAR(1000),
  image_url        VARCHAR(500),
  status           ENUM('ACTIVE','INACTIVE','MAINTENANCE') NOT NULL DEFAULT 'ACTIVE',

  -- Charger type support
  supports_ccs     BOOLEAN NOT NULL DEFAULT FALSE,
  supports_ch_ade_mo BOOLEAN NOT NULL DEFAULT FALSE,
  supports_type2   BOOLEAN NOT NULL DEFAULT FALSE,
  supports_level2  BOOLEAN NOT NULL DEFAULT FALSE,
  supports_dc_fast BOOLEAN NOT NULL DEFAULT FALSE,

  -- Slot management
  total_slots      INT NOT NULL,
  available_slots  INT NOT NULL DEFAULT 0,

  -- Pricing
  price_per_kwh    DECIMAL(8,4),
  price_per_hour   DECIMAL(8,2),

  -- Metadata
  operating_hours  VARCHAR(100),
  amenities        VARCHAR(500),
  average_rating   DECIMAL(3,1) NOT NULL DEFAULT 0.0,
  total_reviews    INT NOT NULL DEFAULT 0,

  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME,

  INDEX idx_stations_status   (status),
  INDEX idx_stations_location (latitude, longitude),
  INDEX idx_stations_rating   (average_rating)
);

-- ─── BOOKINGS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bookings (
  id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id             BIGINT NOT NULL,
  station_id          BIGINT NOT NULL,
  start_time          DATETIME NOT NULL,
  end_time            DATETIME NOT NULL,
  status              ENUM('PENDING','CONFIRMED','ACTIVE','COMPLETED','CANCELLED','NO_SHOW') NOT NULL DEFAULT 'PENDING',
  charger_type        ENUM('CCS','CHAdeMO','TYPE2','LEVEL2','DC_FAST') NOT NULL,
  confirmation_code   VARCHAR(20) NOT NULL UNIQUE,
  estimated_cost      DECIMAL(10,2),
  vehicle_model       VARCHAR(100),
  notes               VARCHAR(500),
  actual_start_time   DATETIME,
  actual_end_time     DATETIME,
  actual_cost         DECIMAL(10,2),
  cancelled_at        DATETIME,
  cancellation_reason VARCHAR(500),
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME,

  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,

  INDEX idx_bookings_user    (user_id),
  INDEX idx_bookings_station (station_id),
  INDEX idx_bookings_status  (status),
  INDEX idx_bookings_times   (start_time, end_time),
  INDEX idx_bookings_code    (confirmation_code)
);

-- ─── REVIEWS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT NOT NULL,
  station_id  BIGINT NOT NULL,
  rating      TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     VARCHAR(1000),
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME,

  FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,

  UNIQUE KEY uk_user_station (user_id, station_id),
  INDEX idx_reviews_station (station_id),
  INDEX idx_reviews_user    (user_id)
);

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- ─── Admin & regular users ──────────────────────────────────
-- Passwords are BCrypt of "password123"
INSERT INTO users (first_name, last_name, email, password, phone_number, role) VALUES
('Admin',   'User',    'admin@ev.com',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi', '+12025551234', 'ADMIN'),
('John',    'Smith',   'user@ev.com',    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi', '+12025555678', 'USER'),
('Sarah',   'Johnson', 'sarah@ev.com',   '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi', '+12025559012', 'USER'),
('Michael', 'Chen',    'michael@ev.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi', '+12025553456', 'USER');

-- ─── Sample Charging Stations (San Francisco area) ──────────
INSERT INTO stations (name, address, latitude, longitude, description, status,
  supports_ccs, supports_ch_ade_mo, supports_type2, supports_level2, supports_dc_fast,
  total_slots, available_slots, price_per_kwh, price_per_hour, operating_hours, amenities,
  average_rating, total_reviews)
VALUES
(
  'SoMa EV Hub',
  '100 Howard St, San Francisco, CA 94105',
  37.7882, -122.3967,
  'Fast-charging hub in the heart of SoMa with 8 DC fast chargers and amenities.',
  'ACTIVE', TRUE, TRUE, TRUE, FALSE, TRUE, 8, 6, 0.35, NULL,
  '24/7', 'WiFi,Restroom,Coffee Shop,Covered Parking', 4.5, 12
),
(
  'Mission District Charge Stop',
  '2501 Mission St, San Francisco, CA 94110',
  37.7531, -122.4185,
  'Convenient Level 2 and CCS chargers near Mission District shops.',
  'ACTIVE', TRUE, FALSE, TRUE, TRUE, FALSE, 6, 4, 0.29, 3.50,
  '06:00-23:00', 'Street Parking,Near Transit', 4.2, 8
),
(
  'Marina Green Fast Charge',
  '1 Marina Blvd, San Francisco, CA 94123',
  37.8070, -122.4398,
  'Scenic waterfront charging with DC fast chargers. Great views of the bay!',
  'ACTIVE', TRUE, TRUE, FALSE, FALSE, TRUE, 4, 0, NULL, 5.00,
  '24/7', 'Scenic View,Restroom,Parking', 4.8, 23
),
(
  'Sunset Neighborhood EV Station',
  '1800 Irving St, San Francisco, CA 94122',
  37.7639, -122.4826,
  'Residential area charging station with Type 2 and Level 2 connectors.',
  'ACTIVE', FALSE, FALSE, TRUE, TRUE, FALSE, 5, 5, 0.27, 2.50,
  '07:00-22:00', 'Parking,Supermarket Nearby', 3.9, 5
),
(
  'Civic Center Power Station',
  '400 McAllister St, San Francisco, CA 94102',
  37.7793, -122.4192,
  'Central location with mixed charger support, ideal for downtown workers.',
  'ACTIVE', TRUE, TRUE, TRUE, TRUE, TRUE, 10, 7, 0.31, 4.00,
  '24/7', 'WiFi,Security Camera,Covered,Near BART', 4.6, 31
),
(
  'Potrero Hill DC Fast Hub',
  '1500 16th St, San Francisco, CA 94103',
  37.7651, -122.4009,
  'DC fast charging for quick top-ups near Potrero Hill.',
  'ACTIVE', TRUE, FALSE, FALSE, FALSE, TRUE, 3, 2, 0.40, NULL,
  '24/7', 'Parking', 4.0, 4
),
(
  'Haight-Ashbury Green Charge',
  '710 Haight St, San Francisco, CA 94117',
  37.7706, -122.4358,
  'Eco-friendly station powered by solar with multiple charger types.',
  'ACTIVE', TRUE, TRUE, TRUE, TRUE, FALSE, 6, 3, 0.25, 3.00,
  '08:00-22:00', 'Solar Powered,WiFi,Near Shops', 4.4, 9
),
(
  'North Beach Rapid Charge',
  '500 Columbus Ave, San Francisco, CA 94133',
  37.7997, -122.4098,
  'Quick charge while you enjoy North Beach cafes and restaurants.',
  'MAINTENANCE', TRUE, FALSE, TRUE, FALSE, TRUE, 4, 0, 0.38, NULL,
  '24/7', 'Restaurant Nearby,Parking', 4.1, 7
);

-- ─── Sample Bookings ────────────────────────────────────────
INSERT INTO bookings (user_id, station_id, start_time, end_time, status, charger_type,
  confirmation_code, estimated_cost, vehicle_model, created_at) VALUES
(2, 1, DATE_ADD(NOW(), INTERVAL 2 HOUR), DATE_ADD(NOW(), INTERVAL 4 HOUR),
  'CONFIRMED', 'CCS', 'EV-ABC12345', 7.00, 'Tesla Model 3', NOW()),
(2, 5, DATE_ADD(NOW(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 1 DAY + INTERVAL 2 HOUR),
  'CONFIRMED', 'DC_FAST', 'EV-DEF67890', 8.00, 'Chevy Bolt', NOW()),
(3, 2, DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY - INTERVAL 1 HOUR),
  'COMPLETED', 'TYPE2', 'EV-GHI11223', 3.50, 'Nissan Leaf', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(3, 7, DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY - INTERVAL 2 HOUR),
  'COMPLETED', 'CCS', 'EV-JKL44556', 6.00, 'BMW i3', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(4, 3, DATE_ADD(NOW(), INTERVAL 3 DAY), DATE_ADD(NOW(), INTERVAL 3 DAY + INTERVAL 1 HOUR),
  'CONFIRMED', 'CHAdeMO', 'EV-MNO77889', 5.00, 'Mitsubishi Outlander PHEV', NOW()),
(2, 4, DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY - INTERVAL 3 HOUR),
  'CANCELLED', 'TYPE2', 'EV-PQR00112', 7.50, 'Tesla Model Y', DATE_SUB(NOW(), INTERVAL 6 DAY));

-- ─── Sample Reviews ─────────────────────────────────────────
INSERT INTO reviews (user_id, station_id, rating, comment) VALUES
(2, 1, 5, 'Excellent station! Fast charging, great location. Will definitely use again.'),
(3, 1, 4, 'Good chargers, always available during weekdays. Weekends can be busy.'),
(4, 1, 5, 'Best charging station in SoMa. Clean, fast, and reliable.'),
(2, 5, 5, 'Civic Center location is perfect for my commute. Love the covered parking!'),
(3, 5, 4, 'Great location and multiple charger types. Pricing is fair.'),
(2, 3, 5, 'Beautiful views while charging. The fast chargers are excellent.'),
(4, 3, 5, 'My go-to station. Never had issues and the staff is helpful.'),
(3, 7, 4, 'Love the solar-powered concept. Slots are usually available.'),
(2, 2, 4, 'Convenient location in Mission. Good for errands while charging.');

-- Update station ratings to match reviews
UPDATE stations s SET
  average_rating = (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.station_id = s.id),
  total_reviews  = (SELECT COUNT(*) FROM reviews r WHERE r.station_id = s.id);
