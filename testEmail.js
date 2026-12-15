import dotenv from "dotenv";
import { sendWelcomeEmail } from "./config/mail/nodeMailer.js";
import emailTemplates from "./config/mail/emailTemplate.js";

dotenv.config();

try {
  await sendWelcomeEmail(
    "your-test-email@example.com",
    "HireNest Welcome Email Test",
    emailTemplates.welcome_mail,
    {
      firstName: "Irfan",
      role: "Job Seeker",
      isEmployer: false,
      loginUrl: "http://localhost:3000/login",
      currentYear: new Date().getFullYear(),
    }
  );

  console.log("Test completed!");
} catch (error) {
  console.error("Test failed:", error);
}