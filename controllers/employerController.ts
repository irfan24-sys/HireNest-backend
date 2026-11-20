
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import Employer from "../models/Employer.js";

// ========================================
// GENERATE EMPLOYER JWT
// ========================================

const generateEmployerToken = (employerId: string): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }

  return jwt.sign(
    {
      id: employerId,
      role: "employer",
      accountType: "employer",
    },
    secret,
    { expiresIn: "1d" }
  );
};

// ========================================
// EMPLOYER RESPONSE DATA
// ========================================

const employerResponse = (employer: any) => ({
  id: employer._id,
  role: "employer",

  firstName: employer.firstName,
  lastName: employer.lastName,
  email: employer.email,
  jobTitle: employer.jobTitle,
  phone: employer.phone,

  companyName: employer.companyName,
  companyEmail: employer.companyEmail,
  companyWebsite: employer.companyWebsite,
  companyLogo: employer.companyLogo,
  industry: employer.industry,
  companySize: employer.companySize,
  companyDescription: employer.companyDescription,

  country: employer.country,
  state: employer.state,
  city: employer.city,
  address: employer.address,

  status: employer.status,

  createdAt: employer.createdAt,
  updatedAt: employer.updatedAt,
});

// ========================================
// EMPLOYER REGISTRATION
// ========================================

export const employerRegister = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    console.log("EMPLOYER REGISTER API CALLED");

    const {
      firstName,
      lastName,
      jobTitle,
      email,
      password,
      confirmPassword,
      phone,
      companyName,
      companyEmail,
      companyWebsite,
      industry,
      companySize,
      companyDescription,
      country,
      state,
      city,
      address,
    } = req.body ?? {};

    // 1. Validate required fields

    const requiredFields: Record<string, unknown> = {
      firstName,
      jobTitle,
      email,
      password,
      phone,
      companyName,
      companyEmail,
      industry,
      country,
      state,
      city,
    };

    const missingFields = Object.entries(requiredFields)
      .filter(
        ([, value]) =>
          value === undefined ||
          value === null ||
          String(value).trim() === ""
      )
      .map(([key]) => key);

    if (missingFields.length > 0) {
      res.status(400).json({
        success: false,
        message: "Please provide all required employer and company details.",
        missingFields,
      });
      return;
    }

    // 2. Normalize email addresses

    const normalizedEmail = String(email).trim().toLowerCase();

    const normalizedCompanyEmail = String(companyEmail)
      .trim()
      .toLowerCase();

    // 3. Validate email addresses

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailRegex.test(normalizedEmail) ||
      !emailRegex.test(normalizedCompanyEmail)
    ) {
      res.status(400).json({
        success: false,
        message: "Please enter valid email addresses.",
      });
      return;
    }

    // 4. Validate password

    if (
      typeof password !== "string" ||
      password.length < 8
    ) {
      res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
      return;
    }

    if (
      confirmPassword === undefined ||
      password !== confirmPassword
    ) {
      res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
      return;
    }

    // 5. Validate company size

    const validCompanySizes = [
      "1-10",
      "11-50",
      "51-200",
      "201-500",
      "501-1000",
      "1000+",
    ];

    if (
      companySize &&
      !validCompanySizes.includes(String(companySize).trim())
    ) {
      res.status(400).json({
        success: false,
        message: "Please select a valid company size.",
      });
      return;
    }

    // 6. Check existing employer email

    const existingEmployer = await Employer.findOne({
      email: normalizedEmail,
    });

    if (existingEmployer) {
      res.status(409).json({
        success: false,
        message: "This email is already registered as an employer.",
      });
      return;
    }

    // 7. Hash password

    const hashedPassword = await bcrypt.hash(password, 12);

    // 8. Create employer directly in employers collection

    const employer = await Employer.create({
      role: "employer",

      firstName: String(firstName).trim(),
      lastName: lastName ? String(lastName).trim() : "",

      email: normalizedEmail,
      password: hashedPassword,

      jobTitle: String(jobTitle).trim(),
      phone: String(phone).trim(),

      companyName: String(companyName).trim(),
      companyEmail: normalizedCompanyEmail,

      companyWebsite: companyWebsite
        ? String(companyWebsite).trim()
        : "",

      industry: String(industry).trim(),

      companySize: companySize
        ? String(companySize).trim()
        : undefined,

      companyDescription: companyDescription
        ? String(companyDescription).trim()
        : "",

      country: String(country).trim(),
      state: String(state).trim(),
      city: String(city).trim(),

      address: address
        ? String(address).trim()
        : "",

      // All new employers require admin approval
      status: "pending",
    });

    console.log("EMPLOYER REGISTERED SUCCESSFULLY");
    console.log("Employer ID:", employer._id);

    // 9. Return success response

    res.status(201).json({
      success: true,
      message: "Employer registered successfully. Waiting for admin approval.",
      data: {
        employer: employerResponse(employer),
      },
    });

  } catch (error: unknown) {
    console.error("EMPLOYER REGISTRATION ERROR:", error);

    const err = error as {
      code?: number;
      name?: string;
      message?: string;
    };

    if (err.code === 11000) {
      res.status(409).json({
        success: false,
        message: "This employer email is already registered.",
      });
      return;
    }

    if (err.name === "ValidationError") {
      res.status(400).json({
        success: false,
        message: err.message,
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
// EMPLOYER LOGIN
// ========================================

export const employerLogin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body ?? {};

    // 1. Validate required fields

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
      return;
    }

    // 2. Normalize email

    const normalizedEmail = String(email).trim().toLowerCase();

    // 3. Find employer and include password

    const employer = await Employer.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!employer) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    // 4. Compare password

    const isPasswordValid = await bcrypt.compare(
      String(password),
      employer.password
    );

    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    // 5. Generate employer JWT

    const token = generateEmployerToken(
      employer._id.toString()
    );

    // 6. Login successful
    // Pending employers can log in and check their approval status.
    // Job posting is still blocked by employerAuthMiddleware.

    res.status(200).json({
      success: true,
      message:
        employer.status === "pending"
          ? "Login successful. Your account is waiting for admin approval."
          : "Employer login successful.",

      data: {
        token,
        employer: employerResponse(employer),
      },
    });

  } catch (error: unknown) {
    console.error("EMPLOYER LOGIN ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// ========================================
// ADMIN: UPDATE EMPLOYER STATUS
// ========================================

export const updateEmployerStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
const id = req.params.id;

if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
  res.status(400).json({
    success: false,
    message: "Invalid employer ID.",
  });
  return;
}    const { status } = req.body ?? {};

    // 1. Validate employer ID

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid employer ID.",
      });
      return;
    }

    // 2. Validate status

    const allowedStatuses = [
      "active",
      "rejected",
      "suspended",
    ];

    if (!allowedStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        message: "Invalid employer status.",
        allowedStatuses,
      });
      return;
    }

    // 3. Find and update employer

    const employer = await Employer.findByIdAndUpdate(
      id,
      { $set: { status } },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!employer) {
      res.status(404).json({
        success: false,
        message: "Employer not found.",
      });
      return;
    }

    // 4. Return updated employer

    res.status(200).json({
      success: true,
      message: `Employer status updated to ${status}.`,
      data: {
        employer: employerResponse(employer),
      },
    });

  } catch (error: unknown) {
    console.error("UPDATE EMPLOYER STATUS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update employer status.",
    });
  }
};
