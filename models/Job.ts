import mongoose, { Schema, Document } from "mongoose";

export interface IJob extends Document {
  employerId: mongoose.Types.ObjectId;

  title: string;
  openings: number;
  department: string;
  employmentType: string;

  workplaceType: string;
  country: string;
  state: string;
  city: string;

  currency: string;
  salaryType: string;
  minSalary?: number;
  maxSalary?: number;

  experienceLevel: string;
  positionLevel: string;
  skills: string[];

  roleOverview: string;
  responsibilities: string;
  qualifications: string;

  applicationMethod: string;
  applicationDeadline?: Date;
  externalApplicationUrl?: string;

  status: string;
}

const jobSchema = new Schema<IJob>(
  {
    employerId: {
      type: Schema.Types.ObjectId,
      ref: "Employer",
      required: true,
    },

    title: { type: String, required: true, trim: true },
    openings: { type: Number, required: true, min: 1 },
    department: { type: String, required: true },
    employmentType: { type: String, required: true },

    workplaceType: { type: String, required: true },
    country: { type: String, required: true },
    state: { type: String, required: true },
    city: { type: String, required: true },

    currency: { type: String, required: true },
    salaryType: { type: String, required: true },
    minSalary: { type: Number },
    maxSalary: { type: Number },

    experienceLevel: { type: String, required: true },
    positionLevel: { type: String, required: true },
    skills: [{ type: String }],

    roleOverview: { type: String, required: true },
    responsibilities: { type: String, required: true },
    qualifications: { type: String, default: "" },

    applicationMethod: { type: String, required: true },
    applicationDeadline: { type: Date },
    externalApplicationUrl: { type: String, default: "" },

    status: {
      type: String,
      enum: ["draft", "published", "closed"],
      default: "draft",
    },
  },
  { timestamps: true }
);

export default mongoose.model<IJob>("Job", jobSchema);