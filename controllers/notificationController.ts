
import { Request, Response } from "express";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";

type SeekerRequest = Request & {
  seeker?: {
    _id: mongoose.Types.ObjectId;
  } | null;
};

// ========================================
// GET LOGGED-IN SEEKER NOTIFICATIONS
// ========================================

export const getMyNotifications = async (
  req: SeekerRequest,
  res: Response
): Promise<void> => {
  try {
    const seekerId = req.seeker?._id;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Job seeker authentication required.",
      });
      return;
    }

    const notifications = await Notification.find({
      recipientId: seekerId,
    })
      .populate({
        path: "applicationId",
        select: "fullName status jobId",
        populate: {
          path: "jobId",
          select: "title",
        },
      })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipientId: seekerId,
      isRead: false,
    });

    res.status(200).json({
      success: true,
      message: "Notifications fetched successfully.",
      unreadCount,
      total: notifications.length,
      notifications,
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications.",
    });
  }
};

// ========================================
// MARK ONE NOTIFICATION AS READ
// ========================================

export const markNotificationAsRead = async (
  req: SeekerRequest,
  res: Response
): Promise<void> => {
  try {
    const seekerId = req.seeker?._id;
    const notificationId = Array.isArray(req.params.notificationId)
      ? req.params.notificationId[0]
      : req.params.notificationId;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Job seeker authentication required.",
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
      return;
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: notificationId,
        recipientId: seekerId,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      {
        new: true,
      }
    );

    if (!notification) {
      res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notification.",
    });
  }
};

// ========================================
// MARK ALL NOTIFICATIONS AS READ
// ========================================

export const markAllNotificationsAsRead = async (
  req: SeekerRequest,
  res: Response
): Promise<void> => {
  try {
    const seekerId = req.seeker?._id;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Job seeker authentication required.",
      });
      return;
    }

    const result = await Notification.updateMany(
      {
        recipientId: seekerId,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notifications.",
    });
  }
};
