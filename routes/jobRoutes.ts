
import { Router } from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import seekerAuthMiddleware from "../middleware/seekerAuthMiddleware.js";

import {
  createJob,
  getAllJobs,
  getEmployerJobs,
  getJobById,
  updateJob,
  deleteJob,
  updateJobStatus,
  toggleSaveJob,
  getSavedJobs,
} from "../controllers/jobController.js";

const router = Router();

// ========================================
// PUBLIC ROUTES
// ========================================

// Get all published jobs
router.get("/", getAllJobs);

// ========================================
// PROTECTED SEEKER ROUTES
// ========================================

// Get saved jobs
// Keep this BEFORE /:id
router.get("/saved", seekerAuthMiddleware, getSavedJobs);

// Save or remove a job
router.post("/:jobId/save", seekerAuthMiddleware, toggleSaveJob);

// ========================================
// PROTECTED EMPLOYER ROUTES
// ========================================

// Create a new job
router.post("/create", authMiddleware, createJob);

// Get jobs belonging to logged-in employer
router.get("/employer", authMiddleware, getEmployerJobs);

// Update an existing job
router.put("/:id", authMiddleware, updateJob);

// Delete an existing job
router.delete("/:id", authMiddleware, deleteJob);

// Update job status
router.patch("/:id/status", authMiddleware, updateJobStatus);

// ========================================
// JOB DETAILS
// ========================================

// Get individual published job details
router.get("/:id", getJobById);

export default router;
