
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sendingEmail } from "../config/mail/nodeMailer.ts";
import emailTemplates from "../config/mail/emailTemplate.ts";
import User from "../models/User.js";
import Employer from "../models/Employer.js";

const getUserRole = (user: object): string | undefined =>
  (user as { role?: string }).role;
// GENERATE JWT TOKEN

const generateToken = (userId: string): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  // Use the same payload key as employer login
  return jwt.sign(
    { id: userId },
    secret,
    { expiresIn: "1d" }
  );
};

// USER REGISTRATION

export const registerUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    console.log("Registering user with data:", req.body);
    const {
      name,
      email,
      phone,
      password,
      confirmPassword,
    } = req.body;

    if (!name || !email || !phone || !password || !confirmPassword) {
      res.status(400).json({
        success: false,
        message: "All fields are required",
      });
      return;
    }

    if (password !== confirmPassword) {
      res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: "Email already registered",
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password: hashedPassword,
    });

    // Send welcome email after successful registration
    try {
      await sendingEmail(
        user.email,
        "Welcome to HireNest!",
        emailTemplates.welcome_mail,
        {
          firstName: user.name,
          role: "Job Seeker",
          isEmployer: false,
          loginUrl: `${process.env.FRONTEND_URL}/login`,
          currentYear: new Date().getFullYear(),
        }
      );

      console.log("Welcome email sent to:", user.email);
    } catch (emailError) {
      console.error(
        "Welcome email failed, but registration was successful:",
        emailError
      );
    }

    res.status(201).json({
      success: true,
      message: "Registration successful",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: getUserRole(user),
      },
    });
  } catch (error: unknown) {
    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// USER LOGIN

export const loginUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    const isPasswordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordMatch) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
      return;
    }

    const token = generateToken(user._id.toString());

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: getUserRole(user),
      },
    });
  } catch (error: unknown) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// GET LOGGED-IN USER PROFILE

export const getMe = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // User is attached by authMiddleware
    const user = req.user;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
      return;
    }

    let employer = null;

    // Get separate employer document
    if (getUserRole(user) === "employer") {
      employer = await Employer.findOne({
        userId: user._id,
      }).select("-__v");
    }

    res.status(200).json({
      success: true,
      message: "User details fetched successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: getUserRole(user),
        },
        employer,
      },
    });
  } catch (error: unknown) {
    console.error("Get current user error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
