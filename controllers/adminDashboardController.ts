
import type { Request, Response } from "express";

import User from "../models/User.js";
import Employer from "../models/Employer.js";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";

const getAdminDashboardOverview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      totalJobseekers,
      totalEmployers,
      pendingEmployers,
      activeEmployers,
      suspendedEmployers,
      rejectedEmployers,
      totalJobs,
      publishedJobs,
      draftJobs,
      closedJobs,
      totalApplications,
      pendingApplications,
      reviewedApplications,
      shortlistedApplications,
      acceptedApplications,
      rejectedApplications,
      recentJobseekers,
      recentEmployers,
      recentJobs,
      recentApplications,
      userTrends,
      employerTrends,
      jobTrends,
      applicationTrends,
    ] = await Promise.all([
      User.countDocuments(),
      Employer.countDocuments(),
      Employer.countDocuments({ status: "pending" }),
      Employer.countDocuments({ status: "active" }),
      Employer.countDocuments({ status: "suspended" }),
      Employer.countDocuments({ status: "rejected" }),

      Job.countDocuments(),
      Job.countDocuments({ status: "published" }),
      Job.countDocuments({ status: "draft" }),
      Job.countDocuments({ status: "closed" }),

      JobApplication.countDocuments(),
      JobApplication.countDocuments({ status: "pending" }),
      JobApplication.countDocuments({ status: "reviewed" }),
      JobApplication.countDocuments({ status: "shortlisted" }),
      JobApplication.countDocuments({ status: "accepted" }),
      JobApplication.countDocuments({ status: "rejected" }),

      User.find()
        .select("name email location headline createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      Employer.find()
        .select("firstName lastName email companyName companyLogo industry city state status createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      Job.find()
        .select("title department employmentType city state status createdAt employerId")
        .populate("employerId", "companyName companyLogo")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      JobApplication.find()
        .select("fullName email status createdAt jobId applicantId")
        .populate("jobId", "title")
        .populate("applicantId", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      User.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Employer.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Job.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      JobApplication.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const monthlyLabels: string[] = [];

    for (let i = 0; i < 6; i++) {
      const date = new Date(sixMonthsAgo);
      date.setMonth(sixMonthsAgo.getMonth() + i);

      monthlyLabels.push(
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      );
    }

    const formatTrend = (data: { _id: string; count: number }[]) => {
      const countMap = new Map(
        data.map((item) => [item._id, item.count])
      );

      return monthlyLabels.map((month) => ({
        month,
        count: countMap.get(month) || 0,
      }));
    };

    res.status(200).json({
      success: true,
      message: "Admin dashboard data fetched successfully",

      data: {
        overview: {
          jobseekers: {
            total: totalJobseekers,
          },

          employers: {
            total: totalEmployers,
            pending: pendingEmployers,
            active: activeEmployers,
            suspended: suspendedEmployers,
            rejected: rejectedEmployers,
          },

          jobs: {
            total: totalJobs,
            published: publishedJobs,
            draft: draftJobs,
            closed: closedJobs,
          },

          applications: {
            total: totalApplications,
            pending: pendingApplications,
            reviewed: reviewedApplications,
            shortlisted: shortlistedApplications,
            accepted: acceptedApplications,
            rejected: rejectedApplications,
          },
        },

        trends: {
          jobseekers: formatTrend(userTrends),
          employers: formatTrend(employerTrends),
          jobs: formatTrend(jobTrends),
          applications: formatTrend(applicationTrends),
        },

        recent: {
          jobseekers: recentJobseekers,
          employers: recentEmployers,
          jobs: recentJobs,
          applications: recentApplications,
        },
      },
    });
  } catch (error) {
    console.error("ADMIN DASHBOARD ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch admin dashboard data",
    });
  }
};

export { getAdminDashboardOverview };
