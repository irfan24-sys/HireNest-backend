
import { Router, type RequestHandler } from "express";
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../controllers/notificationController.js";
import seekerAuthMiddleware from "../middleware/seekerAuthMiddleware.js";

const router = Router();

// Get notifications for the logged-in job seeker
router.get(
  "/",
  seekerAuthMiddleware,
  getMyNotifications as RequestHandler
);

// Mark a specific notification as read
router.patch(
  "/:notificationId/read",
  seekerAuthMiddleware,
  markNotificationAsRead as RequestHandler
);

// Mark all notifications as read
router.patch(
  "/read-all",
  seekerAuthMiddleware,
  markAllNotificationsAsRead as RequestHandler
);

export default router;
