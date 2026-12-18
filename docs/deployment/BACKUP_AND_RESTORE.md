# Backup & Restore Architecture

## 1. Overview

MediCore HMS persists two primary stateful stores:
1. **MongoDB (`MONGO_URI`)** — all clinical, operational, financial ledger, and session records.
2. **Object / Persistent File Storage (`STORAGE_DRIVER=s3|local`)** — patient medical reports, insurance documents, doctor verification documents, generated PDFs, and chat attachments.

## 2. Automated Backup Procedure

### Application-Level Snapshot (`backend/scripts/backup.mjs`)
Run on a scheduled host/cron (daily recommended):
```bash
node backend/scripts/backup.mjs --out-dir /var/backups/medicore
```
- Exports each collection into a timestamped folder (`backup-<ISO>/`).
- Generates `manifest.json` with exact document counts and **SHA-256 checksums** for every collection file.
- For production-scale MongoDB clusters, pair this with managed MongoDB Atlas continuous backups or `mongodump --oplog --gzip`.
- For `STORAGE_DRIVER=s3`, enable bucket versioning and cross-region replication. For `STORAGE_DRIVER=local`, snapshot the `STORAGE_LOCAL_ROOT` volume concurrently.

## 3. Verified Restore Procedure (`backend/scripts/restore.mjs`)

1. **Dry-run checksum verification (mandatory first step — makes zero DB writes):**
   ```bash
   node backend/scripts/restore.mjs --from /var/backups/medicore/backup-2026-12-11T00-00-00-000Z --dry-run
   ```
2. **Apply idempotent upsert restore (to target database):**
   ```bash
   node backend/scripts/restore.mjs --from /var/backups/medicore/backup-2026-12-11T00-00-00-000Z --apply
   ```
3. **Post-restore verification:**
   - Run `npm --prefix backend run verify:indexes` (ensures production unique/partial indexes are intact).
   - Verify `/api/health/ready` returns `200 OK`.
