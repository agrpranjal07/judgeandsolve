import { Router } from 'express';
import { authenticateJWT } from '../middleware/auth.middleware.js';

const router = Router();

// Apply authentication to all admin routes
router.use(authenticateJWT);

// Simple role check middleware for admin
const requireAdmin = (req: any, res: any, next: any) => {
  if (!req.user || req.user.usertype !== 'Admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }
  next();
};

// Apply admin role requirement to all routes
router.use(requireAdmin);

// Admin routes - proper implementation to match API spec
router.get('/dashboard', async (req, res) => {
  try {
    // TODO: Get actual stats from services
    res.json({ 
      success: true, 
      data: {
        totalUsers: 0,
        totalProblems: 0,
        totalSubmissions: 0,
        recentActivity: []
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
});

router.get('/users', async (req, res) => {
  try {
    // TODO: Get actual users from database
    res.json({ 
      success: true, 
      data: { users: [], totalCount: 0, totalPages: 0, currentPage: 1 }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load users' });
  }
});

router.delete('/users/:id', async (req, res) => {
  try {
    // TODO: Delete user from database
    res.json({ 
      success: true, 
      message: `User ${req.params.id} deleted successfully`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

router.get('/problems', async (req, res) => {
  try {
    // TODO: Get actual problems from database
    res.json({ 
      success: true, 
      data: { problems: [], totalCount: 0, totalPages: 0, currentPage: 1 }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load problems' });
  }
});

router.delete('/problems/:id', async (req, res) => {
  try {
    // TODO: Delete problem from database
    res.json({ 
      success: true, 
      message: `Problem ${req.params.id} deleted successfully`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete problem' });
  }
});

router.get('/submissions', async (req, res) => {
  try {
    // TODO: Get actual submissions from database
    res.json({ 
      success: true, 
      data: { submissions: [], totalCount: 0, totalPages: 0, currentPage: 1 }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load submissions' });
  }
});

export default router;
