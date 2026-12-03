# VayuView — Aviation Operations Control Center (AOCC)

**VayuView** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) Aviation Operations Control Center platform built for multi-airport flight scheduling, physical resource reservation (runways, terminal gates, apron parking stands, aircraft fleet), conflict detection, ground turnaround management, and real-time operational telemetry.

---

## Key Features
* **Role-Based Access Control (RBAC):** JWT authentication across 6 operational roles (`SUPER_ADMIN`, `AIRPORT_ADMIN`, `FLIGHT_OPS_MANAGER`, `AIRLINE_OPERATOR`, `MAINTENANCE_MANAGER`, `ANALYST`).
* **Transactional Conflict Detection Engine:** Uses MongoDB Replica Set ACID transactions to prevent overlapping assignments across aircraft, runways (with wake-turbulence separation buffers), terminal gates, and parking stands.
* **24-Hour UTC Gantt Flight Scheduler:** Visualizes resource reservations and integrates a rule-based Resource Allocation Advisor to auto-suggest conflict-free asset packages.
* **Ground Turnaround & Maintenance Management:** Tracks 12 ramp turnaround milestones and enforces runway/aircraft maintenance closure blocks on the scheduling timeline.
* **Non-Destructive "What-If" Disruption Simulator:** Models cascading flight delays from runway closures or AOG aircraft groundings in memory without altering production records.
* **Real-Time Telemetry & Analytics:** Live Socket.IO event broadcasts, interactive Leaflet network map with simulated flight positions, and Recharts capacity/OTP analytics.

---

## Technology Stack
* **Frontend:** React 19, Vite, Tailwind CSS, React Router, Axios, Socket.IO Client, Recharts, Leaflet (`react-leaflet`), Lucide Icons
* **Backend:** Node.js, Express.js, Mongoose ODM, Socket.IO, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Zod Validation
* **Database:** MongoDB Atlas (Replica Set with ACID Multi-Document Transactions)

---

## Installation & Execution Steps

### 1. Prerequisites
* Node.js (v20+ recommended) & npm
* MongoDB Atlas Replica Set connection URI

### 2. Backend Setup (`server/`)
```bash
cd server
npm install

