import "dotenv/config";
import "express-async-errors";
import express from "express";

import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";

import { connectDatabase } from "./config/database.js";
import { configureCloudinary } from "./config/cloudinary.js";
import { configurePassport, passport } from "./config/passport.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

const app = express();

// Trust proxy is required for express-rate-limit to work correctly behind proxies like Railway/Vercel
app.set("trust proxy", 1);

const PORT = process.env.PORT || 5000;
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${(req.body?.email || "").toString().toLowerCase()}`,
  handler: (req, res) => {
    console.warn(`[RATE_LIMIT] auth endpoint blocked ip=${req.ip} path=${req.originalUrl}`);
    res.status(429).json({ success: false, message: "Too many auth attempts, try again later" });
  },
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${(req.body?.email || "").toString().toLowerCase()}`,
  handler: (req, res) => {
    console.warn(`[RATE_LIMIT] reset endpoint blocked ip=${req.ip} path=${req.originalUrl}`);
    res.status(429).json({ success: false, message: "Too many reset attempts, try again later" });
  },
});


app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      const frontendUrl = process.env.FRONTEND_URL;
      const allowedOrigins = [
        frontendUrl,
        "https://nurtiway.vercel.app",
        "https://nutriway-two.vercel.app",
        "http://localhost:3000",
        "https://localhost:3000",
      ].filter(Boolean).map(o => o?.replace(/\/$/, "")); // Remove trailing slashes for comparison

      // Allow requests with no origin (like mobile apps, curl, or same-origin requests)
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, "");

      if (allowedOrigins.includes(normalizedOrigin)) {
        callback(null, true);
      } else {
        console.warn(`[CORS_REJECTED] origin=${origin}`);
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "X-CSRF-Token"],
  }),
);
app.use(compression());

morgan.token("status-emoji", (_req, res) => {
  const status = res.statusCode;
  if (status >= 500) return "❌";
  if (status >= 400) return "⚠️";
  if (status >= 300) return "🔄";
  if (status >= 200) return "✅";
  return "ℹ️";
});

app.use(morgan(":method :url :status :status-emoji :response-time ms"));

app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));


app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { success: false, message: "Too many requests, try again later" },
  }),
);

configureCloudinary();
configurePassport();
app.use(passport.initialize());

app.get("/health", (_req, res) => {
  res.json({ success: true, message: "NutriWay API is running" });
});


app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/admin-login", authLimiter);
app.use("/api/auth/forgot-password", resetLimiter);
app.use("/api/auth/reset-password", resetLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

const validateEnv = () => {
  const required = ["JWT_SECRET", "MONGODB_URI"];
  const missing = required.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(", ")}`);
    process.exit(1);
  }
  if ((process.env.JWT_SECRET?.length ?? 0) < 32) {
    console.error("JWT_SECRET must be at least 32 characters");
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    validateEnv();
    await connectDatabase();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API: http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

export default app;
