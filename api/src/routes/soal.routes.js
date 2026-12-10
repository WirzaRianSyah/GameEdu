import { Router } from 'express';
import * as SoalController from '../controllers/soal.controller.js';

const router = Router();

router.get('/', SoalController.index);
router.get('/:id', SoalController.show);
router.post('/', SoalController.store);
router.put('/:id', SoalController.update);
router.delete('/:id', SoalController.destroy);

export default router;