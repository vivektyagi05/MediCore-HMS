// Verified MongoDB backup restore utility with checksum verification & --dry-run.
// Usage: node backend/scripts/restore.mjs --from <backup-dir> [--dry-run] [--apply]
import crypto from "crypto";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../config/db.js";

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

async function runRestore() {
  const fromDir = parseArg("--from");
  if (!fromDir) throw new Error("--from <backup-dir> is required");
  const resolvedDir = path.resolve(fromDir);
  const manifestPath = path.join(resolvedDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) throw new Error(`manifest.json not found in ${resolvedDir}`);

  const dryRun = process.argv.includes("--dry-run") || !process.argv.includes("--apply");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const report = { dryRun, database: manifest.database, verified: [], restored: [] };

  // Step 1: Verify SHA-256 checksums for every collection snapshot before touching DB.
  for (const entry of manifest.collections || []) {
    const filePath = path.join(resolvedDir, entry.file);
    if (!fs.existsSync(filePath)) throw new Error(`Missing backup file: ${entry.file}`);
    const content = fs.readFileSync(filePath, "utf8");
    const actualHash = crypto.createHash("sha256").update(content).digest("hex");
    if (actualHash !== entry.sha256) {
      throw new Error(`Checksum mismatch for ${entry.file}: expected ${entry.sha256}, got ${actualHash}`);
    }
    report.verified.push({ name: entry.name, count: entry.count });
  }

  if (dryRun) {
    console.log(JSON.stringify({ ok: true, mode: "dry-run", ...report }));
    return;
  }

  await connectDB();
  const db = mongoose.connection.db;
  for (const entry of manifest.collections || []) {
    const docs = JSON.parse(fs.readFileSync(path.join(resolvedDir, entry.file), "utf8"));
    if (!docs.length) continue;
    const ops = docs.map((doc) => ({
      replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true },
    }));
    const res = await db.collection(entry.name).bulkWrite(ops, { ordered: false });
    report.restored.push({ name: entry.name, upserted: res.upsertedCount, modified: res.modifiedCount });
  }

  await disconnectDB();
  console.log(JSON.stringify({ ok: true, mode: "applied", ...report }));
}

if (process.argv[1]?.endsWith("restore.mjs")) {
  runRestore().catch((error) => {
    console.error("Restore failed:", error?.message || error);
    process.exit(1);
  });
}

export { runRestore };
