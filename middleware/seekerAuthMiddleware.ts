
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User, { IUser } from "../models/User.js";

declare global {
  namespace Express {
    interface Request {
      seeker?: IUser | null;
    }
  }
}

interface SeekerJwtPayload {
  id: string;
}

const seekerAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Please login as a job seeker.",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication token is missing.",
      });
      return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const decoded = jwt.verify(token, secret) as SeekerJwtPayload;

    const seeker = await User.findById(decoded.id);

    if (!seeker) {
      res.status(401).json({
        success: false,
        message: "Job seeker account not found.",
      });
      return;
    }

    if (seeker.role !== "seeker") {
      res.status(403).json({
        success: false,
        message: "Only job seekers can apply for jobs.",
      });
      return;
    }

    req.seeker = seeker;
    next();
  } catch (error) {
    console.error("Seeker authentication error:", error);

    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};

export default seekerAuthMiddleware;
