import {StrictMode, lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import './index.css';
import { getFirebaseConfig } from './lib/firebaseConfig';
import FirebaseSetupScreen from './components/FirebaseSetupScreen';
import { applyTheme } from './lib/theme';

applyTheme(); // before first paint, so the chosen theme shows immediately
if ((window as any).Capacitor?.isNativePlatform?.()) document.documentElement.classList.add('cdp-native');

// App (and therefore Firebase) is only loaded once a Firebase config is available.
const App = lazy(() => import('./App.tsx'));

const root = createRoot(document.getElementById('root')!);

if (!getFirebaseConfig()) {
  root.render(
    <StrictMode>
      <FirebaseSetupScreen />
    </StrictMode>,
  );
} else {
  root.render(
    <StrictMode>
      <Suspense fallback={<div className="min-h-screen bg-ink-950" />}>
        <App />
      </Suspense>
    </StrictMode>,
  );
}
