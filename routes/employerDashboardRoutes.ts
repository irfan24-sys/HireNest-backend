
import { Router, type RequestHandler } from "express";

import {
  getEmployerDashboard,
  updateEmployerApplicationStatus,
  scheduleEmployerInterview,
  updateEmployerInterview,
  updateEmployerInterviewStatus,
} from "../controllers/employerDashboardController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

// Employer dashboard
router.get(
  "/dashboard",
  authMiddleware,
  getEmployerDashboard as RequestHandler
);

// Update candidate application status
router.patch(
  "/applications/:applicationId/status",
  authMiddleware,
  updateEmployerApplicationStatus as RequestHandler
);

// Schedule an interview
router.post(
  "/applications/:applicationId/interview",
  authMiddleware,
  scheduleEmployerInterview as RequestHandler
);

// Reschedule or update interview details
router.put(
  "/applications/:applicationId/interview",
  authMiddleware,
  updateEmployerInterview as RequestHandler
);

// Cancel or complete an interview
router.patch(
  "/applications/:applicationId/interview/status",
  authMiddleware,
  updateEmployerInterviewStatus as RequestHandler
);

export default router;
