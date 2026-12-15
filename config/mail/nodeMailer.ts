
import path from "path";
import { readFile } from "fs/promises";
import nodemailer, {
  SendMailOptions,
  SentMessageInfo,
} from "nodemailer";
import Handlebars from "handlebars";
import dotenv from "dotenv";

dotenv.config();

// EMAIL TYPES

interface EmailContext {
  [key: string]: unknown;
}

interface SendEmailParams {
  to: string;
  subject: string;
  template: string;
  context: EmailContext;
}

// MAILTRAP SMTP CONFIGURATION

const smtpPort = Number(process.env.MAIL_TRAP_PORT || 2525);

const transport = nodemailer.createTransport({
  host: process.env.MAIL_TRAP_HOST,
  port: smtpPort,
  secure: smtpPort === 465,
  auth: {
    user: process.env.MAIL_TRAP_USER,
    pass: process.env.MAIL_TRAP_PASS,
  },
});

// HANDLEBARS CONFIGURATION

Handlebars.registerHelper(
  "eq",
  (a: unknown, b: unknown): boolean => {
    return a === b;
  }
);

// HANDLEBARS TEMPLATE DIRECTORY

const viewsPath = path.resolve(process.cwd(), "views");

// COMMON EMAIL SENDER

const sendTemplateEmail = async ({
  to,
  subject,
  template,
  context,
}: SendEmailParams): Promise<SentMessageInfo> => {
  try {
    const fromEmail = process.env.MAIL_FROM;

    if (!fromEmail) {
      throw new Error("MAIL_FROM is missing in .env");
    }

    // Read Handlebars template
    const templatePath = path.join(
      viewsPath,
      `${template}.handlebars`
    );

    const templateSource = await readFile(
      templatePath,
      "utf-8"
    );

    // Compile template
    const compiledTemplate = Handlebars.compile(
      templateSource
    );

    // Generate HTML using context
    const html = compiledTemplate(context);

    // Prepare email
    const mailOptions: SendMailOptions = {
      from: `"HireNest" <${fromEmail}>`,
      to,
      subject,
      html,
    };

    // Send email
    const info = await transport.sendMail(mailOptions);

    console.log(
      "Email sent successfully:",
      info.messageId
    );

    return info;
  } catch (error: unknown) {
    console.error("Nodemailer email error:", error);
    throw error;
  }
};

// SEND EMAIL


export const sendingEmail = async (
  to: string,
  subject: string,
  template: string,
  context: EmailContext
): Promise<SentMessageInfo> => {
  return sendTemplateEmail({
    to,
    subject,
    template,
    context,
  });
};


// EXPORT TRANSPORT

export default transport;
