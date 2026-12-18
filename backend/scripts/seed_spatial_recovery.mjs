import mongoose from "mongoose";
import Facility from "../models/Facility.js";
import Department from "../models/Department.js";
import Ward from "../models/Ward.js";
import Room from "../models/Room.js";
import Bed from "../models/Bed.js";

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/medicore_recovery";

const SPATIAL_CORRIDOR_NODES = [
  { id: "f1-atrium", floorNumber: 1, label: "Main Atrium Reception", x: 2, z: 12, kind: "atrium" },
  { id: "f1-lift", floorNumber: 1, label: "Floor 1 Central Lift", x: -2, z: 0, kind: "lift" },
  { id: "f1-west", floorNumber: 1, label: "Floor 1 ER Concourse", x: -18, z: 0, kind: "corridor" },
  { id: "f1-east", floorNumber: 1, label: "Floor 1 Pharmacy Wing", x: 20, z: 0, kind: "corridor" },
  { id: "f2-lift", floorNumber: 2, label: "Floor 2 Central Lift", x: -2, z: 0, kind: "lift" },
  { id: "f2-west", floorNumber: 2, label: "Floor 2 Lab Corridor", x: -16, z: 0, kind: "corridor" },
  { id: "f2-east", floorNumber: 2, label: "Floor 2 Cardiology Hall", x: 16, z: 0, kind: "corridor" },
  { id: "f3-lift", floorNumber: 3, label: "Floor 3 Central Lift", x: -2, z: 0, kind: "lift" },
  { id: "f3-west", floorNumber: 3, label: "Floor 3 Ward Corridor", x: -14, z: 0, kind: "corridor" },
  { id: "f3-east", floorNumber: 3, label: "Floor 3 ICU Wing", x: 15, z: 0, kind: "corridor" },
];

const SPATIAL_CORRIDOR_EDGES = [
  { from: "f1-atrium", to: "f1-lift" },
  { from: "f1-west", to: "f1-lift" },
  { from: "f1-lift", to: "f1-east" },
  { from: "f1-lift", to: "f2-lift" },
  { from: "f2-west", to: "f2-lift" },
  { from: "f2-lift", to: "f2-east" },
  { from: "f2-lift", to: "f3-lift" },
  { from: "f3-west", to: "f3-lift" },
  { from: "f3-lift", to: "f3-east" },
];

const SPATIAL_FLOOR_LABELS = [
  { floorNumber: 1, label: "Floor 1 — Atrium Reception, Emergency & Pharmacy", summary: "Registration, Trauma Triage & Dispensary" },
  { floorNumber: 2, label: "Floor 2 — Pathology Lab & Cardiology Consults", summary: "Diagnostics, Imaging & Specialist OPD" },
  { floorNumber: 3, label: "Floor 3 — Inpatient Recovery Wards & ICU", summary: "General Ward 3A, ICU Suites & Nursing Station" },
];

async function main() {
  await mongoose.connect(MONGO_URI);
  const facility = await Facility.findOne({ isActive: true }).sort({ createdAt: 1 });
  if (!facility) {
    console.error("No active Facility found in database. Seed base hospital hierarchy first.");
    process.exit(1);
  }

  facility.floorsCount = 3;
  facility.spatialLayout = {
    footprintWidth: 72,
    footprintDepth: 44,
    floorHeight: 4.4,
    architecturalStyle: "pavilion_glass",
    exteriorSignage: "MEDICORE RECOVERY CAMPUS",
    corridorNodes: SPATIAL_CORRIDOR_NODES,
    corridorEdges: SPATIAL_CORRIDOR_EDGES,
    floorLabels: SPATIAL_FLOOR_LABELS,
  };
  await facility.save();

  const tenant = {
    organizationId: facility.organizationId,
    hospitalId: facility.hospitalId,
    facilityId: facility._id,
  };

  const deptDefs = [
    { code: "EMER", name: "Emergency & Trauma", departmentType: "emergency", floorNumber: 1, wing: "West Trauma Wing", spatialZone: { x: -19, z: -8, width: 20, depth: 16, colorHex: "#dc2626" } },
    { code: "OPD", name: "Atrium Reception & OPD", departmentType: "outpatient", floorNumber: 1, wing: "Central Atrium", spatialZone: { x: 2, z: 8, width: 22, depth: 15, colorHex: "#0f766e" } },
    { code: "PHARM", name: "Clinical Pharmacy", departmentType: "pharmacy", floorNumber: 1, wing: "East Concourse", spatialZone: { x: 20, z: -6, width: 16, depth: 14, colorHex: "#0284c7" } },
    { code: "LAB", name: "Pathology & Diagnostics", departmentType: "laboratory", floorNumber: 2, wing: "Diagnostic Wing", spatialZone: { x: -16, z: 0, width: 22, depth: 18, colorHex: "#4f46e5" } },
    { code: "CARD", name: "Cardiology Institute", departmentType: "cardiology", floorNumber: 2, wing: "East Pavilion", spatialZone: { x: 16, z: 0, width: 22, depth: 18, colorHex: "#0d9488" } },
    { code: "IPD", name: "Inpatient Wards & ICU", departmentType: "general_medicine", floorNumber: 3, wing: "Recovery Tower", spatialZone: { x: 0, z: -2, width: 54, depth: 24, colorHex: "#2f4c8a" } },
  ];

  const deptsByCode = {};
  for (const def of deptDefs) {
    const doc = await Department.findOneAndUpdate(
      { facilityId: facility._id, code: def.code },
      { $set: { ...tenant, ...def, isActive: true } },
      { upsert: true, new: true },
    );
    deptsByCode[def.code] = doc;
  }

  const wardDefs = [
    { code: "ER-BAY", name: "Emergency Trauma Bay", wardType: "emergency", floorNumber: 1, deptCode: "EMER", nurseStationCode: "NS-1E" },
    { code: "WARD-3A", name: "Surgical & General Ward 3A", wardType: "surgical", floorNumber: 3, deptCode: "IPD", nurseStationCode: "NS-3A" },
    { code: "ICU-3B", name: "Intensive Care Unit 3B", wardType: "icu", floorNumber: 3, deptCode: "IPD", nurseStationCode: "NS-ICU" },
  ];

  const wardsByCode = {};
  for (const w of wardDefs) {
    const doc = await Ward.findOneAndUpdate(
      { facilityId: facility._id, code: w.code },
      {
        $set: {
          ...tenant,
          departmentId: deptsByCode[w.deptCode]._id,
          name: w.name,
          code: w.code,
          wardType: w.wardType,
          floorNumber: w.floorNumber,
          nurseStationCode: w.nurseStationCode,
          isActive: true,
        },
      },
      { upsert: true, new: true },
    );
    wardsByCode[w.code] = doc;
  }

  const roomDefs = [
    {
      roomNumber: "101",
      name: "Main Atrium Concierge",
      roomType: "reception",
      floorNumber: 1,
      deptCode: "OPD",
      wardCode: null,
      capacity: 0,
      spatialPosition: { x: 2, y: 0, z: 10, width: 10, depth: 6, rotationDeg: 0, doorSide: "north", doorOffset: 0 },
    },
    {
      roomNumber: "102",
      name: "Emergency Resuscitation & Triage",
      roomType: "emergency_bay",
      floorNumber: 1,
      deptCode: "EMER",
      wardCode: "ER-BAY",
      capacity: 2,
      spatialPosition: { x: -19, y: 0, z: -8, width: 12, depth: 8, rotationDeg: 0, doorSide: "south", doorOffset: 0 },
    },
    {
      roomNumber: "103",
      name: "24x7 Clinical Pharmacy",
      roomType: "pharmacy",
      floorNumber: 1,
      deptCode: "PHARM",
      wardCode: null,
      capacity: 0,
      spatialPosition: { x: 20, y: 0, z: -6, width: 10, depth: 7, rotationDeg: 0, doorSide: "south", doorOffset: 0 },
    },
    {
      roomNumber: "201",
      name: "Hematology & Core Pathology Lab",
      roomType: "laboratory",
      floorNumber: 2,
      deptCode: "LAB",
      wardCode: null,
      capacity: 0,
      spatialPosition: { x: -16, y: 0, z: 5, width: 13, depth: 9, rotationDeg: 0, doorSide: "north", doorOffset: 0 },
    },
    {
      roomNumber: "202",
      name: "Cardiology Consultation Suite",
      roomType: "consultation",
      floorNumber: 2,
      deptCode: "CARD",
      wardCode: null,
      capacity: 1,
      spatialPosition: { x: 16, y: 0, z: 5, width: 11, depth: 8, rotationDeg: 0, doorSide: "north", doorOffset: 0 },
    },
    {
      roomNumber: "301",
      name: "Inpatient Recovery Ward 301",
      roomType: "inpatient_ward",
      floorNumber: 3,
      deptCode: "IPD",
      wardCode: "WARD-3A",
      capacity: 4,
      dailyRateInr: 4500,
      spatialPosition: { x: -14, y: 0, z: -6, width: 14, depth: 10, rotationDeg: 0, doorSide: "south", doorOffset: 0 },
    },
    {
      roomNumber: "302",
      name: "Critical Care ICU Suite 302",
      roomType: "icu_suite",
      floorNumber: 3,
      deptCode: "IPD",
      wardCode: "ICU-3B",
      capacity: 2,
      dailyRateInr: 12000,
      spatialPosition: { x: 15, y: 0, z: -6, width: 12, depth: 10, rotationDeg: 0, doorSide: "south", doorOffset: 0 },
    },
  ];

  const roomsByNum = {};
  for (const r of roomDefs) {
    const doc = await Room.findOneAndUpdate(
      { facilityId: facility._id, roomNumber: r.roomNumber },
      {
        $set: {
          ...tenant,
          departmentId: deptsByCode[r.deptCode]._id,
          wardId: r.wardCode ? wardsByCode[r.wardCode]._id : null,
          roomNumber: r.roomNumber,
          name: r.name,
          roomType: r.roomType,
          floorNumber: r.floorNumber,
          capacity: r.capacity,
          dailyRateInr: r.dailyRateInr || 0,
          spatialPosition: r.spatialPosition,
          status: "operational",
          isActive: true,
        },
      },
      { upsert: true, new: true },
    );
    roomsByNum[r.roomNumber] = doc;
  }

  // Reset leftover cleaning beds without active admission
  await Bed.updateMany(
    { facilityId: facility._id, occupancyStatus: "cleaning", currentAdmissionId: null },
    { $set: { occupancyStatus: "available" } },
  );

  const bedDefs = [
    { bedNumber: "ER-01", roomNum: "102", deptCode: "EMER", wardCode: "ER-BAY", bedType: "recovery", hasOxygenSupply: true, spatialOffset: { x: -2.2, z: 0 } },
    { bedNumber: "301-A", roomNum: "301", deptCode: "IPD", wardCode: "WARD-3A", bedType: "electric_fowler", hasOxygenSupply: true, spatialOffset: { x: -3.2, z: -1.4 } },
    { bedNumber: "301-B", roomNum: "301", deptCode: "IPD", wardCode: "WARD-3A", bedType: "electric_fowler", hasOxygenSupply: true, spatialOffset: { x: 3.2, z: -1.4 } },
    { bedNumber: "301-C", roomNum: "301", deptCode: "IPD", wardCode: "WARD-3A", bedType: "standard", hasOxygenSupply: false, spatialOffset: { x: -3.2, z: 2.0 } },
    { bedNumber: "ICU-01", roomNum: "302", deptCode: "IPD", wardCode: "ICU-3B", bedType: "icu_ventilator", hasOxygenSupply: true, hasTelemetry: true, spatialOffset: { x: -2.6, z: 0 } },
    { bedNumber: "ICU-02", roomNum: "302", deptCode: "IPD", wardCode: "ICU-3B", bedType: "icu_ventilator", hasOxygenSupply: true, hasTelemetry: true, spatialOffset: { x: 2.6, z: 0 } },
  ];

  for (const b of bedDefs) {
    const existing = await Bed.findOne({ facilityId: facility._id, bedNumber: b.bedNumber });
    if (existing) {
      existing.departmentId = deptsByCode[b.deptCode]._id;
      existing.wardId = wardsByCode[b.wardCode]._id;
      existing.roomId = roomsByNum[b.roomNum]._id;
      existing.bedType = b.bedType;
      existing.hasOxygenSupply = b.hasOxygenSupply;
      existing.hasTelemetry = Boolean(b.hasTelemetry);
      existing.spatialOffset = b.spatialOffset;
      existing.isActive = true;
      await existing.save();
    } else {
      await Bed.create({
        ...tenant,
        departmentId: deptsByCode[b.deptCode]._id,
        wardId: wardsByCode[b.wardCode]._id,
        roomId: roomsByNum[b.roomNum]._id,
        bedNumber: b.bedNumber,
        bedType: b.bedType,
        occupancyStatus: "available",
        hasOxygenSupply: b.hasOxygenSupply,
        hasTelemetry: Boolean(b.hasTelemetry),
        spatialOffset: b.spatialOffset,
        isActive: true,
      });
    }
  }

  const totalRooms = await Room.countDocuments({ facilityId: facility._id, isActive: true });
  const totalBeds = await Bed.countDocuments({ facilityId: facility._id, isActive: true });
  console.log(JSON.stringify({ ok: true, facilityId: facility._id, name: facility.name, totalRooms, totalBeds }));
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
