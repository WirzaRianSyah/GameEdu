import { Router } from 'express';
import * as SesiController from '../controllers/sesi.controller.js';

const router = Router();

router.get('/', SesiController.index);
router.get('/:id', SesiController.show);
router.post('/', SesiController.store);
router.put('/:id', SesiController.update);
router.delete('/:id', SesiController.destroy);

export default router;
