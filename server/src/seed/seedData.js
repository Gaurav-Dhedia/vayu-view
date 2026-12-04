import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import { Organization } from "../models/Organization.js";
import { User } from "../models/User.js";
import { Airport } from "../models/Airport.js";
import { Runway } from "../models/Runway.js";
import { Gate } from "../models/Gate.js";
import { ParkingStand } from "../models/ParkingStand.js";
import { Aircraft } from "../models/Aircraft.js";
import { Flight } from "../models/Flight.js";
import { ResourceReservation } from "../models/ResourceReservation.js";
import { Turnaround } from "../models/Turnaround.js";
import { MaintenanceRecord } from "../models/MaintenanceRecord.js";
import { Conflict } from "../models/Conflict.js";
import { Notification } from "../models/Notification.js";
import { ROLES } from "../constants/roles.js";

const seedDatabase = async () => {
  await connectDB();

  console.log("🧹 Clearing existing VayuOps collections...");
  await Promise.all([
    Organization.deleteMany({}),
    User.deleteMany({}),
    Airport.deleteMany({}),
    Runway.deleteMany({}),
    Gate.deleteMany({}),
    ParkingStand.deleteMany({}),
    Aircraft.deleteMany({}),
    Flight.deleteMany({}),
    ResourceReservation.deleteMany({}),
    Turnaround.deleteMany({}),
    MaintenanceRecord.deleteMany({}),
    Conflict.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  // 1. Organizations
  const [aaiOrg, vayuAirOrg, skyIndiaOrg] = await Organization.insertMany([
    {
      name: "VayuOps National Airport Authority",
      code: "VNAA",
      type: "AIRPORT_AUTHORITY",
      country: "India",
      contactEmail: "ops@vayuops.in",
    },
    {
      name: "VayuJet Airways",
      code: "VJA",
      type: "AIRLINE",
      country: "India",
      contactEmail: "aoc@vayujet.in",
    },
    {
      name: "Deccan Express Aviation",
      code: "DXA",
      type: "AIRLINE",
      country: "India",
      contactEmail: "dispatch@deccanexpress.in",
    },
  ]);

  // 2. Airports (Mumbai, Delhi, Bengaluru, Hyderabad)
  const [bomAirport, delAirport, blrAirport, hydAirport] =
    await Airport.insertMany([
      {
        name: "Chhatrapati Shivaji Maharaj International Airport",
        iataCode: "BOM",
        icaoCode: "VABB",
        city: "Mumbai",
        country: "India",
        location: { type: "Point", coordinates: [72.8656, 19.0896] },
        timezone: "Asia/Kolkata",
        airportType: "INTERNATIONAL",
        operationalStatus: "OPERATIONAL",
        capacityConfig: {
          maxMovementsPerHour: 46,
          defaultTurnaroundMinutes: 45,
          defaultRunwayBufferMinutes: 2,
        },
        organizationId: aaiOrg._id,
      },
      {
        name: "Indira Gandhi International Airport",
        iataCode: "DEL",
        icaoCode: "VIDP",
        city: "New Delhi",
        country: "India",
        location: { type: "Point", coordinates: [77.1025, 28.5562] },
        timezone: "Asia/Kolkata",
        airportType: "INTERNATIONAL",
        operationalStatus: "OPERATIONAL",
        capacityConfig: {
          maxMovementsPerHour: 65,
          defaultTurnaroundMinutes: 50,
          defaultRunwayBufferMinutes: 2,
        },
        organizationId: aaiOrg._id,
      },
      {
        name: "Kempegowda International Airport",
        iataCode: "BLR",
        icaoCode: "VOBL",
        city: "Bengaluru",
        country: "India",
        location: { type: "Point", coordinates: [77.7066, 13.1986] },
        timezone: "Asia/Kolkata",
        airportType: "INTERNATIONAL",
        operationalStatus: "OPERATIONAL",
        capacityConfig: {
          maxMovementsPerHour: 42,
          defaultTurnaroundMinutes: 40,
          defaultRunwayBufferMinutes: 2,
        },
        organizationId: aaiOrg._id,
      },
      {
        name: "Rajiv Gandhi International Airport",
        iataCode: "HYD",
        icaoCode: "VOHS",
        city: "Hyderabad",
        country: "India",
        location: { type: "Point", coordinates: [78.4299, 17.2403] },
        timezone: "Asia/Kolkata",
        airportType: "INTERNATIONAL",
        operationalStatus: "OPERATIONAL",
        capacityConfig: {
          maxMovementsPerHour: 38,
          defaultTurnaroundMinutes: 40,
          defaultRunwayBufferMinutes: 2,
        },
        organizationId: aaiOrg._id,
      },
    ]);

  // 3. Runways
  const [bomRwy1, bomRwy2, delRwy1, delRwy2, blrRwy1, hydRwy1] =
    await Runway.insertMany([
      {
        airportId: bomAirport._id,
        designation: "09/27",
        lengthMeters: 3448,
        widthMeters: 60,
        surfaceType: "ASPHALT",
        supportedCategories: ["MEDIUM", "HEAVY", "SUPER"],
        bufferBeforeMinutes: 2,
        bufferAfterMinutes: 3,
      },
      {
        airportId: bomAirport._id,
        designation: "14/32",
        lengthMeters: 2871,
        widthMeters: 45,
        surfaceType: "ASPHALT",
        supportedCategories: ["LIGHT", "MEDIUM", "HEAVY"],
        bufferBeforeMinutes: 2,
        bufferAfterMinutes: 3,
      },
      {
        airportId: delAirport._id,
        designation: "11R/29L",
        lengthMeters: 4430,
        widthMeters: 60,
        surfaceType: "ASPHALT",
        supportedCategories: ["MEDIUM", "HEAVY", "SUPER"],
        bufferBeforeMinutes: 2,
        bufferAfterMinutes: 2,
      },
      {
        airportId: delAirport._id,
        designation: "10/28",
        lengthMeters: 3813,
        widthMeters: 46,
        surfaceType: "ASPHALT",
        supportedCategories: ["LIGHT", "MEDIUM", "HEAVY"],
        bufferBeforeMinutes: 2,
        bufferAfterMinutes: 2,
      },
      {
        airportId: blrAirport._id,
        designation: "09L/27R",
        lengthMeters: 4000,
        widthMeters: 45,
        surfaceType: "CONCRETE",
        supportedCategories: ["LIGHT", "MEDIUM", "HEAVY", "SUPER"],
        bufferBeforeMinutes: 2,
        bufferAfterMinutes: 2,
      },
      {
        airportId: hydAirport._id,
        designation: "09R/27L",
        lengthMeters: 4260,
        widthMeters: 60,
        surfaceType: "ASPHALT",
        supportedCategories: ["LIGHT", "MEDIUM", "HEAVY", "SUPER"],
        bufferBeforeMinutes: 2,
        bufferAfterMinutes: 2,
      },
    ]);

  // 4. Gates & Parking Stands
  const [bomGate1, bomGate2, delGate1, delGate2, blrGate1, hydGate1] =
    await Gate.insertMany([
      {
        airportId: bomAirport._id,
        gateNumber: "T2-45",
        terminal: "T2",
        supportedCategories: ["MEDIUM", "HEAVY", "SUPER"],
      },
      {
        airportId: bomAirport._id,
        gateNumber: "T2-48",
        terminal: "T2",
        supportedCategories: ["MEDIUM", "HEAVY"],
      },
      {
        airportId: delAirport._id,
        gateNumber: "T3-A12",
        terminal: "T3",
        supportedCategories: ["MEDIUM", "HEAVY", "SUPER"],
      },
      {
        airportId: delAirport._id,
        gateNumber: "T3-B07",
        terminal: "T3",
        supportedCategories: ["LIGHT", "MEDIUM"],
      },
      {
        airportId: blrAirport._id,
        gateNumber: "T1-G04",
        terminal: "T1",
        supportedCategories: ["LIGHT", "MEDIUM", "HEAVY"],
      },
      {
        airportId: hydAirport._id,
        gateNumber: "T1-B14",
        terminal: "T1",
        supportedCategories: ["LIGHT", "MEDIUM", "HEAVY"],
      },
    ]);

  const [bomStand1, bomStand2, delStand1, blrStand1, hydStand1] =
    await ParkingStand.insertMany([
      {
        airportId: bomAirport._id,
        standNumber: "V12",
        standType: "CONTACT",
        supportedCategories: ["MEDIUM", "HEAVY"],
      },
      {
        airportId: bomAirport._id,
        standNumber: "R42",
        standType: "REMOTE",
        supportedCategories: ["LIGHT", "MEDIUM"],
      },
      {
        airportId: delAirport._id,
        standNumber: "C108",
        standType: "CONTACT",
        supportedCategories: ["MEDIUM", "HEAVY", "SUPER"],
      },
      {
        airportId: blrAirport._id,
        standNumber: "S21",
        standType: "REMOTE",
        supportedCategories: ["LIGHT", "MEDIUM", "HEAVY"],
      },
      {
        airportId: hydAirport._id,
        standNumber: "P08",
        standType: "CONTACT",
        supportedCategories: ["MEDIUM", "HEAVY"],
      },
    ]);

  // 5. Aircraft Fleet
  const [acVya, acVyb, acVyc, acDxa, acDxb] = await Aircraft.insertMany([
    {
      registrationNumber: "VT-VYA",
      manufacturer: "Airbus",
      model: "A320neo",
      aircraftType: "A20N",
      category: "MEDIUM",
      airlineId: vayuAirOrg._id,
      seatingCapacity: 180,
      maxRangeKm: 6300,
      minTurnaroundMinutes: 40,
      currentAirportId: bomAirport._id,
      operationalStatus: "IN_FLIGHT",
    },
    {
      registrationNumber: "VT-VYB",
      manufacturer: "Boeing",
      model: "787-9 Dreamliner",
      aircraftType: "B789",
      category: "HEAVY",
      airlineId: vayuAirOrg._id,
      seatingCapacity: 290,
      maxRangeKm: 14140,
      minTurnaroundMinutes: 60,
      currentAirportId: delAirport._id,
      operationalStatus: "AVAILABLE",
    },
    {
      registrationNumber: "VT-VYC",
      manufacturer: "Airbus",
      model: "A321neo",
      aircraftType: "A21N",
      category: "MEDIUM",
      airlineId: vayuAirOrg._id,
      seatingCapacity: 222,
      maxRangeKm: 7400,
      minTurnaroundMinutes: 45,
      currentAirportId: hydAirport._id,
      operationalStatus: "AVAILABLE",
    },
    {
      registrationNumber: "VT-DXA",
      manufacturer: "Airbus",
      model: "A321neo",
      aircraftType: "A21N",
      category: "MEDIUM",
      airlineId: skyIndiaOrg._id,
      seatingCapacity: 222,
      maxRangeKm: 7400,
      minTurnaroundMinutes: 45,
      currentAirportId: blrAirport._id,
      operationalStatus: "AVAILABLE",
    },
    {
      registrationNumber: "VT-DXB",
      manufacturer: "ATR",
      model: "72-600",
      aircraftType: "AT76",
      category: "LIGHT",
      airlineId: skyIndiaOrg._id,
      seatingCapacity: 72,
      maxRangeKm: 1528,
      minTurnaroundMinutes: 25,
      currentAirportId: bomAirport._id,
      operationalStatus: "ON_GROUND",
    },
  ]);

  // 6. RBAC Users (Password for all seed users: VayuOps@2026)
  const passwordHash = await bcrypt.hash("VayuOps@2026", 12);

  const [superAdmin, bomAdmin, opsManager] = await User.insertMany([
    {
      fullName: "Aarav Sharma (Super Admin)",
      email: "admin@vayuops.in",
      passwordHash,
      role: ROLES.SUPER_ADMIN,
      organizationId: aaiOrg._id,
    },
    {
      fullName: "Priya Nair (BOM Airport Admin)",
      email: "bom.admin@vayuops.in",
      passwordHash,
      role: ROLES.AIRPORT_ADMIN,
      organizationId: aaiOrg._id,
      assignedAirports: [bomAirport._id],
    },
    {
      fullName: "Rohan Verma (Flight Ops Mgr)",
      email: "ops@vayuops.in",
      passwordHash,
      role: ROLES.FLIGHT_OPS_MANAGER,
      organizationId: aaiOrg._id,
      assignedAirports: [
        bomAirport._id,
        delAirport._id,
        blrAirport._id,
        hydAirport._id,
      ],
    },
    {
      fullName: "Vikram Menon (VayuJet Dispatch)",
      email: "dispatch@vayujet.in",
      passwordHash,
      role: ROLES.AIRLINE_OPERATOR,
      organizationId: vayuAirOrg._id,
    },
    {
      fullName: "Neha Kulkarni (Maintenance Chief)",
      email: "maint@vayuops.in",
      passwordHash,
      role: ROLES.MAINTENANCE_MANAGER,
      organizationId: aaiOrg._id,
    },
    {
      fullName: "Kabir Das (Ops Analyst)",
      email: "analyst@vayuops.in",
      passwordHash,
      role: ROLES.ANALYST,
      organizationId: aaiOrg._id,
    },
  ]);

  // Helper for UTC timestamps anchored to today's date
  const today = new Date().toISOString().slice(0, 10);
  const utc = (hhmm) => new Date(`${today}T${hhmm}:00.000Z`);

  // 7. Sample Flights across BOM, DEL, BLR, HYD
  const [flt101, flt204, flt308, flt412, flt515] = await Flight.insertMany([
    {
      flightNumber: "VJ-101",
      airlineId: vayuAirOrg._id,
      aircraftId: acVya._id,
      originAirportId: bomAirport._id,
      destinationAirportId: delAirport._id,
      distanceKm: 1148,
      schedule: {
        scheduledDeparture: utc("06:30"),
        scheduledArrival: utc("08:40"),
        estimatedDeparture: utc("06:30"),
        estimatedArrival: utc("08:40"),
        plannedDurationMinutes: 130,
      },
      assignedResources: {
        departureRunwayId: bomRwy1._id,
        arrivalRunwayId: delRwy1._id,
        departureGateId: bomGate1._id,
        arrivalGateId: delGate1._id,
        parkingStandId: delStand1._id,
      },
      status: "IN_FLIGHT",
      delayMinutes: 0,
      createdBy: opsManager._id,
    },
    {
      flightNumber: "VJ-204",
      airlineId: vayuAirOrg._id,
      aircraftId: acVyb._id,
      originAirportId: delAirport._id,
      destinationAirportId: blrAirport._id,
      distanceKm: 1740,
      schedule: {
        scheduledDeparture: utc("10:00"),
        scheduledArrival: utc("12:45"),
        estimatedDeparture: utc("10:00"),
        estimatedArrival: utc("12:45"),
        plannedDurationMinutes: 165,
      },
      assignedResources: {
        departureRunwayId: delRwy1._id,
        arrivalRunwayId: blrRwy1._id,
        departureGateId: delGate1._id,
        arrivalGateId: blrGate1._id,
        parkingStandId: blrStand1._id,
      },
      status: "SCHEDULED",
      delayMinutes: 0,
      createdBy: opsManager._id,
    },
    {
      flightNumber: "DX-308",
      airlineId: skyIndiaOrg._id,
      aircraftId: acDxa._id,
      originAirportId: blrAirport._id,
      destinationAirportId: bomAirport._id,
      distanceKm: 842,
      schedule: {
        scheduledDeparture: utc("08:00"),
        scheduledArrival: utc("09:45"),
        estimatedDeparture: utc("08:10"),
        estimatedArrival: utc("09:55"),
        plannedDurationMinutes: 105,
      },
      assignedResources: {
        departureRunwayId: blrRwy1._id,
        arrivalRunwayId: bomRwy1._id,
        departureGateId: blrGate1._id,
        arrivalGateId: bomGate2._id,
        parkingStandId: bomStand1._id,
      },
      status: "BOARDING",
      delayMinutes: 10,
      createdBy: opsManager._id,
    },
    {
      flightNumber: "DX-412",
      airlineId: skyIndiaOrg._id,
      aircraftId: acDxb._id,
      originAirportId: bomAirport._id,
      destinationAirportId: hydAirport._id,
      distanceKm: 622,
      schedule: {
        scheduledDeparture: utc("11:15"),
        scheduledArrival: utc("12:40"),
        estimatedDeparture: utc("11:40"),
        estimatedArrival: utc("13:05"),
        plannedDurationMinutes: 85,
      },
      assignedResources: {
        departureRunwayId: bomRwy2._id,
        arrivalRunwayId: hydRwy1._id,
        departureGateId: bomGate2._id,
        arrivalGateId: hydGate1._id,
        parkingStandId: hydStand1._id,
      },
      status: "DELAYED",
      delayMinutes: 25,
      delayReason: "ATC FLOW CONTROL AT HYD",
      createdBy: opsManager._id,
    },
    {
      flightNumber: "VJ-515",
      airlineId: vayuAirOrg._id,
      aircraftId: acVyc._id,
      originAirportId: hydAirport._id,
      destinationAirportId: delAirport._id,
      distanceKm: 1253,
      schedule: {
        scheduledDeparture: utc("14:00"),
        scheduledArrival: utc("16:15"),
        estimatedDeparture: utc("14:00"),
        estimatedArrival: utc("16:15"),
        plannedDurationMinutes: 135,
      },
      assignedResources: {
        departureRunwayId: hydRwy1._id,
        arrivalRunwayId: delRwy2._id,
        departureGateId: hydGate1._id,
        arrivalGateId: delGate2._id,
        parkingStandId: delStand1._id,
      },
      status: "SCHEDULED",
      delayMinutes: 0,
      createdBy: superAdmin._id,
    },
  ]);

  // 8. Resource Reservations, Turnarounds, Maintenance, Conflicts & Notifications via Production Services
  const { scheduleMaintenanceWindow } =
    await import("../services/maintenance.service.js");

  // Schedule a Runway Maintenance Block (automatically creates MaintenanceRecord + ResourceReservation)
  await scheduleMaintenanceWindow({
    payload: {
      targetType: "RUNWAY",
      targetId: bomRwy2._id,
      airportId: bomAirport._id,
      title: "RWY 14/32 Rubber Removal & Friction Testing",
      description:
        "Scheduled afternoon touchdown zone rubber removal and lighting inspection.",
      maintenanceType: "ROUTINE",
      startTime: utc("14:00").toISOString(),
      endTime: utc("16:30").toISOString(),
      blocksOperations: true,
    },
    userId: bomAdmin._id,
  });

  // Schedule a Flight via the Transactional Scheduler (automatically creates Flight + ResourceReservations + Turnaround)
  const { scheduleNewFlight } =
    await import("../services/scheduling.service.js");
  await scheduleNewFlight({
    payload: {
      flightNumber: "VJ-602",
      airlineId: vayuAirOrg._id,
      originAirportId: bomAirport._id,
      destinationAirportId: delAirport._id,
      aircraftId: acVya._id,
      scheduledDeparture: utc("15:00").toISOString(),
      plannedDurationMinutes: 130,
      assignedResources: {
        departureRunwayId: bomRwy1._id,
        arrivalRunwayId: delRwy1._id,
        departureGateId: bomGate1._id,
        arrivalGateId: delGate1._id,
        parkingStandId: delStand1._id,
      },
    },
    userId: opsManager._id,
  });
  
  // 9. Operational Conflicts & Live Notifications (Populates Conflict Center & Top Bell)
  await Conflict.insertMany([
    {
      conflictCode: "CNF-2026-101",
      conflictType: "RUNWAY_OVERLAP",
      severity: "HIGH",
      airportId: bomAirport._id,
      resourceType: "RUNWAY",
      resourceId: bomRwy1._id,
      primaryFlightId: flt308._id,
      overlapStart: utc("09:41"),
      overlapEnd: utc("09:52"),
      description:
        "Wake turbulence separation buffer tight on BOM RWY 09/27 during morning arrival bank.",
      status: "OPEN",
    },
    {
      conflictCode: "CNF-2026-102",
      conflictType: "TURNAROUND_SHORTFALL",
      severity: "CRITICAL",
      airportId: bomAirport._id,
      resourceType: "AIRCRAFT",
      resourceId: acDxa._id,
      primaryFlightId: flt308._id,
      conflictingFlightId: flt412._id,
      overlapStart: utc("09:45"),
      overlapEnd: utc("11:15"),
      description:
        "Inbound DX-308 delayed 10m; outbound DX-412 turnaround buffer compressed below 45m threshold.",
      status: "OPEN",
    },
  ]);

  await Notification.insertMany([
    {
      airportId: bomAirport._id,
      targetRoles: ["SUPER_ADMIN", "AIRPORT_ADMIN", "FLIGHT_OPS_MANAGER"],
      category: "CONFLICT",
      severity: "CRITICAL",
      title: "Turnaround Compression Warning (BOM)",
      message:
        "Flight DX-412 turnaround window compressed due to DX-308 inbound arrival delay.",
    },
    {
      airportId: bomAirport._id,
      targetRoles: ["SUPER_ADMIN", "AIRPORT_ADMIN", "MAINTENANCE_MANAGER"],
      category: "MAINTENANCE",
      severity: "WARNING",
      title: "Scheduled RWY 14/32 Closure (14:00Z - 16:30Z)",
      message:
        "Runway 14/32 at BOM blocked for rubber removal and friction testing.",
    },
  ]);

  console.log("✅ VayuOps database seeded with full operational demo data!");
  console.log("🔑 Seed Login: admin@vayuops.in / VayuOps@2026");
  await mongoose.connection.close();
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
