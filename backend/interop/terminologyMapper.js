// Published LOINC & HL7 ActCode / Interpretation terminology mappings (Phase 06).

export const CODE_SYSTEMS = Object.freeze({
  LOINC: "http://loinc.org",
  SNOMED: "http://snomed.info/sct",
  ICD10: "http://hl7.org/fhir/sid/icd-10",
  HL7_ACT_CODE: "http://terminology.hl7.org/CodeSystem/v3-ActCode",
  HL7_OBS_CATEGORY: "http://terminology.hl7.org/CodeSystem/observation-category",
  HL7_OBS_INTERPRETATION: "http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation",
  HL7_DIAG_SERVICE: "http://terminology.hl7.org/CodeSystem/v2-0074",
});

export const VITAL_LOINC_MAP = Object.freeze({
  bpSystolic: { code: "8480-6", display: "Systolic blood pressure", unit: "mmHg", ucumCode: "mm[Hg]" },
  bpDiastolic: { code: "8462-4", display: "Diastolic blood pressure", unit: "mmHg", ucumCode: "mm[Hg]" },
  heartRateBpm: { code: "8867-4", display: "Heart rate", unit: "beats/min", ucumCode: "/min" },
  respiratoryRate: { code: "9279-1", display: "Respiratory rate", unit: "breaths/min", ucumCode: "/min" },
  temperatureC: { code: "8310-5", display: "Body temperature", unit: "C", ucumCode: "Cel" },
  spo2Percent: { code: "2708-6", display: "Oxygen saturation in Arterial blood", unit: "%", ucumCode: "%" },
  bloodGlucoseMgDl: { code: "2339-0", display: "Glucose [Mass/volume] in Blood", unit: "mg/dL", ucumCode: "mg/dL" },
});

export const LAB_PARAMETER_LOINC_MAP = Object.freeze({
  hemoglobin: { code: "718-7", display: "Hemoglobin [Mass/volume] in Blood" },
  wbc: { code: "6690-2", display: "Leukocytes [#/volume] in Blood" },
  platelets: { code: "777-3", display: "Platelets [#/volume] in Blood" },
  hba1c: { code: "4548-4", display: "Hemoglobin A1c/Hemoglobin.total in Blood" },
  creatinine: { code: "2160-0", display: "Creatinine [Mass/volume] in Serum or Plasma" },
  tsh: { code: "3016-3", display: "Thyrotropin [Units/volume] in Serum or Plasma" },
});

export const ENCOUNTER_CLASS_MAP = Object.freeze({
  in_person: { code: "AMB", display: "ambulatory", system: CODE_SYSTEMS.HL7_ACT_CODE },
  video: { code: "VR", display: "virtual", system: CODE_SYSTEMS.HL7_ACT_CODE },
  emergency: { code: "EMER", display: "emergency", system: CODE_SYSTEMS.HL7_ACT_CODE },
  inpatient: { code: "IMP", display: "inpatient encounter", system: CODE_SYSTEMS.HL7_ACT_CODE },
});

export const INTERPRETATION_MAP = Object.freeze({
  normal: { code: "N", display: "Normal" },
  low: { code: "L", display: "Low" },
  high: { code: "H", display: "High" },
  critical: { code: "AA", display: "Critical abnormal" },
});

export function lookupLabLoinc(parameterName, explicitCode = "") {
  if (explicitCode) {
    return { system: CODE_SYSTEMS.LOINC, code: String(explicitCode), display: parameterName };
  }
  const normalized = String(parameterName || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const [key, entry] of Object.entries(LAB_PARAMETER_LOINC_MAP)) {
    if (normalized.includes(key)) {
      return { system: CODE_SYSTEMS.LOINC, code: entry.code, display: entry.display };
    }
  }
  return { system: CODE_SYSTEMS.LOINC, code: "26436-6", display: parameterName || "Laboratory studies" };
}
