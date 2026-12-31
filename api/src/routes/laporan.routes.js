import { Router } from 'express';
import * as LaporanController from '../controllers/laporan.controller.js';

const router = Router();

router.get('/kelas/:id', LaporanController.perKelas);
router.get('/sesi/:id', LaporanController.perSesi);

export default router;
