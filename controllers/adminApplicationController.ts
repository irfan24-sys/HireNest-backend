
import { Request, Response } from "express";
import JobApplication from "../models/JobApplication.js";

// ========================================
// GET ALL ADMIN APPLICATIONS (READ ONLY)
// ========================================

export const getAllAdminApplications = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);

    const limit = Math.min(
      Math.max(Number(req.query.limit) || 10, 1),
      100
    );

    const skip = (page - 1) * limit;

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : "all";

    const filter: Record<string, any> = {};

    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    const validStatuses = [
      "pending",
      "reviewed",
      "shortlisted",
      "rejected",
      "accepted",
    ];

    if (status !== "all") {
      if (!validStatuses.includes(status)) {
        res.status(400).json({
          success: false,
          message: "Invalid application status.",
        });
        return;
      }

      filter.status = status;
    }

    const [
      applications,
      totalApplications,
      total,
      pending,
      reviewed,
      shortlisted,
      rejected,
      accepted,
    ] = await Promise.all([
      JobApplication.find(filter)
        .populate({
          path: "jobId",
          select:
            "title department city state employmentType workplaceType employerId",
          populate: {
            path: "employerId",
            select: "companyName companyLogo",
          },
        })
        .populate({
          path: "applicantId",
          select: "name email phone profileImage",
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      JobApplication.countDocuments(filter),
      JobApplication.countDocuments(),
      JobApplication.countDocuments({ status: "pending" }),
      JobApplication.countDocuments({ status: "reviewed" }),
      JobApplication.countDocuments({ status: "shortlisted" }),
      JobApplication.countDocuments({ status: "rejected" }),
      JobApplication.countDocuments({ status: "accepted" }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        applications,
      },
      stats: {
        total,
        pending,
        reviewed,
        shortlisted,
        rejected,
        accepted,
      },
      pagination: {
        currentPage: page,
        totalPages: Math.max(
          Math.ceil(totalApplications / limit),
          1
        ),
        totalApplications,
        limit,
      },
    });
  } catch (error) {
    console.error("Get admin applications error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch applications.",
    });
  }
};
