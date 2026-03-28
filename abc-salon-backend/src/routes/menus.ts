import { Router } from 'express';
import menuController from '../controllers/menuController';

const router = Router();

router.get('/', (req, res) => menuController.getAllMenus(req, res));
router.get('/:id', (req, res) => menuController.getMenuById(req, res));
router.post('/', (req, res) => menuController.createMenu(req, res));
router.put('/:id', (req, res) => menuController.updateMenu(req, res));
router.delete('/:id', (req, res) => menuController.deleteMenu(req, res));

export default router;