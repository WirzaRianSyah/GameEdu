import { Router } from 'express';
import * as SesiController from '../controllers/sesi.controller.js';

const router = Router();

router.get('/', SesiController.index);
router.get('/kode/:kode', SesiController.showByKode);
router.get('/:id', SesiController.show);
router.post('/', SesiController.store);
router.put('/:id', SesiController.update);
router.put('/:id/petak/:petakId', SesiController.updatePetak);
router.post('/:id/hasil', SesiController.simpanHasil);
router.delete('/:id', SesiController.destroy);

export default router;
