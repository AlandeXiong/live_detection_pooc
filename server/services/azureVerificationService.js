import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

const AZURE_VISION_ENDPOINT = process.env.AZURE_VISION_ENDPOINT || '';
const AZURE_VISION_KEY = process.env.AZURE_VISION_KEY || '';

// This POC assumes Azure provides a verification session creation endpoint
// that returns a sessionId and a hosted web page URL for users to complete liveness.
// Replace the below URLs/payloads with the actual Azure service you use.

export async function createVerificationSession({ timeoutSeconds = 180, maxRetries = 2, documentPreviewDataUrl }) {
  const sessionId = uuidv4();

  // In a real integration, call Azure API to create session and obtain a hosted page URL.
  // Here we simulate by returning a redirect url on Azure hosted experience placeholder.
  // If you have an actual endpoint, uncomment and configure the axios call below.

  // const resp = await axios.post(
  //   `${AZURE_VISION_ENDPOINT}/verifications/sessions`,
  //   {
  //     sessionId,
  //     timeoutSeconds,
  //     maxRetries,
  //     // You might pass metadata; the document image is not uploaded to backend per requirement,
  //     // we forward a data URL only so Azure hosted page can show preview.
  //     documentPreviewDataUrl,
  //   },
  //   { headers: { 'Ocp-Apim-Subscription-Key': AZURE_VISION_KEY } }
  // );
  // const { hostedUrl } = resp.data;

  const hostedUrl = `${AZURE_VISION_ENDPOINT || 'https://azure.example.com'}/hosted/verify?sid=${sessionId}`;

  return { sessionId, redirectUrl: hostedUrl };
}

export async function getVerificationResult(sessionId) {
  // In a real integration, query Azure status by sessionId.
  // const resp = await axios.get(
  //   `${AZURE_VISION_ENDPOINT}/verifications/sessions/${sessionId}`,
  //   { headers: { 'Ocp-Apim-Subscription-Key': AZURE_VISION_KEY } }
  // );
  // return resp.data;

  // POC: simulate status.
  return {
    sessionId,
    status: 'processing',
    score: null,
    reason: 'POC simulated response. Replace with Azure API result.',
  };
}


