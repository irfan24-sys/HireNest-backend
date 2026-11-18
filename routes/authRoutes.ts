
import { Router } from "express";

import {
  registerUser,
  loginUser,
  getMe,
} from "../controllers/authController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

// User registration
router.post("/register", registerUser);

// User login
router.post("/login", loginUser);

// Get logged-in user
router.get("/me", authMiddleware, getMe);

export default router;
