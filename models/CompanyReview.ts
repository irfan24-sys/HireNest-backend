
import mongoose, { Schema, Document } from "mongoose";

export interface ICompanyReview extends Document {
  employerId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  rating: number;
  reviewTitle: string;
  reviewText: string;
  createdAt: Date;
  updatedAt: Date;
}

const companyReviewSchema = new Schema<ICompanyReview>(
  {
    employerId: {
      type: Schema.Types.ObjectId,
      ref: "Employer",
      required: true,
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    reviewTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    reviewText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
  }
);

// One review per job seeker per company
companyReviewSchema.index(
  { employerId: 1, userId: 1 },
  { unique: true }
);

const CompanyReview =
  mongoose.models.CompanyReview ||
  mongoose.model<ICompanyReview>("CompanyReview", companyReviewSchema);

export default CompanyReview;
