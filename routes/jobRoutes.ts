
import { Router } from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  createJob,
  getAllJobs,
  getEmployerJobs,
  getJobById,
  updateJob,
  deleteJob,
  updateJobStatus,
} from "../controllers/jobController.js";

const router = Router();

// ========================================
// PUBLIC ROUTES
// ========================================

// Get all published jobs
router.get("/", getAllJobs);

// Get individual published job details.
// The controller also allows an owner to view their own draft/closed job.
router.get("/:id", getJobById);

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

// Update job status (draft, published, closed)
router.patch("/:id/status", authMiddleware, updateJobStatus);

export default router;
