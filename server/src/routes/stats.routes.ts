import express from 'express';
import { StatsController } from '../controllers/StatsController.js';
import { StatsService } from '../services/StatsService.js';
import { authenticateJWT } from '../middleware/auth.middleware.js';

// Initialize service and controller
const statsService = new StatsService();
const statsController = new StatsController(statsService);

const statsRouter = express.Router();

// Public routes
statsRouter.get('/platform', statsController.getPlatformStats);
statsRouter.get('/leaderboard', statsController.getLeaderboard);
statsRouter.get('/users/:username', statsController.getUserIdByUserName, statsController.getUserStats);
statsRouter.get('/problems/:problemId', statsController.getProblemStats);

// Protected routes
statsRouter.get('/me', authenticateJWT, statsController.getCurrentUserStats);

export default statsRouter;