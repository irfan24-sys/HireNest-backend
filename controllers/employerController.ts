
import { Request, Response } from "express";
import { Types } from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User";
import Employer from "../models/Employer";

// ========================================
// EMPLOYER REGISTRATION
// ========================================

export const employerRegister = async (
  req: Request,
  res: Response
): Promise<void> => {
  let createdUserId: unknown = null;

  try {
    const {
      firstName,
      lastName,
      jobTitle,
      email,
      password,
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
    } = req.body;

    console.log("EMPLOYER REGISTER API CALLED");

    // 1. Validate required fields
    if (
      !firstName ||
      !lastName ||
      !jobTitle ||
      !email ||
      !password ||
      !phone ||
      !companyName ||
      !companyEmail ||
      !industry ||
      !companySize ||
      !country ||
      !state ||
      !city
    ) {
      res.status(400).json({
        success: false,
        message:
          "Please provide all required employer and company details.",
      });
      return;
    }

    // 2. Normalize inputs
    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedCompanyEmail = String(companyEmail)
      .trim()
      .toLowerCase();

    const normalizedFirstName = String(firstName).trim();
    const normalizedLastName = String(lastName).trim();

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
    if (typeof password !== "string" || password.length < 8) {
      res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
      return;
    }

    // 5. Check duplicate user email
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
      return;
    }

    // 6. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 7. Create User document
    const user = await User.create({
      name: `${normalizedFirstName} ${normalizedLastName}`,
      email: normalizedEmail,
      password: hashedPassword,
      phone: String(phone).trim(),
    });

    const userId = (user as { _id: Types.ObjectId })._id;
    createdUserId = userId;

    // 8. Create Employer document
    const employer = await Employer.create({
      userId,

      firstName: normalizedFirstName,
      lastName: normalizedLastName,
      jobTitle: String(jobTitle).trim(),
      phone: String(phone).trim(),

      companyName: String(companyName).trim(),
      companyEmail: normalizedCompanyEmail,
      companyWebsite,
      industry,
      companySize,
      companyDescription,

      country,
      state,
      city,
      address,

      status: "pending",
    });

    // Debug logs
    console.log("EMPLOYER DOCUMENT:", employer.toObject());

    // 9. Success response
    res.status(201).json({
      success: true,
      message: "Employer registered successfully.",
      data: {
        user: {
          id: userId,
          name: `${normalizedFirstName} ${normalizedLastName}`,
          email: normalizedEmail,
          phone: String(phone).trim(),
        },

        employer: {
          id: employer._id,
          userId: employer.userId,
          role: "employer",

          firstName: employer.firstName,
          lastName: employer.lastName,
          jobTitle: employer.jobTitle,
          phone: employer.phone,

          companyName: employer.companyName,
          companyEmail: employer.companyEmail,
          companyWebsite: employer.companyWebsite,
          industry: employer.industry,
          companySize: employer.companySize,
          companyDescription: employer.companyDescription,

          country: employer.country,
          state: employer.state,
          city: employer.city,
          address: employer.address,

          status: employer.status,
        },
      },
    });
  } catch (error: any) {
    console.error("Employer registration error:", error);

    // Roll back User if Employer creation fails
    if (createdUserId) {
      await User.findByIdAndDelete(createdUserId).catch(
        (deleteError) => {
          console.error("User rollback error:", deleteError);
        }
      );
    }

    if (error.code === 11000) {
      res.status(409).json({
        success: false,
        message:
          "This email or employer account is already registered.",
      });
      return;
    }

    if (error.name === "ValidationError") {
      res.status(400).json({
        success: false,
        message: error.message,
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
    const { email, password } = req.body;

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

    // 3. Find user in Users collection
    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    // 4. Check employer role
    if (user.get("role") !== "employer") {
      res.status(403).json({
        success: false,
        message: "This account is not registered as an employer.",
      });
      return;
    }

    // 5. Validate password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    // 6. Find Employer profile
    const employer = await Employer.findOne({
      userId: user._id,
    });

    if (!employer) {
      res.status(404).json({
        success: false,
        message: "Employer profile not found.",
      });
      return;
    }

    // 7. Check JWT secret
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    // 8. Generate JWT token
    const token = jwt.sign(
      {
        id: user._id.toString(),
      },
      secret,
      {
        expiresIn: "1d",
      }
    );

    // 9. Success response
    res.status(200).json({
      success: true,
      message: "Employer login successful.",

      data: {
        token,

        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
        },

        employer: {
          id: employer._id,
          userId: employer.userId,
          role: employer.role,

          firstName: employer.firstName,
          lastName: employer.lastName,
          jobTitle: employer.jobTitle,
          phone: employer.phone,

          companyName: employer.companyName,
          companyEmail: employer.companyEmail,
          companyWebsite: employer.companyWebsite,
          industry: employer.industry,
          companySize: employer.companySize,
          companyDescription: employer.companyDescription,

          country: employer.country,
          state: employer.state,
          city: employer.city,
          address: employer.address,

          status: employer.status,
        },
      },
    });
  } catch (error) {
    console.error("Employer login error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
