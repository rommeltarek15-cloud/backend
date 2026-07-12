import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as FacebookStrategy } from "passport-facebook";
import User from "../models/User.js";
import type { AuthProvider } from "../types/express.js";

const getBackendUrl = (): string =>
  process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;

export class OAuthAccountExistsError extends Error {
  constructor() {
    super("OAUTH_EMAIL_EXISTS");
    this.name = "OAuthAccountExistsError";
  }
}

const findOrCreateOAuthUser = async (profile: {
  id: string;
  displayName?: string;
  emails?: { value: string }[];
  photos?: { value: string }[];
  provider: AuthProvider;
}) => {
  const email = profile.emails?.[0]?.value?.toLowerCase();
  if (!email) {
    throw new Error("Email not provided by OAuth provider");
  }

  let user = await User.findOne({
    oauthId: profile.id,
    authProvider: profile.provider,
  });

  if (user) {
    if (profile.photos?.[0]?.value) {
      user.profileImage = profile.photos[0].value;
    }
    user.lastLogin = new Date();
    await user.save();
    return user;
  }

  const existingByEmail = await User.findOne({ email });
  if (existingByEmail) {
    throw new OAuthAccountExistsError();
  }

  user = await User.create({
    name: profile.displayName || email.split("@")[0],
    email,
    oauthId: profile.id,
    authProvider: profile.provider,
    profileImage: profile.photos?.[0]?.value,
    role: "user",
  });

  return user;
};

export const configurePassport = (): void => {
  passport.serializeUser((user: Express.User, done) => {
    done(null, user._id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: process.env.GOOGLE_CALLBACK_URL || `${getBackendUrl()}/api/auth/google/callback`,
          proxy: true,
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const user = await findOrCreateOAuthUser({
              id: profile.id,
              displayName: profile.displayName,
              emails: profile.emails as { value: string }[],
              photos: profile.photos as { value: string }[],
              provider: "google",
            });
            done(null, user);
          } catch (error) {
            done(error as Error, undefined);
          }
        },
      ),
    );
  }

  if (
    process.env.FACEBOOK_CLIENT_ID &&
    process.env.FACEBOOK_CLIENT_SECRET &&
    process.env.FACEBOOK_CLIENT_ID !== "your_facebook_client_id"
  ) {
    passport.use(
      new FacebookStrategy(
        {
          clientID: process.env.FACEBOOK_CLIENT_ID,
          clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
          callbackURL: `${getBackendUrl()}/api/auth/facebook/callback`,
          profileFields: ["id", "displayName", "emails", "photos"],
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const user = await findOrCreateOAuthUser({
              id: profile.id,
              displayName: profile.displayName,
              emails: profile.emails as { value: string }[],
              photos: profile.photos as { value: string }[],
              provider: "facebook",
            });
            done(null, user);
          } catch (error) {
            done(error as Error, undefined);
          }
        },
      ),
    );
  }
};

export { passport };
