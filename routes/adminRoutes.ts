
import { Router } from "express";

import {
  createAdmin,
  adminLogin,
  getAllJobseekers,
} from "../controllers/adminController.js";

import {
  getAdminDashboardOverview,
} from "../controllers/adminDashboardController.js";

import {
  getAdminAnalytics,
} from "../controllers/adminAnalyticsController.js";

import {
  getAllAdminJobs,
} from "../controllers/adminJobController.js";

import {
  getAllAdminApplications,
} from "../controllers/adminApplicationController.js";

import adminAuth from "../middleware/adminAuth.js";

const router = Router();

// ========================================
// ADMIN AUTHENTICATION
// ========================================

router.post("/setup", createAdmin);
router.post("/login", adminLogin);

// ========================================
// ADMIN DASHBOARD
// ========================================

router.get(
  "/dashboard/overview",
  adminAuth,
  getAdminDashboardOverview
);

// ========================================
// ADMIN ANALYTICS
// ========================================

router.get(
  "/analytics",
  adminAuth,
  getAdminAnalytics
);

// ========================================
// JOBSEEKER MANAGEMENT
// ========================================

router.get(
  "/jobseekers",
  adminAuth,
  getAllJobseekers
);

// ========================================
// JOB LISTING MANAGEMENT (READ ONLY)
// ========================================

router.get(
  "/jobs",
  adminAuth,
  getAllAdminJobs
);

// ========================================
// JOB APPLICATION MANAGEMENT (READ ONLY)
// ========================================

router.get(
  "/applications",
  adminAuth,
  getAllAdminApplications
);

export default router;
