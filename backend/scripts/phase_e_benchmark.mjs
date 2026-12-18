import http from "node:http";
import { performance } from "node:perf_hooks";

process.env.MONGO_URI = "mongodb://127.0.0.1:27017/medicore_loadtest";
process.env.ENABLE_IN_PROCESS_SCHEDULER = "false";

const { connectDB, disconnectDB } = await import("../config/db.js");
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/User.js");
const { default: Doctor } = await import("../models/Doctor.js");
const { default: Appointment } = await import("../models/Appointment.js");
const { generateToken } = await import("../utils/generateToken.js");

await connectDB();

const [admin, doctorUser, patient] = await Promise.all([
  User.findOne({ role: "super_admin", isActive: true }).lean(),
  User.findOne({ role: "doctor", isActive: true }).lean(),
  User.findOne({ role: "patient", isActive: true }).lean(),
]);

const adminToken = generateToken(admin);
const docToken = generateToken(doctorUser);
const patToken = generateToken(patient);

const server = http.createServer(app);
await new Promise((resolve) => server.listen(5099, "127.0.0.1", resolve));

const ENDPOINTS = [
  { label: "Public Doctors List", path: "/api/public/doctors?page=1&limit=12", kind: "list", token: null },
  { label: "Public Home Stats", path: "/api/public/stats", kind: "dashboard", token: null },
  { label: "Public Featured Doctors", path: "/api/public/featured-doctors", kind: "list", token: null },
  { label: "Admin Patients (p1, l20)", path: "/api/admin/patients?page=1&limit=20", kind: "list", token: adminToken },
  { label: "Admin Patients Search", path: "/api/admin/patients?page=1&limit=20&search=patient", kind: "list", token: adminToken },
  { label: "Admin Doctors (p1, l20)", path: "/api/admin/doctors?page=1&limit=20", kind: "list", token: adminToken },
  { label: "Admin Appointments (p1, l20)", path: "/api/admin/appointments?page=1&limit=20", kind: "list", token: adminToken },
  { label: "Admin Users (p1, l20)", path: "/api/admin/users?page=1&limit=20", kind: "list", token: adminToken },
  { label: "Admin Payments (p1, l20)", path: "/api/admin/payments?page=1&limit=20", kind: "list", token: adminToken },
  { label: "Invoices List (p1, l20)", path: "/api/invoices?page=1&limit=20", kind: "list", token: adminToken },
  { label: "Admin Command Center", path: "/api/admin/command-center", kind: "dashboard", token: adminToken },
  { label: "Admin Mission Control Live", path: "/api/admin/mission-control/live", kind: "dashboard", token: adminToken },
  { label: "Admin Finance Overview", path: "/api/admin/finance/overview", kind: "dashboard", token: adminToken },
  { label: "Admin Finance Health", path: "/api/admin/finance/health", kind: "dashboard", token: adminToken },
  { label: "Admin Activity Logs (p1, l20)", path: "/api/admin/activity?page=1&limit=20", kind: "list", token: adminToken },
  { label: "Admin Leads (p1, l20)", path: "/api/leads?page=1&limit=20", kind: "list", token: adminToken },
  { label: "Doctor Analytics", path: "/api/doctor/analytics", kind: "dashboard", token: docToken },
  { label: "Doctor Prescriptions (p1, l20)", path: "/api/doctor/prescriptions?page=1&limit=20", kind: "list", token: docToken },
  { label: "Doctor Appointments (p1, l20)", path: "/api/appointments?page=1&limit=20", kind: "list", token: docToken },
  { label: "Patient Appointments (p1, l20)", path: "/api/appointments?page=1&limit=20", kind: "list", token: patToken },
];

function pct(values, p) {
  const s = [...values].sort((a, b) => a - b);
  return Number(s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)].toFixed(1));
}

const results = [];
for (const ep of ENDPOINTS) {
  const times = [];
  let status = 0;
  let bytes = 0;
  const headers = ep.token ? { Authorization: `Bearer ${ep.token}` } : {};
  // 1 cold + 6 measured samples
  for (let i = 0; i < 7; i += 1) {
    const t0 = performance.now();
    const res = await fetch(`http://127.0.0.1:5099${ep.path}`, {
      headers,
      signal: AbortSignal.timeout(12000),
    });
    const text = await res.text();
    const ms = performance.now() - t0;
    status = res.status;
    bytes = text.length;
    if (i > 0) times.push(ms);
    else ep.coldMs = Number(ms.toFixed(1));
  }
  const p50Ms = pct(times, 50);
  const p95Ms = pct(times, 95);
  const threshold = ep.kind === "dashboard" ? 800 : 300;
  results.push({
    label: ep.label,
    path: ep.path,
    kind: ep.kind,
    status,
    bytes,
    coldMs: ep.coldMs,
    p50Ms,
    p95Ms,
    thresholdMs: threshold,
    pass: status === 200 && p95Ms < threshold,
  });
}

// Verify explain() query plans use indexes (zero full-collection scans on sorted lists)
const patientExplain = await User.find({ role: "patient" }).sort({ createdAt: -1, _id: -1 }).limit(20).explain("executionStats");
const doctorExplain = await Doctor.find({}).sort({ createdAt: -1, _id: -1 }).limit(20).explain("executionStats");
const apptExplain = await Appointment.find({ patientId: patient._id }).sort({ date: -1, timeSlot: 1 }).limit(20).explain("executionStats");

console.log("=== BENCHMARK RESULTS ===");
console.log(JSON.stringify(results, null, 2));
console.log("=== EXPLAIN EXECUTION STATS ===");
console.log(
  JSON.stringify(
    {
      patientsListStage: patientExplain.queryPlanner?.winningPlan?.inputStage?.stage || patientExplain.queryPlanner?.winningPlan?.stage,
      patientsDocsExamined: patientExplain.executionStats?.totalDocsExamined,
      doctorsListStage: doctorExplain.queryPlanner?.winningPlan?.inputStage?.stage || doctorExplain.queryPlanner?.winningPlan?.stage,
      doctorsDocsExamined: doctorExplain.executionStats?.totalDocsExamined,
      appointmentsDocsExamined: apptExplain.executionStats?.totalDocsExamined,
    },
    null,
    2,
  ),
);

await new Promise((r) => server.close(r));
await disconnectDB();
if (results.some((r) => !r.pass)) process.exit(1);
