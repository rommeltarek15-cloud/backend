import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { sendOtpEmail, assertEmailReady } from "./emailService.js";
import { getOtpExpireMinutes } from "../config/email.js";
import { AppError } from "../middleware/errorHandler.js";

const generateOtp = (): string =>
  crypto.randomInt(100000, 999999).toString();

export const requestPasswordResetOtp = async (email: string): Promise<void> => {
  assertEmailReady();
  console.log(`[OTP] Request started for email: ${email}`);

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password +passwordResetOtp +passwordResetExpires",
  );

  if (!user) {
    console.warn(`[OTP] User not found: ${email}`);
    return;
  }

  if (user.authProvider !== "local") {
    console.warn(`[OTP] User is using social login (${user.authProvider}), cannot reset password: ${email}`);
    return;
  }

  const otp = generateOtp();
  console.log(`[OTP] Generated OTP for ${email}: ${otp} (Hiding in logs for security)`);
  
  const hashedOtp = await bcrypt.hash(otp, 10);
  const expires = new Date(
    Date.now() + getOtpExpireMinutes() * 60 * 1000,
  );

  user.passwordResetOtp = hashedOtp;
  user.passwordResetExpires = expires;
  
  try {
    await user.save();
    console.log(`[OTP] Successfully saved hashed OTP to DB for ${email}`);
  } catch (err) {
    console.error(`[OTP] Failed to save OTP to DB for ${email}:`, err);
    throw new AppError("Failed to process request. Please try again.", 500);
  }

  console.log(`[OTP] Attempting to send email to ${email}...`);
  await sendOtpEmail(user.email, otp, user.name);
};

export const resetPasswordWithOtp = async (
  email: string,
  otp: string,
  newPassword: string,
): Promise<void> => {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password +passwordResetOtp +passwordResetExpires",
  );

  if (!user) {
    throw new AppError("Invalid email or verification code", 400);
  }

  if (user.authProvider !== "local") {
    throw new AppError("Invalid email or verification code", 400);
  }

  if (!user.passwordResetOtp || !user.passwordResetExpires) {
    throw new AppError("No reset request found. Please request a new code.", 400);
  }

  if (user.passwordResetExpires < new Date()) {
    throw new AppError("Verification code has expired. Please request a new one.", 400);
  }

  const isValidOtp = await bcrypt.compare(otp, user.passwordResetOtp);
  if (!isValidOtp) {
    throw new AppError("Invalid verification code", 400);
  }

  user.password = newPassword;
  user.set("passwordResetOtp", undefined);
  user.set("passwordResetExpires", undefined);
  await user.save();
};
