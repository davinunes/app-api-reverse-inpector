import ReactDOM from 'react-dom/client';

export const Popup = () => {
  return (
    <div style={{ padding: '16px', width: '300px', fontFamily: 'system-ui' }}>
      <h1 style={{ fontSize: '18px', marginBottom: '16px' }}>AREA</h1>
      <p style={{ color: '#666', fontSize: '14px', marginBottom: '16px' }}>
        API Reverse Engineering Assistant
      </p>
      <div style={{ padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '4px', fontSize: '13px' }}>
        <strong>Status:</strong> Pronto para capturar
      </div>
      <button
        style={{
          marginTop: '16px',
          padding: '8px 16px',
          backgroundColor: '#1a73e8',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          width: '100%'
        }}
      >
        Abrir DevTools
      </button>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<Popup />);