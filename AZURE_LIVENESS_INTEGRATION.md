# Azure Face Liveness Detection Integration

## Overview

The application now uses the Azure Face Liveness Detector Web Component for in-page face liveness detection instead of redirecting to an external page.

## Changes Made

### 1. Frontend Integration

#### HTML (`client/index.html`)
Added Azure Face UI Web Component SDK:
```html
<script type="module" src="https://ai-sdk.azure.com/sdk/vision/face-ui/v2/wc/bundle.js"></script>
```

#### Component (`client/src/components/IdentityFlow.tsx`)

**New State:**
- `faceLivenessDetector` - Reference to the web component instance

**New Function: `startLivenessDetection(authToken)`**
- Creates the `<azure-ai-vision-face-ui>` web component
- Appends it to the `#liveness-container` div
- Calls `detector.start(authToken)` to begin detection
- Listens to `complete` event to poll for results
- Listens to `error` event for failure handling

**Updated Flow:**
1. After session creation, automatically starts liveness detection
2. User completes face liveness check in the embedded component
3. On completion, automatically polls for verification result
4. Result displayed on Step 4

**UI Changes:**
- Step 3 now contains embedded liveness detector
- Removed "Open in new tab" behavior
- Added "Restart Detection" button
- Black container for camera display (400px min-height)

### 2. Backend Integration

#### Service (`server/services/azureVerificationService.js`)

**Switched from `axios` to native `fetch`:**
- `createVerificationSession()` - Uses `fetch` to call Azure API
- `getVerificationResult()` - Uses `fetch` to retrieve results
- Environment variables moved to function scope for better loading

**Added Validation:**
- Checks if `FACE_ENDPOINT` and `FACE_APIKEY` are configured
- Validates they're not placeholder values
- Provides clear error messages

#### Server (`server/index.js`)

**Added Debug Logging:**
- Logs environment variables on startup
- Masks API key (shows only last 4 characters)

## Azure Face Liveness Detector Web Component

### Usage Pattern

```javascript
// Create element
const detector = document.createElement('azure-ai-vision-face-ui');

// Append to DOM
container.appendChild(detector);

// Start detection with auth token
detector.start(authToken);

// Listen to events
detector.addEventListener('complete', (event) => {
  console.log('Detection completed:', event.detail);
});

detector.addEventListener('error', (event) => {
  console.error('Detection error:', event.detail);
});
```

### Events

- **`complete`** - Fired when liveness detection succeeds
- **`error`** - Fired when detection fails or encounters an error

## Environment Setup

### Required Variables

Create `.env` file in project root:

```env
FACE_ENDPOINT=https://your-resource.cognitiveservices.azure.com
FACE_APIKEY=your-32-character-api-key
PORT=3001
NODE_ENV=development
```

### Getting Azure Credentials

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to your Face API resource
3. Click "Keys and Endpoint"
4. Copy:
   - **Endpoint** → `FACE_ENDPOINT`
   - **Key 1** or **Key 2** → `FACE_APIKEY`

## Testing the Integration

### 1. Start Development Server

```bash
npm run dev
```

**Expected Console Output:**
```
Environment variables loaded:
FACE_ENDPOINT: https://your-resource.cognitiveservices.azure.com
FACE_APIKEY: ***o5p6
PORT: 3001
Server listening on http://localhost:3001
```

### 2. Complete Verification Flow

1. **Upload Document** - Select an ID image
2. **Confirm Information** - Review and click "Proceed to Liveness"
3. **Liveness Detection** - Complete face scan in embedded component
4. **View Results** - See verification outcome

### 3. Browser Console Output

**Session Creation:**
```
🚀 Creating Azure Liveness Session...
✅ Session created successfully!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📝 Session Details:
  • Session ID: xxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  • Auth Token: eyJhbGciOiJIUzI1Ni...
  • Redirect URL: https://...
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Liveness Detection:**
```
🎥 Starting Face Liveness Detection...
Auth Token: eyJhbGciOiJIUzI1Ni...
✅ Liveness detection completed!
Event details: { ... }
```

**Result Polling:**
```
🔄 Polling verification result for session: xxxxx...
📊 Verification Status: Succeeded
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎯 Final Verification Result:
  • Status: Succeeded
  • Score: 0.95
  • Reason: N/A
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## Troubleshooting

### Error: Environment Variables Not Loaded

**Symptom:**
```
FACE_ENDPOINT and FACE_APIKEY must be configured in .env file
```

**Solution:**
1. Verify `.env` file exists in project root
2. Check environment variables are not placeholder values
3. Restart the development server
4. Check server console for debug output

### Error: Web Component Not Loading

**Symptom:**
- Black screen in liveness container
- No camera prompt

**Solution:**
1. Check browser console for errors
2. Verify Azure SDK script is loaded in `index.html`
3. Ensure HTTPS or localhost (camera requires secure context)
4. Check camera permissions

### Error: Invalid Auth Token

**Symptom:**
```
Liveness detection failed: Invalid or expired token
```

**Solution:**
1. Ensure session was created successfully
2. Check auth token is passed correctly
3. Verify Azure API credentials are valid
4. Session tokens expire - create a new session

## API Flow

```
Client                  Server                  Azure Face API
  |                       |                          |
  |-- Upload Document --->|                          |
  |<-- Session ID --------|                          |
  |                       |                          |
  |-- Create Session ---->|                          |
  |                       |-- POST /sessions ------->|
  |                       |<-- sessionId, authToken -|
  |<-- authToken ---------|                          |
  |                       |                          |
  |-- Start Detector ---->|                          |
  |   (with authToken)    |                          |
  |                       |                          |
  [User completes face scan in browser]              |
  |                       |                          |
  |-- Poll Result ------->|                          |
  |                       |-- GET /sessions/{id} --->|
  |                       |<-- status, score --------|
  |<-- Result ------------|                          |
```

## File Structure

```
client/
├── index.html                    # Added Azure SDK script
└── src/
    └── components/
        └── IdentityFlow.tsx      # Main integration logic

server/
├── index.js                      # Added debug logging
└── services/
    └── azureVerificationService.js  # Switched to fetch API

.env                              # Environment configuration
```

## Browser Compatibility

The Azure Face Liveness Detector Web Component requires:
- Modern browser with Web Components support
- Camera access (HTTPS or localhost)
- JavaScript enabled

**Tested Browsers:**
- Chrome 90+
- Edge 90+
- Safari 14+
- Firefox 88+

## Security Notes

1. **API Key Protection** - Never commit `.env` to version control
2. **HTTPS Required** - Camera access requires secure context in production
3. **Token Expiration** - Auth tokens are time-limited
4. **CORS Configuration** - Server configured for local development

## Next Steps

1. Configure production environment variables
2. Set up HTTPS for production deployment
3. Implement session timeout handling
4. Add retry logic for network failures
5. Enhance error messages for users

