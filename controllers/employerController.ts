
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { sendingEmail } from "../config/mail/nodeMailer.ts";
import emailTemplates from "../config/mail/emailTemplate.ts";
import Employer from "../models/Employer.js";
import User from "../models/User.js";
import CompanyReview from "../models/CompanyReview.js";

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
// EMPLOYER RESPONSE
// ========================================

const employerResponse = (employer: any) => ({
  id: employer._id.toString(),
  role: "employer",

  // Personal details
  firstName: employer.firstName,
  lastName: employer.lastName || "",
  email: employer.email,
  jobTitle: employer.jobTitle,
  phone: employer.phone,

  // Company details
  companyName: employer.companyName,
  companyEmail: employer.companyEmail,
  companyWebsite: employer.companyWebsite || "",
  companyLogo: employer.companyLogo || "",
  industry: employer.industry,
  companySize: employer.companySize,
  companyDescription: employer.companyDescription || "",

  // Company location
  country: employer.country || "",
  state: employer.state || "",
  city: employer.city || "",
  address: employer.address || "",

  // Admin verification
  status: employer.status,
  rejectionReason: employer.rejectionReason || "",
  rejectedAt: employer.rejectedAt || null,

  createdAt: employer.createdAt,
  updatedAt: employer.updatedAt,
});

// ========================================
// EMPLOYER REGISTRATION
// POST /api/employers/register
// ========================================

export const employerRegister = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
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

    const requiredFields: Record<string, unknown> = {
      firstName,
      jobTitle,
      email,
      password,
      phone,
      companyName,
      companyEmail,
      industry,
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
        message: "Please provide all required fields.",
        missingFields,
      });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedCompanyEmail = String(companyEmail)
      .trim()
      .toLowerCase();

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

    if (typeof password !== "string" || password.length < 8) {
      res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
      return;
    }

    if (
      confirmPassword !== undefined &&
      password !== confirmPassword
    ) {
      res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
      return;
    }

    const validCompanySizes = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
];

// Validate only when company size is provided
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

    const existingEmployer = await Employer.findOne({
      email: normalizedEmail,
    });

    if (existingEmployer) {
      res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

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

      companyLogo: "",
      industry: String(industry).trim(),
      companySize: companySize
  ? String(companySize).trim()
  : undefined,

      companyDescription: companyDescription
        ? String(companyDescription).trim()
        : "",

      country: country ? String(country).trim() : "",
      state: state ? String(state).trim() : "",
      city: city ? String(city).trim() : "",
      address: address ? String(address).trim() : "",

      status: "pending",
      rejectionReason: "",
      rejectedAt: null,
    });
// Send welcome email to employer
try {
  await sendingEmail(
    employer.email,
    "Welcome to HireNest!",
    emailTemplates.welcome_mail,
    {
      firstName: employer.firstName,
      role: "Employer",
      isEmployer: true,
      loginUrl: `${process.env.FRONTEND_URL}/login`,
      currentYear: new Date().getFullYear(),
    }
  );

  console.log("Employer welcome email sent to:", employer.email);
} catch (emailError) {
  console.error(
    "Employer welcome email failed, but registration was successful:",
    emailError
  );
}
    const token = generateEmployerToken(employer._id.toString());

    res.status(201).json({
      success: true,
      message:
        "Employer registered successfully. Waiting for admin approval.",
      data: {
        token,

        user: {
          id: employer._id.toString(),
          name: `${employer.firstName} ${employer.lastName || ""}`.trim(),
          email: employer.email,
          role: "employer",
        },

        employer: employerResponse(employer),
      },
    });
  } catch (error: any) {
    console.error("EMPLOYER REGISTRATION ERROR:", error);

    if (error.code === 11000) {
      res.status(409).json({
        success: false,
        message: "This employer email is already registered.",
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
// POST /api/employers/login
// ========================================

export const employerLogin = async (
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

    // Rejected employer
    if (employer.status === "rejected") {
      res.status(403).json({
        success: false,
        status: employer.status,
        message: "Your employer account has been rejected.",
        rejectionReason:
          employer.rejectionReason || "No reason provided.",
        rejectedAt: employer.rejectedAt || null,
      });
      return;
    }

    // Suspended employer
    if (employer.status === "suspended") {
      res.status(403).json({
        success: false,
        status: employer.status,
        message: "Your employer account has been suspended.",
      });
      return;
    }

    const token = generateEmployerToken(employer._id.toString());

    res.status(200).json({
      success: true,
      message:
        employer.status === "pending"
          ? "Login successful. Your account is waiting for admin approval."
          : "Employer login successful.",

      data: {
        token,

        user: {
          id: employer._id.toString(),
          name: `${employer.firstName} ${employer.lastName || ""}`.trim(),
          email: employer.email,
          role: "employer",
        },

        employer: employerResponse(employer),
      },
    });
  } catch (error) {
    console.error("EMPLOYER LOGIN ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// ========================================
// EMPLOYER: UPDATE COMPANY PROFILE
// PUT /api/employers/profile
// ========================================

export const updateEmployerProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authenticatedEmployer = req.employer as
      | { _id?: mongoose.Types.ObjectId | string }
      | undefined;

    const employerId = authenticatedEmployer?._id;

    if (!employerId) {
      res.status(401).json({
        success: false,
        message: "Employer authentication required.",
      });
      return;
    }

    const {
      firstName,
      lastName,
      jobTitle,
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

    const requiredFields: Record<string, unknown> = {
      firstName,
      jobTitle,
      phone,
      companyName,
      companyEmail,
      industry,
      companySize,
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
        message: "Please provide all required fields.",
        missingFields,
      });
      return;
    }

    const normalizedCompanyEmail = String(companyEmail)
      .trim()
      .toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedCompanyEmail)) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid company email.",
      });
      return;
    }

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

    if (
      companyDescription &&
      String(companyDescription).length > 2000
    ) {
      res.status(400).json({
        success: false,
        message: "Company description cannot exceed 2000 characters.",
      });
      return;
    }

    const updateData: Record<string, unknown> = {
      firstName: String(firstName).trim(),
      lastName: lastName ? String(lastName).trim() : "",
      jobTitle: String(jobTitle).trim(),
      phone: String(phone).trim(),

      companyName: String(companyName).trim(),
      companyEmail: normalizedCompanyEmail,
      companyWebsite: companyWebsite
        ? String(companyWebsite).trim()
        : "",
      industry: String(industry).trim(),
  ...(companySize
  ? { companySize: String(companySize).trim() }
  : {}),
      companyDescription: companyDescription
        ? String(companyDescription).trim()
        : "",

      country: country ? String(country).trim() : "",
      state: state ? String(state).trim() : "",
      city: city ? String(city).trim() : "",
      address: address ? String(address).trim() : "",
    };

    if (req.file) {
      updateData.companyLogo = `/uploads/company-logos/${req.file.filename}`;
    }

    const updatedEmployer = await Employer.findByIdAndUpdate(
      employerId,
      { $set: updateData },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedEmployer) {
      res.status(404).json({
        success: false,
        message: "Employer account not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Company profile updated successfully.",
      data: {
        employer: employerResponse(updatedEmployer),
      },
    });
  } catch (error: any) {
    console.error("UPDATE EMPLOYER PROFILE ERROR:", error);

    if (error.name === "ValidationError") {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Failed to update employer profile.",
    });
  }
};

// ========================================
// PUBLIC: GET CANDIDATES
// GET /api/employers/candidates
// ========================================

export const getCandidates = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const candidates = await User.find({
      role: "seeker",
    })
      .select("_id name profileImage")
      .sort({ createdAt: -1 })
      .lean();

    const publicCandidates = candidates.map((candidate: any) => ({
      _id: candidate._id.toString(),
      name: candidate.name || "Job Seeker",
      profileImage: candidate.profileImage || "",
    }));

    res.status(200).json({
      success: true,
      message: "Candidates fetched successfully.",
      count: publicCandidates.length,
      data: {
        candidates: publicCandidates,
      },
    });
  } catch (error) {
    console.error("GET PUBLIC CANDIDATES ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch candidates.",
    });
  }
};

// ========================================
// PRIVATE: GET SINGLE CANDIDATE DETAILS
// GET /api/employers/candidates/:id
// ========================================

export const getCandidateDetails = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authenticatedEmployer = req.employer as
      | { _id?: mongoose.Types.ObjectId | string }
      | undefined;

    if (!authenticatedEmployer?._id) {
      res.status(401).json({
        success: false,
        message: "Please login as an employer to view candidate details.",
      });
      return;
    }

    const candidateId = req.params.id;

    if (
      typeof candidateId !== "string" ||
      !mongoose.Types.ObjectId.isValid(candidateId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid candidate ID.",
      });
      return;
    }

    const candidate = await User.findOne({
      _id: candidateId,
      role: "seeker",
    }).select(
      [
        "_id",
        "name",
        "email",
        "phone",
        "profileImage",
        "headline",
        "location",
        "about",
        "skills",
        "education",
        "experience",
        "linkedin",
        "github",
        "portfolio",
        "resume",
        "createdAt",
        "updatedAt",
      ].join(" ")
    );

    if (!candidate) {
      res.status(404).json({
        success: false,
        message: "Candidate not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Candidate details fetched successfully.",
      data: {
        candidate,
      },
    });
  } catch (error) {
    console.error("GET CANDIDATE DETAILS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch candidate details.",
    });
  }
};

// ========================================
// PUBLIC: GET COMPANIES
// GET /api/employers/companies
// Returns only active companies.
// ========================================


// ========================================
// PUBLIC: GET COMPANIES WITH RATINGS
// GET /api/employers/companies
// ========================================


export const getPublicCompanies = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const companies = await Employer.find({
      status: "active",
      companyName: { $exists: true, $ne: "" },
    })
      .select(
        "companyName companyLogo companyWebsite industry companySize companyDescription country state city createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    // Get all company IDs
    const companyIds = companies.map((company) => company._id);

    // Calculate ratings from ALL reviews (no admin approval required)
    const reviewStats = await CompanyReview.aggregate([
      {
        $match: {
          employerId: { $in: companyIds },
        },
      },
      {
        $group: {
          _id: "$employerId",
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]);

    // Map review statistics to each company
    const statsMap = new Map(
      reviewStats.map((review) => [
        review._id.toString(),
        review,
      ])
    );

    const companiesWithRatings = companies.map((company) => {
      const stats = statsMap.get(company._id.toString());

      return {
        ...company,
        averageRating: stats
          ? Number(stats.averageRating.toFixed(1))
          : 0,
        totalReviews: stats ? stats.totalReviews : 0,
      };
    });

    res.status(200).json({
      success: true,
      count: companiesWithRatings.length,
      data: companiesWithRatings,
    });
  } catch (error) {
    console.error("GET COMPANIES ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch companies.",
    });
  }
};


// ========================================
// ADMIN: GET ALL EMPLOYERS
// GET /api/employers/admin/all
// ========================================

export const getAllEmployers = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const employers = await Employer.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      message: "Employers fetched successfully.",
      count: employers.length,
      data: {
        employers,
      },
    });
  } catch (error) {
    console.error("GET ALL EMPLOYERS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch employers.",
    });
  }
};

// ========================================
// PUBLIC: GET SINGLE COMPANY
// GET /api/employers/companies/:id
// ========================================


// ========================================
// PUBLIC: GET SINGLE COMPANY WITH RATINGS
// GET /api/employers/companies/:id
// ========================================


export const getPublicCompanyById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = req.params.id;

    if (
      typeof id !== "string" ||
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid company ID.",
      });
      return;
    }

    const company = await Employer.findOne({
      _id: id,
      status: "active",
    })
      .select(
        "companyName companyLogo companyWebsite industry companySize companyDescription country state city address createdAt"
      )
      .lean();

    if (!company) {
      res.status(404).json({
        success: false,
        message: "Company not found.",
      });
      return;
    }

    // Calculate rating from ALL company reviews
    const reviewStats = await CompanyReview.aggregate([
      {
        $match: {
          employerId: new mongoose.Types.ObjectId(id),
        },
      },
      {
        $group: {
          _id: "$employerId",
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]);

    const stats = reviewStats[0];

    res.status(200).json({
      success: true,
      data: {
        ...company,
        averageRating: stats
          ? Number(stats.averageRating.toFixed(1))
          : 0,
        totalReviews: stats ? stats.totalReviews : 0,
      },
    });
  } catch (error) {
    console.error("GET COMPANY ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch company details.",
    });
  }
};


// ========================================
// ADMIN: UPDATE EMPLOYER STATUS
// PATCH /api/employers/:id/status
// ========================================

export const updateEmployerStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body ?? {};

    // Validate employer ID
    if (
      typeof id !== "string" ||
      !mongoose.Types.ObjectId.isValid(id)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employer ID.",
      });
      return;
    }

    // Validate status
    const allowedStatuses = [
      "active",
      "rejected",
      "suspended",
    ];

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid employer status.",
        allowedStatuses,
      });
      return;
    }

    // Validate rejection reason
    if (status === "rejected") {
      if (
        typeof rejectionReason !== "string" ||
        rejectionReason.trim().length < 5
      ) {
        res.status(400).json({
          success: false,
          message:
            "Please provide a rejection reason of at least 5 characters.",
        });
        return;
      }

      if (rejectionReason.trim().length > 1000) {
        res.status(400).json({
          success: false,
          message: "Rejection reason cannot exceed 1000 characters.",
        });
        return;
      }
    }

    // Find existing employer
    const existingEmployer = await Employer.findById(id);

    if (!existingEmployer) {
      res.status(404).json({
        success: false,
        message: "Employer not found.",
      });
      return;
    }

    // Check whether the status actually changed
    const statusChanged = existingEmployer.status !== status;

    // Prepare update
    const updateData: Record<string, unknown> = {
      status,
    };

    if (status === "rejected") {
      updateData.rejectionReason = rejectionReason.trim();
      updateData.rejectedAt = new Date();
    }

    // Clear old rejection details when approved/reactivated
    if (status === "active") {
      updateData.rejectionReason = "";
      updateData.rejectedAt = null;
    }

    // Update employer in MongoDB
    const employer = await Employer.findByIdAndUpdate(
      id,
      {
        $set: updateData,
      },
      {
        returnDocument: "after",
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

    // ========================================
    // SEND AUTOMATIC STATUS UPDATE EMAIL
    // ========================================

    if (statusChanged) {
      try {
        await sendingEmail(
          employer.email,
          "HireNest Employer Account Status Update",
          emailTemplates.status_update_mail,
          {
            firstName: employer.firstName,
            companyName: employer.companyName,
            status: employer.status,
            rejectionReason:
              status === "rejected"
                ? employer.rejectionReason || ""
                : "",
            currentYear: new Date().getFullYear(),
          }
        );

        console.log(
          `Employer status email sent successfully to: ${employer.email}`
        );
      } catch (emailError: unknown) {
        // Email failure must not affect the successful database update
        console.error(
          "Employer status email failed:",
          emailError
        );
      }
    }

    // ========================================
    // SUCCESS RESPONSE
    // ========================================

    const messages: Record<string, string> = {
      active: "Employer approved and activated successfully.",
      rejected: "Employer rejected successfully.",
      suspended: "Employer suspended successfully.",
    };

    res.status(200).json({
      success: true,
      message: messages[status],
      data: {
        employer: employerResponse(employer),
      },
    });
  } catch (error) {
    console.error("UPDATE EMPLOYER STATUS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update employer status.",
    });
  }
};


// ========================================
// EMPLOYER: GET COMPANY PROFILE
// GET /api/employers/profile
// ========================================

export const getEmployerProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authenticatedEmployer = req.employer as
      | { _id?: mongoose.Types.ObjectId | string }
      | undefined;

    const employerId = authenticatedEmployer?._id;

    if (!employerId) {
      res.status(401).json({
        success: false,
        message: "Employer authentication required.",
      });
      return;
    }

    const employer = await Employer.findById(employerId).select(
      "-password"
    );

    if (!employer) {
      res.status(404).json({
        success: false,
        message: "Employer account not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Employer profile fetched successfully.",
      data: {
        employer: employerResponse(employer),
      },
    });
  } catch (error) {
    console.error("GET EMPLOYER PROFILE ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch employer profile.",
    });
  }
};

// ========================================
// EMPLOYER: GET ACCOUNT STATUS
// GET /api/employers/account-status
// ========================================

export const getEmployerAccountStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const authenticatedEmployer = req.employer as
      | { _id?: mongoose.Types.ObjectId | string }
      | undefined;

    const employerId = authenticatedEmployer?._id;

    if (!employerId) {
      res.status(401).json({
        success: false,
        message: "Employer authentication required.",
      });
      return;
    }

    // Always fetch the latest status from MongoDB
    const employer = await Employer.findById(employerId).select(
      "status rejectionReason rejectedAt"
    );

    if (!employer) {
      res.status(404).json({
        success: false,
        message: "Employer account not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Employer account status fetched successfully.",
      status: employer.status,
      employer: {
        id: employer._id.toString(),
        status: employer.status,
        rejectionReason: employer.rejectionReason || "",
        rejectedAt: employer.rejectedAt || null,
      },
    });
  } catch (error) {
    console.error("GET EMPLOYER ACCOUNT STATUS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch employer account status.",
    });
  }
};
