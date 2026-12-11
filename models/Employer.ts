
import mongoose, { Schema, Document } from "mongoose";

export type EmployerStatus =
  | "pending"
  | "active"
  | "suspended"
  | "rejected";

export interface IEmployer extends Document {
  role: "employer";

  // Authentication
  email: string;
  password: string;

  // Personal details
  firstName: string;
  lastName?: string;
  jobTitle: string;
  phone: string;

  // Company details
  companyName: string;
  companyEmail: string;
  companyWebsite?: string;
  companyLogo?: string;
  industry: string;
  companySize: string;
  companyDescription?: string;

  // Company location
  country?: string;
  state?: string;
  city?: string;
  address?: string;

  // Admin verification
  status: EmployerStatus;
  rejectionReason?: string;
  rejectedAt?: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

const employerSchema = new Schema<IEmployer>(
  {
    // ====================================
    // ROLE
    // ====================================

    role: {
      type: String,
      enum: ["employer"],
      default: "employer",
      required: true,
    },

    // ====================================
    // AUTHENTICATION
    // ====================================

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },

    // ====================================
    // PERSONAL DETAILS
    // ====================================

    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      trim: true,
      default: "",
    },

    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    // ====================================
    // COMPANY DETAILS
    // ====================================

    companyName: {
      type: String,
      required: true,
      trim: true,
    },

    companyEmail: {
      type: String,
      lowercase: true,
      trim: true,
      required: true,
    },

    companyWebsite: {
      type: String,
      trim: true,
      default: "",
    },

    companyLogo: {
      type: String,
      trim: true,
      default: "",
      required: false,
    },

    industry: {
      type: String,
      trim: true,
      required: true,
    },

    companySize: {
      type: String,
      enum: [
        "1-10",
        "11-50",
        "51-200",
        "201-500",
        "501-1000",
        "1000+",
      ],
      required: false,
    },

    companyDescription: {
      type: String,
      maxlength: 2000,
      trim: true,
      default: "",
      required: false,
    },

    // ====================================
    // COMPANY LOCATION
    // ====================================

    country: {
      type: String,
      trim: true,
      default: "",
      required: false,
    },

    state: {
      type: String,
      trim: true,
      default: "",
      required: false,
    },

    city: {
      type: String,
      trim: true,
      default: "",
      required: false,
    },

    address: {
      type: String,
      trim: true,
      default: "",
      required: false,
    },

    // ====================================
    // ADMIN VERIFICATION
    // ====================================

    status: {
      type: String,
      enum: ["pending", "active", "suspended", "rejected"],
      default: "pending",
    },

    // Reason provided by admin when rejecting
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    // Date when the employer was rejected
    rejectedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ========================================
// EMPLOYER MODEL
// ========================================

const Employer =
  mongoose.models.Employer ||
  mongoose.model<IEmployer>("Employer", employerSchema);

export default Employer;
