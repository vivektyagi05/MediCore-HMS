// Automated MongoDB + storage manifest backup utility.
// Usage: node backend/scripts/backup.mjs [--out-dir <path>]
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

async function runBackup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outRoot = path.resolve(parseArg("--out-dir") || path.resolve(__dirname, "../backups"));
  const targetDir = path.join(outRoot, `backup-${stamp}`);
  fs.mkdirSync(targetDir, { recursive: true });

  await connectDB();
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  const manifest = {
    createdAt: new Date().toISOString(),
    database: db.databaseName,
    storageDriver: env.storage.driver,
    storageLocalRoot: env.storage.driver === "local" ? env.storage.localRoot : null,
    collections: [],
  };

  for (const col of collections) {
    const docs = await db.collection(col.name).find({}).toArray();
    const json = JSON.stringify(docs);
    const fileName = `${col.name}.json`;
    const filePath = path.join(targetDir, fileName);
    fs.writeFileSync(filePath, json, "utf8");
    const sha256 = crypto.createHash("sha256").update(json).digest("hex");
    manifest.collections.push({ name: col.name, count: docs.length, file: fileName, sha256 });
  }

  fs.writeFileSync(path.join(targetDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  await disconnectDB();
  console.log(JSON.stringify({ ok: true, backupDir: targetDir, collections: manifest.collections.length }));
}

if (process.argv[1]?.endsWith("backup.mjs")) {
  runBackup().catch((error) => {
    console.error("Backup failed:", error?.message || error);
    process.exit(1);
  });
}

export { runBackup };
