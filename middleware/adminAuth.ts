
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import Admin from "../models/Admin.js";

interface AdminJwtPayload {
  id: string;
  role: string;
  accountType?: string;
}

const adminAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Admin authentication required.",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Admin token is missing.",
      });
      return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const decoded = jwt.verify(
      token,
      secret
    ) as AdminJwtPayload;

    if (
      decoded.role !== "admin" ||
      decoded.accountType !== "admin"
    ) {
      res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
      return;
    }

    const admin = await Admin.findById(decoded.id);

    if (!admin || !admin.isActive) {
      res.status(403).json({
        success: false,
        message: "Admin account is not active.",
      });
      return;
    }

    next();
  } catch (error) {
    console.error("ADMIN AUTH ERROR:", error);

    res.status(401).json({
      success: false,
      message: "Invalid or expired admin token.",
    });
  }
};

export default adminAuthMiddleware;
