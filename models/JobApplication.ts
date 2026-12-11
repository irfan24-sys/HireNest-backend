
import mongoose, { Document, Schema } from "mongoose";

export interface IInterview {
  scheduledAt: Date;
  mode: "online" | "in-person";
  meetingLink: string;
  location: string;
  notes: string;
  status: "scheduled" | "completed" | "cancelled";
  scheduledBy: mongoose.Types.ObjectId;
}

export interface IJobApplication extends Document {
  jobId: mongoose.Types.ObjectId;
  applicantId: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  resumeUrl: string;
  coverLetter?: string;
  experience?: string;
  status: "pending" | "reviewed" | "shortlisted" | "rejected" | "accepted";
  interview?: IInterview;
}

const interviewSchema = new Schema<IInterview>(
  {
    scheduledAt: {
      type: Date,
      required: true,
    },
    mode: {
      type: String,
      enum: ["online", "in-person"],
      required: true,
    },
    meetingLink: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["scheduled", "completed", "cancelled"],
      default: "scheduled",
    },
    scheduledBy: {
      type: Schema.Types.ObjectId,
      ref: "Employer",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const jobApplicationSchema = new Schema<IJobApplication>(
  {
    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    applicantId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    resumeUrl: {
      type: String,
      required: true,
      trim: true,
    },
    coverLetter: {
      type: String,
      trim: true,
      default: "",
    },
    experience: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: [
        "pending",
        "reviewed",
        "shortlisted",
        "rejected",
        "accepted",
      ],
      default: "pending",
    },
    interview: {
      type: interviewSchema,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

jobApplicationSchema.index(
  { jobId: 1, applicantId: 1 },
  { unique: true }
);

const JobApplication =
  mongoose.models.JobApplication ||
  mongoose.model<IJobApplication>(
    "JobApplication",
    jobApplicationSchema
  );

export default JobApplication;
