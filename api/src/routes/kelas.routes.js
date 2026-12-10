import { Router } from 'express';
import * as KelasController from '../controllers/kelas.controller.js';
import * as SiswaController from '../controllers/siswa.controller.js';

const router = Router();

router.get('/', KelasController.index);
router.get('/:id', KelasController.show);
router.post('/', KelasController.store);
router.put('/:id', KelasController.update);
router.delete('/:id', KelasController.destroy);

// Siswa di dalam satu kelas
router.get('/:id/siswa', KelasController.daftarSiswa);
router.post('/:id/siswa', SiswaController.store);

export default router;
