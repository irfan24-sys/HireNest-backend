
import mongoose, { Schema, Document, Model } from "mongoose";

// Job Seeker interface
export interface IUser extends Document {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: "seeker";
  createdAt: Date;
  updatedAt: Date;
}

// Job Seeker schema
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
  },
  {
    timestamps: true,
  }
);

const User: Model<IUser> =
  mongoose.models.User ||
  mongoose.model<IUser>("User", userSchema);

export default User;
