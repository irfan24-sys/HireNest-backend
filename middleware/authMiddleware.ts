
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import Employer from "../models/Employer.js";

declare global {
  namespace Express {
    interface Request {
      employer?: Awaited<ReturnType<typeof Employer.findById>>;
    }
  }
}

interface EmployerJwtPayload {
  id: string;
  role: string;
}

const employerAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Please login as an employer.",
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

    const decoded = jwt.verify(token, secret) as EmployerJwtPayload;

    if (decoded.role !== "employer") {
      res.status(403).json({
        success: false,
        message: "Only employers can access this resource.",
      });
      return;
    }

    // Find employer directly in the employers collection
    const employer = await Employer.findById(decoded.id);

    if (!employer) {
      res.status(401).json({
        success: false,
        message: "Employer account not found.",
      });
      return;
    }

    if (employer.status !== "active") {
      res.status(403).json({
        success: false,
        message: "Your account is not active.",
        status: employer.status,
      });
      return;
    }

    req.employer = employer;

    next();
  } catch (error) {
    console.error("Employer authentication error:", error);

    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};

export default employerAuthMiddleware;
