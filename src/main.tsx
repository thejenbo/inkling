import 'themis-ds/styles.css';
import './index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from 'themis-ds';

import { App } from './App';
import { themes } from './theme';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={themes.light}>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
