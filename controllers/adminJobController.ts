
import { Request, Response } from "express";

import Job from "../models/Job.js";

// ========================================
// VALID JOB STATUSES
// ========================================

type JobStatus = "draft" | "published" | "closed";

const validStatuses: JobStatus[] = [
  "draft",
  "published",
  "closed",
];

// ========================================
// HELPER: ESCAPE SEARCH REGEX
// ========================================

const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ========================================
// GET ALL JOBS FOR ADMIN
// GET /api/auth/admin/jobs
// ========================================

export const getAllAdminJobs = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};

    // Filter by job status (view/filter only)
    if (
      typeof req.query.status === "string" &&
      validStatuses.includes(req.query.status as JobStatus)
    ) {
      filter.status = req.query.status;
    }

    // Search jobs
    if (
      typeof req.query.search === "string" &&
      req.query.search.trim()
    ) {
      const search = escapeRegex(req.query.search.trim());

      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
        { city: { $regex: search, $options: "i" } },
        { state: { $regex: search, $options: "i" } },
        { country: { $regex: search, $options: "i" } },
      ];
    }

    const [
      jobs,
      filteredTotal,
      total,
      draft,
      published,
      closed,
    ] = await Promise.all([
      Job.find(filter)
        .populate(
          "employerId",
          "companyName companyLogo industry email"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Job.countDocuments(filter),

      Job.countDocuments(),

      Job.countDocuments({ status: "draft" }),

      Job.countDocuments({ status: "published" }),

      Job.countDocuments({ status: "closed" }),
    ]);

    res.status(200).json({
      success: true,
      message: "Job listings fetched successfully.",

      data: {
        jobs,
      },

      pagination: {
        currentPage: page,
        totalPages: Math.ceil(filteredTotal / limit),
        totalJobs: filteredTotal,
        limit,
      },

      stats: {
        total,
        draft,
        published,
        closed,
      },
    });
  } catch (error) {
    console.error("ADMIN GET ALL JOBS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch job listings.",
    });
  }
};
