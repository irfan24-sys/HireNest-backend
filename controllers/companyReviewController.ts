
import { Request, Response } from "express";
import mongoose from "mongoose";

import CompanyReview from "../models/CompanyReview.js";
import Employer from "../models/Employer.js";

// ========================================
// SEEKER: SUBMIT COMPANY REVIEW
// POST /api/employers/companies/:id/reviews
// ========================================

export const createCompanyReview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const companyId = req.params.id;
    const seekerId = req.seeker?._id;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Job seeker authentication required.",
      });
      return;
    }

    if (
      typeof companyId !== "string" ||
      !mongoose.Types.ObjectId.isValid(companyId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
      return;
    }

    const { rating, reviewTitle, reviewText } = req.body ?? {};

    if (
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5 stars.",
      });
      return;
    }

    if (
      typeof reviewTitle !== "string" ||
      !reviewTitle.trim() ||
      reviewTitle.trim().length > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a review title (maximum 100 characters).",
      });
      return;
    }

    if (
      typeof reviewText !== "string" ||
      !reviewText.trim() ||
      reviewText.trim().length > 1000
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a review (maximum 1000 characters).",
      });
      return;
    }

    const company = await Employer.findOne({
      _id: companyId,
      status: "active",
    });

    if (!company) {
      res.status(404).json({
        success: false,
        message: "Active company not found.",
      });
      return;
    }

    const existingReview = await CompanyReview.findOne({
      employerId: companyId,
      userId: seekerId,
    });

    if (existingReview) {
      res.status(409).json({
        success: false,
        message: "You have already reviewed this company.",
      });
      return;
    }

    const review = await CompanyReview.create({
      employerId: companyId,
      userId: seekerId,
      rating,
      reviewTitle: reviewTitle.trim(),
      reviewText: reviewText.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      data: { review },
    });
  } catch (error: any) {
    console.error("CREATE COMPANY REVIEW ERROR:", error);

    if (error.code === 11000) {
      res.status(409).json({
        success: false,
        message: "You have already reviewed this company.",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Failed to submit review.",
    });
  }
};

// ========================================
// PUBLIC: GET ALL COMPANY REVIEWS
// GET /api/employers/companies/:id/reviews
// ========================================

export const getCompanyReviews = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const companyId = req.params.id;

    if (
      typeof companyId !== "string" ||
      !mongoose.Types.ObjectId.isValid(companyId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
      return;
    }

    const reviews = await CompanyReview.find({
      employerId: companyId,
    })
      .populate("userId", "name profileImage")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    console.error("GET COMPANY REVIEWS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch company reviews.",
    });
  }
};

// ========================================
// SEEKER: GET MY REVIEW FOR A COMPANY
// GET /api/employers/companies/:id/my-review
// ========================================

export const getMyCompanyReview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const companyId = req.params.id;
    const seekerId = req.seeker?._id;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Job seeker authentication required.",
      });
      return;
    }

    if (
      typeof companyId !== "string" ||
      !mongoose.Types.ObjectId.isValid(companyId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
      return;
    }

    const review = await CompanyReview.findOne({
      employerId: companyId,
      userId: seekerId,
    });

    res.status(200).json({
      success: true,
      data: review,
    });
  } catch (error) {
    console.error("GET MY COMPANY REVIEW ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch your review.",
    });
  }
};

// ========================================
// SEEKER: UPDATE OWN REVIEW
// PUT /api/employers/reviews/:reviewId
// ========================================

export const updateCompanyReview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const reviewId = req.params.reviewId;
    const seekerId = req.seeker?._id;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Job seeker authentication required.",
      });
      return;
    }

    if (
      typeof reviewId !== "string" ||
      !mongoose.Types.ObjectId.isValid(reviewId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
      return;
    }

    const { rating, reviewTitle, reviewText } = req.body ?? {};

    if (
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5 stars.",
      });
      return;
    }

    if (
      typeof reviewTitle !== "string" ||
      !reviewTitle.trim() ||
      reviewTitle.trim().length > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid review title.",
      });
      return;
    }

    if (
      typeof reviewText !== "string" ||
      !reviewText.trim() ||
      reviewText.trim().length > 1000
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid review.",
      });
      return;
    }

    const review = await CompanyReview.findOneAndUpdate(
      {
        _id: reviewId,
        userId: seekerId,
      },
      {
        $set: {
          rating,
          reviewTitle: reviewTitle.trim(),
          reviewText: reviewText.trim(),
        },
      },
      { new: true, runValidators: true }
    );

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found or you are not allowed to edit it.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Review updated successfully.",
      data: { review },
    });
  } catch (error) {
    console.error("UPDATE COMPANY REVIEW ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update review.",
    });
  }
};

// ========================================
// SEEKER: DELETE OWN REVIEW
// DELETE /api/employers/reviews/:reviewId
// ========================================

export const deleteCompanyReview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const reviewId = req.params.reviewId;
    const seekerId = req.seeker?._id;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Job seeker authentication required.",
      });
      return;
    }

    if (
      typeof reviewId !== "string" ||
      !mongoose.Types.ObjectId.isValid(reviewId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid review ID.",
      });
      return;
    }

    const review = await CompanyReview.findOneAndDelete({
      _id: reviewId,
      userId: seekerId,
    });

    if (!review) {
      res.status(404).json({
        success: false,
        message: "Review not found or you are not allowed to delete it.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Review deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE COMPANY REVIEW ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete review.",
    });
  }
};
