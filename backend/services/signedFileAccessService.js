import crypto from "crypto";
import fs from "fs";
import path from "path";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { storageService, StorageNotFoundError } from "../storage/storageService.js";

const DEFAULT_TTL_SECONDS = 120;
const MAX_TTL_SECONDS = 900;

const sanitizeHeaderFilename = (fileName, fallback = "document") =>
  String(fileName || fallback).replace(/[^\w.\- ]/g, "_");

const findLegacyFile = (legacyPath, category) => {
  if (!legacyPath) return null;
  if (fs.existsSync(legacyPath)) return legacyPath;
  if (!category) return null;
  const candidate = path.join(env.storage.localRoot, category, path.basename(legacyPath));
  return fs.existsSync(candidate) ? candidate : null;
};

/**
 * Create a short-lived HMAC-SHA256 signed download token bound to an exact
 * storage object and authorized actor. Never exposes raw filesystem paths
 * or internal storage keys in URLs.
 */
export function signFileDownloadToken({
  storageKey = "",
  legacyPath = "",
  legacyCategory = "",
  fileName = "document",
  mimeType = "application/octet-stream",
  actorId,
  inline = false,
  ttlSeconds = DEFAULT_TTL_SECONDS,
}) {
  const clampedTtl = Math.min(Math.max(Number(ttlSeconds) || DEFAULT_TTL_SECONDS, 15), MAX_TTL_SECONDS);
  const payload = {
    k: storageKey || "",
    lp: legacyPath || "",
    lc: legacyCategory || "",
    fn: sanitizeHeaderFilename(fileName),
    mt: String(mimeType || "application/octet-stream"),
    uid: actorId ? String(actorId) : "",
    in: Boolean(inline),
    exp: Math.floor(Date.now() / 1000) + clampedTtl,
    nonce: crypto.randomBytes(8).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", env.fileSigningSecret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyFileDownloadToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    throw new AppError("Invalid file download token", 401);
  }
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) throw new AppError("Invalid file download token", 401);

  const expected = crypto
    .createHmac("sha256", env.fileSigningSecret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new AppError("Invalid or tampered file download token", 403);
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    throw new AppError("Malformed file download token", 400);
  }

  if (!payload?.exp || Math.floor(Date.now() / 1000) > payload.exp) {
    throw new AppError("File download link has expired", 410);
  }
  return payload;
}

/**
 * Stream any stored asset (MedicalReport, Insurance document, Doctor document,
 * Invoice/Prescription PDF) from storageService (local or S3) with strict
 * security headers and legacy disk fallback.
 */
export async function streamStoredAsset(
  res,
  {
    storageKey,
    legacyPath,
    legacyCategory,
    fileName = "document",
    mimeType = "application/octet-stream",
    inline = false,
    notFoundMessage = "File not found",
  },
) {
  const safeName = sanitizeHeaderFilename(fileName);
  const disposition = inline ? "inline" : "attachment";
  const setHdr = (key, value) => {
    if (typeof res?.setHeader === "function") res.setHeader(key, value);
    else if (typeof res?.set === "function") res.set(key, value);
  };
  setHdr("X-Content-Type-Options", "nosniff");
  setHdr("Cache-Control", "private, no-store, max-age=0");

  if (storageKey) {
    try {
      const buffer = await storageService.read(storageKey);
      setHdr("Content-Type", mimeType || "application/octet-stream");
      setHdr("Content-Disposition", `${disposition}; filename="${safeName}"`);
      setHdr("Content-Length", buffer.length);
      if (typeof res?.status === "function") res.status(200).end(buffer);
      else res?.end?.(buffer);
      return;
    } catch (error) {
      if (!(error instanceof StorageNotFoundError)) throw error;
    }
  }

  const legacy = findLegacyFile(legacyPath, legacyCategory);
  if (!legacy) throw new AppError(notFoundMessage, 404);
  setHdr("Content-Type", mimeType || "application/octet-stream");
  setHdr("Content-Disposition", `${disposition}; filename="${safeName}"`);
  if (typeof res?.sendFile === "function") {
    res.sendFile(path.resolve(legacy));
  } else if (typeof res?.download === "function") {
    res.download(path.resolve(legacy), safeName);
  }
}
