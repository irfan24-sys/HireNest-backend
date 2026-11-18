
import mongoose, { Schema, Document, Types } from "mongoose";

export type EmployerStatus =
  | "pending"
  | "active"
  | "suspended"
  | "rejected";

export interface IEmployer extends Document {
  userId: Types.ObjectId;
  role: "employer";

  firstName: string;
  lastName: string;
  jobTitle: string;
  phone: string;

  companyName: string;
  companyEmail: string;
  companyWebsite?: string;
  companyLogo?: string;
  industry: string;
  companySize: string;
  companyDescription?: string;

  country: string;
  state: string;
  city: string;
  address?: string;

  status: EmployerStatus;

  createdAt: Date;
  updatedAt: Date;
}

const employerSchema = new Schema<IEmployer>(
  {
    // Link employer profile with User account
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
role: {
      type: String,
      enum: ["employer"],
      default: "employer",
      required: true,
    },
    // Employer personal details
    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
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

    // Company details
    companyName: {
      type: String,
      required: true,
      trim: true,
    },

    companyEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    companyWebsite: {
      type: String,
      trim: true,
    },

    companyLogo: {
      type: String,
    },

    industry: {
      type: String,
      required: true,
      trim: true,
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
      required: true,
    },

    companyDescription: {
      type: String,
      maxlength: 2000,
    },

    // Company location
    country: {
      type: String,
      required: true,
    },

    state: {
      type: String,
      required: true,
    },

    city: {
      type: String,
      required: true,
    },

    address: {
      type: String,
    },

    // Admin verification / account status
    status: {
      type: String,
      enum: ["pending", "active", "suspended", "rejected"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

const Employer =
  mongoose.models.Employer ||
  mongoose.model<IEmployer>("Employer", employerSchema);

export default Employer;
