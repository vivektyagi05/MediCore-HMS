/**
 * Phase 04 Migration — 014_multi_hospital_backfill.js
 *
 * Non-destructive, idempotent backfill creating the default Organization ->
 * Hospital -> Facility -> Branch -> Departments -> Wards -> Rooms -> Beds tree
 * from HospitalSetting (or conservative defaults) and backfilling missing
 * `organizationId` / `hospitalId` / `facilityId` on existing documents where they
 * are unset/null.
 *
 * Usage:
 *   node backend/migrations/014_multi_hospital_backfill.js --dry-run
 *   node backend/migrations/014_multi_hospital_backfill.js --apply
 *
 * Rollback strategy:
 *   Only sets fields on documents where `hospitalId` was null/missing. To roll back
 *   backfilled IDs on legacy records, filter by the migration timestamp or clear
 *   tenant IDs matching the default organization/hospital created by this script.
 */
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import HospitalSetting from "../models/HospitalSetting.js";
import Organization from "../models/Organization.js";
import Hospital from "../models/Hospital.js";
import Facility from "../models/Facility.js";
import Branch from "../models/Branch.js";
import Department from "../models/Department.js";
import Ward from "../models/Ward.js";
import Room from "../models/Room.js";
import Bed from "../models/Bed.js";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";
import MedicalReport from "../models/MedicalReport.js";
import Prescription from "../models/Prescription.js";
import Invoice from "../models/Invoice.js";
import Payment from "../models/Payment.js";
import Service from "../models/Service.js";
import AdminActivityLog from "../models/AdminActivityLog.js";

const DEFAULT_DEPARTMENTS = [
  { name: "Emergency & Trauma Care", code: "DEPT-EMER", departmentType: "emergency", floorNumber: 1, wing: "North Emergency Wing", spatialZone: { x: -22, z: -10, width: 20, depth: 16, colorHex: "#DC2626" } },
  { name: "Outpatient & Reception", code: "DEPT-OPD", departmentType: "outpatient", floorNumber: 1, wing: "Atrium Pavilion", spatialZone: { x: 0, z: -8, width: 22, depth: 18, colorHex: "#0F766E" } },
  { name: "Clinical Pharmacy", code: "DEPT-PHARM", departmentType: "pharmacy", floorNumber: 1, wing: "South Concourse", spatialZone: { x: 22, z: -8, width: 14, depth: 12, colorHex: "#0284C7" } },
  { name: "Diagnostics & Pathology Lab", code: "DEPT-LAB", departmentType: "laboratory", floorNumber: 2, wing: "Diagnostic Wing", spatialZone: { x: -18, z: 0, width: 20, depth: 14, colorHex: "#4F46E5" } },
  { name: "Cardiology & Telemetry", code: "DEPT-CARD", departmentType: "cardiology", floorNumber: 2, wing: "Heart Institute Wing", spatialZone: { x: 10, z: 0, width: 22, depth: 16, colorHex: "#0D9488" } },
  { name: "Inpatient Wards & Critical Care", code: "DEPT-IPD", departmentType: "general_medicine", floorNumber: 3, wing: "Inpatient Tower", spatialZone: { x: 0, z: 0, width: 42, depth: 20, colorHex: "#0369A1" } },
];

export async function runMigration({ dryRun = true } = {}) {
  const settings = await HospitalSetting.findOne({ singletonKey: "global" }).lean();
  const baseHospitalName = settings?.hospitalName || "MediCore Central Hospital";
  const timezone = settings?.timezone || "Asia/Kolkata";

  const existingOrg = await Organization.findOne({ code: "MEDICORE-ORG" }).lean();
  const report = {
    dryRun,
    baseHospitalName,
    created: {
      organizations: existingOrg ? 0 : 1,
      hospitals: 0,
      facilities: 0,
      branches: 0,
      departments: 0,
      wards: 0,
      rooms: 0,
      beds: 0,
    },
    backfillCounts: {},
  };

  let org = existingOrg;
  if (!dryRun && !org) {
    org = await Organization.create({
      name: `${baseHospitalName} Network`,
      code: "MEDICORE-ORG",
      slug: "medicore-org",
      primaryContactEmail: settings?.supportEmail || "",
      primaryContactPhone: settings?.phone || "",
      status: "active",
    });
  }

  let hospital = org ? await Hospital.findOne({ organizationId: org._id, code: "MC-CENTRAL" }).lean() : null;
  if (!hospital) report.created.hospitals = 1;
  if (!dryRun && !hospital) {
    hospital = await Hospital.create({
      organizationId: org._id,
      name: baseHospitalName,
      code: "MC-CENTRAL",
      slug: "medicore-central",
      hospitalType: "multispecialty",
      timezone,
      contactEmail: settings?.supportEmail || "",
      contactPhone: settings?.phone || "",
      status: "active",
    });
  }

  let facility = hospital ? await Facility.findOne({ hospitalId: hospital._id, code: "FAC-MAIN" }).lean() : null;
  if (!facility) report.created.facilities = 1;
  if (!dryRun && !facility) {
    facility = await Facility.create({
      organizationId: org._id,
      hospitalId: hospital._id,
      name: `${baseHospitalName} Main Pavilion`,
      code: "FAC-MAIN",
      facilityType: "main_hospital",
      floorsCount: 4,
      spatialLayout: {
        footprintWidth: 72,
        footprintDepth: 44,
        floorHeight: 4.2,
        architecturalStyle: "pavilion_glass",
        floorLabels: [
          { floorNumber: 1, label: "Floor 1 — Emergency, Reception & Pharmacy", summary: "Main Atrium, Triage, OPD Concierge & Pharmacy" },
          { floorNumber: 2, label: "Floor 2 — Diagnostics, Lab & Cardiology", summary: "Pathology Laboratory, Imaging & Specialist Consults" },
          { floorNumber: 3, label: "Floor 3 — Inpatient Wards & ICU", summary: "General Medical Wards, Private Suites & ICU" },
          { floorNumber: 4, label: "Floor 4 — Surgical Suites & Administration", summary: "Operating Rooms & Command Center" },
        ],
      },
    });
  }

  if (!dryRun && org && hospital && facility) {
    let branch = await Branch.findOne({ facilityId: facility._id, code: "BR-MAIN" });
    if (!branch) {
      branch = await Branch.create({
        organizationId: org._id,
        hospitalId: hospital._id,
        facilityId: facility._id,
        name: "Primary Clinical Campus",
        code: "BR-MAIN",
        branchType: "clinical_wing",
        isPrimary: true,
      });
      report.created.branches += 1;
    }

    const deptByCode = {};
    for (const def of DEFAULT_DEPARTMENTS) {
      let dept = await Department.findOne({ facilityId: facility._id, code: def.code });
      if (!dept) {
        dept = await Department.create({
          ...def,
          organizationId: org._id,
          hospitalId: hospital._id,
          facilityId: facility._id,
          branchId: branch._id,
        });
        report.created.departments += 1;
      }
      deptByCode[def.code] = dept;
    }

    const ipdDept = deptByCode["DEPT-IPD"];
    let ward = await Ward.findOne({ facilityId: facility._id, code: "WARD-3A" });
    if (!ward && ipdDept) {
      ward = await Ward.create({
        organizationId: org._id,
        hospitalId: hospital._id,
        facilityId: facility._id,
        branchId: branch._id,
        departmentId: ipdDept._id,
        name: "General Medical Ward 3A",
        code: "WARD-3A",
        wardType: "general",
        floorNumber: 3,
        nurseStationCode: "NS-3A",
      });
      report.created.wards += 1;
    }

    if (ward && ipdDept) {
      let room = await Room.findOne({ facilityId: facility._id, roomNumber: "301" });
      if (!room) {
        room = await Room.create({
          organizationId: org._id,
          hospitalId: hospital._id,
          facilityId: facility._id,
          branchId: branch._id,
          departmentId: ipdDept._id,
          wardId: ward._id,
          roomNumber: "301",
          name: "Room 301 — Recovery Suite",
          roomType: "inpatient_ward",
          floorNumber: 3,
          capacity: 2,
          dailyRateInr: 3500,
          spatialPosition: { x: -10, y: 0, z: 4, width: 7, depth: 6, rotationDeg: 0 },
        });
        report.created.rooms += 1;
      }
      for (const bedNum of ["301-A", "301-B"]) {
        const existingBed = await Bed.findOne({ facilityId: facility._id, bedNumber: bedNum });
        if (!existingBed) {
          await Bed.create({
            organizationId: org._id,
            hospitalId: hospital._id,
            facilityId: facility._id,
            departmentId: ipdDept._id,
            wardId: ward._id,
            roomId: room._id,
            bedNumber: bedNum,
            bedType: "electric_fowler",
            occupancyStatus: "available",
          });
          report.created.beds += 1;
        }
      }
    }
  }

  const backfillModels = [
    ["User", User],
    ["Doctor", Doctor],
    ["Appointment", Appointment],
    ["MedicalReport", MedicalReport],
    ["Prescription", Prescription],
    ["Invoice", Invoice],
    ["Payment", Payment],
    ["Service", Service],
    ["AdminActivityLog", AdminActivityLog],
  ];

  const unscopedFilter = {
    $or: [{ hospitalId: null }, { hospitalId: { $exists: false } }],
  };

  for (const [label, Model] of backfillModels) {
    if (dryRun || !org || !hospital || !facility) {
      report.backfillCounts[label] = await Model.countDocuments(unscopedFilter);
    } else {
      const res = await Model.updateMany(unscopedFilter, {
        $set: {
          organizationId: org._id,
          hospitalId: hospital._id,
          facilityId: facility._id,
        },
      });
      report.backfillCounts[label] = res.modifiedCount;
    }
  }

  return report;
}

if (process.argv[1]?.endsWith("014_multi_hospital_backfill.js")) {
  const isApply = process.argv.includes("--apply");
  connectDB()
    .then(() => runMigration({ dryRun: !isApply }))
    .then(async (result) => {
      console.log(JSON.stringify(result, null, 2));
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("014 migration failed:", err);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}
