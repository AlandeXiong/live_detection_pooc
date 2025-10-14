import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

const FACE_ENDPOINT = process.env.FACE_ENDPOINT || '';
const FACE_APIKEY = process.env.FACE_APIKEY || '';

/**
 * Create Azure Face API Liveness Session
 * @param {Object} options - Configuration options
 * @returns {Promise<{sessionId: string, redirectUrl: string, authToken: string}>}
 */
export async function createVerificationSession({ timeoutSeconds = 180, maxRetries = 2, documentPreviewDataUrl }) {
  // Generate device correlation ID
  const deviceCorrelationId = uuidv4();

  // Azure Face API Liveness Session creation endpoint
  const url = `${FACE_ENDPOINT}/face/v1.2/detectLiveness-sessions`;
  
  const body = {
    livenessOperationMode: "PassiveActive",
    deviceCorrelationId: deviceCorrelationId,
    enableSessionImage: true
  };

  const headers = {
    "Ocp-Apim-Subscription-Key": FACE_APIKEY,
    "Content-Type": "application/json"
  };

  try {
    const response = await axios.post(url, body, { headers });
    
    const { sessionId, authToken } = response.data;
    
    console.log("Azure Liveness Session created");
    console.log("sessionId:", sessionId);
    console.log("authToken:", authToken);

    // Build redirect URL (client needs sessionId and authToken for liveness detection)
    // This can return a custom frontend page or use Azure's hosted page
    const redirectUrl = `${FACE_ENDPOINT}/liveness/verify?sessionId=${sessionId}&authToken=${encodeURIComponent(authToken)}`;

    return { 
      sessionId, 
      redirectUrl,
      authToken,
      deviceCorrelationId 
    };
  } catch (error) {
    console.error("Failed to create Azure Liveness Session:", error.response?.data || error.message);
    throw new Error(`Failed to create liveness session: ${error.response?.data?.error?.message || error.message}`);
  }
}

/**
 * Get Azure Face API Liveness Session result
 * @param {string} sessionId - Session ID
 * @returns {Promise<Object>} - Verification result
 */
export async function getVerificationResult(sessionId) {
  const url = `${FACE_ENDPOINT}/face/v1.2/detectLiveness-sessions/${sessionId}`;
  
  const headers = {
    "Ocp-Apim-Subscription-Key": FACE_APIKEY,
    "Content-Type": "application/json"
  };

  try {
    const response = await axios.get(url, { headers });
    
    const data = response.data;
    
    console.log("Liveness result fetched for sessionId:", sessionId);
    console.log("Status:", data.status);
    
    // Format return data
    return {
      sessionId,
      status: data.status, // NotStarted, Processing, Succeeded, Failed
      result: data.result,
      score: data.result?.livenessScore || null,
      reason: data.result?.failureReason || null,
      createdDateTime: data.createdDateTime,
      sessionExpired: data.sessionExpired,
      deviceCorrelationId: data.deviceCorrelationId,
      authTokenTimeToLiveInSeconds: data.authTokenTimeToLiveInSeconds
    };
  } catch (error) {
    console.error("Failed to fetch liveness result:", error.response?.data || error.message);
    
    // If 404, session may not have started or doesn't exist
    if (error.response?.status === 404) {
      return {
        sessionId,
        status: 'NotFound',
        score: null,
        reason: 'Session not found or not started yet',
      };
    }
    
    throw new Error(`Failed to fetch verification result: ${error.response?.data?.error?.message || error.message}`);
  }
}


