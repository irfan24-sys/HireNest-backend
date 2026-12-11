
import { Request, Response } from "express";
import mongoose from "mongoose";

import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";

// ========================================
// APPLY FOR A JOB
// POST /api/applications
// ========================================

export const applyForJob = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // 1. GET LOGGED-IN JOB SEEKER ID
    const applicantId = req.seeker?._id;

    if (!applicantId) {
      res.status(401).json({
        success: false,
        message: "Please log in to apply for this job.",
      });
      return;
    }

    const applicantIdString = applicantId.toString();

    if (!mongoose.Types.ObjectId.isValid(applicantIdString)) {
      res.status(401).json({
        success: false,
        message: "Invalid applicant account.",
      });
      return;
    }

    // 2. GET FORM DATA
    const {
      jobId,
      fullName,
      email,
      phone,
      coverLetter,
      experience,
    } = req.body ?? {};

    // 3. VALIDATE JOB ID
    if (
      typeof jobId !== "string" ||
      !mongoose.Types.ObjectId.isValid(jobId)
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid job ID.",
      });
      return;
    }

    // 4. VALIDATE REQUIRED APPLICANT DETAILS
    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof phone !== "string" ||
      !phone.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Full name, email and phone number are required.",
      });
      return;
    }

    // 5. VALIDATE EMAIL
    const normalizedEmail = email.trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
      return;
    }

    // 6. VALIDATE PHONE NUMBER
    const normalizedPhone = phone.trim();

    if (!/^[0-9+\-\s()]{7,20}$/.test(normalizedPhone)) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid phone number.",
      });
      return;
    }

    // 7. CHECK RESUME UPLOAD
    // Route must use uploadResume.single("resume").
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Please upload your resume in PDF format.",
      });
      return;
    }

    const resumeUrl = `/uploads/resumes/${req.file.filename}`;

    // 8. CHECK JOB EXISTS AND IS PUBLISHED
    const job = await Job.findOne({
      _id: jobId,
      status: "published",
    });

    if (!job) {
      res.status(404).json({
        success: false,
        message: "This job is no longer available.",
      });
      return;
    }

    // 9. CHECK APPLICATION DEADLINE
    if (
      job.applicationDeadline &&
      new Date(job.applicationDeadline).getTime() <
        new Date().setHours(0, 0, 0, 0)
    ) {
      res.status(400).json({
        success: false,
        message: "The application deadline has passed.",
      });
      return;
    }

    // 10. PREVENT DUPLICATE APPLICATION
    const existingApplication =
      await JobApplication.findOne({
        jobId,
        applicantId: applicantIdString,
      });

    if (existingApplication) {
      res.status(409).json({
        success: false,
        message: "You have already applied for this job.",
      });
      return;
    }

    // 11. CREATE APPLICATION
    const application = await JobApplication.create({
      jobId,
      applicantId: applicantIdString,
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      resumeUrl,

      coverLetter:
        typeof coverLetter === "string"
          ? coverLetter.trim()
          : "",

      experience:
        typeof experience === "string"
          ? experience.trim()
          : "",

      status: "pending",
    });

    // 12. POPULATE JOB DETAILS
    const savedApplication =
      await JobApplication.findById(application._id)
        .populate(
          "jobId",
          "title department city state employmentType"
        )
        .select("-__v");

    // 13. SUCCESS RESPONSE
    res.status(201).json({
      success: true,
      message: "Your job application was submitted successfully.",
      data: {
        application: savedApplication,
      },
    });
  } catch (error: any) {
    console.error("JOB APPLICATION ERROR:", error);

    // Handle duplicate database index error
    if (error.code === 11000) {
      res.status(409).json({
        success: false,
        message: "You have already applied for this job.",
      });
      return;
    }

    // Handle MongoDB validation errors
    if (error.name === "ValidationError") {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Failed to submit your application.",
    });
  }
};

// ========================================
// GET MY APPLICATIONS
// GET /api/applications/my-applications
// ========================================

export const getMyApplications = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // 1. GET LOGGED-IN SEEKER
    const applicantId = req.seeker?._id;

    if (!applicantId) {
      res.status(401).json({
        success: false,
        message: "Please log in to view your applications.",
      });
      return;
    }

    // 2. FETCH APPLICATIONS FOR THIS SEEKER
    const applications = await JobApplication.find({
      applicantId,
    })
      .populate(
        "jobId",
        "title department city state employmentType"
      )
      .sort({ createdAt: -1 })
      .select("-__v");

    // 3. SUCCESS RESPONSE
    res.status(200).json({
      success: true,
      message: "Applications fetched successfully.",
      data: {
        applications,
      },
    });
  } catch (error) {
    console.error("GET MY APPLICATIONS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch your applications.",
    });
  }
};
