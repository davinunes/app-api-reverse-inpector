import ReactDOM from 'react-dom/client';

export const DevTools = () => {
  return (
    <div style={{ padding: '16px', fontFamily: 'system-ui', height: '100vh', boxSizing: 'border-box' }}>
      <header style={{ marginBottom: '16px', borderBottom: '1px solid #eee', paddingBottom: '12px' }}>
        <h1 style={{ fontSize: '20px', margin: 0 }}>AREA - DevTools Panel</h1>
      </header>
      <main>
        <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
          <p>A captura de rede será exibida aqui.</p>
          <p style={{ fontSize: '14px', marginTop: '8px' }}>
            Selecione uma aba e clique em "Iniciar Captura" para começar.
          </p>
        </div>
      </main>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<DevTools />);