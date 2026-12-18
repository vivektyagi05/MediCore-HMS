// Phase 02 — Security, Privacy & Clinical Safety unit/contract tests.
import assert from "node:assert/strict";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.MONGO_URI ||= "mongodb://127.0.0.1:27017/hms_test";
process.env.JWT_SECRET ||= "phase02_security_test_secret_not_real_123456";

const { minimizeForExternalAI, scrubFreeTextPHI } = await import("../ai/providers/phiMinimizer.js");
const { signFileDownloadToken, verifyFileDownloadToken } = await import("../services/signedFileAccessService.js");
const { generateToken, generateRefreshToken, hashRefreshToken } = await import("../utils/generateToken.js");
const { applyTenantFilter } = await import("../middleware/tenantMiddleware.js");
const { default: MedicalReport } = await import("../models/MedicalReport.js");
const { default: Insurance } = await import("../models/Insurance.js");

// 1. Free-text PHI scrubbing
{
  const raw = "Call patient at +91 98765-43210 or john.doe@example.com. Aadhaar 1234 5678 9012, PAN ABCDE1234F, MRN:UHID-99881, IP 192.168.1.5.";
  const { text, redactions } = scrubFreeTextPHI(raw);
  assert.ok(!text.includes("98765"), "phone number must be scrubbed");
  assert.ok(!text.includes("john.doe@example.com"), "email must be scrubbed");
  assert.ok(!text.includes("1234 5678 9012"), "Aadhaar must be scrubbed");
  assert.ok(!text.includes("ABCDE1234F"), "PAN must be scrubbed");
  assert.ok(!text.includes("UHID-99881"), "MRN/UHID must be scrubbed");
  assert.ok(!text.includes("192.168.1.5"), "IPv4 must be scrubbed");
  assert.ok(redactions >= 6);

  const { sanitized, redactedStrings } = minimizeForExternalAI({
    patientName: "Asha",
    notes: "Follow up via asha@mail.test or 9876543210",
  });
  assert.equal(sanitized.patientName, "[NAME_1]");
  assert.ok(!sanitized.notes.includes("asha@mail.test"));
  assert.ok(redactedStrings >= 2);
  console.log("PASS: free-text PHI scrubber redacts embedded PII/PHI");
}

// 2. Signed file download tokens (tamper resistance + expiry)
{
  const token = signFileDownloadToken({
    storageKey: "patient-reports/abc.pdf",
    fileName: "lab-report.pdf",
    mimeType: "application/pdf",
    actorId: "507f1f77bcf86cd799439011",
    ttlSeconds: 60,
  });
  const verified = verifyFileDownloadToken(token);
  assert.equal(verified.k, "patient-reports/abc.pdf");
  assert.equal(verified.uid, "507f1f77bcf86cd799439011");

  // Tampered signature must fail closed
  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.throws(() => verifyFileDownloadToken(tampered), /Invalid or tampered/);
  console.log("PASS: signed file download tokens verify and fail closed on tampering");
}

// 3. Refresh token hashing & access token sid embedding
{
  const { rawToken, tokenHash } = generateRefreshToken();
  assert.ok(rawToken.length >= 40);
  assert.equal(hashRefreshToken(rawToken), tokenHash);
  const jwtStr = generateToken({ _id: new mongoose.Types.ObjectId(), role: "patient", securityVersion: 1 }, { sessionId: "sess-1" });
  const payload = JSON.parse(Buffer.from(jwtStr.split(".")[1], "base64url").toString("utf8"));
  assert.equal(payload.sid, "sess-1");
  assert.ok(payload.jti);
  console.log("PASS: refresh token crypto and session-bound JWT generation work");
}

// 4. Model JSON transforms strip storageKey and filePath
{
  const report = new MedicalReport({
    userId: new mongoose.Types.ObjectId(),
    title: "CBC",
    category: "Lab",
    reportDate: new Date(),
    fileName: "cbc.pdf",
    storageKey: "patient-reports/secret.pdf",
    filePath: "/var/data/secret.pdf",
    mimeType: "application/pdf",
    size: 1024,
  }).toJSON();
  assert.equal(report.storageKey, undefined);
  assert.equal(report.filePath, undefined);

  const ins = new Insurance({
    userId: new mongoose.Types.ObjectId(),
    provider: "Star",
    policyNumber: "POL1",
    policyHolder: "Asha",
    validTill: new Date(),
    document: { fileName: "pol.pdf", storageKey: "insurance-documents/x.pdf", filePath: "/tmp/x.pdf" },
  }).toJSON();
  assert.equal(ins.document.storageKey, undefined);
  assert.equal(ins.document.filePath, undefined);
  console.log("PASS: MedicalReport and Insurance toJSON strip internal storage keys and paths");
}

// 5. Tenant filter helper
{
  const strict = applyTenantFilter({ status: "active" }, { hospitalId: "h1", facilityId: "f1" }, { strict: true });
  assert.deepEqual(strict, { status: "active", $or: [{ hospitalId: "h1" }], facilityId: "f1" });
  console.log("PASS: tenant filter helper applies strict hospital/facility scoping");
}

console.log("ALL PHASE 02 SECURITY CONTROL TESTS PASSED");
