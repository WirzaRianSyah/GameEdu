import { Router } from 'express';
import * as AuthController from '../controllers/auth.controller.js';

const router = Router();

// TODO (Wirza): router.post('/login', AuthController.login);
router.post('/pairing', AuthController.pairing);
router.get('/pairing/:kode', AuthController.statusPairing);

export default router;
