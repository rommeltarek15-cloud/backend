import express, { Request, Response, NextFunction } from "express";
import {
  register,
  login,
  adminLogin,
  getMe,
  updateLanguage,
  oauthCallback,
  oauthFailure,
  logout,
  forgotPassword,
  resetPassword,
  refresh,
} from "../controllers/authController.js";
import {
  validateRegister,
  validateLogin,
  validateLanguage,
  validateForgotPassword,
  validateResetPassword,
} from "../middleware/validation.js";
import { protect } from "../middleware/auth.js";
import { passport } from "../config/passport.js";
import { OAuthAccountExistsError } from "../config/passport.js";
import { sendError } from "../utils/apiResponse.js";

const router = express.Router();

const getFrontendBase = () =>
  process.env.FRONTEND_URL || "http://localhost:3000";

const oauthNotConfigured = (provider: string) => (_req: express.Request, res: express.Response) =>
  sendError(res, `${provider} OAuth is not configured on the server`, 503);

const oauthProviderCallback =
  (provider: "google" | "facebook") =>
  (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate(provider, { session: false }, (err: Error | null, user: Express.User | false) => {
      const lang = (req.query.lang as string) || "en";
      const frontendUrl = getFrontendBase();

      if (err instanceof OAuthAccountExistsError) {
        return res.redirect(
          `${frontendUrl}/${lang}/login?error=oauth_account_exists`,
        );
      }

      if (err || !user) {
        return res.redirect(`${frontendUrl}/${lang}/login?error=oauth_failed`);
      }

      req.user = user;
      next();
    })(req, res, next);
  };

router.post("/register", validateRegister, register);
router.post("/login", validateLogin, login);
router.post("/admin-login", validateLogin, adminLogin);
router.post("/forgot-password", validateForgotPassword, forgotPassword);
router.post("/reset-password", validateResetPassword, resetPassword);
router.post("/refresh", refresh);

router.get("/me", protect, getMe);
router.post("/logout", protect, logout);
router.patch("/language", protect, validateLanguage, updateLanguage);

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  router.get(
    "/google",
    passport.authenticate("google", {
      scope: ["profile", "email"],
      session: false,
    }),
  );

  router.get(
    "/google/callback",
    oauthProviderCallback("google"),
    oauthCallback,
  );
} else {
  router.get("/google", oauthNotConfigured("Google"));
  router.get("/google/callback", oauthNotConfigured("Google"));
}

if (
  process.env.FACEBOOK_CLIENT_ID &&
  process.env.FACEBOOK_CLIENT_SECRET &&
  process.env.FACEBOOK_CLIENT_ID !== "your_facebook_client_id"
) {
  router.get(
    "/facebook",
    passport.authenticate("facebook", {
      scope: ["email"],
      session: false,
    }),
  );

  router.get(
    "/facebook/callback",
    oauthProviderCallback("facebook"),
    oauthCallback,
  );
} else {
  router.get("/facebook", oauthNotConfigured("Facebook"));
  router.get("/facebook/callback", oauthNotConfigured("Facebook"));
}

router.get("/oauth-failure", oauthFailure);

export default router;
