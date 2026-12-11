
import { Router } from "express";

// ========================================
// EMPLOYER CONTROLLER
// ========================================

import {
  employerRegister,
  employerLogin,
  updateEmployerProfile,
  updateEmployerStatus,
  getPublicCompanies,
  getPublicCompanyById,
  getCandidates,
  getCandidateDetails,
  getEmployerProfile,
  getAllEmployers,
  getEmployerAccountStatus,
} from "../controllers/employerController.js";

// ========================================
// EMPLOYER DASHBOARD CONTROLLER
// ========================================

import {
  updateEmployerApplicationStatus,
  scheduleEmployerInterview,
  updateEmployerInterview,
  updateEmployerInterviewStatus,
} from "../controllers/employerDashboardController.js";

// ========================================
// COMPANY REVIEW CONTROLLER
// ========================================

import {
  createCompanyReview,
  getCompanyReviews,
  getMyCompanyReview,
  updateCompanyReview,
  deleteCompanyReview,
} from "../controllers/companyReviewController.js";

// ========================================
// MIDDLEWARE
// ========================================

import adminAuthMiddleware from "../middleware/adminAuth.js";
import employerAuthMiddleware from "../middleware/authMiddleware.js";
import seekerAuthMiddleware from "../middleware/seekerAuthMiddleware.js";
import employerStatusAuth from "../middleware/employerStatusAuth.js";

// ========================================
// CONFIG
// ========================================

import companyLogoUpload from "../config/companyLogoUpload.js";

const router = Router();

// ========================================
// PUBLIC COMPANY DIRECTORY
// ========================================

router.get("/companies", getPublicCompanies);
router.get("/companies/:id", getPublicCompanyById);

// ========================================
// COMPANY REVIEWS
// ========================================

// Public: Get all company reviews
router.get(
  "/companies/:id/reviews",
  getCompanyReviews
);

// Seeker: Submit a company review
router.post(
  "/companies/:id/reviews",
  seekerAuthMiddleware,
  createCompanyReview
);

// Seeker: Get own review
router.get(
  "/companies/:id/my-review",
  seekerAuthMiddleware,
  getMyCompanyReview
);

// Seeker: Update own review
router.put(
  "/reviews/:reviewId",
  seekerAuthMiddleware,
  updateCompanyReview
);

// Seeker: Delete own review
router.delete(
  "/reviews/:reviewId",
  seekerAuthMiddleware,
  deleteCompanyReview
);

// ========================================
// EMPLOYER REGISTRATION & LOGIN
// ========================================

router.post("/register", employerRegister);
router.post("/login", employerLogin);

// ========================================
// EMPLOYER ACCOUNT STATUS
// ========================================

router.get(
  "/account-status",
  employerStatusAuth,
  getEmployerAccountStatus
);

// ========================================
// EMPLOYER PROFILE
// ========================================

router.get(
  "/profile",
  employerAuthMiddleware,
  getEmployerProfile
);

router.put(
  "/profile",
  employerAuthMiddleware,
  companyLogoUpload.single("companyLogo"),
  updateEmployerProfile
);

// ========================================
// CANDIDATE DIRECTORY
// ========================================

router.get("/candidates", getCandidates);

router.get(
  "/candidates/:id",
  employerAuthMiddleware,
  getCandidateDetails
);

// ========================================
// ADMIN EMPLOYER VERIFICATION
// ========================================

router.get(
  "/admin/all",
  adminAuthMiddleware,
  getAllEmployers
);

router.patch(
  "/:id/status",
  adminAuthMiddleware,
  updateEmployerStatus
);

// ========================================
// EMPLOYER APPLICATION MANAGEMENT
// ========================================

router.patch(
  "/applications/:applicationId/status",
  employerAuthMiddleware,
  updateEmployerApplicationStatus as any
);

// ========================================
// EMPLOYER INTERVIEW MANAGEMENT
// ========================================

router.post(
  "/applications/:applicationId/interview",
  employerAuthMiddleware,
  scheduleEmployerInterview as any
);

router.put(
  "/applications/:applicationId/interview",
  employerAuthMiddleware,
  updateEmployerInterview as any
);

router.patch(
  "/applications/:applicationId/interview/status",
  employerAuthMiddleware,
  updateEmployerInterviewStatus as any
);

export default router;
