import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: true,
      index: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      index: true,
    },
    billingType: {
      type: String,
      enum: ["consultation"],
      default: "consultation",
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },
    hospital: {
      name: String,
      gstin: String,
      address: String,
      email: String,
      phone: String,
    },
    patient: {
      name: String,
      email: String,
    },
    doctor: {
      name: String,
      email: String,
      specialization: String,
    },
    lineItems: [
      {
        description: String,
        quantity: Number,
        unitAmount: Number,
        total: Number,
      },
    ],
    subtotal: {
      type: Number,
      required: true,
    },
    taxAmount: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "INR",
    },
    // N-007: opaque storageService key (category "invoices"). pdfPath is the
    // LEGACY raw filesystem path kept only so old rows still download.
    pdfStorageKey: String,
    pdfPath: String,
    downloadUrl: String,
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", default: null },
    facilityId: { type: mongoose.Schema.Types.ObjectId, ref: "Facility", default: null },
    status: {
      type: String,
      enum: ["issued", "void"],
      default: "issued",
      index: true,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

invoiceSchema.pre("validate", function enforceInvoiceLinkage() {
  // Mongoose 9: no `next` callback; throw to fail validation.
  if (!this.paymentId || !this.appointmentId) {
    throw new Error("Invoice must reference both a payment and an appointment");
  }
});

// F-008: one invoice per payment, enforced by the database.
invoiceSchema.index(
  { paymentId: 1 },
  { unique: true, name: "uniq_invoice_payment", partialFilterExpression: { paymentId: { $type: "objectId" } } },
);

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;
