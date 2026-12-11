
import { Request, Response } from "express";
import User from "../models/User";

// GET LOGGED-IN SEEKER PROFILE
export const getMyProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const seekerId = req.seeker?._id;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized. Please log in.",
      });
      return;
    }

    const seeker = await User.findById(seekerId).select("-password");

    if (!seeker) {
      res.status(404).json({
        success: false,
        message: "Profile not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: {
        profile: seeker,
      },
    });
  } catch (error) {
    console.error("Get profile error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch profile",
    });
  }
};

// UPDATE LOGGED-IN SEEKER PROFILE
export const updateMyProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const seekerId = req.seeker?._id;

    if (!seekerId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized. Please log in.",
      });
      return;
    }

    const seeker = await User.findById(seekerId);

    if (!seeker) {
      res.status(404).json({
        success: false,
        message: "Profile not found",
      });
      return;
    }

    const {
      name,
      email,
      phone,
      headline,
      location,
      about,
      skills,
      education,
      experience,
      linkedin,
      github,
      portfolio,
    } = req.body;

    // Check whether another account already uses this email
    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        res.status(400).json({
          success: false,
          message: "Please enter a valid email address",
        });
        return;
      }

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: seekerId },
      });

      if (existingUser) {
        res.status(409).json({
          success: false,
          message: "This email is already registered",
        });
        return;
      }

      seeker.email = normalizedEmail;
    }

    if (name !== undefined) seeker.name = name;
    if (phone !== undefined) seeker.phone = phone;
    if (headline !== undefined) seeker.headline = headline;
    if (location !== undefined) seeker.location = location;
    if (about !== undefined) seeker.about = about;

    if (skills !== undefined) {
      seeker.skills =
        typeof skills === "string" ? JSON.parse(skills) : skills;
    }

    if (education !== undefined) {
      seeker.education =
        typeof education === "string"
          ? JSON.parse(education)
          : education;
    }

    if (experience !== undefined) {
      seeker.experience =
        typeof experience === "string"
          ? JSON.parse(experience)
          : experience;
    }

    if (linkedin !== undefined) seeker.linkedin = linkedin;
    if (github !== undefined) seeker.github = github;
    if (portfolio !== undefined) seeker.portfolio = portfolio;

    // Profile image uploaded using multer
    if (req.file) {
      seeker.profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    await seeker.save();

    const updatedProfile = await User.findById(seekerId).select("-password");

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        profile: updatedProfile,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update profile",
    });
  }
};
