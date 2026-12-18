/**
 * Idempotent additive backfill for existing User records before Google Sign-In.
 * Ensures every pre-existing local account carries `authProvider: "local"`.
 * Usage:
 *   node migrations/scripts/backfillAuthProvider.js --dry-run
 *   node migrations/scripts/backfillAuthProvider.js
 */
import mongoose from "mongoose";
import "../../config/env.js";
import { env } from "../../config/env.js";
import User from "../../models/User.js";

const isDryRun = process.argv.includes("--dry-run");

async function main() {
  await mongoose.connect(env.mongoUri);
  const filter = { $or: [{ authProvider: { $exists: false } }, { authProvider: null }] };
  const pendingCount = await User.countDocuments(filter);

  if (isDryRun) {
    console.log(JSON.stringify({ dryRun: true, pendingCount }));
    await mongoose.disconnect();
    return;
  }

  const result = await User.updateMany(filter, { $set: { authProvider: "local" } });
  console.log(JSON.stringify({
    dryRun: false,
    matchedCount: result.matchedCount,
    modifiedCount: result.modifiedCount,
  }));
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
