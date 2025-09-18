import { createVerificationSession, getVerificationResult } from '../services/azureVerificationService.js';

export async function createAzureSessionController(req, res) {
  try {
    const { timeoutSeconds, maxRetries, documentPreviewDataUrl } = req.body || {};
    const { sessionId, redirectUrl } = await createVerificationSession({
      timeoutSeconds,
      maxRetries,
      documentPreviewDataUrl,
    });
    res.json({ sessionId, redirectUrl });
  } catch (error) {
    console.error('createAzureSessionController error', error?.response?.data || error.message);
    res.status(500).json({ message: 'Failed to create verification session' });
  }
}

export async function getVerificationResultController(req, res) {
  try {
    const { sessionId } = req.params;
    const result = await getVerificationResult(sessionId);
    res.json(result);
  } catch (error) {
    console.error('getVerificationResultController error', error?.response?.data || error.message);
    res.status(500).json({ message: 'Failed to fetch verification result' });
  }
}


