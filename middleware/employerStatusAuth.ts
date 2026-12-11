
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import Employer from "../models/Employer.js";

interface EmployerJwtPayload {
  id: string;
  role: string;
}

const employerStatusAuth = async (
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

    const employer = await Employer.findById(decoded.id);

    if (!employer) {
      res.status(404).json({
        success: false,
        message: "Employer account not found.",
      });
      return;
    }

    // Important: Do not check employer.status here.
    // Pending, active, suspended and rejected employers
    // can all check their account status.

    req.employer = employer;

    next();
  } catch (error) {
    console.error("Employer status authentication error:", error);

    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};

export default employerStatusAuth;
