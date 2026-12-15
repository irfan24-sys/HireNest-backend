
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import multer from "multer";
import notificationRoutes from "./routes/notificationRoutes.js";

import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import employerRoutes from "./routes/employerRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import jobApplicationRoutes from "./routes/jobApplicationRoutes.js";
import seekerProfileRoutes from "./routes/seekerProfileRoutes";
import employerDashboardRoutes from "./routes/employerDashboardRoutes";

dotenv.config();

const app = express();

// ========================================
// CREATE RESUME UPLOAD DIRECTORY
// ========================================

const resumeUploadPath = path.join(
  process.cwd(),
  "uploads",
  "resumes"
);

if (!fs.existsSync(resumeUploadPath)) {
  fs.mkdirSync(resumeUploadPath, {
    recursive: true,
  });
}

// ========================================
// GLOBAL MIDDLEWARE
// ========================================

app.use(
  cors({
    origin: process.env.FRONTEND_URL || true,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// STATIC FILE SERVING

app.use("/api/notifications", notificationRoutes);
// Uploaded resumes:
// http://localhost:5000/uploads/resumes/filename.pdf


// Serve uploads from the project root
app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "uploads"))
);

// Also serve uploads stored inside src/uploads
app.use(
  "/uploads",
  express.static(path.join(process.cwd(), "src", "uploads"))
);


// ========================================
// API ROUTES
// ========================================

// Authentication
app.use("/api/auth", authRoutes);

// Admin
app.use("/api/auth/admin", adminRoutes);

// Employer authentication and profile
app.use("/api/employers", employerRoutes);

// Employer dashboard
// GET /api/employer/dashboard
app.use("/api/employer", employerDashboardRoutes);

// Jobs
app.use("/api/jobs", jobRoutes);

// Job applications
app.use("/api/applications", jobApplicationRoutes);

// Seeker profile
app.use("/api/profile", seekerProfileRoutes);

// ========================================
// HEALTH CHECK
// ========================================

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "HireNest API is running.",
  });
});

// ========================================
// MULTER ERROR HANDLER
// ========================================

app.use(
  (
    error: any,
    _req: Request,
    res: Response,
    next: NextFunction
  ) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
          success: false,
          message: "Resume file size must not exceed 5 MB.",
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    if (error?.message === "Only PDF resumes are allowed.") {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next(error);
  }
);

// ========================================
// GENERAL ERROR HANDLER
// ========================================

app.use(
  (
    error: any,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    console.error("Server error:", error);

    res.status(error.status || 500).json({
      success: false,
      message: error.message || "Internal server error.",
    });
  }
);

// ========================================
// START SERVER
// ========================================

const PORT = process.env.PORT || 5000;

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log("------------------------------------");
      console.log("HireNest API started successfully");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(
        `Dashboard: http://localhost:${PORT}/api/employer/dashboard`
      );
      console.log(`Resume folder: ${resumeUploadPath}`);
      console.log("------------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
