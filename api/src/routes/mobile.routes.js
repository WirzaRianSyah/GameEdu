import { Router } from 'express';
import * as MobileController from '../controllers/mobile.controller.js';
import { authSiswa } from '../middleware/authSiswa.js';

const router = Router();

router.post('/masuk', MobileController.masuk);

// Semua endpoint di bawah wajib token siswa
router.use(authSiswa);
router.get('/beranda', MobileController.beranda);
router.post('/sesi/gabung', MobileController.gabungSesi);
router.get('/latihan', MobileController.daftarLatihan);
router.post('/latihan/:kuisId/mulai', MobileController.mulaiLatihan);
router.post('/latihan/percobaan/:id/jawab', MobileController.jawabLatihan);
router.get('/latihan/percobaan/:id/hasil', MobileController.hasilLatihan);
router.get('/peringkat', MobileController.peringkat);

export default router;
