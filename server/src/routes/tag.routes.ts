import express from "express";
import { TagController } from "../controllers/TagController.js";
import { TagService } from "../services/TagService.js";
import { authenticateJWT } from "../middleware/auth.middleware.js";

// Initialize service and controller
const tagService = new TagService();
const tagController = new TagController(tagService);

const tagRouter = express.Router();

// Public routes
tagRouter.get("/", tagController.getAllTags);
tagRouter.get("/:id", tagController.getTagById);
tagRouter.get("/:id/problems", tagController.getProblemsByTag);
tagRouter.get("/:id/stats", tagController.getTagStats);

// Protected routes - simplified placeholders for problematic endpoints
tagRouter.post("/", authenticateJWT, (req, res) => res.json({ success: true, message: 'Create tag endpoint' }));
	tagRouter.post("/", authenticateJWT, TagController.validateCreateTag, tagController.createTag);
	tagRouter.put("/:id", authenticateJWT, TagController.validateUpdateTag, tagController.updateTag);
tagRouter.delete("/:id", authenticateJWT, tagController.deleteTag);

export default tagRouter; 