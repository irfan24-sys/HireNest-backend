
import { Request, Response } from "express";
import mongoose from "mongoose";

import Job from "../models/Job.js";
import Employer from "../models/Employer.js";
import User from "../models/User.js";

// ========================================
// TYPES
// ========================================

type JobStatus = "draft" | "published" | "closed";

interface JobInput {
  title?: string;
  openings?: number;
  department?: string;
  employmentType?: string;

  workplaceType?: string;
  country?: string;
  state?: string;
  city?: string;

  currency?: string;
  salaryType?: string;
  minSalary?: number;
  maxSalary?: number;

  experienceLevel?: string;
  positionLevel?: string;
  skills?: string[];

  roleOverview?: string;
  responsibilities?: string;
  qualifications?: string;

  applicationMethod?: string;
  applicationDeadline?: string;
  externalApplicationUrl?: string;

  status?: JobStatus;
}

// ========================================
// HELPER: GET AUTHENTICATED EMPLOYER
// ========================================

const getEmployerIdFromRequest = (req: Request) =>
  (
    req as Request & {
      employer?: { _id?: mongoose.Types.ObjectId | string };
    }
  ).employer?._id;

const getEmployer = async (
  req: Request,
  res: Response,
  requireActive = true
) => {
  const employerId = getEmployerIdFromRequest(req);

  if (!employerId) {
    res.status(401).json({
      success: false,
      message: "Please login as an employer.",
    });
    return null;
  }

  const employer = await Employer.findById(employerId);

  if (!employer) {
    res.status(404).json({
      success: false,
      message: "Employer account not found.",
    });
    return null;
  }

  if (requireActive && employer.status !== "active") {
    res.status(403).json({
      success: false,
      message:
        employer.status === "pending"
          ? "Your employer account is awaiting approval."
          : "Your employer account is not active.",
      status: employer.status,
    });
    return null;
  }

  return employer;
};

// ========================================
// HELPER: VALIDATE MONGODB ID
// ========================================

const getValidId = (
  value: string | string[] | undefined
): string | null => {
  if (
    typeof value !== "string" ||
    !mongoose.Types.ObjectId.isValid(value)
  ) {
    return null;
  }

  return value;
};

// ========================================
// HELPER: VALIDATE JOB DATA
// ========================================

const validateJobData = (
  data: JobInput
): string | null => {
  const requiredFields: (keyof JobInput)[] = [
    "title",
    "department",
    "employmentType",
    "workplaceType",
    "country",
    "state",
    "city",
    "currency",
    "salaryType",
    "experienceLevel",
    "positionLevel",
    "roleOverview",
    "responsibilities",
    "applicationMethod",
  ];

  for (const field of requiredFields) {
    const value = data[field];

    if (
      value === undefined ||
      value === null ||
      String(value).trim() === ""
    ) {
      return `${field} is required.`;
    }
  }

  if (
    data.openings === undefined ||
    !Number.isInteger(Number(data.openings)) ||
    Number(data.openings) < 1
  ) {
    return "Number of openings must be at least 1.";
  }

  if (!Array.isArray(data.skills)) {
    return "Skills must be provided as an array.";
  }

  if (
    data.minSalary !== undefined &&
    data.maxSalary !== undefined &&
    Number(data.minSalary) > Number(data.maxSalary)
  ) {
    return "Minimum salary cannot be greater than maximum salary.";
  }

  if (
    data.minSalary !== undefined &&
    (!Number.isFinite(Number(data.minSalary)) ||
      Number(data.minSalary) < 0)
  ) {
    return "Please enter a valid minimum salary.";
  }

  if (
    data.maxSalary !== undefined &&
    (!Number.isFinite(Number(data.maxSalary)) ||
      Number(data.maxSalary) < 0)
  ) {
    return "Please enter a valid maximum salary.";
  }

  if (data.applicationDeadline) {
    const deadline = new Date(data.applicationDeadline);

    if (Number.isNaN(deadline.getTime())) {
      return "Please enter a valid application deadline.";
    }
  }

  if (data.externalApplicationUrl) {
    try {
      const url = new URL(data.externalApplicationUrl);

      if (!["http:", "https:"].includes(url.protocol)) {
        return "Please enter a valid application URL.";
      }
    } catch {
      return "Please enter a valid application URL.";
    }
  }

  return null;
};

// ========================================
// 1. SAVE / UNSAVE JOB
// POST /api/jobs/:jobId/save
// ========================================

export const toggleSaveJob = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const seeker = req.seeker;

    if (!seeker?._id) {
      res.status(401).json({
        success: false,
        message: "Please login as a job seeker.",
      });
      return;
    }

    const jobId = getValidId(req.params.jobId);

    if (!jobId) {
      res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
      return;
    }

    // Check whether the job exists and is published.
    const job = await Job.findOne({
      _id: jobId,
      status: "published",
    });

    if (!job) {
      res.status(404).json({
        success: false,
        message: "Published job not found.",
      });
      return;
    }

    // Confirm that the User schema contains savedJobs.
    if (!User.schema.path("savedJobs")) {
      console.error("savedJobs is missing from the runtime User schema.");

      res.status(500).json({
        success: false,
        message: "Saved jobs field is missing from the User model. Restart the backend and check the User schema.",
      });
      return;
    }

    const user = await User.findById(seeker._id).select("savedJobs");

    if (!user) {
      res.status(404).json({
        success: false,
        message: "Job seeker account not found.",
      });
      return;
    }

    const alreadySaved = (user.savedJobs || []).some(
      (savedJobId) => savedJobId.toString() === jobId
    );

    // Save or remove the job.
    const updateResult = alreadySaved
      ? await User.updateOne(
          { _id: user._id },
          {
            $pull: {
              savedJobs: job._id,
            },
          },
          { runValidators: true }
        )
      : await User.updateOne(
          { _id: user._id },
          {
            $addToSet: {
              savedJobs: job._id,
            },
          },
          { runValidators: true }
        );

    console.log("========== SAVE JOB DEBUG ==========");
    console.log("Authenticated seeker:", seeker._id.toString());
    console.log("Database user:", user._id.toString());
    console.log("Job ID:", job._id.toString());
    console.log("Already saved:", alreadySaved);
    console.log("Update result:", updateResult);

    if (updateResult.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "User document was not found during update.",
      });
      return;
    }

    // Read again directly from MongoDB.
    const updatedUser = await User.findById(user._id)
      .select("savedJobs")
      .lean();

    if (!updatedUser) {
      res.status(404).json({
        success: false,
        message: "Unable to verify updated user.",
      });
      return;
    }

    const savedJobs = updatedUser.savedJobs || [];

    console.log("Saved jobs after update:", savedJobs);
    console.log("Total saved jobs:", savedJobs.length);
    console.log("====================================");

    const isNowSaved = savedJobs.some(
      (id) => id.toString() === jobId
    );

    // Ensure the requested operation actually happened.
    if (isNowSaved === alreadySaved) {
      res.status(500).json({
        success: false,
        message: "MongoDB did not apply the saved job update.",
        saved: alreadySaved,
      });
      return;
    }

    res.status(200).json({
      success: true,
      saved: isNowSaved,
      message: isNowSaved
        ? "Job saved successfully."
        : "Job removed from saved jobs.",
      jobId: job._id,
      totalSavedJobs: savedJobs.length,
    });
  } catch (error) {
    console.error("Toggle saved job error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update saved job.",
      error:
        error instanceof Error ? error.message : "Unknown error",
    });
  }
};

// ========================================
// 2. GET SAVED JOBS
// GET /api/jobs/saved
// ========================================

export const getSavedJobs = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const seeker = req.seeker;

    if (!seeker?._id) {
      res.status(401).json({
        success: false,
        message: "Please login as a job seeker.",
      });
      return;
    }

    const user = await User.findById(seeker._id)
      .select("savedJobs")
      .populate({
        path: "savedJobs",
        match: {
          status: "published",
        },
        populate: {
          path: "employerId",
          select: "companyName companyLogo industry",
        },
      });

    if (!user) {
      res.status(404).json({
        success: false,
        message: "Job seeker account not found.",
      });
      return;
    }

    const jobs = (user.savedJobs || []).filter(
      (job) => job !== null
    );

    console.log("========== GET SAVED JOBS ==========");
    console.log("Seeker ID:", seeker._id.toString());
    console.log("Saved jobs count:", jobs.length);
    console.log("====================================");

    res.status(200).json({
      success: true,
      message: "Saved jobs fetched successfully.",
      totalJobs: jobs.length,
      data: jobs,
    });
  } catch (error) {
    console.error("Get saved jobs error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch saved jobs.",
      error:
        error instanceof Error ? error.message : "Unknown error",
    });
  }
};

// ========================================
// 3. CREATE JOB
// POST /api/jobs/create
// ========================================

export const createJob = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const employer = await getEmployer(req, res);

    if (!employer) return;

    const data = req.body as JobInput;

    const validationError = validateJobData(data);

    if (validationError) {
      res.status(400).json({
        success: false,
        message: validationError,
      });
      return;
    }

    const job = await Job.create({
      employerId: employer._id,

      title: data.title?.trim(),
      openings: Number(data.openings),
      department: data.department?.trim(),
      employmentType: data.employmentType,

      workplaceType: data.workplaceType,
      country: data.country?.trim(),
      state: data.state?.trim(),
      city: data.city?.trim(),

      currency: data.currency,
      salaryType: data.salaryType,

      minSalary:
        data.minSalary !== undefined
          ? Number(data.minSalary)
          : undefined,

      maxSalary:
        data.maxSalary !== undefined
          ? Number(data.maxSalary)
          : undefined,

      experienceLevel: data.experienceLevel,
      positionLevel: data.positionLevel,

      skills: (data.skills ?? [])
        .map((skill) => String(skill).trim())
        .filter(Boolean),

      roleOverview: data.roleOverview?.trim(),
      responsibilities: data.responsibilities?.trim(),
      qualifications: data.qualifications?.trim() || "",

      applicationMethod: data.applicationMethod,

      applicationDeadline: data.applicationDeadline
        ? new Date(data.applicationDeadline)
        : undefined,

      externalApplicationUrl:
        data.externalApplicationUrl?.trim() || "",

      status:
        data.status === "published"
          ? "published"
          : "draft",
    });

    res.status(201).json({
      success: true,
      message:
        job.status === "published"
          ? "Job published successfully."
          : "Job saved as draft successfully.",
      data: job,
    });
  } catch (error) {
    console.error("Create job error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create job.",
    });
  }
};

// ========================================
// 4. GET ALL PUBLISHED JOBS
// GET /api/jobs
// ========================================

export const getAllJobs = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {
      status: "published",
    };

    if (
      typeof req.query.search === "string" &&
      req.query.search.trim()
    ) {
      filter.title = {
        $regex: req.query.search.trim(),
        $options: "i",
      };
    }

    if (
      typeof req.query.city === "string" &&
      req.query.city.trim()
    ) {
      filter.city = {
        $regex: req.query.city.trim(),
        $options: "i",
      };
    }

    if (
      typeof req.query.employmentType === "string" &&
      req.query.employmentType.trim()
    ) {
      filter.employmentType = req.query.employmentType;
    }

    const [jobs, totalJobs] = await Promise.all([
      Job.find(filter)
        .populate(
          "employerId",
          "companyName companyLogo industry"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Job.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      message: "Jobs fetched successfully.",
      data: jobs,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalJobs / limit),
        totalJobs,
        limit,
      },
    });
  } catch (error) {
    console.error("Get all jobs error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch jobs.",
    });
  }
};

// ========================================
// 5. GET EMPLOYER JOBS
// GET /api/jobs/employer
// ========================================

export const getEmployerJobs = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const employer = await getEmployer(req, res, false);

    if (!employer) return;

    const jobs = await Job.find({
      employerId: employer._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "Employer jobs fetched successfully.",
      totalJobs: jobs.length,
      data: jobs,
    });
  } catch (error) {
    console.error("Get employer jobs error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch employer jobs.",
    });
  }
};

// ========================================
// 6. GET JOB BY ID
// GET /api/jobs/:id
// ========================================

export const getJobById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getValidId(req.params.id);

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
      return;
    }

    const job = await Job.findById(id);

    if (!job) {
      res.status(404).json({
        success: false,
        message: "Job not found.",
      });
      return;
    }

    if (job.status !== "published") {
      const employerId = getEmployerIdFromRequest(req)?.toString();

      if (
        !employerId ||
        job.employerId.toString() !== employerId
      ) {
        res.status(404).json({
          success: false,
          message: "Job not found.",
        });
        return;
      }
    }

    await job.populate(
      "employerId",
      "companyName companyLogo industry"
    );

    res.status(200).json({
      success: true,
      message: "Job details fetched successfully.",
      data: job,
    });
  } catch (error) {
    console.error("Get job details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch job details.",
    });
  }
};

// ========================================
// 7. UPDATE JOB
// PUT /api/jobs/:id
// ========================================

export const updateJob = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const employer = await getEmployer(req, res);

    if (!employer) return;

    const id = getValidId(req.params.id);

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
      return;
    }

    const job = await Job.findOne({
      _id: id,
      employerId: employer._id,
    });

    if (!job) {
      res.status(404).json({
        success: false,
        message:
          "Job not found or you do not have permission to edit it.",
      });
      return;
    }

    const allowedFields: (keyof JobInput)[] = [
      "title",
      "openings",
      "department",
      "employmentType",
      "workplaceType",
      "country",
      "state",
      "city",
      "currency",
      "salaryType",
      "minSalary",
      "maxSalary",
      "experienceLevel",
      "positionLevel",
      "skills",
      "roleOverview",
      "responsibilities",
      "qualifications",
      "applicationMethod",
      "applicationDeadline",
      "externalApplicationUrl",
    ];

    const updates = req.body as JobInput;

    const mergedData = {
      ...job.toObject(),
      ...updates,
    } as JobInput;

    const validationError = validateJobData(mergedData);

    if (validationError) {
      res.status(400).json({
        success: false,
        message: validationError,
      });
      return;
    }

    for (const field of allowedFields) {
      if (updates[field] === undefined) continue;

      if (field === "applicationDeadline") {
        job.set(
          field,
          updates.applicationDeadline
            ? new Date(updates.applicationDeadline)
            : undefined
        );
      } else if (
        field === "openings" ||
        field === "minSalary" ||
        field === "maxSalary"
      ) {
        job.set(
          field,
          updates[field] === null
            ? undefined
            : Number(updates[field])
        );
      } else {
        job.set(field, updates[field]);
      }
    }

    await job.save();

    res.status(200).json({
      success: true,
      message: "Job updated successfully.",
      data: job,
    });
  } catch (error) {
    console.error("Update job error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update job.",
    });
  }
};

// ========================================
// 8. DELETE JOB
// DELETE /api/jobs/:id
// ========================================

export const deleteJob = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const employer = await getEmployer(req, res);

    if (!employer) return;

    const id = getValidId(req.params.id);

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
      return;
    }

    const job = await Job.findOneAndDelete({
      _id: id,
      employerId: employer._id,
    });

    if (!job) {
      res.status(404).json({
        success: false,
        message:
          "Job not found or you do not have permission to delete it.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Job deleted successfully.",
    });
  } catch (error) {
    console.error("Delete job error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete job.",
    });
  }
};

// ========================================
// 9. UPDATE JOB STATUS
// PATCH /api/jobs/:id/status
// ========================================

export const updateJobStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const employer = await getEmployer(req, res);

    if (!employer) return;

    const id = getValidId(req.params.id);

    const { status } = req.body as {
      status?: JobStatus;
    };

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Invalid job ID.",
      });
      return;
    }

    const validStatuses: JobStatus[] = [
      "draft",
      "published",
      "closed",
    ];

    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        message: "Status must be draft, published, or closed.",
      });
      return;
    }

    const job = await Job.findOne({
      _id: id,
      employerId: employer._id,
    });

    if (!job) {
      res.status(404).json({
        success: false,
        message:
          "Job not found or you do not have permission to update it.",
      });
      return;
    }

    job.status = status;

    await job.save();

    res.status(200).json({
      success: true,
      message: `Job status changed to ${status} successfully.`,
      data: job,
    });
  } catch (error) {
    console.error("Update job status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update job status.",
    });
  }
};
