
import mongoose, { Schema, Document } from "mongoose";

export type EmployerStatus =
  | "pending"
  | "active"
  | "suspended"
  | "rejected";

export interface IEmployer extends Document {
  role: "employer";

  // Authentication details
  email: string;
  password: string;

  // Employer personal details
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
  companySize?: string;
  companyDescription?: string;

  // Company location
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
    role: {
      type: String,
      enum: ["employer"],
      default: "employer",
      required: true,
    },

    // Authentication details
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

    // Employer personal details
    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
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
    },

    companyDescription: {
      type: String,
      maxlength: 2000,
    },

    // Company location
    country: {
      type: String,
      required: true,
      trim: true,
    },

    state: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      trim: true,
    },

    // Admin verification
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
