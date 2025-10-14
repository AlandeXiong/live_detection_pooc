import React, { useEffect, useMemo, useState } from 'react';
import type { AppConfig } from '../App.tsx';

// Declare custom element for TypeScript
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'azure-ai-vision-face-ui': any;
    }
  }
}

type SessionInfo = { sessionId: string; redirectUrl: string; authToken?: string } | null;
type ResultInfo = {
  sessionId: string;
  status: 'processing' | 'succeeded' | 'failed' | string;
  score?: number | null;
  reason?: string;
} | null;

const steps = [
  { key: 'upload', title: 'Document Upload' },
  { key: 'confirm', title: 'Info Confirmation' },
  { key: 'liveness', title: 'Liveness Check' },
  { key: 'result', title: 'Result' }
];

export default function IdentityFlow({ config }: { config: AppConfig }) {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [docDataUrl, setDocDataUrl] = useState<string | null>(null);
  const [session, setSession] = useState<SessionInfo>(null);
  const [result, setResult] = useState<ResultInfo>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [selectedFileSize, setSelectedFileSize] = useState<number>(0);
  const [uploadedSessionId, setUploadedSessionId] = useState<string>('');
  const [faceLivenessDetector, setFaceLivenessDetector] = useState<any>(null);
  const [isDetectionStarted, setIsDetectionStarted] = useState<boolean>(false);

  const canProceed = useMemo(() => {
    if (activeStep === 0) return !!docDataUrl;
    if (activeStep === 1) return true;
    if (activeStep === 2) return !!session;
    return true;
  }, [activeStep, docDataUrl, session]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setSelectedFileName(file.name);
    setSelectedFileSize(file.size);
    setLoading(true);
    setError(null);
    
    try {
      // Read file for preview
      const reader = new FileReader();
      reader.onload = () => setDocDataUrl(String(reader.result));
      reader.readAsDataURL(file);

      // Upload file to server
      const formData = new FormData();
      formData.append('document', file);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload file');
      }
      
      const data = await response.json();
      setUploadedSessionId(data.sessionId);
      console.log('File uploaded successfully:', data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      setDocDataUrl(null);
    } finally {
      setLoading(false);
    }
  };

  const createSession = async () => {
    setLoading(true);
    setError(null);
    console.log('🚀 Creating Azure Liveness Session...');
    console.log('📋 Configuration:', {
      timeoutSeconds: config.timeoutSeconds,
      maxRetries: config.maxRetries,
      uploadedSessionId: uploadedSessionId
    });
    
    try {
      const resp = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timeoutSeconds: config.timeoutSeconds,
          maxRetries: config.maxRetries,
          uploadedSessionId: uploadedSessionId
        })
      });
      
      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        console.error('❌ Session creation failed:', errorData);
        throw new Error(errorData.message || 'Failed to create session');
      }
      
      const data = (await resp.json()) as { sessionId: string; redirectUrl: string; authToken?: string };
      
      console.log('✅ Session created successfully!');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📝 Session Details:');
      console.log('  • Session ID:', data.sessionId);
      console.log('  • Auth Token:', data.authToken ? data.authToken.substring(0, 20) + '...' : 'N/A');
      console.log('  • Redirect URL:', data.redirectUrl);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      setSession(data);
      setActiveStep(2);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('❌ Error creating session:', message);
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // Initialize liveness detection when isDetectionStarted becomes true
  useEffect(() => {
    if (isDetectionStarted && session?.authToken) {
      setLoading(true);
      setError(null);

      console.log('🎥 Initializing Face Liveness Detection...');
      console.log('Auth Token:', session.authToken.substring(0, 20) + '...');

      setTimeout(() => {
        const container = document.getElementById('container');
        if (!container) {
          console.error('Container element not found');
          setError('Container element not found');
          setLoading(false);
          return;
        }

        // Clear existing content
        container.innerHTML = '';

        // Create Azure Face Liveness Detector web component
        const faceLivenessDetector = document.createElement("azure-ai-vision-face-ui") as any;
        
        // Append to container
        container.appendChild(faceLivenessDetector);

        console.log('Web component created and appended to container');

        // Wait for component to be ready before calling start
        faceLivenessDetector.addEventListener('ready', () => {
          console.log('✅ Component is ready, starting liveness detection...');
          
          if (typeof faceLivenessDetector.start === 'function') {
            faceLivenessDetector.start(session.authToken);
            console.log('🚀 Liveness detection started');
          } else {
            console.error('faceLivenessDetector.start is not a function');
            setError('faceLivenessDetector.start is not a function');
          }
          setLoading(false);
        });

        // Store detector reference
        setFaceLivenessDetector(faceLivenessDetector);

        // Listen to complete event
        faceLivenessDetector.addEventListener('complete', (event: any) => {
          console.log('✅ Liveness detection completed!');
          console.log('Event details:', event.detail);
          
          const currentSession = session;
          if (currentSession?.sessionId) {
            setTimeout(() => {
              pollResult(currentSession.sessionId);
            }, 1000);
          }
        });

        // Listen to error event
        faceLivenessDetector.addEventListener('error', (event: any) => {
          console.error('❌ Liveness detection error:', event.detail);
          setError(`Liveness detection failed: ${event.detail?.message || 'Unknown error'}`);
        });
      }, 100);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDetectionStarted, session?.authToken]);

  // Function to trigger detection start (only sets state)
  const startLivenessDetection = () => {
    console.log('Starting liveness detection flow...');
    setIsDetectionStarted(true);
  };

  const pollResult = async (sessionId: string) => {
    try {
      console.log('🔄 Polling verification result for session:', sessionId);
      const resp = await fetch(`/api/result/${encodeURIComponent(sessionId)}`);
      if (!resp.ok) throw new Error('Failed to query result');
      const data = (await resp.json()) as NonNullable<ResultInfo>;
      
      console.log('📊 Verification Status:', data.status);
      console.log('📦 Full Result:', data);
      
      setResult(data);
      
      if (data?.status && (data.status === 'Succeeded' || data.status === 'Failed' || data.status === 'succeeded' || data.status === 'failed')) {
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🎯 Final Verification Result:');
        console.log('  • Status:', data.status);
        console.log('  • Score:', data.score);
        console.log('  • Reason:', data.reason || 'N/A');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        setActiveStep(3);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error('❌ Error polling result:', message);
      setError(message);
    }
  };

  useEffect(() => {
    if (activeStep === 2 && session?.sessionId) {
      const id = setInterval(() => pollResult(session.sessionId), 3001);
      return () => clearInterval(id);
    }
  }, [activeStep, session]);

  // Cleanup liveness detector when leaving step 2
  useEffect(() => {
    return () => {
      if (faceLivenessDetector) {
        try {
          faceLivenessDetector.stop?.();
        } catch (e) {
          console.error('Error stopping liveness detector:', e);
        }
      }
    };
  }, [faceLivenessDetector]);

  return (
    <div className="flow">
      <ProgressBar steps={steps} activeIndex={activeStep} />

      {activeStep === 0 && (
        <section className="card">
          <h2>Step 1: Upload your ID document</h2>
          <p>Upload a clear photo of your ID. The file will be saved on the server.</p>
          <label className="file-upload">
            <input 
              id="doc-file-input" 
              type="file" 
              accept="image/*" 
              onChange={handleFileChange} 
              disabled={loading}
            />
            <span className="file-btn">{loading ? 'Uploading...' : 'Choose File'}</span>
            <span className="file-name">{selectedFileName || 'No file selected'}</span>
          </label>
          {uploadedSessionId && (
            <div className="hint" style={{ marginTop: 8, color: 'var(--success)' }}>
              ✓ File uploaded successfully (Session: {uploadedSessionId})
            </div>
          )}
          {docDataUrl && (
            <div className="preview">
              <img src={docDataUrl} alt="Document preview" />
            </div>
          )}
          <div className="actions">
            <button className="btn" disabled={!canProceed || loading} onClick={() => setActiveStep(1)}>Next</button>
          </div>
        </section>
      )}

      {activeStep === 1 && (
        <section className="card">
          <h2>Step 2: Confirm Information & Liveness Detection</h2>
          <p>Please confirm the uploaded document is readable. Then get session token and start liveness detection.</p>
          {docDataUrl && (
            <div className="preview" style={{ marginTop: 12 }}>
              <img src={docDataUrl} alt="Document preview" />
            </div>
          )}
          <div className="hint" style={{ marginTop: 8 }}>
            <strong>File:</strong> {selectedFileName || '—'}
            {typeof selectedFileSize === 'number' && selectedFileSize > 0 && (
              <span> ({(selectedFileSize / 1024).toFixed(1)} KB)</span>
            )}
          </div>

          {/* Session Information */}
          {session && (
            <div style={{ marginTop: 16, padding: 12, background: '#0a1633', borderRadius: 8, border: '1px solid var(--border)' }}>
              <div className="hint" style={{ marginBottom: 8 }}>
                <strong>Session Information:</strong>
              </div>
              <div className="hint">• Session ID: {session.sessionId}</div>
              {session.authToken && (
                <div className="hint">• Auth Token: {session.authToken.substring(0, 30)}...</div>
              )}
              <div className="hint" style={{ color: 'var(--success)' }}>✓ Session token obtained successfully</div>
            </div>
          )}

          {/* Liveness Detector Container */}
          {isDetectionStarted && (
            <div 
              id="container" 
              style={{ 
                marginTop: 16, 
                minHeight: 400,
                background: '#000',
                borderRadius: 8,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            />
          )}

          {/* Action Buttons */}
          <div className="actions">
            <button className="btn btn-secondary" onClick={() => setActiveStep(0)}>Back</button>
            <button 
              className="btn" 
              onClick={createSession} 
              disabled={loading || !!session}
              style={{ opacity: session ? 0.5 : 1 }}
            >
              {loading ? 'Creating Session...' : session ? '✓ Token Obtained' : 'Get Session Token'}
            </button>
            <button 
              className="btn" 
              onClick={startLivenessDetection}
              disabled={!session || loading || isDetectionStarted}
              style={{ opacity: !session || isDetectionStarted ? 0.5 : 1 }}
            >
              {loading ? 'Starting...' : isDetectionStarted ? '✓ Detection Started' : 'Start Liveness Detection'}
            </button>
          </div>

          {/* Detection Status */}
          {isDetectionStarted && (
            <div style={{ marginTop: 16 }}>
              <div className="hint" style={{ marginBottom: 8 }}>
                <strong>Detection Status:</strong> In progress...
              </div>
              <div className="actions">
                <button 
                  className="btn btn-secondary" 
                  onClick={() => {
                    setIsDetectionStarted(false);
                    setTimeout(() => setIsDetectionStarted(true), 100);
                  }}
                >
                  Restart Detection
                </button>
                <button className="btn" onClick={() => setActiveStep(2)}>
                  View Results
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {activeStep === 2 && (
        <section className="card">
          <h2>Step 3: Verification Results</h2>
          <p>View the liveness detection results below.</p>
          
          <div style={{ marginTop: 16, padding: 12, background: '#0a1633', borderRadius: 8, border: '1px solid var(--border)' }}>
            <div className="hint" style={{ marginBottom: 8 }}>
              <strong>Session Information:</strong>
            </div>
            <div className="hint">• Session ID: {session?.sessionId}</div>
            {session?.authToken && (
              <div className="hint">• Auth Token: {session.authToken.substring(0, 30)}...</div>
            )}
            <div className="hint">• Status: {result?.status || 'Waiting for verification...'}</div>
            {result?.score !== null && result?.score !== undefined && (
              <div className="hint">• Liveness Score: {result.score}</div>
            )}
          </div>
          
          <div className="actions">
            <button className="btn btn-secondary" onClick={() => setActiveStep(1)}>
              Back to Detection
            </button>
            <button className="btn" onClick={() => session?.sessionId && pollResult(session.sessionId)}>
              Refresh Result
            </button>
            {result?.status === 'Succeeded' && (
              <button className="btn" onClick={() => setActiveStep(3)}>
                View Final Result
              </button>
            )}
          </div>
          
          {result && (
            <div style={{ marginTop: 16 }}>
              <div className="hint" style={{ marginBottom: 8 }}>
                <strong>Raw Response:</strong>
              </div>
              <pre className="result-json">{JSON.stringify(result, null, 2)}</pre>
            </div>
          )}
        </section>
      )}

      {activeStep === 3 && (
        <section className="card">
          <h2>Step 4: Result</h2>
          <StatusPanel result={result} />
          <div className="actions">
            <button className="btn" onClick={() => { 
              setActiveStep(0); 
              setSession(null); 
              setResult(null); 
              setDocDataUrl(null);
              setUploadedSessionId('');
              setSelectedFileName('');
              setSelectedFileSize(0);
              setIsDetectionStarted(false);
              setFaceLivenessDetector(null);
            }}>Start Over</button>
          </div>
        </section>
      )}

      {error && <div className="error">{error}</div>}
    </div>
  );
}

function ProgressBar({ steps, activeIndex }: { steps: { key: string; title: string }[]; activeIndex: number }) {
  return (
    <div className="progress">
      {steps.map((s, idx) => (
        <div key={s.key} className={`progress-step ${idx <= activeIndex ? 'active' : ''}`}>
          <span className="index">{idx + 1}</span>
          <span className="label">{s.title}</span>
        </div>
      ))}
    </div>
  );
}

function StatusPanel({ result }: { result: ResultInfo }) {
  if (!result) return <p>Waiting for result...</p>;
  
  const status = result.status || 'unknown';
  const score = result.score ?? 'N/A';
  const isSucceeded = status === 'Succeeded' || status === 'succeeded';
  const isFailed = status === 'Failed' || status === 'failed';
  
  return (
    <div>
      <div style={{ 
        padding: 16, 
        background: isSucceeded ? '#1a4d3a' : isFailed ? '#4d1a1a' : '#1a2a4d', 
        borderRadius: 8, 
        border: `1px solid ${isSucceeded ? 'var(--success)' : isFailed ? 'var(--danger)' : 'var(--border)'}`,
        marginBottom: 16 
      }}>
        <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>
          {isSucceeded ? '✅ Verification Succeeded' : isFailed ? '❌ Verification Failed' : '⏳ ' + status}
        </div>
        
        <div className="hint" style={{ marginBottom: 6 }}>
          <strong>Session ID:</strong> {result.sessionId}
        </div>
        
        <div className="hint" style={{ marginBottom: 6 }}>
          <strong>Status:</strong> {status}
        </div>
        
        {score !== 'N/A' && (
          <div className="hint" style={{ marginBottom: 6 }}>
            <strong>Liveness Score:</strong> {score}
          </div>
        )}
        
        {result.reason && (
          <div className="hint" style={{ marginBottom: 6, color: 'var(--danger)' }}>
            <strong>Reason:</strong> {result.reason}
          </div>
        )}
      </div>
      
      <div className="hint" style={{ marginBottom: 8 }}>
        <strong>Full Response:</strong>
      </div>
      <pre className="result-json">{JSON.stringify(result, null, 2)}</pre>
    </div>
  );
}



