import { Router } from 'express';
import reservationController from '../controllers/reservationController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/', authenticateToken, (req, res) => reservationController.createReservation(req, res));
router.get('/', authenticateToken, (req, res) => reservationController.getAllReservations(req, res));
router.get('/:id', authenticateToken, (req, res) => reservationController.getReservationById(req, res));
router.put('/:id', authenticateToken, (req, res) => reservationController.updateReservation(req, res));
router.delete('/:id', authenticateToken, (req, res) => reservationController.deleteReservation(req, res));

export default router;