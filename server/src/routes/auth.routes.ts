import express, { Request, Response, NextFunction } from "express";
import passport from "passport";
import { AuthController } from "../controllers/AuthController.js";
import { authenticateJWT, isAdmin } from "../middleware/auth.middleware.js";
import { AuthService } from "../services/AuthService.js";

const authRouter = express.Router();

// Initialize AuthService and AuthController
const authService = new AuthService();
const authController = new AuthController(authService);

// Wrapper functions to handle type compatibility
const signupHandler = (req: Request, res: Response, next: NextFunction) => {
  return authController.signup(req as any, res, next);
};

const loginHandler = (req: Request, res: Response, next: NextFunction) => {
  return authController.login(req as any, res, next);
};

const updateProfileHandler = (req: Request, res: Response, next: NextFunction) => {
  return authController.updateProfile(req as any, res, next);
};

// Authentication routes with validation
authRouter.post("/signup", 
  AuthController.validateSignup,
  signupHandler
);

authRouter.post("/login", 
  AuthController.validateLogin,
  loginHandler
);

authRouter.post("/logout", 
  authenticateJWT, 
  authController.logout
);

authRouter.post("/refresh",
  (req, res, next) => {
    return authController.refresh(req as any, res, next);
  }
);

// OAuth routes
authRouter.get("/github", 
  passport.authenticate("github", { scope: ["user:email"] })
);

authRouter.get("/github/callback", 
  passport.authenticate("github", { 
    failureRedirect: `${process.env.CLIENT_URL}/auth/login?error=oauth_failed`,
    session: false 
  }),
  (req, res) => {
    // OAuth success - redirect to client with tokens
    const user = req.user as any;
    if (user?.tokens) {
      res.redirect(
        `${process.env.CLIENT_URL}/auth/success?token=${user.tokens.accessToken}&refresh=${user.tokens.refreshToken}`
      );
    } else {
      res.redirect(`${process.env.CLIENT_URL}/auth/login?error=oauth_failed`);
    }
  }
);

authRouter.get("/google", 
  passport.authenticate("google", { scope: ["profile", "email"] })
);

authRouter.get("/google/callback", 
  passport.authenticate("google", { 
    failureRedirect: `${process.env.CLIENT_URL}/auth/login?error=oauth_failed`,
    session: false 
  }),
  (req, res) => {
    // OAuth success - redirect to client with tokens
    const user = req.user as any;
    if (user?.tokens) {
      res.redirect(
        `${process.env.CLIENT_URL}/auth/success?token=${user.tokens.accessToken}&refresh=${user.tokens.refreshToken}`
      );
    } else {
      res.redirect(`${process.env.CLIENT_URL}/auth/login?error=oauth_failed`);
    }
  }
);

// Protected routes
authRouter.get("/me", 
  authenticateJWT, 
  authController.getMe
);

authRouter.put("/profile", 
  authenticateJWT,
  AuthController.validateUpdateProfile,
  updateProfileHandler
);

export default authRouter;
