import { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';

interface StatusResponse {
  status?: string;
}

export const Popup = () => {
  const [status, setStatus] = useState('Consultando...');

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_CAPTURE_STATUS' }, (response: StatusResponse | undefined) => {
      const statusLabel =
        response?.status === 'capturing'
          ? 'Capturando'
          : response?.status === 'paused'
            ? 'Pausado'
            : 'Pronto para capturar';
      setStatus(statusLabel);
    });
  }, []);

  return (
    <div style={{ padding: '16px', width: '300px', fontFamily: 'system-ui' }}>
      <h1 style={{ fontSize: '18px', marginBottom: '16px' }}>AREA</h1>
      <p style={{ color: '#666', fontSize: '14px', marginBottom: '16px' }}>
        API Reverse Engineering Assistant
      </p>
      <div style={{ padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '4px', fontSize: '13px' }}>
        <strong>Status:</strong> {status}
      </div>
      <p style={{ color: '#666', fontSize: '12px', marginTop: '16px', marginBottom: '0' }}>
        Para capturar, abra o DevTools (F12) e use o painel <strong>AREA</strong>.
      </p>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<Popup />);
