import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    frequency: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true, default: "" },
  },
  { _id: true },
);

const prescriptionSchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", required: true, index: true },
    diagnosis: { type: String, required: true, trim: true, maxlength: 1000 },
    medicines: {
      type: [medicineSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "At least one medicine is required",
      },
    },
    notes: { type: String, trim: true, default: "", maxlength: 2000 },
    followUpDate: Date,
    // Phase DOC-07 final pass — additive. Set once the doctor actually
    // schedules a real Appointment for this prescription's follow-up (via
    // Follow-up → Real Scheduling). Optional/undefined on every existing
    // document and every existing consumer of this model is unaffected.
    followUpScheduledAppointmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment" },
    // Phase P10 (Follow-up/Continuity) — additive. Set when the Appointment
    // this pointed to gets cancelled (see appointmentCancellationService.js),
    // so the continuity loop doesn't silently break: the doctor sees "this
    // was scheduled and then cancelled" rather than the recommendation just
    // vanishing. Cleared automatically the next time a follow-up is
    // successfully (re)scheduled for this prescription. Optional/undefined
    // on every existing document; no consumer that doesn't read it is
    // affected.
    followUpCancelledAt: { type: Date },
    pdfStorageKey: String, // N-007: storageService key; pdfPath is legacy
    pdfPath: String,
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", default: null },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", default: null },
    status: { type: String, enum: ["active", "void"], default: "active", index: true },
  },
  { timestamps: true },
);

prescriptionSchema.index({ patientId: 1, createdAt: -1 });
// D-02: at most ONE active prescription per appointment. createPrescription's findOne-then-create check is a
// race on a double-submit; this partial unique index makes the database the authority (E11000 -> 409 via the
// error middleware). "void" rows are excluded so a voided prescription never blocks a re-issue.
// autoIndex is OFF in production: build it with `npm run migrate:prescription-uniqueness` (migration 013).
prescriptionSchema.index(
  { appointmentId: 1 },
  { unique: true, name: "uniq_prescription_active_appointment", partialFilterExpression: { status: "active" } },
);
prescriptionSchema.index({ diagnosis: "text", notes: "text" });

const Prescription = mongoose.model("Prescription", prescriptionSchema);

export default Prescription;
