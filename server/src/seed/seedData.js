import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { Organization } from '../models/Organization.js';
import { User } from '../models/User.js';
import { Airport } from '../models/Airport.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { Aircraft } from '../models/Aircraft.js';
import { ROLES } from '../constants/roles.js';

const seedDatabase = async () => {
  await connectDB();

  console.log('🧹 Clearing existing VayuOps collections...');
  await Promise.all([
    Organization.deleteMany({}),
    User.deleteMany({}),
    Airport.deleteMany({}),
    Runway.deleteMany({}),
    Gate.deleteMany({}),
    ParkingStand.deleteMany({}),
    Aircraft.deleteMany({}),
  ]);

  // 1. Organizations
  const [aaiOrg, vayuAirOrg, skyIndiaOrg] = await Organization.insertMany([
    {
      name: 'VayuOps National Airport Authority',
      code: 'VNAA',
      type: 'AIRPORT_AUTHORITY',
      country: 'India',
      contactEmail: 'ops@vayuops.in',
    },
    {
      name: 'VayuJet Airways',
      code: 'VJA',
      type: 'AIRLINE',
      country: 'India',
      contactEmail: 'aoc@vayujet.in',
    },
    {
      name: 'Deccan Express Aviation',
      code: 'DXA',
      type: 'AIRLINE',
      country: 'India',
      contactEmail: 'dispatch@deccanexpress.in',
    },
  ]);

  // 2. Airports (Mumbai, Delhi, Bengaluru)
  const [bomAirport, delAirport, blrAirport] = await Airport.insertMany([
    {
      name: 'Chhatrapati Shivaji Maharaj International Airport',
      iataCode: 'BOM',
      icaoCode: 'VABB',
      city: 'Mumbai',
      country: 'India',
      location: { type: 'Point', coordinates: [72.8656, 19.0896] },
      timezone: 'Asia/Kolkata',
      airportType: 'INTERNATIONAL',
      operationalStatus: 'OPERATIONAL',
      capacityConfig: { maxMovementsPerHour: 46, defaultTurnaroundMinutes: 45, defaultRunwayBufferMinutes: 2 },
      organizationId: aaiOrg._id,
    },
    {
      name: 'Indira Gandhi International Airport',
      iataCode: 'DEL',
      icaoCode: 'VIDP',
      city: 'New Delhi',
      country: 'India',
      location: { type: 'Point', coordinates: [77.1025, 28.5562] },
      timezone: 'Asia/Kolkata',
      airportType: 'INTERNATIONAL',
      operationalStatus: 'OPERATIONAL',
      capacityConfig: { maxMovementsPerHour: 65, defaultTurnaroundMinutes: 50, defaultRunwayBufferMinutes: 2 },
      organizationId: aaiOrg._id,
    },
    {
      name: 'Kempegowda International Airport',
      iataCode: 'BLR',
      icaoCode: 'VOBL',
      city: 'Bengaluru',
      country: 'India',
      location: { type: 'Point', coordinates: [77.7066, 13.1986] },
      timezone: 'Asia/Kolkata',
      airportType: 'INTERNATIONAL',
      operationalStatus: 'OPERATIONAL',
      capacityConfig: { maxMovementsPerHour: 42, defaultTurnaroundMinutes: 40, defaultRunwayBufferMinutes: 2 },
      organizationId: aaiOrg._id,
    },
  ]);

  // 3. Runways
  await Runway.insertMany([
    { airportId: bomAirport._id, designation: '09/27', lengthMeters: 3448, widthMeters: 60, surfaceType: 'ASPHALT', supportedCategories: ['MEDIUM', 'HEAVY', 'SUPER'], bufferBeforeMinutes: 2, bufferAfterMinutes: 3 },
    { airportId: bomAirport._id, designation: '14/32', lengthMeters: 2871, widthMeters: 45, surfaceType: 'ASPHALT', supportedCategories: ['LIGHT', 'MEDIUM', 'HEAVY'], bufferBeforeMinutes: 2, bufferAfterMinutes: 3 },
    { airportId: delAirport._id, designation: '11R/29L', lengthMeters: 4430, widthMeters: 60, surfaceType: 'ASPHALT', supportedCategories: ['MEDIUM', 'HEAVY', 'SUPER'], bufferBeforeMinutes: 2, bufferAfterMinutes: 2 },
    { airportId: delAirport._id, designation: '10/28', lengthMeters: 3813, widthMeters: 46, surfaceType: 'ASPHALT', supportedCategories: ['LIGHT', 'MEDIUM', 'HEAVY'], bufferBeforeMinutes: 2, bufferAfterMinutes: 2 },
    { airportId: blrAirport._id, designation: '09L/27R', lengthMeters: 4000, widthMeters: 45, surfaceType: 'CONCRETE', supportedCategories: ['LIGHT', 'MEDIUM', 'HEAVY', 'SUPER'], bufferBeforeMinutes: 2, bufferAfterMinutes: 2 },
  ]);

  // 4. Gates & Parking Stands
  await Gate.insertMany([
    { airportId: bomAirport._id, gateNumber: 'T2-45', terminal: 'T2', supportedCategories: ['MEDIUM', 'HEAVY', 'SUPER'] },
    { airportId: bomAirport._id, gateNumber: 'T2-48', terminal: 'T2', supportedCategories: ['MEDIUM', 'HEAVY'] },
    { airportId: delAirport._id, gateNumber: 'T3-A12', terminal: 'T3', supportedCategories: ['MEDIUM', 'HEAVY', 'SUPER'] },
    { airportId: delAirport._id, gateNumber: 'T3-B07', terminal: 'T3', supportedCategories: ['LIGHT', 'MEDIUM'] },
    { airportId: blrAirport._id, gateNumber: 'T1-G04', terminal: 'T1', supportedCategories: ['LIGHT', 'MEDIUM', 'HEAVY'] },
  ]);

  await ParkingStand.insertMany([
    { airportId: bomAirport._id, standNumber: 'V12', standType: 'CONTACT', supportedCategories: ['MEDIUM', 'HEAVY'] },
    { airportId: bomAirport._id, standNumber: 'R42', standType: 'REMOTE', supportedCategories: ['LIGHT', 'MEDIUM'] },
    { airportId: delAirport._id, standNumber: 'C108', standType: 'CONTACT', supportedCategories: ['MEDIUM', 'HEAVY', 'SUPER'] },
    { airportId: blrAirport._id, standNumber: 'S21', standType: 'REMOTE', supportedCategories: ['LIGHT', 'MEDIUM', 'HEAVY'] },
  ]);

  // 5. Aircraft Fleet
  await Aircraft.insertMany([
    { registrationNumber: 'VT-VYA', manufacturer: 'Airbus', model: 'A320neo', aircraftType: 'A20N', category: 'MEDIUM', airlineId: vayuAirOrg._id, seatingCapacity: 180, maxRangeKm: 6300, minTurnaroundMinutes: 40, currentAirportId: bomAirport._id, operationalStatus: 'AVAILABLE' },
    { registrationNumber: 'VT-VYB', manufacturer: 'Boeing', model: '787-9 Dreamliner', aircraftType: 'B789', category: 'HEAVY', airlineId: vayuAirOrg._id, seatingCapacity: 290, maxRangeKm: 14140, minTurnaroundMinutes: 60, currentAirportId: delAirport._id, operationalStatus: 'AVAILABLE' },
    { registrationNumber: 'VT-DXA', manufacturer: 'Airbus', model: 'A321neo', aircraftType: 'A21N', category: 'MEDIUM', airlineId: skyIndiaOrg._id, seatingCapacity: 222, maxRangeKm: 7400, minTurnaroundMinutes: 45, currentAirportId: blrAirport._id, operationalStatus: 'AVAILABLE' },
    { registrationNumber: 'VT-DXB', manufacturer: 'ATR', model: '72-600', aircraftType: 'AT76', category: 'LIGHT', airlineId: skyIndiaOrg._id, seatingCapacity: 72, maxRangeKm: 1528, minTurnaroundMinutes: 25, currentAirportId: bomAirport._id, operationalStatus: 'AVAILABLE' },
  ]);

  // 6. RBAC Users (Password for all seed users: VayuOps@2026)
  const passwordHash = await bcrypt.hash('VayuOps@2026', 12);

  await User.insertMany([
    { fullName: 'Aarav Sharma (Super Admin)', email: 'admin@vayuops.in', passwordHash, role: ROLES.SUPER_ADMIN, organizationId: aaiOrg._id },
    { fullName: 'Priya Nair (BOM Airport Admin)', email: 'bom.admin@vayuops.in', passwordHash, role: ROLES.AIRPORT_ADMIN, organizationId: aaiOrg._id, assignedAirports: [bomAirport._id] },
    { fullName: 'Rohan Verma (Flight Ops Mgr)', email: 'ops@vayuops.in', passwordHash, role: ROLES.FLIGHT_OPS_MANAGER, organizationId: aaiOrg._id, assignedAirports: [bomAirport._id, delAirport._id, blrAirport._id] },
    { fullName: 'Vikram Menon (VayuJet Dispatch)', email: 'dispatch@vayujet.in', passwordHash, role: ROLES.AIRLINE_OPERATOR, organizationId: vayuAirOrg._id },
    { fullName: 'Neha Kulkarni (Maintenance Chief)', email: 'maint@vayuops.in', passwordHash, role: ROLES.MAINTENANCE_MANAGER, organizationId: aaiOrg._id },
    { fullName: 'Kabir Das (Ops Analyst)', email: 'analyst@vayuops.in', passwordHash, role: ROLES.ANALYST, organizationId: aaiOrg._id },
  ]);

  console.log('✅ VayuOps database seeded successfully!');
  console.log('🔑 Seed Login: admin@vayuops.in / VayuOps@2026');
  await mongoose.connection.close();
  process.exit(0);
};

seedDatabase().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});