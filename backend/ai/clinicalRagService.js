import CMSPage from "../models/CMSPage.js";
import Service from "../models/Service.js";
import LabTestCatalog from "../models/LabTestCatalog.js";
import Department from "../models/Department.js";
import { containsRegex } from "../utils/regexSafe.js";
import { applyTenantFilter } from "../middleware/tenantMiddleware.js";

// Grounded retrieval-augmented context builder (strictly limited to public/published
// educational knowledge, test catalog, and tenant-scoped department directory — zero PHI).
export async function retrieveGroundedHospitalContext({ query = "", tenantContext = {}, limit = 6 } = {}) {
  const safeTerm = String(query || "").trim().slice(0, 120);
  if (!safeTerm) {
    return { query: "", citations: [], contextText: "" };
  }

  const rx = containsRegex(safeTerm);
  const deptFilter = applyTenantFilter({ isActive: true, $or: [{ name: rx }, { departmentType: rx }] }, tenantContext, { strict: false });

  const [articles, services, labTests, departments] = await Promise.all([
    CMSPage.find({
      status: "published",
      $or: [{ title: rx }, { summary: rx }, { tags: rx }],
    })
      .select("title slug category summary")
      .limit(limit)
      .lean(),
    Service.find({
      status: "published",
      visibility: "public",
      $or: [{ title: rx }, { category: rx }, { shortDescription: rx }],
    })
      .select("title slug category price shortDescription")
      .limit(limit)
      .lean(),
    LabTestCatalog.find({
      isActive: true,
      $or: [{ name: rx }, { code: rx }, { category: rx }],
    })
      .select("code name category sampleType turnaroundMinutes")
      .limit(limit)
      .lean(),
    Department.find(deptFilter)
      .select("name code departmentType floorNumber wing")
      .limit(limit)
      .lean(),
  ]);

  const citations = [
    ...articles.map((a) => ({ kind: "article", id: String(a._id), title: a.title, ref: `/articles/${a.slug}`, snippet: a.summary || "" })),
    ...services.map((s) => ({ kind: "service", id: String(s._id), title: s.title, ref: `/services/${s.slug}`, snippet: s.shortDescription || "" })),
    ...labTests.map((l) => ({ kind: "lab_test", id: String(l._id), title: `${l.code} — ${l.name}`, ref: "/ops/laboratory", snippet: `Sample: ${l.sampleType} · TAT: ${l.turnaroundMinutes}m` })),
    ...departments.map((d) => ({ kind: "department", id: String(d._id), title: `${d.name} (Floor ${d.floorNumber})`, ref: "/explore", snippet: `${d.wing} (${d.code})` })),
  ].slice(0, limit * 2);

  return {
    query: safeTerm,
    citations,
    groundedCount: citations.length,
  };
}
