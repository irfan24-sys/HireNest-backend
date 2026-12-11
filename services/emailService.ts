
import nodemailer from "nodemailer";

const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASS;
const fromName = process.env.EMAIL_FROM_NAME || "HireNest";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: emailUser,
    pass: emailPass,
  },
});

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const sendEmail = async ({
  to,
  subject,
  html,
  text,
}: SendEmailOptions): Promise<boolean> => {
  if (!emailUser || !emailPass) {
    console.error("Gmail credentials are missing in .env");
    return false;
  }

  try {
    await transporter.sendMail({
      from: `"${fromName}" <${emailUser}>`,
      to,
      subject,
      text,
      html,
    });

    console.log(`Email successfully sent to ${to}`);
    return true;
  } catch (error) {
    console.error("Email sending failed:", error);
    return false;
  }
};
