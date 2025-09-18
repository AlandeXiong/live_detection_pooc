import express from 'express';
import { createAzureSessionController, getVerificationResultController } from '../controllers/verificationController.js';

export const router = express.Router();

router.post('/session', createAzureSessionController);
router.get('/result/:sessionId', getVerificationResultController);


