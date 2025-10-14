import React, { useEffect, useMemo, useState } from 'react';
import type { AppConfig } from '../App.tsx';

type SessionInfo = { sessionId: string; redirectUrl: string } | null;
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
      // 为预览读取文件
      const reader = new FileReader();
      reader.onload = () => setDocDataUrl(String(reader.result));
      reader.readAsDataURL(file);

      // 上传文件到服务器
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
    try {
      const resp = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timeoutSeconds: config.timeoutSeconds,
          maxRetries: config.maxRetries,
          documentPreviewDataUrl: docDataUrl,
          uploadedSessionId: uploadedSessionId
        })
      });
      if (!resp.ok) throw new Error('Failed to create session');
      const data = (await resp.json()) as { sessionId: string; redirectUrl: string };
      setSession(data);
      setActiveStep(2);
      window.open(data.redirectUrl, '_blank');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const pollResult = async (sessionId: string) => {
    try {
      const resp = await fetch(`/api/result/${encodeURIComponent(sessionId)}`);
      if (!resp.ok) throw new Error('Failed to query result');
      const data = (await resp.json()) as NonNullable<ResultInfo>;
      setResult(data);
      if (data?.status && (data.status === 'succeeded' || data.status === 'failed')) {
        setActiveStep(3);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
    }
  };

  useEffect(() => {
    if (activeStep === 2 && session?.sessionId) {
      const id = setInterval(() => pollResult(session.sessionId), 3001);
      return () => clearInterval(id);
    }
  }, [activeStep, session]);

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
          <h2>Step 2: Confirm Information</h2>
          <p>Please confirm the uploaded document is readable. Proceed to liveness check.</p>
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
          <div className="actions">
            <button className="btn btn-secondary" onClick={() => setActiveStep(0)}>Back</button>
            <button className="btn" onClick={createSession} disabled={loading}>{loading ? 'Creating...' : 'Proceed to Liveness'}</button>
          </div>
        </section>
      )}

      {activeStep === 2 && (
        <section className="card">
          <h2>Step 3: Liveness Verification</h2>
          <p>We opened Azure verification page in a new tab. Complete the steps there, then return here to see results.</p>
          <div className="hint">Session ID: {session?.sessionId}</div>
          <div className="actions">
            <button className="btn" onClick={() => session?.sessionId && pollResult(session.sessionId)}>Refresh Result</button>
          </div>
          {result && (
            <pre className="result-json">{JSON.stringify(result, null, 2)}</pre>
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
  return (
    <div className={`status status-${status}`}>
      <div className="status-title">Status: {status}</div>
      <div className="status-score">Score: {score}</div>
      <pre className="result-json">{JSON.stringify(result, null, 2)}</pre>
    </div>
  );
}



