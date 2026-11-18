
import { Router } from "express";

import {
  registerUser,
  loginUser,
} from "../controllers/authController.js";

const router = Router();

// Registration
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

export default router;
