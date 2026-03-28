import { Router } from 'express';
import userController from '../controllers/userController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.get('/:id', authenticateToken, (req, res) => userController.getUserProfile(req, res));
router.put('/:id', authenticateToken, (req, res) => userController.updateUserProfile(req, res));
router.delete('/:id', authenticateToken, (req, res) => userController.deleteUserProfile(req, res));

export default router;