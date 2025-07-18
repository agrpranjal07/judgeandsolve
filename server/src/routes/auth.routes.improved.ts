import express from "express";
import {
  signup,
  login,
  logout,
  getProfile,
  getMe,
  refresh,
} from "../controllers/auth.controller.improved.js";
import { authenticateJWT } from "../middleware/auth.middleware.js";
import { ValidationMiddleware } from "../middleware/validation.js";
import { LoginDTO, RegisterDTO } from "../dtos/AuthDTO.js";
import passport from "../middleware/passport.js";
import { handleOAuthSuccess } from "../controllers/social.controller.js";

const authRouter = express.Router();

// Apply validation middleware to routes that need it
authRouter.post("/signup", ValidationMiddleware.validate(RegisterDTO), signup);
authRouter.post("/login", ValidationMiddleware.validate(LoginDTO), login);
authRouter.post("/logout", logout);
authRouter.get("/profile/:username", getProfile);
authRouter.get("/me", authenticateJWT, getMe);
authRouter.post("/refresh", refresh);

// Google OAuth (unchanged)
authRouter.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);
authRouter.get(
  "/google/callback",
  passport.authenticate("google", {
    successRedirect: process.env.CLIENT_URL,
    failureRedirect: `${process.env.CLIENT_URL}/auth`,
  }),
  handleOAuthSuccess
);

// GitHub OAuth
authRouter.get(
  "/github",
  passport.authenticate("github", { scope: ["user:email"] })
);
authRouter.get(
  "/github/callback",
  passport.authenticate("github", {
    successRedirect: process.env.CLIENT_URL,
    failureRedirect: `${process.env.CLIENT_URL}/auth`,
  }),
  handleOAuthSuccess
);

export default authRouter;
