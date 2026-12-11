
import express from "express";

import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/seekerProfileController";

import seekerAuthMiddleware from "../middleware/seekerAuthMiddleware";
import profileUpload from "../middleware/profileUpload";

const router = express.Router();

router.get(
  "/me",
  seekerAuthMiddleware,
  getMyProfile
);

router.put(
  "/me",
  seekerAuthMiddleware,
  profileUpload.single("profileImage"),
  updateMyProfile
);

export default router;
