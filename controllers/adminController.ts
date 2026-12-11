
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import Admin from "../models/Admin.js";
import User from "../models/User.js";

// ========================================
// GENERATE ADMIN TOKEN
// ========================================

const generateAdminToken = (adminId: string): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return jwt.sign(
    {
      id: adminId,
      role: "admin",
      accountType: "admin",
    },
    secret,
    { expiresIn: "1d" }
  );
};
// ========================================
// GET ALL JOBSEEKERS
// ========================================

export const getAllJobseekers = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const jobseekers = await User.find({ role: "seeker" })
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      message: "Jobseekers fetched successfully.",
      data: {
        total: jobseekers.length,
        jobseekers,
      },
    });
  } catch (error) {
    console.error("GET ALL JOBSEEKERS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch jobseekers.",
    });
  }
};

// ========================================
// ADMIN RESPONSE
// ========================================

const adminResponse = (admin: any) => ({
  id: admin._id,
  name: admin.name,
  email: admin.email,
  role: admin.role,
  isActive: admin.isActive,
});

// ========================================
// CREATE ADMIN
// ========================================

export const createAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || !email || !password) {
      res.status(400).json({
        success: false,
        message: "Name, email and password are required.",
      });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
      return;
    }

    if (typeof password !== "string" || password.length < 8) {
      res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
      return;
    }

    const existingAdmin = await Admin.findOne({
      email: normalizedEmail,
    });

    if (existingAdmin) {
      res.status(409).json({
        success: false,
        message: "Admin email already exists.",
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await Admin.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "admin",
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Admin created successfully.",
      data: {
        admin: adminResponse(admin),
      },
    });
  } catch (error: unknown) {
    console.error("CREATE ADMIN ERROR:", error);

    const err = error as { code?: number };

    if (err.code === 11000) {
      res.status(409).json({
        success: false,
        message: "Admin email already exists.",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// ========================================
// ADMIN LOGIN
// ========================================

export const adminLogin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body ?? {};

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const admin = await Admin.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!admin) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    if (!admin.isActive) {
      res.status(403).json({
        success: false,
        message: "Admin account is disabled.",
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(
      String(password),
      admin.password
    );

    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    const token = generateAdminToken(admin._id.toString());

    res.status(200).json({
      success: true,
      message: "Admin login successful.",
      data: {
        token,
        admin: adminResponse(admin),
      },
    });
  } catch (error) {
    console.error("ADMIN LOGIN ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
