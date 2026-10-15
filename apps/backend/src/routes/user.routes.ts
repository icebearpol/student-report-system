import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { completeProfile } from '../controllers/profile.controller';

const router = Router();

router.patch('/me/complete-profile', requireAuth, async (req, res) => {
  try {
    await completeProfile(req, res);
  } catch (error) {
    console.error('Complete profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;