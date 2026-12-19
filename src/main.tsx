import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/react';
import { AuthProvider, CLERK_KEY, hasClerk } from './auth/AuthContext';
import { StoreProvider } from './lib/store';
import { App } from './App';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/auth.css';
import './styles/pages.css';

const tree = (
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <App />
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);

createRoot(document.getElementById('root')!).render(
  hasClerk ? <ClerkProvider publishableKey={CLERK_KEY}>{tree}</ClerkProvider> : tree,
);
