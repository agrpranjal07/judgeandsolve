import "express-async-errors";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import "./middleware/passport.js";
import passport from "passport";

import { sequelize } from "./config/database.js";
import authRouter from "./routes/auth.routes.js";
import { ErrorHandler } from "./errors/index.js";
import cookieParser from "cookie-parser";
import "./models/index.js";
import problemRouter from "./routes/problem.routes.js";
import testcaseRouter from './routes/testcase.routes.js';
import tagRouter from './routes/tag.routes.js';
import submissionRouter from './routes/submission.routes.js';
import statsRouter from './routes/stats.routes.js';
import aiRouter from "./routes/ai.routes.js";
import adminRouter from "./routes/admin.routes.js";
import moderatorRouter from "./routes/moderator.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware setup
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10mb' })); // Add size limit for security
app.use(passport.initialize());

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Health / Welcome
app.get("/api/v1", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to the API of JudgeAndSolve",
    version: "1.0.0",
    timestamp: new Date().toISOString()
  });
});

// Top-level routes (not under specific categories)
app.get("/api/v1/recentSubmissions", async (req, res) => {
  try {
    // TODO: Get recent submissions using service
    res.json({ 
      success: true, 
      data: { submissions: [] }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load recent submissions' });
  }
});

app.get("/api/v1/users/solved-problems", async (req, res) => {
  try {
    // TODO: Get solved problems count per user
    res.json({ 
      success: true, 
      data: { users: [] }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load solved problems data' });
  }
});

// API Routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/problems", problemRouter);
app.use('/api/v1/', testcaseRouter);
app.use('/api/v1/tags', tagRouter);
app.use('/api/v1/submissions', submissionRouter);
app.use('/api/v1/stats', statsRouter);
app.use("/api/v1/ai", aiRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/moderator", moderatorRouter);

// 404 handler for unmatched routes
app.use(ErrorHandler.notFound);

// Global error handler
app.use(ErrorHandler.handle);

// Export app for testing
export default app;

// Graceful shutdown handling
const gracefulShutdown = (signal: string) => {
  console.log(`${signal} received. Starting graceful shutdown...`);
  
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ Database connected successfully");
    
    if (process.env.NODE_ENV === "development") {
      await sequelize.sync({ alter: true });
      console.log("✅ Database synced successfully");
    }
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
      console.log(`📡 API Base URL: http://localhost:${PORT}/api/v1`);
    });
  } catch (err) {
    console.error("❌ Startup error:", err);
    process.exit(1);
  }
};

// Only start server if not in test environment
if (process.env.NODE_ENV !== 'test') {
  startServer();
}
