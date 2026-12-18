// Structural & terminology conformance validator for HL7 FHIR R4 resources (Phase 06).

const SUPPORTED_RESOURCES = new Set(["Patient", "Appointment", "Encounter", "Observation", "DiagnosticReport", "Bundle"]);
const REF_PATTERN = /^(Patient|Practitioner|Appointment|Encounter|Observation|DiagnosticReport)\/[A-Za-z0-9._-]+$/;

function isValidReference(ref) {
  return typeof ref === "string" && REF_PATTERN.test(ref);
}

export function validateFhirR4Resource(resource) {
  const errors = [];
  const warnings = [];

  if (!resource || typeof resource !== "object") {
    return { valid: false, errors: ["Resource must be a JSON object"], warnings };
  }
  if (!SUPPORTED_RESOURCES.has(resource.resourceType)) {
    errors.push(`Unsupported or missing resourceType: ${resource.resourceType}`);
    return { valid: false, errors, warnings };
  }
  if (!resource.id || typeof resource.id !== "string") {
    errors.push(`${resource.resourceType}.id is required`);
  }

  switch (resource.resourceType) {
    case "Patient": {
      if (!Array.isArray(resource.name) || resource.name.length === 0) {
        errors.push("Patient.name requires at least one HumanName entry");
      }
      if (resource.gender && !["male", "female", "other", "unknown"].includes(resource.gender)) {
        errors.push(`Invalid Patient.gender: ${resource.gender}`);
      }
      break;
    }
    case "Appointment": {
      if (!resource.status) errors.push("Appointment.status is required");
      if (!Array.isArray(resource.participant) || resource.participant.length === 0) {
        errors.push("Appointment.participant requires at least one participant");
      }
      break;
    }
    case "Encounter": {
      if (!resource.status) errors.push("Encounter.status is required");
      if (!resource.class?.code || !resource.class?.system) {
        errors.push("Encounter.class.code and Encounter.class.system are required");
      }
      if (resource.subject?.reference && !isValidReference(resource.subject.reference)) {
        errors.push(`Invalid Encounter.subject.reference: ${resource.subject.reference}`);
      }
      break;
    }
    case "Observation": {
      if (!resource.status) errors.push("Observation.status is required");
      if (!Array.isArray(resource.code?.coding) || resource.code.coding.length === 0) {
        errors.push("Observation.code.coding requires at least one LOINC/SNOMED coding");
      }
      if (!isValidReference(resource.subject?.reference)) {
        errors.push("Observation.subject.reference must be a valid Patient/id reference");
      }
      break;
    }
    case "DiagnosticReport": {
      if (!resource.status) errors.push("DiagnosticReport.status is required");
      if (!resource.code?.text && !Array.isArray(resource.code?.coding)) {
        errors.push("DiagnosticReport.code is required");
      }
      if (!isValidReference(resource.subject?.reference)) {
        errors.push("DiagnosticReport.subject.reference must be a valid Patient/id reference");
      }
      break;
    }
    case "Bundle": {
      if (!["collection", "document", "searchset", "transaction", "message"].includes(resource.type)) {
        errors.push(`Invalid Bundle.type: ${resource.type}`);
      }
      if (!Array.isArray(resource.entry)) {
        errors.push("Bundle.entry must be an array");
      } else {
        resource.entry.forEach((entry, idx) => {
          const inner = validateFhirR4Resource(entry?.resource);
          inner.errors.forEach((err) => errors.push(`Bundle.entry[${idx}]: ${err}`));
        });
      }
      break;
    }
    default:
      break;
  }

  return { valid: errors.length === 0, errors, warnings };
}
