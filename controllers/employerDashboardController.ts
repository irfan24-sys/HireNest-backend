
import { Request, Response } from "express";
import { Types } from "mongoose";

import Job from "../models/Job";
import JobApplication from "../models/JobApplication";
import Notification from "../models/Notification";
import { sendEmail } from "../services/emailService";

interface EmployerRequest extends Request {
  employer?: {
    _id: Types.ObjectId;
    firstName?: string;
    companyName?: string;
  };
}

const applicationStatuses = [
  "pending",
  "reviewed",
  "shortlisted",
  "rejected",
  "accepted",
] as const;

type ApplicationStatus = (typeof applicationStatuses)[number];

type InterviewMode = "online" | "in-person";
type InterviewStatus = "scheduled" | "completed" | "cancelled";

type NotificationType =
  | "interview_scheduled"
  | "interview_updated"
  | "interview_cancelled"
  | "interview_completed";

interface InterviewInput {
  scheduledAt?: string;
  mode?: InterviewMode;
  meetingLink?: string;
  location?: string;
  notes?: string;
}

// ========================================
// EMAIL HELPERS
// ========================================

const escapeHtml = (value: string): string => {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  return value.replace(/[&<>"']/g, (character) => entities[character]);
};

interface CandidateEmailOptions {
  to: string;
  candidateName: string;
  subject: string;
  heading: string;
  message: string;
  details?: string;
}

const sendCandidateEmail = async ({
  to,
  candidateName,
  subject,
  heading,
  message,
  details = "",
}: CandidateEmailOptions): Promise<boolean> => {
  try {
    if (!to || !to.trim()) {
      console.error("Candidate email address is missing.");
      return false;
    }

    const safeName = escapeHtml(candidateName);
    const safeMessage = escapeHtml(message);
    const safeDetails = escapeHtml(details);

    return await sendEmail({
      to,
      subject,
      text: `${candidateName},

${message}

${details}

Regards,
HireNest Team`,
      html: `
        <div style="background:#f8fafc;padding:30px;font-family:Arial,sans-serif;">
          <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:12px;padding:30px;">
            <h2 style="color:#059669;">HireNest</h2>

            <h3 style="color:#111827;">
              ${escapeHtml(heading)}
            </h3>

            <p>Hello ${safeName},</p>

            <p style="color:#374151;line-height:1.7;">
              ${safeMessage}
            </p>

            ${
              safeDetails
                ? `
                  <div style="background:#f0fdf4;padding:16px;border-radius:8px;color:#374151;line-height:1.8;white-space:pre-line;">
                    ${safeDetails}
                  </div>
                `
                : ""
            }

            <p style="margin-top:25px;color:#64748b;">
              Regards,<br/>
              <strong>HireNest Team</strong>
            </p>
          </div>
        </div>
      `,
    });
  } catch (error) {
    console.error("Candidate email error:", error);
    return false;
  }
};

// ========================================
// FORMAT INTERVIEW DATE
// ========================================

const formatInterviewDate = (date: Date): string => {
  return new Date(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
};

// ========================================
// VALIDATE INTERVIEW INPUT
// ========================================

const validateInterviewInput = (
  input: InterviewInput,
  existing?: {
    scheduledAt: Date;
    mode: InterviewMode;
    meetingLink: string;
    location: string;
    notes: string;
  }
) => {
  const scheduledAt = input.scheduledAt
    ? new Date(input.scheduledAt)
    : existing?.scheduledAt;

  const mode = input.mode || existing?.mode;

  const meetingLink =
    input.meetingLink !== undefined
      ? input.meetingLink.trim()
      : existing?.meetingLink || "";

  const location =
    input.location !== undefined
      ? input.location.trim()
      : existing?.location || "";

  const notes =
    input.notes !== undefined
      ? input.notes.trim()
      : existing?.notes || "";

  if (!scheduledAt || Number.isNaN(scheduledAt.getTime())) {
    return {
      error: "Please provide a valid interview date and time.",
    };
  }

  if (!existing && scheduledAt <= new Date()) {
    return {
      error: "Interview date and time must be in the future.",
    };
  }

  if (existing && input.scheduledAt && scheduledAt <= new Date()) {
    return {
      error: "Interview date and time must be in the future.",
    };
  }

  if (mode !== "online" && mode !== "in-person") {
    return {
      error: "Please select online or in-person interview mode.",
    };
  }

  if (mode === "online") {
    if (!meetingLink) {
      return {
        error: "A meeting link is required for an online interview.",
      };
    }

    try {
      const parsedUrl = new URL(meetingLink);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid protocol");
      }
    } catch {
      return {
        error: "Please provide a valid meeting URL.",
      };
    }
  }

  if (mode === "in-person" && !location) {
    return {
      error:
        "An interview location is required for an in-person interview.",
    };
  }

  if (notes.length > 2000) {
    return {
      error: "Interview notes cannot exceed 2000 characters.",
    };
  }

  return {
    data: {
      scheduledAt,
      mode,
      meetingLink: mode === "online" ? meetingLink : "",
      location: mode === "in-person" ? location : "",
      notes,
    },
  };
};

// ========================================
// CREATE IN-APP INTERVIEW NOTIFICATION
// ========================================

const createInterviewNotification = async (
  application: any,
  type: NotificationType,
  title: string,
  message: string
): Promise<boolean> => {
  try {
    await Notification.create({
      recipientId: application.applicantId,
      type,
      title,
      message,
      applicationId: application._id,
      isRead: false,
    });

    return true;
  } catch (error) {
    console.error("Interview notification creation failed:", error);
    return false;
  }
};

// ========================================
// GET EMPLOYER DASHBOARD
// ========================================

export const getEmployerDashboard = async (
  req: EmployerRequest,
  res: Response
): Promise<void> => {
  try {
    const employer = req.employer;

    if (!employer?._id) {
      res.status(401).json({
        success: false,
        message: "Employer authentication required.",
      });
      return;
    }

    const employerId = employer._id;

    const jobs = await Job.find({ employerId })
      .sort({ createdAt: -1 })
      .lean();

    const jobIds = jobs.map((job) => job._id);

    const applications = await JobApplication.find({
      jobId: { $in: jobIds },
    })
      .populate("jobId", "title city state country employmentType")
      .sort({ createdAt: -1 })
      .lean();

    const [
      activeJobs,
      draftJobs,
      closedJobs,
      applicationStatusCounts,
      applicationCountsPerJob,
    ] = await Promise.all([
      Job.countDocuments({
        employerId,
        status: "published",
      }),

      Job.countDocuments({
        employerId,
        status: "draft",
      }),

      Job.countDocuments({
        employerId,
        status: "closed",
      }),

      JobApplication.aggregate([
        {
          $match: {
            jobId: { $in: jobIds },
          },
        },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),

      JobApplication.aggregate([
        {
          $match: {
            jobId: { $in: jobIds },
          },
        },
        {
          $group: {
            _id: "$jobId",
            totalApplications: { $sum: 1 },
            shortlisted: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "shortlisted"] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const applicationStats: Record<string, number> = {
      pending: 0,
      reviewed: 0,
      shortlisted: 0,
      rejected: 0,
      accepted: 0,
    };

    applicationStatusCounts.forEach((item) => {
      applicationStats[item._id] = item.count;
    });

    const totalApplications = Object.values(applicationStats).reduce(
      (total, count) => total + count,
      0
    );

    const jobApplicationMap = new Map(
      applicationCountsPerJob.map((item) => [
        item._id.toString(),
        item,
      ])
    );

    const formattedJobs = jobs.map((job) => {
      const applicationData = jobApplicationMap.get(
        job._id.toString()
      );

      return {
        _id: job._id,
        title: job.title,
        location: [job.city, job.state, job.country]
          .filter(Boolean)
          .join(", "),
        employmentType: job.employmentType,
        workplaceType: job.workplaceType,
        department: job.department,
        openings: job.openings,
        status: job.status,
        applicationsCount:
          applicationData?.totalApplications || 0,
        shortlistedCount:
          applicationData?.shortlisted || 0,
        createdAt: (job as typeof job & { createdAt: Date }).createdAt,
      };
    });

    const pipeline = [
      { label: "Applied", count: applicationStats.pending },
      { label: "Reviewed", count: applicationStats.reviewed },
      { label: "Shortlisted", count: applicationStats.shortlisted },
      { label: "Accepted", count: applicationStats.accepted },
      { label: "Rejected", count: applicationStats.rejected },
    ].map((item) => ({
      ...item,
      percentage:
        totalApplications > 0
          ? Math.round((item.count / totalApplications) * 100)
          : 0,
    }));

    const interviews = applications
      .filter(
        (application: any) =>
          application.interview?.status === "scheduled"
      )
      .sort(
        (a: any, b: any) =>
          new Date(a.interview.scheduledAt).getTime() -
          new Date(b.interview.scheduledAt).getTime()
      );

    const upcomingInterviews = interviews.filter(
      (application: any) =>
        new Date(application.interview.scheduledAt) >= new Date()
    );

    res.status(200).json({
      success: true,
      message: "Employer dashboard fetched successfully.",
      data: {
        employer: {
          firstName: employer.firstName || "",
          companyName: employer.companyName || "",
        },
        stats: {
          activeJobs,
          draftJobs,
          closedJobs,
          totalJobs: jobs.length,
          totalApplications,
          shortlisted: applicationStats.shortlisted,
          reviewed: applicationStats.reviewed,
          pending: applicationStats.pending,
          rejected: applicationStats.rejected,
          accepted: applicationStats.accepted,
          interviews: interviews.length,
          upcomingInterviews: upcomingInterviews.length,
        },
        jobs: formattedJobs,
        applications,
        interviews,
        upcomingInterviews,
        sourcing: [],
        pipeline,
      },
    });
  } catch (error) {
    console.error("Employer dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load employer dashboard.",
      error:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
};

// ========================================
// UPDATE APPLICATION STATUS
// ========================================

export const updateEmployerApplicationStatus = async (
  req: EmployerRequest,
  res: Response
): Promise<void> => {
  try {
    const employer = req.employer;

    if (!employer?._id) {
      res.status(401).json({
        success: false,
        message: "Employer authentication required.",
      });
      return;
    }

    const { applicationId } = req.params as {
      applicationId: string;
    };

    const { status } = req.body as {
      status?: ApplicationStatus;
    };

    if (!Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
      return;
    }

    if (!status || !applicationStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        message: "Please provide a valid application status.",
      });
      return;
    }

    const employerJobs = await Job.find({
      employerId: employer._id,
    }).select("_id");

    const jobIds = employerJobs.map((job) => job._id);

    const application = await JobApplication.findOne({
      _id: applicationId,
      jobId: { $in: jobIds },
    });

    if (!application) {
      res.status(404).json({
        success: false,
        message: "Application not found.",
      });
      return;
    }

    const statusChanged = application.status !== status;

    if (statusChanged) {
      application.status = status;
      await application.save();

      const job = await Job.findById(application.jobId).select("title");
      const jobTitle = job?.title || "the position";

      const candidate = application as any;

      const companyName = employer.companyName || "the company";
      const candidateName = candidate.fullName || "Candidate";

      const statusMessages: Record<ApplicationStatus, string> = {
        pending: "Your application is now pending.",
        reviewed: "Your application has been reviewed by the employer.",
        shortlisted: "Congratulations! You have been shortlisted.",
        rejected:
          "Thank you for your interest. Unfortunately, your application was not selected.",
        accepted:
          "Congratulations! Your application has been accepted.",
      };

      const emailSent = await sendCandidateEmail({
        to: candidate.email,
        candidateName,
        subject: `Application Update - ${jobTitle}`,
        heading: `Your application status is now ${status}`,
        message: `Your application for ${jobTitle} at ${companyName} has been updated.`,
        details: statusMessages[status],
      });

      if (!emailSent) {
        console.error(
          `Application status email could not be sent for ${applicationId}`
        );
      }
    }

    const updatedApplication = await JobApplication.findById(
      application._id
    ).populate(
      "jobId",
      "title city state country employmentType"
    );

    res.status(200).json({
      success: true,
      message: statusChanged
        ? `Application status updated to ${status}.`
        : "Application status is already set to this value.",
      data: {
        application: updatedApplication,
      },
    });
  } catch (error) {
    console.error("Update application status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update application status.",
      error:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
};

// ========================================
// SCHEDULE INTERVIEW
// POST /applications/:applicationId/interview
// ========================================

export const scheduleEmployerInterview = async (
  req: EmployerRequest,
  res: Response
): Promise<void> => {
  try {
    const employer = req.employer;

    if (!employer?._id) {
      res.status(401).json({
        success: false,
        message: "Employer authentication required.",
      });
      return;
    }

    const { applicationId } = req.params as {
      applicationId: string;
    };

    if (!Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
      return;
    }

    const employerJobs = await Job.find({
      employerId: employer._id,
    }).select("_id");

    const jobIds = employerJobs.map((job) => job._id);

    const application = await JobApplication.findOne({
      _id: applicationId,
      jobId: { $in: jobIds },
    });

    if (!application) {
      res.status(404).json({
        success: false,
        message: "Application not found.",
      });
      return;
    }

    if (application.status !== "shortlisted") {
      res.status(400).json({
        success: false,
        message:
          "Only shortlisted candidates can be scheduled for an interview.",
      });
      return;
    }

    if (application.interview?.status === "scheduled") {
      res.status(409).json({
        success: false,
        message:
          "An interview is already scheduled for this candidate.",
      });
      return;
    }

    const validation = validateInterviewInput(
      req.body as InterviewInput
    );

    if (validation.error || !validation.data) {
      res.status(400).json({
        success: false,
        message: validation.error,
      });
      return;
    }

    application.set("interview", {
      ...validation.data,
      status: "scheduled",
      scheduledBy: employer._id,
    });

    await application.save();

    const job = await Job.findById(application.jobId).select("title");
    const jobTitle = job?.title || "the position";
    const interview = application.interview!;
    const candidate = application as any;

    const companyName = employer.companyName || "the company";
    const dateText = formatInterviewDate(interview.scheduledAt);

    const details =
      interview.mode === "online"
        ? `Interview date: ${dateText}\nMode: Online\nMeeting link: ${interview.meetingLink}`
        : `Interview date: ${dateText}\nMode: In-person\nInterview location: ${interview.location}`;

    const emailDetails = interview.notes
      ? `${details}\nAdditional instructions: ${interview.notes}`
      : details;

    const notificationMessage =
      `Your interview for ${jobTitle} at ${companyName} has been scheduled for ${dateText}. ` +
      `Mode: ${interview.mode}. ${details} ` +
      `${interview.notes ? `Notes: ${interview.notes}` : ""}`;

    const [notified, emailSent] = await Promise.all([
      createInterviewNotification(
        application,
        "interview_scheduled",
        "Interview Scheduled",
        notificationMessage
      ),

      sendCandidateEmail({
        to: candidate.email,
        candidateName: candidate.fullName || "Candidate",
        subject: `Interview Scheduled - ${jobTitle}`,
        heading: "Your interview has been scheduled",
        message: `Your interview for ${jobTitle} at ${companyName} has been scheduled.`,
        details: emailDetails,
      }),
    ]);

    const updatedApplication = await JobApplication.findById(
      application._id
    ).populate(
      "jobId",
      "title city state country employmentType"
    );

    res.status(201).json({
      success: true,
      message: "Interview scheduled successfully.",
      notifications: {
        inApp: notified,
        email: emailSent,
      },
      data: {
        application: updatedApplication,
      },
    });
  } catch (error) {
    console.error("Schedule interview error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to schedule interview.",
      error:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
};

// ========================================
// UPDATE / RESCHEDULE INTERVIEW
// PUT /applications/:applicationId/interview
// ========================================

export const updateEmployerInterview = async (
  req: EmployerRequest,
  res: Response
): Promise<void> => {
  try {
    const employer = req.employer;

    if (!employer?._id) {
      res.status(401).json({
        success: false,
        message: "Employer authentication required.",
      });
      return;
    }

    const { applicationId } = req.params as {
      applicationId: string;
    };

    if (!Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
      return;
    }

    const employerJobs = await Job.find({
      employerId: employer._id,
    }).select("_id");

    const jobIds = employerJobs.map((job) => job._id);

    const application = await JobApplication.findOne({
      _id: applicationId,
      jobId: { $in: jobIds },
    });

    if (!application) {
      res.status(404).json({
        success: false,
        message: "Application not found.",
      });
      return;
    }

    if (
      !application.interview ||
      application.interview.status !== "scheduled"
    ) {
      res.status(400).json({
        success: false,
        message:
          "There is no active scheduled interview to update.",
      });
      return;
    }

    const previousInterview = {
      scheduledAt: new Date(application.interview.scheduledAt).getTime(),
      mode: application.interview.mode,
      meetingLink: application.interview.meetingLink || "",
      location: application.interview.location || "",
      notes: application.interview.notes || "",
    };

    const validation = validateInterviewInput(
      req.body as InterviewInput,
      application.interview
    );

    if (validation.error || !validation.data) {
      res.status(400).json({
        success: false,
        message: validation.error,
      });
      return;
    }

    const newInterview = validation.data;

    const hasChanged =
      previousInterview.scheduledAt !== newInterview.scheduledAt.getTime() ||
      previousInterview.mode !== newInterview.mode ||
      previousInterview.meetingLink !== newInterview.meetingLink ||
      previousInterview.location !== newInterview.location ||
      previousInterview.notes !== newInterview.notes;

    if (!hasChanged) {
      res.status(200).json({
        success: true,
        message: "No interview changes were detected.",
        notifications: {
          inApp: false,
          email: false,
        },
        data: {
          application,
        },
      });
      return;
    }

    application.set("interview", {
      ...newInterview,
      status: "scheduled",
      scheduledBy: employer._id,
    });

    await application.save();

    const job = await Job.findById(application.jobId).select("title");
    const jobTitle = job?.title || "the position";

    const interview = application.interview!;
    const candidate = application as any;

    const companyName = employer.companyName || "the company";
    const dateText = formatInterviewDate(interview.scheduledAt);

    const details =
      interview.mode === "online"
        ? `Interview date: ${dateText}\nMode: Online\nMeeting link: ${interview.meetingLink}`
        : `Interview date: ${dateText}\nMode: In-person\nInterview location: ${interview.location}`;

    const emailDetails = interview.notes
      ? `${details}\nAdditional instructions: ${interview.notes}`
      : details;

    const notificationMessage =
      `Your interview for ${jobTitle} has been updated. ` +
      `New date and time: ${dateText}. Mode: ${interview.mode}. ${details} ` +
      `${interview.notes ? `Notes: ${interview.notes}` : ""}`;

    const [notified, emailSent] = await Promise.all([
      createInterviewNotification(
        application,
        "interview_updated",
        "Interview Updated",
        notificationMessage
      ),

      sendCandidateEmail({
        to: candidate.email,
        candidateName: candidate.fullName || "Candidate",
        subject: `Interview Updated - ${jobTitle}`,
        heading: "Your interview details have been updated",
        message: `The interview for ${jobTitle} at ${companyName} has been updated. Please check the new details below.`,
        details: emailDetails,
      }),
    ]);

    const updatedApplication = await JobApplication.findById(
      application._id
    ).populate(
      "jobId",
      "title city state country employmentType"
    );

    res.status(200).json({
      success: true,
      message: "Interview updated successfully.",
      notifications: {
        inApp: notified,
        email: emailSent,
      },
      data: {
        application: updatedApplication,
      },
    });
  } catch (error) {
    console.error("Update interview error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update interview.",
      error:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
};

// ========================================
// CANCEL OR COMPLETE INTERVIEW
// PATCH /applications/:applicationId/interview/status
// ========================================

export const updateEmployerInterviewStatus = async (
  req: EmployerRequest,
  res: Response
): Promise<void> => {
  try {
    const employer = req.employer;

    if (!employer?._id) {
      res.status(401).json({
        success: false,
        message: "Employer authentication required.",
      });
      return;
    }

    const companyName = employer.companyName || "the company";

    const { applicationId } = req.params as {
      applicationId: string;
    };

    const { status } = req.body as {
      status?: InterviewStatus;
    };

    if (!Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid application ID.",
      });
      return;
    }

    if (status !== "cancelled" && status !== "completed") {
      res.status(400).json({
        success: false,
        message: "Status must be cancelled or completed.",
      });
      return;
    }

    const employerJobs = await Job.find({
      employerId: employer._id,
    }).select("_id");

    const jobIds = employerJobs.map((job) => job._id);

    const application = await JobApplication.findOne({
      _id: applicationId,
      jobId: { $in: jobIds },
    });

    if (!application) {
      res.status(404).json({
        success: false,
        message: "Application not found.",
      });
      return;
    }

    if (
      !application.interview ||
      application.interview.status !== "scheduled"
    ) {
      res.status(400).json({
        success: false,
        message: "No active scheduled interview was found.",
      });
      return;
    }

    application.interview.status = status;
    await application.save();

    const job = await Job.findById(application.jobId).select("title");
    const jobTitle = job?.title || "the position";

    const candidate = application as any;
    const dateText = formatInterviewDate(
      application.interview.scheduledAt
    );

    const isCancelled = status === "cancelled";

    const notificationType: NotificationType = isCancelled
      ? "interview_cancelled"
      : "interview_completed";

    const notificationTitle = isCancelled
      ? "Interview Cancelled"
      : "Interview Completed";

    const notificationMessage = isCancelled
      ? `Your interview for ${jobTitle}, scheduled for ${dateText}, has been cancelled by ${companyName}.`
      : `Your interview for ${jobTitle}, scheduled for ${dateText}, has been marked as completed.`;

    const emailSubject = isCancelled
      ? `Interview Cancelled - ${jobTitle}`
      : `Interview Completed - ${jobTitle}`;

    const emailHeading = isCancelled
      ? "Your interview has been cancelled"
      : "Your interview has been completed";

    const emailMessage = isCancelled
      ? `Your interview for ${jobTitle} at ${companyName}, scheduled for ${dateText}, has been cancelled. Please contact the employer if you need further information.`
      : `Your interview for ${jobTitle} at ${companyName}, scheduled for ${dateText}, has been marked as completed. Thank you for attending.`;

    const [notified, emailSent] = await Promise.all([
      createInterviewNotification(
        application,
        notificationType,
        notificationTitle,
        notificationMessage
      ),

      sendCandidateEmail({
        to: candidate.email,
        candidateName: candidate.fullName || "Candidate",
        subject: emailSubject,
        heading: emailHeading,
        message: emailMessage,
        details: `Position: ${jobTitle}\nCompany: ${companyName}\nInterview date: ${dateText}`,
      }),
    ]);

    res.status(200).json({
      success: true,
      message: isCancelled
        ? "Interview cancelled successfully."
        : "Interview marked as completed successfully.",
      notifications: {
        inApp: notified,
        email: emailSent,
      },
      data: {
        application,
      },
    });
  } catch (error) {
    console.error("Update interview status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update interview status.",
      error:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
};
