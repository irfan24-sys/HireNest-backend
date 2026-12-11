
import "dotenv/config";
import { sendEmail } from "../services/emailService";

const testEmail = async () => {
  const result = await sendEmail({
    to: process.env.EMAIL_USER || "",
    subject: "HireNest - Gmail SMTP Test",
    text: "Your HireNest email notification setup is working!",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 25px;">
        <h2 style="color: #059669;">Welcome to HireNest!</h2>
        <p>Your Gmail SMTP integration is working successfully.</p>
        <p>HireNest can now send email notifications.</p>
        <p>Regards,<br/><strong>HireNest Team</strong></p>
      </div>
    `,
  });

  if (result) {
    console.log("SUCCESS: Test email sent.");
  } else {
    console.log("FAILED: Check your Gmail SMTP configuration.");
    process.exitCode = 1;
  }
};

testEmail();
