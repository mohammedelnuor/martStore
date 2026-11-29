import nodemailer from "nodemailer";

import { env } from "../config/env.js";
import { logger } from "../config/logger.js";

let transporter = null;

/*
|--------------------------------------------------------------------------
| Create Email Transporter
|--------------------------------------------------------------------------
*/

const getTransporter = () => {
  if (transporter) {
    return transporter;
  }

  if (!env.EMAIL_USER || !env.EMAIL_PASSWORD) {
    throw new Error(
      "Email service is not configured. Check EMAIL_USER and EMAIL_PASSWORD."
    );
  }

  transporter = nodemailer.createTransport({
    host: env.EMAIL_HOST,
    port: env.EMAIL_PORT,
    secure: env.EMAIL_PORT === 465,

    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASSWORD,
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

  return transporter;
};

/*
|--------------------------------------------------------------------------
| Send Email
|--------------------------------------------------------------------------
*/

export const sendEmail = async ({
  to,
  subject,
  html,
  text,
}) => {
  if (!to || !subject || (!html && !text)) {
    throw new Error("Invalid email message data.");
  }

  try {
    const mailer = getTransporter();

    const result = await mailer.sendMail({
      from: env.EMAIL_FROM || env.EMAIL_USER,
      to,
      subject,
      html,
      text,
    });

    logger.info(
      {
        messageId: result.messageId,
        recipient: to,
      },
      "Email sent successfully"
    );

    return result;
  } catch (error) {
    logger.error(
      {
        error: error.message,
        recipient: to,
      },
      "Failed to send email"
    );

    throw new Error("Unable to send email.");
  }
};

/*
|--------------------------------------------------------------------------
| Verify Email Connection
|--------------------------------------------------------------------------
*/

export const verifyEmailConnection = async () => {
  try {
    const mailer = getTransporter();

    await mailer.verify();

    logger.info("Email service connection verified successfully.");

    return true;
  } catch (error) {
    logger.error(
      {
        error: error.message,
      },
      "Email service connection verification failed"
    );

    return false;
  }
};