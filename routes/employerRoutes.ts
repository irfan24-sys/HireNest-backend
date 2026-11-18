
import { Router } from "express";

import {
  employerRegister,
  employerLogin,
} from "../controllers/employerController";

const router = Router();

// Employer registration
router.post("/register", employerRegister);

// Employer login
router.post("/login", employerLogin);

export default router;
