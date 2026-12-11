import { Router } from "express";

import {
  applyForJob,
  getMyApplications,
} from "../controllers/jobApplicationController.js";

import authMiddleware from "../middleware/seekerAuthMiddleware.js";
import uploadResume from "../middleware/uploadResume.js";

const router = Router();

router.post(
  "/",
  authMiddleware,
  uploadResume.single("resume"),
  applyForJob
);
router.get(
  "/my-applications",
  authMiddleware,
  getMyApplications
);

export default router;