
import { Router } from "express";

import {
  createAdmin,
  adminLogin,
} from "../controllers/adminController.js";

const router = Router();

// Initial admin setup and login
router.post("/setup", createAdmin);
router.post("/login", adminLogin);

export default router;
