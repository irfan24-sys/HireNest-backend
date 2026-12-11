
import mongoose, { Document, Schema } from "mongoose";

export type NotificationType =
  | "interview_scheduled"
  | "interview_updated"
  | "interview_cancelled"
  | "interview_completed";

export interface INotification extends Document {
  recipientId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  applicationId?: mongoose.Types.ObjectId;
  isRead: boolean;
  readAt?: Date | null;
}

const notificationSchema = new Schema<INotification>(
  {
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: [
        "interview_scheduled",
        "interview_updated",
        "interview_cancelled",
        "interview_completed",
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "JobApplication",
      default: null,
    },

    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({
  recipientId: 1,
  isRead: 1,
  createdAt: -1,
});

const Notification =
  mongoose.models.Notification ||
  mongoose.model<INotification>(
    "Notification",
    notificationSchema
  );

export default Notification;
