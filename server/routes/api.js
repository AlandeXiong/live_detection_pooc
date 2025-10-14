import express from 'express';
import { createAzureSessionController, getVerificationResultController } from '../controllers/verificationController.js';
import { uploadDocumentController, getUploadedFileController } from '../controllers/uploadController.js';
import { upload } from '../middleware/upload.js';

export const router = express.Router();

// File upload routes
router.post('/upload', upload.single('document'), uploadDocumentController);
router.get('/upload/:sessionId', getUploadedFileController);

// Verification session routes
router.post('/session', createAzureSessionController);
router.get('/result/:sessionId', getVerificationResultController);


