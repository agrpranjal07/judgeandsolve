import express from "express";
import { SubmissionController } from "../controllers/SubmissionController.js";
import { SubmissionService } from "../services/SubmissionService.js";
import { StatsService } from "../services/StatsService.js";
import { authenticateJWT } from "../middleware/auth.middleware.js";

// Initialize services and controller
const submissionService = new SubmissionService();
const statsService = new StatsService();
const submissionController = new SubmissionController(submissionService, statsService);

const submissionRouter = express.Router();

// Public routes (no auth required)
submissionRouter.post("/testcases", (req, res, next) => {
  // Manually validate and call controller
  submissionController.testSampleCode(req as any, res, next);
});

// Protected routes (auth required)
submissionRouter.post("/", authenticateJWT, (req, res, next) => {
  // Manually validate and call controller
  submissionController.submitCode(req as any, res, next);
});
submissionRouter.get("/", authenticateJWT, submissionController.listUserSubmissions);
submissionRouter.get("/:id", authenticateJWT, submissionController.getSubmissionById);
submissionRouter.post("/review/:id", authenticateJWT, (req, res, next) => {
  // Manually validate and call controller
  submissionController.setSubmissionReviewNote(req as any, res, next);
});

// Problem-specific submission routes
submissionRouter.get("/problems/:problemId", authenticateJWT, submissionController.getProblemSubmissions);

submissionRouter.get("/recent", authenticateJWT, (req, res) => {
  res.json({ success: true, message: 'Get recent submissions endpoint' });
});

submissionRouter.get("/users/solved-problems", authenticateJWT, (req, res) => {
  res.json({ success: true, message: 'Get user solved problems endpoint' });
});

export default submissionRouter; 