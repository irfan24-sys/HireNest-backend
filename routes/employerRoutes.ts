
import { Router } from "express";

import {
  employerRegister,
  employerLogin,
  updateEmployerStatus,
} from "../controllers/employerController.js";

import adminAuthMiddleware from "../middleware/adminAuth.js";

const router = Router();

// ========================================
// EMPLOYER REGISTRATION
// ========================================

router.post("/register", employerRegister);

// ========================================
// EMPLOYER LOGIN
// ========================================

router.post("/login", employerLogin);

// ========================================
// ADMIN EMPLOYER VERIFICATION
// ========================================

// Admin can approve, reject, or suspend an employer
router.patch(
  "/:id/status",
  adminAuthMiddleware,
  updateEmployerStatus
);

export default router;
