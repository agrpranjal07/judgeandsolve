import express from "express";
import { ProblemController } from "../controllers/ProblemController.js";
import { ProblemService } from "../services/ProblemService.js";
import { authenticateJWT } from "../middleware/auth.middleware.js";

// Initialize service and controller
const problemService = new ProblemService();
const problemController = new ProblemController(problemService);

const problemRouter = express.Router();

// Public routes
problemRouter.get("/", problemController.getProblems);
problemRouter.get("/:id", problemController.getProblemById);

// Protected routes - simplified placeholders for problematic endpoints
problemRouter.post("/", authenticateJWT, (req, res) => res.json({ success: true, message: 'Create problem endpoint' }));
problemRouter.put("/:id", authenticateJWT, (req, res) => res.json({ success: true, message: 'Update problem endpoint' }));
problemRouter.delete("/:id", authenticateJWT, problemController.deleteProblem);

export default problemRouter;
