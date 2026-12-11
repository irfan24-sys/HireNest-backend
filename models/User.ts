
import mongoose, { Schema, Document, Model } from "mongoose";

export interface IEducation {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  startYear?: string;
  endYear?: string;
  description?: string;
}

export interface IExperience {
  company: string;
  position: string;
  employmentType?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  currentlyWorking?: boolean;
  description?: string;
}

export interface IUser extends Document {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: "seeker";

  profileImage?: string;
  headline?: string;
  location?: string;
  about?: string;
  skills: string[];

  education: IEducation[];
  experience: IExperience[];

  linkedin?: string;
  github?: string;
  portfolio?: string;
  resume?: string;

  // Saved Jobs
  savedJobs: mongoose.Types.ObjectId[];

  createdAt: Date;
  updatedAt: Date;
}

const educationSchema = new Schema<IEducation>(
  {
    institution: { type: String, trim: true },
    degree: { type: String, trim: true },
    fieldOfStudy: { type: String, trim: true },
    startYear: { type: String, trim: true },
    endYear: { type: String, trim: true },
    description: { type: String, trim: true },
  },
  { _id: true }
);

const experienceSchema = new Schema<IExperience>(
  {
    company: { type: String, trim: true },
    position: { type: String, trim: true },
    employmentType: { type: String, trim: true },
    location: { type: String, trim: true },
    startDate: { type: String, trim: true },
    endDate: { type: String, trim: true },
    currentlyWorking: { type: Boolean, default: false },
    description: { type: String, trim: true },
  },
  { _id: true }
);

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },

    role: {
      type: String,
      enum: ["seeker"],
      default: "seeker",
      required: true,
    },

    profileImage: {
      type: String,
      default: "",
    },

    headline: {
      type: String,
      trim: true,
      default: "",
    },

    location: {
      type: String,
      trim: true,
      default: "",
    },

    about: {
      type: String,
      trim: true,
      default: "",
    },

    skills: {
      type: [String],
      default: [],
    },

    education: {
      type: [educationSchema],
      default: [],
    },

    experience: {
      type: [experienceSchema],
      default: [],
    },

    linkedin: {
      type: String,
      trim: true,
      default: "",
    },

    github: {
      type: String,
      trim: true,
      default: "",
    },

    portfolio: {
      type: String,
      trim: true,
      default: "",
    },

    resume: {
      type: String,
      default: "",
    },

    // Saved Jobs
    savedJobs: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "Job",
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const User: Model<IUser> =
  mongoose.models.User ||
  mongoose.model<IUser>("User", userSchema);

export default User;
