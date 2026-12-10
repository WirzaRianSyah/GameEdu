import { Router } from 'express';
import * as SiswaController from '../controllers/siswa.controller.js';

const router = Router();

// Menambah siswa lewat POST /api/kelas/:id/siswa (lihat kelas.routes.js)
router.get('/:id', SiswaController.show);
router.put('/:id', SiswaController.update);
router.delete('/:id', SiswaController.destroy);

export default router;
