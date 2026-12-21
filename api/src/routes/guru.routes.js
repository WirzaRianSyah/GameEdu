import { Router } from 'express';
import * as GuruController from '../controllers/guru.controller.js';

const router = Router();

router.get('/profil', GuruController.showProfil);
router.put('/profil', GuruController.updateProfil);
router.put('/password', GuruController.updatePassword);

export default router;
