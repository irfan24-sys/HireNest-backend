
import type { Request, Response } from "express";

import User from "../models/User.js";
import Employer from "../models/Employer.js";
import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";

export const getAdminAnalytics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // Get the current date
    const currentDate = new Date();

    // Start date: beginning of the month, five months before current month
    // This gives us the current month and previous five months.
    const startDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() - 5,
      1
    );

    // --------------------------------------------------
    // 1. OVERVIEW STATISTICS
    // --------------------------------------------------

    const [
      totalJobseekers,
      totalEmployers,
      totalJobs,
      totalApplications,
    ] = await Promise.all([
      User.countDocuments(),
      Employer.countDocuments(),
      Job.countDocuments(),
      JobApplication.countDocuments(),
    ]);

    // --------------------------------------------------
    // 2. MONTHLY GROWTH TRENDS
    // --------------------------------------------------

    const [
      jobseekerTrends,
      employerTrends,
      jobTrends,
      applicationTrends,
    ] = await Promise.all([
      User.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Employer.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Job.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      JobApplication.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Convert aggregation results into easy-to-use maps
    const createTrendMap = (
      results: { _id: string; count: number }[]
    ): Record<string, number> => {
      const map: Record<string, number> = {};

      results.forEach((item) => {
        map[item._id] = item.count;
      });

      return map;
    };

    const jobseekerMap = createTrendMap(jobseekerTrends);
    const employerMap = createTrendMap(employerTrends);
    const jobMap = createTrendMap(jobTrends);
    const applicationMap = createTrendMap(applicationTrends);

    // Generate all six months, including months with zero records
    const trends = [];

    for (let i = 0; i < 6; i++) {
      const monthDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - 5 + i,
        1
      );

      const year = monthDate.getFullYear();
      const month = String(monthDate.getMonth() + 1).padStart(2, "0");

      const monthKey = `${year}-${month}`;

      const monthLabel = monthDate.toLocaleString("en-US", {
        month: "short",
        year: "numeric",
      });

      trends.push({
        month: monthLabel,
        jobseekers: jobseekerMap[monthKey] || 0,
        employers: employerMap[monthKey] || 0,
        jobs: jobMap[monthKey] || 0,
        applications: applicationMap[monthKey] || 0,
      });
    }

    // --------------------------------------------------
    // 3. EMPLOYER STATUS DISTRIBUTION
    // --------------------------------------------------

    const employerStatus = await Employer.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // --------------------------------------------------
    // 4. JOB STATUS DISTRIBUTION
    // --------------------------------------------------

    const jobStatus = await Job.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // --------------------------------------------------
    // 5. APPLICATION STATUS DISTRIBUTION
    // --------------------------------------------------

    const applicationStatus = await JobApplication.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // --------------------------------------------------
    // 6. INDUSTRY DISTRIBUTION
    // --------------------------------------------------

    const industries = await Employer.aggregate([
      {
        $group: {
          _id: {
            $cond: [
              {
                $eq: [
                  {
                    $trim: {
                      input: { $ifNull: ["$industry", ""] },
                    },
                  },
                  "",
                ],
              },
              "Not specified",
              {
                $trim: {
                  input: "$industry",
                },
              },
            ],
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
      {
        $limit: 10,
      },
    ]);

    // --------------------------------------------------
    // 7. FINAL RESPONSE
    // --------------------------------------------------

    res.status(200).json({
      success: true,
      message: "Admin analytics fetched successfully",

      data: {
        overview: {
          jobseekers: totalJobseekers,
          employers: totalEmployers,
          jobs: totalJobs,
          applications: totalApplications,
        },

        trends,

        distributions: {
          employerStatus: employerStatus.map((item) => ({
            name: item._id || "Unknown",
            value: item.count,
          })),

          jobStatus: jobStatus.map((item) => ({
            name: item._id || "Unknown",
            value: item.count,
          })),

          applicationStatus: applicationStatus.map((item) => ({
            name: item._id || "Unknown",
            value: item.count,
          })),

          industries: industries.map((item) => ({
            name: item._id || "Not specified",
            value: item.count,
          })),
        },
      },
    });
  } catch (error) {
    console.error("Admin Analytics Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch admin analytics",
      error:
        error instanceof Error
          ? error.message
          : "Internal server error",
    });
  }
};
