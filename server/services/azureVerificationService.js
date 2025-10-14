import { v4 as uuidv4 } from 'uuid';


/**
 * Create Azure Face API Liveness Session
 * @param {Object} options - Configuration options
 * @returns {Promise<{sessionId: string, redirectUrl: string, authToken: string}>}
 */
export async function createVerificationSession({ timeoutSeconds = 180, maxRetries = 2 }) {
  const FACE_ENDPOINT = process.env.FACE_ENDPOINT || '';
  const FACE_APIKEY = process.env.FACE_APIKEY || '';

  // Validate environment variables
  console.log('Debug - FACE_ENDPOINT:', FACE_ENDPOINT);
  console.log('Debug - FACE_APIKEY:', FACE_APIKEY ? '***' + FACE_APIKEY.slice(-4) : '(empty)');
  
  if (!FACE_ENDPOINT || !FACE_APIKEY || 
      FACE_ENDPOINT.includes('YOUR_RESOURCE_NAME') || 
      FACE_APIKEY.includes('your_azure_face_api_key')) {
    throw new Error('FACE_ENDPOINT and FACE_APIKEY must be configured in .env file with actual Azure credentials (not placeholder values)');
  }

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
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`${res.status} ${errorText}`);
    }

    const data = await res.json();
    
    console.log("Session created");
    console.log("sessionId :", data.sessionId);
    console.log("authToken :", data.authToken);

    // Build redirect URL (client needs sessionId and authToken for liveness detection)
    // This can return a custom frontend page or use Azure's hosted page
    const redirectUrl = `${FACE_ENDPOINT}/liveness/verify?sessionId=${data.sessionId}&authToken=${encodeURIComponent(data.authToken)}`;

    return { 
      sessionId: data.sessionId, 
      redirectUrl,
      authToken: data.authToken,
      deviceCorrelationId 
    };
  } catch (error) {
    console.error("Failed to create Azure Liveness Session:", error.message);
    throw new Error(`Failed to create liveness session: ${error.message}`);
  }
}

/**
 * Get Azure Face API Liveness Session result
 * @param {string} sessionId - Session ID
 * @returns {Promise<Object>} - Verification result
 */
export async function getVerificationResult(sessionId) {
  const FACE_ENDPOINT = process.env.FACE_ENDPOINT || '';
  const FACE_APIKEY = process.env.FACE_APIKEY || '';
  
  // Validate environment variables
  if (!FACE_ENDPOINT || !FACE_APIKEY) {
    throw new Error('FACE_ENDPOINT and FACE_APIKEY must be configured in .env file');
  }

  const url = `${FACE_ENDPOINT}/face/v1.2/detectLiveness-sessions/${sessionId}`;
  
  const headers = {
    "Ocp-Apim-Subscription-Key": FACE_APIKEY,
    "Content-Type": "application/json"
  };

  try {
    const res = await fetch(url, {
      method: "GET",
      headers
    });

    // If 404, session may not have started or doesn't exist
    if (res.status === 404) {
      return {
        sessionId,
        status: 'NotFound',
        score: null,
        reason: 'Session not found or not started yet',
      };
    }

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`${res.status} ${errorText}`);
    }

    const data = await res.json();
    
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
    console.error("Failed to fetch liveness result:", error.message);
    throw new Error(`Failed to fetch verification result: ${error.message}`);
  }
}


