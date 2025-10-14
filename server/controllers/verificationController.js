import { createVerificationSession, getVerificationResult } from '../services/azureVerificationService.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createAzureSessionController(req, res) {
  try {
    const { timeoutSeconds, maxRetries, documentPreviewDataUrl, uploadedSessionId } = req.body || {};
    const { sessionId, redirectUrl, authToken, deviceCorrelationId } = await createVerificationSession({
      timeoutSeconds,
      maxRetries,
      documentPreviewDataUrl,
    });
    
    // If uploadedSessionId exists, save session info to corresponding folder
    if (uploadedSessionId) {
      const uploadsDir = path.join(__dirname, '../uploads');
      const sessionDir = path.join(uploadsDir, uploadedSessionId);
      
      if (fs.existsSync(sessionDir)) {
        const sessionInfo = {
          azureSessionId: sessionId,
          authToken: authToken,
          deviceCorrelationId: deviceCorrelationId,
          redirectUrl,
          createdAt: new Date().toISOString(),
          timeoutSeconds,
          maxRetries,
        };
        
        fs.writeFileSync(
          path.join(sessionDir, 'session.json'),
          JSON.stringify(sessionInfo, null, 2)
        );
      }
    }
    
    res.json({ sessionId, redirectUrl, authToken });
  } catch (error) {
    console.error('createAzureSessionController error', error?.response?.data || error.message);
    res.status(500).json({ 
      message: 'Failed to create verification session',
      error: error.message 
    });
  }
}

export async function getVerificationResultController(req, res) {
  try {
    const { sessionId } = req.params;
    const result = await getVerificationResult(sessionId);
    
    // Try to save result to corresponding upload folder (if exists)
    const uploadsDir = path.join(__dirname, '../uploads');
    if (fs.existsSync(uploadsDir)) {
      // Find folder containing this sessionId
      const folders = fs.readdirSync(uploadsDir).filter(item => {
        const itemPath = path.join(uploadsDir, item);
        if (fs.statSync(itemPath).isDirectory()) {
          const sessionFile = path.join(itemPath, 'session.json');
          if (fs.existsSync(sessionFile)) {
            const sessionData = JSON.parse(fs.readFileSync(sessionFile, 'utf8'));
            return sessionData.azureSessionId === sessionId;
          }
        }
        return false;
      });
      
      if (folders.length > 0) {
        const sessionDir = path.join(uploadsDir, folders[0]);
        const resultInfo = {
          ...result,
          fetchedAt: new Date().toISOString(),
        };
        
        fs.writeFileSync(
          path.join(sessionDir, 'result.json'),
          JSON.stringify(resultInfo, null, 2)
        );
      }
    }
    
    res.json(result);
  } catch (error) {
    console.error('getVerificationResultController error', error?.response?.data || error.message);
    res.status(500).json({ message: 'Failed to fetch verification result' });
  }
}


