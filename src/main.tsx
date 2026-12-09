import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './shop';
import { Session } from './session';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <HashRouter>
    <Session>
      <App />
    </Session>
  </HashRouter>,
);
