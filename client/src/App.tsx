import React, { useState } from 'react';
import IdentityFlow from './components/IdentityFlow';

export type AppConfig = {
  timeoutSeconds: number;
  maxRetries: number;
};

export default function App() {
  const [config, setConfig] = useState<AppConfig>({ timeoutSeconds: 180, maxRetries: 2 });

  const handleConfigChange = (key: keyof AppConfig, value: number) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="brand">Customer ID Verify</div>
        <div className="config">
          <label>
            Timeout (s)
            <input type="number" min={30} max={600} value={config.timeoutSeconds}
              onChange={e => handleConfigChange('timeoutSeconds', Number(e.target.value))}/>
          </label>
          <label>
            Max Retries
            <input type="number" min={0} max={5} value={config.maxRetries}
              onChange={e => handleConfigChange('maxRetries', Number(e.target.value))}/>
          </label>
        </div>
      </header>

      <main>
        <IdentityFlow config={config} />
      </main>

      <footer className="app-footer">© 2025 Customer ID Verify POC</footer>
    </div>
  );
}



