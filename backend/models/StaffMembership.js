import mongoose from "mongoose";
import { FACILITY_ROLE_VALUES } from "../constants/facilityRoles.js";

const staffMembershipSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
    },
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Facility",
      default: null,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null,
    },
    facilityRole: {
      type: String,
      enum: FACILITY_ROLE_VALUES,
      required: true,
    },
    additionalPermissions: { type: [String], default: [] },
    isPrimary: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["active", "suspended", "revoked"],
      default: "active",
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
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

staffMembershipSchema.index(
  { userId: 1, hospitalId: 1, facilityId: 1, facilityRole: 1 },
  { unique: true },
);
staffMembershipSchema.index({ hospitalId: 1, facilityRole: 1, status: 1 });
staffMembershipSchema.index({ userId: 1, status: 1 });

export default mongoose.model("StaffMembership", staffMembershipSchema);
