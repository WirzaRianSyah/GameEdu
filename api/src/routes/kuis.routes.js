import { Router } from 'express';
import * as KuisController from '../controllers/kuis.controller.js';

const router = Router();

router.get('/', KuisController.index);
router.get('/:id', KuisController.show);
router.post('/', KuisController.store);
router.put('/:id', KuisController.update);
router.delete('/:id', KuisController.destroy);

export default router;