import ReactDOM from 'react-dom/client';
import { DevToolsPanel } from './components/DevToolsPanel';
import { initPanelBridge } from './bridge/panelBridge';

initPanelBridge();

ReactDOM.createRoot(document.getElementById('root')!).render(<DevToolsPanel />);
