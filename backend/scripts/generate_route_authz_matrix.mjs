import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.NODE_ENV ||= "test";
process.env.MONGO_URI ||= "mongodb://127.0.0.1:27017/hms_test";
process.env.JWT_SECRET ||= "route_matrix_generation_secret_not_real_123";

const { collectRegisteredApiRoutes } = await import("../utils/routeIntrospection.js");

const routes = collectRegisteredApiRoutes();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, "../../docs/security/ROUTE_AUTHZ_MATRIX.md");

const rows = routes.map((r) => {
  const roleStr = r.roles.length ? r.roles.join(", ") : r.authN === "public" || r.authN === "none" ? "public" : "any authenticated";
  const permStr = [
    r.permissionKey ? `perm:${r.permissionKey}` : null,
    r.requiresApprovedDoctor ? "approvedDoctor" : null,
  ]
    .filter(Boolean)
    .join(" + ") || "—";
  return `| \`${r.method}\` | \`${r.fullPath}\` | ${r.tag} | ${r.authN} | ${roleStr} | ${permStr} |`;
});

const protectedCount = routes.filter((r) => r.authN === "required").length;
const publicCount = routes.filter((r) => r.authN !== "required").length;

const md = [
  "# MediCore HMS — Route Authorization & AuthZ Matrix",
  "",
  `Auto-generated from live Express router introspection (` +
    `\`backend/routes/mountRegistry.js\` + \`backend/utils/routeIntrospection.js\`).`,
  "",
  `- **Total Registered API Endpoints:** ${routes.length}`,
  `- **Mandatory AuthN (\`protect\`):** ${protectedCount}`,
  `- **Public / Optional AuthN / Webhook Endpoints:** ${publicCount}`,
  "",
  "| Method | Endpoint (`/api` & `/api/v1`) | Domain | AuthN | Allowed Roles | Extra Guards |",
  "| :--- | :--- | :--- | :--- | :--- | :--- |",
  ...rows,
  "",
].join("\n");

fs.writeFileSync(outPath, md, "utf8");
console.log(JSON.stringify({ totalRoutes: routes.length, protectedCount, publicCount, outPath }));
