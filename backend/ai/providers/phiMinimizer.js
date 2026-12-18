// ─────────────────────────────────────────────────────────────────────────
// PHI/PII minimisation & free-text redaction for EXTERNAL generative-AI calls.
//
// Controls implemented here:
//  1. Known sensitive keys (email, phone, address, DOB, Aadhaar, PAN, passport,
//     insurance/policy/licence numbers, file paths, *Id keys) are REMOVED.
//  2. Person names under NAME_KEY fields are replaced with reversible tokens
//     ([NAME_1], [NAME_2], ...) and swapped back locally after generation.
//  3. Free-text strings (notes, symptoms, questions) are scrubbed by
//     scrubFreeTextPHI() for embedded emails, phone numbers, Aadhaar-like
//     12-digit IDs, Indian PAN numbers, IPv4 addresses, and labeled MRN/DOB/SSN
//     patterns before leaving the server.
// ─────────────────────────────────────────────────────────────────────────

const NAME_KEY = /^(name|fullName|patientName|doctorName|memberName|userName|contactName|reviewerName|authorName)$/i;

const DROP_KEY = new RegExp(
  [
    "e-?mail",
    "phone",
    "mobile",
    "whatsapp",
    "address",
    "street",
    "pincode",
    "postal",
    "zip",
    "^dob$",
    "dateOfBirth",
    "aadhaar",
    "aadhar",
    "passport",
    "^pan(Number|Card)?$",
    "insurance(Number|Id)",
    "policy(Number|No)",
    "memberId",
    "licen[cs]e(Number|No)",
    "registrationNumber",
    "filePath",
    "fileUrl",
    "storageKey",
    "pdfPath",
    "pdfStorageKey",
    "password",
    "token",
    "secret",
    "signature",
  ].join("|"),
  "i",
);

// Identifier keys are matched case-SENSITIVELY on the camelCase suffix so that
// "patientId"/"_id" are dropped but ordinary words ending in "id" ("paid",
// "valid") are not.
const ID_KEY = /^(_id|id)$|[a-z0-9]Id$|_id$/;

const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date);

const FREE_TEXT_RULES = [
  { pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: "[REDACTED_EMAIL]" },
  { pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: "[REDACTED_AADHAAR]" },
  { pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/g, replacement: "[REDACTED_PAN]" },
  { pattern: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: "[REDACTED_SSN]" },
  { pattern: /\b(?:MRN|UHID|ABHA|DOB)\s*[:#-]?\s*[A-Z0-9/-]{4,24}\b/gi, replacement: "[REDACTED_IDENTIFIER]" },
  { pattern: /(?:(?:\+|00)\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b|(?:(?:\+|00)\d{1,3}[\s.-]?)?\d{5}[\s.-]?\d{5}\b/g, replacement: "[REDACTED_PHONE]" },
  { pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, replacement: "[REDACTED_IP]" },
];

/**
 * Redact direct PII/PHI identifiers embedded inside free-text clinical notes,
 * symptom descriptions, or copilot questions.
 * @param {string} text
 * @returns {{ text: string, redactions: number }}
 */
export function scrubFreeTextPHI(text) {
  if (typeof text !== "string" || !text) return { text, redactions: 0 };
  let out = text;
  let redactions = 0;
  for (const rule of FREE_TEXT_RULES) {
    out = out.replace(rule.pattern, () => {
      redactions += 1;
      return rule.replacement;
    });
  }
  return { text: out, redactions };
}

/**
 * @param {unknown} context structured, already-authorised platform data
 * @param {{ scrubFreeText?: boolean }} [options]
 * @returns {{ sanitized: unknown, tokens: Map<string,string>, removedKeys: number, redactedStrings: number }}
 */
export function minimizeForExternalAI(context, { scrubFreeText = true } = {}) {
  const tokens = new Map(); // token -> original value
  const seen = new Map(); // original value -> token (stable per run)
  let removedKeys = 0;
  let redactedStrings = 0;

  const tokenFor = (original) => {
    const trimmed = String(original).trim();
    if (!trimmed) return trimmed;
    if (seen.has(trimmed)) return seen.get(trimmed);
    const token = `[NAME_${seen.size + 1}]`;
    seen.set(trimmed, token);
    tokens.set(token, trimmed);
    return token;
  };

  const walk = (value) => {
    if (typeof value === "string") {
      if (!scrubFreeText) return value;
      const scrubbed = scrubFreeTextPHI(value);
      redactedStrings += scrubbed.redactions;
      return scrubbed.text;
    }
    if (Array.isArray(value)) return value.map(walk);
    if (value instanceof Date) return value.toISOString();
    if (isPlainObject(value)) {
      const out = {};
      for (const [key, nested] of Object.entries(value)) {
        if (NAME_KEY.test(key) && typeof nested === "string") {
          out[key] = tokenFor(nested);
        } else if (DROP_KEY.test(key) || ID_KEY.test(key)) {
          removedKeys += 1;
        } else {
          out[key] = walk(nested);
        }
      }
      return out;
    }
    return value;
  };

  return { sanitized: walk(context), tokens, removedKeys, redactedStrings };
}

/** Swap name tokens in a model response back to the real values (locally). */
export function restoreTokens(value, tokens) {
  if (!tokens || tokens.size === 0) return value;
  const restoreString = (text) => {
    let result = text;
    for (const [token, original] of tokens) result = result.split(token).join(original);
    return result;
  };
  const walk = (node) => {
    if (typeof node === "string") return restoreString(node);
    if (Array.isArray(node)) return node.map(walk);
    if (isPlainObject(node)) return Object.fromEntries(Object.entries(node).map(([key, nested]) => [key, walk(nested)]));
    return node;
  };
  return walk(value);
}
