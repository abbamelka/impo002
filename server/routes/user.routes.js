// server/routes/user.routes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * @swagger
 * /api/user/me:
 *   get:
 *     summary: Get current user
 *     description: Returns authenticated user info
 *     tags: [User]
 *     responses:
 *       200:
 *         description: User data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 isAuthenticated:
 *                   type: boolean
 *       401:
 *         description: Unauthorized
 */
router.get('/me', requireAuth, (req, res) => {
  res.json({ 
    id: req.session.userId,
    isAuthenticated: true 
  });
});

export default router;