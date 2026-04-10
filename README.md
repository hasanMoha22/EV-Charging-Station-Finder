# ⚡ EV Charging Station Finder — Setup Guide

A production-ready full-stack application for finding and booking EV charging stations, built with **Spring Boot**, **React**, and **MySQL**.

---

## 🏗️ Architecture Overview

```
ev-charging-system/
├── backend/               # Spring Boot (Java 17, Maven)
│   └── src/main/java/com/evcharging/
│       ├── config/        # Security, WebSocket, OpenAPI
│       ├── controller/    # REST controllers
│       ├── dto/           # Request/Response DTOs
│       ├── entity/        # JPA entities (User, Station, Booking, Review)
│       ├── exception/     # Global exception handler
│       ├── repository/    # Spring Data JPA repositories
│       ├── security/      # JWT filter & provider
│       └── service/       # Business logic
├── frontend/              # React 18 (Create React App)
│   └── src/
│       ├── components/    # Reusable UI components
│       ├── context/       # AuthContext (global state)
│       ├── hooks/         # useWebSocket custom hook
│       ├── pages/         # Route-level page components
│       └── services/      # Axios API client
├── docs/
│   ├── schema.sql         # MySQL schema + sample data
│   └── API_DOCUMENTATION.md
└── docker/
    ├── docker-compose.yml
    └── .env.example
```

---

## ✅ Prerequisites

| Tool | Version | Check |
|---|---|---|
| Java JDK | 17+ | `java -version` |
| Maven | 3.8+ | `mvn -version` |
| Node.js | 18+ | `node -version` |
| npm | 9+ | `npm -version` |
| MySQL | 8.0+ | `mysql --version` |
| Docker (optional) | 20+ | `docker --version` |

---

## 🚀 Option A: Run Locally (Manual Setup)

### Step 1: Database Setup

```bash
# Log into MySQL as root
mysql -u root -p

# Run in MySQL shell:
CREATE DATABASE ev_charging_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'evuser'@'localhost' IDENTIFIED BY 'evpassword';
GRANT ALL PRIVILEGES ON ev_charging_db.* TO 'evuser'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# Load schema and sample data
mysql -u evuser -p ev_charging_db < docs/schema.sql
```

---

### Step 2: Backend Configuration

```bash
cd backend

# Copy and edit environment config
cp src/main/resources/application.properties src/main/resources/application-local.properties
```

Edit `src/main/resources/application.properties` with your values:

```properties
# Update these values:
spring.datasource.url=jdbc:mysql://localhost:3306/ev_charging_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=evuser
spring.datasource.password=evpassword

app.jwt.secret=your-secret-key-minimum-32-characters-long-for-security

# Optional: Email (Gmail SMTP)
spring.mail.username=your-gmail@gmail.com
spring.mail.password=your-gmail-app-password
```

**To get a Gmail App Password:**
1. Go to Google Account → Security → 2-Step Verification → App Passwords
2. Generate a password for "Mail" / "Other"

---

### Step 3: Start the Backend

```bash
cd backend

# Build and run
mvn spring-boot:run

# OR build JAR first then run
mvn clean package -DskipTests
java -jar target/ev-charging-backend-1.0.0.jar
```

Backend starts at: **http://localhost:8080**  
Swagger UI: **http://localhost:8080/api/swagger-ui.html**

---

### Step 4: Frontend Configuration

```bash
cd frontend

# Create environment file
cat > .env.local << EOF
REACT_APP_API_URL=http://localhost:8080/api
REACT_APP_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
REACT_APP_WS_URL=http://localhost:8080/api/ws
EOF
```

**To get a Google Maps API Key:**
1. Visit https://console.cloud.google.com
2. Create or select a project
3. Enable **Maps JavaScript API** and **Geocoding API**
4. Create credentials → API Key
5. (Optional) Restrict the key to your domain

> 💡 The app works without a Google Maps key — stations still appear in the sidebar list. The map will show a placeholder.

---

### Step 5: Start the Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

Frontend starts at: **http://localhost:3000**

---

## 🐳 Option B: Docker Compose (Recommended)

```bash
# 1. Copy environment file
cp docker/.env.example docker/.env

# 2. Edit docker/.env with your values
nano docker/.env

# 3. Build and start all services
cd docker
docker-compose up --build -d

# 4. View logs
docker-compose logs -f backend

# 5. Stop everything
docker-compose down
```

**Services:**
| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080/api |
| Swagger UI | http://localhost:8080/api/swagger-ui.html |
| MySQL | localhost:3306 |

---

## 🧪 Test Accounts (from sample data)

| Email | Password | Role |
|---|---|---|
| `admin@ev.com` | `password123` | Admin |
| `user@ev.com` | `password123` | User |
| `sarah@ev.com` | `password123` | User |
| `michael@ev.com` | `password123` | User |

---

## 🔑 Key Features & How to Use Them

### 1. Find Charging Stations (Dashboard)
- App automatically requests your GPS location
- Nearby stations shown on Google Map + sidebar list
- Click any station marker or card to view details
- Use filters (charger type, available slots, radius)

### 2. Book a Slot
- Navigate to any station → Click "View & Book"
- Select start/end time, charger type, vehicle model
- Confirm booking — receive email confirmation + code
- View all bookings at `/bookings`

### 3. Real-time Availability
- WebSocket connection auto-established on station detail page
- Slot counts update in real-time when others book/cancel
- Toast notification appears on every update

### 4. Reviews
- On station detail page → "Reviews" tab
- Rate 1–5 stars, add optional comment
- One review per user per station

### 5. Admin Dashboard
- Login as `admin@ev.com`
- Visit `/admin` for analytics charts
- Visit `/admin/stations` to add/edit/delete stations

---

## 🌐 Deployment

### AWS Elastic Beanstalk (Backend)

```bash
cd backend

# Build JAR
mvn clean package -DskipTests

# Install EB CLI
pip install awsebcli

# Initialize and deploy
eb init ev-charging-backend --platform java-17
eb create ev-charging-prod
eb setenv DB_HOST=your-rds-endpoint DB_NAME=ev_charging_db \
  DB_USERNAME=admin DB_PASSWORD=xxx JWT_SECRET=xxx

eb deploy
```

### Render.com (Full Stack)

**Backend:**
1. Connect your GitHub repo to Render
2. New Web Service → select `backend/` folder
3. Build Command: `mvn clean package -DskipTests`
4. Start Command: `java -jar target/ev-charging-backend-1.0.0.jar`
5. Add environment variables in Render dashboard

**Frontend:**
1. New Static Site → select `frontend/` folder
2. Build Command: `npm install && npm run build`
3. Publish Directory: `build`
4. Add env vars: `REACT_APP_API_URL`, `REACT_APP_GOOGLE_MAPS_API_KEY`

**Database:**
- Use Render PostgreSQL or PlanetScale (MySQL-compatible)
- Update `spring.datasource.url` accordingly

---

## 🔧 Environment Variables Reference

### Backend (`application.properties`)

| Variable | Description | Example |
|---|---|---|
| `DB_HOST` | MySQL host | `localhost` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_NAME` | Database name | `ev_charging_db` |
| `DB_USERNAME` | MySQL user | `evuser` |
| `DB_PASSWORD` | MySQL password | `evpassword` |
| `JWT_SECRET` | JWT signing key (32+ chars) | `your-secret-key-here` |
| `MAIL_HOST` | SMTP host | `smtp.gmail.com` |
| `MAIL_PORT` | SMTP port | `587` |
| `MAIL_USERNAME` | SMTP user | `you@gmail.com` |
| `MAIL_PASSWORD` | SMTP app password | `xxxx xxxx xxxx xxxx` |
| `FRONTEND_URL` | Frontend URL for emails | `http://localhost:3000` |

### Frontend (`.env.local`)

| Variable | Description |
|---|---|
| `REACT_APP_API_URL` | Backend API base URL |
| `REACT_APP_GOOGLE_MAPS_API_KEY` | Google Maps JavaScript API key |
| `REACT_APP_WS_URL` | WebSocket endpoint URL |

---

## 🧩 Smart Waiting Time Algorithm

The waiting time prediction uses a rule-based approach in `StationService.predictWaitingTime()`:

1. **0 minutes** — If `availableSlots > 0`
2. **Find next completion** — Query upcoming confirmed bookings ending in the next 2 hours
3. **Calculate base wait** — Minutes until the earliest slot frees up
4. **Utilization adjustment** — Multiply by `1 + utilizationRate × 0.2`
   - High utilization (e.g., 100% full) adds up to 20% extra wait time
5. **Floor of 5 minutes** — Minimum predicted wait

This can be extended with ML by training on historical booking patterns.

---

## 🐛 Troubleshooting

**Backend won't start — DB connection refused:**
```bash
# Check MySQL is running
sudo systemctl status mysql

# Verify credentials
mysql -u evuser -p ev_charging_db
```

**`allowPublicKeyRetrieval` error:**
Add `?allowPublicKeyRetrieval=true&useSSL=false` to your JDBC URL.

**CORS errors in browser:**
Ensure `SecurityConfig.corsConfigurationSource()` allows your frontend origin.

**JWT invalid after restart:**
The JWT secret changed. Clear `localStorage` in the browser and re-login.

**WebSocket connection failing:**
Ensure the backend has WebSocket enabled and the `REACT_APP_WS_URL` points to the correct endpoint.

**Email not sending:**
- Use Gmail App Password (not your regular password)
- Enable 2FA on your Google account first

---

## 📦 Tech Stack Summary

| Layer | Technology |
|---|---|
| Language | Java 17, JavaScript (ES2023) |
| Backend Framework | Spring Boot 3.2 |
| Security | Spring Security + JWT (jjwt 0.11.5) |
| ORM | Spring Data JPA + Hibernate |
| Database | MySQL 8.0 |
| Real-time | Spring WebSocket + STOMP |
| Email | Spring Mail (JavaMail) |
| Frontend | React 18 (functional + hooks) |
| State Management | Context API |
| HTTP Client | Axios |
| Routing | React Router v6 |
| Maps | @react-google-maps/api |
| Charts | Recharts |
| Notifications | react-hot-toast |
| Build (Backend) | Maven 3.8 |
| Build (Frontend) | Create React App / npm |
| Containerization | Docker + Docker Compose |
| API Docs | SpringDoc OpenAPI (Swagger UI) |
