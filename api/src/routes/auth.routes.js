import { Router } from 'express';
import * as AuthController from '../controllers/auth.controller.js';
import { authGuru } from '../middleware/authGuru.js';

const router = Router();

router.post('/login', AuthController.login);
router.post('/pairing', authGuru, AuthController.pairing);
router.get('/pairing/:kode', AuthController.statusPairing);

export default router;
