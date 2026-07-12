import {
  createMailTransport,
  isEmailConfigured,
  getOtpExpireMinutes,
} from "../config/email.js";
import { AppError } from "../middleware/errorHandler.js";

export const sendOtpEmail = async (
  to: string,
  otp: string,
  userName?: string,
): Promise<void> => {
  if (!isEmailConfigured()) {
    console.warn(
      "[Email] SMTP not configured. OTP for development:",
      to,
      "->",
      otp,
    );
    return;
  }

  
  const from = process.env.SMTP_FROM || `"NutriWay" <${process.env.SMTP_USER}>`;
  
  console.log(`[Email] Sending from: ${from} to: ${to}`);

  const minutes = getOtpExpireMinutes();

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #091426;">Reset your password</h2>
      <p>Hello ${userName || "there"},</p>
      <p>Use this verification code to reset your NutriWay password:</p>
      <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #0058be;">${otp}</p>
      <p style="color: #75777d; font-size: 14px;">This code expires in ${minutes} minutes.</p>
      <p style="color: #75777d; font-size: 14px;">If you did not request this, you can ignore this email.</p>
    </div>
  `;

  const transport = createMailTransport();
  try {
    await transport.sendMail({
      from,
      to,
      subject: "NutriWay — Password reset code",
      html,
      text: `Your NutriWay password reset code is ${otp}. It expires in ${minutes} minutes.`,
    });
    console.log(`[Email] OTP sent successfully to ${to}`);
  } catch (error) {
    console.error(`[Email] Failed to send OTP to ${to}:`, error);
    
    if (process.env.NODE_ENV === "production") {
      throw new AppError("Failed to send verification email. Please try again later.", 500, "فشل إرسال بريد التحقق، يرجى المحاولة لاحقاً");
    }
  }
};

export const assertEmailReady = (): void => {
  if (process.env.NODE_ENV === "production" && !isEmailConfigured()) {
    throw new AppError("Email service is not configured", 503);
  }
};
