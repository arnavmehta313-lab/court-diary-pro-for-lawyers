import { useState } from 'react';
import { Scale, Database, CheckCircle, AlertCircle } from 'lucide-react';
import { parseFirebaseSnippet, saveFirebaseConfig } from '../lib/firebaseConfig';

/**
 * First-run screen shown when no Firebase project is configured (no VITE_FIREBASE_* at build time
 * and nothing saved yet). The advocate pastes the config once; it is stored on this computer.
 */
export default function FirebaseSetupScreen() {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    const cfg = parseFirebaseSnippet(text);
    if (!cfg) {
      setError('Could not read apiKey, authDomain, projectId and appId from what you pasted. Paste the full firebaseConfig block or your .env.local contents.');
      return;
    }
    saveFirebaseConfig(cfg);
    setError(null);
    setSaved(true);
    setTimeout(() => window.location.reload(), 600);
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="bg-slate-900 px-8 py-6 flex items-center gap-3">
          <div className="rounded-lg bg-blue-600 p-2 text-white"><Scale size={22} /></div>
          <div>
            <h1 className="text-xl font-bold text-white" style={{ color: "#FFFFFF" }}>Court Diary <span className="text-amber-400">Pro</span></h1>
            <p className="text-xs text-slate-400">One-time setup — connect your cloud database</p>
          </div>
        </div>

        <div className="p-8 space-y-5">
          <div className="flex items-start gap-3 rounded-xl bg-blue-50 border border-blue-100 p-4 text-sm text-blue-900">
            <Database className="shrink-0 mt-0.5" size={18} />
            <div className="space-y-1">
              <p className="font-semibold">Where to find this</p>
              <ol className="list-decimal ml-4 space-y-0.5 text-[13px]">
                <li>Open <b>console.firebase.google.com</b> and choose your project.</li>
                <li>Click the gear icon → <b>Project settings</b> → <b>General</b>.</li>
                <li>Under <b>Your apps</b>, copy the whole <code>firebaseConfig</code> block.</li>
                <li>Paste it below. (Your <code>.env.local</code> contents also work.)</li>
              </ol>
            </div>
          </div>

          <textarea
            id="firebase-config-input"
            value={text}
            onChange={(e) => { setText(e.target.value); setError(null); }}
            placeholder={'const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "your-project.firebaseapp.com",\n  projectId: "your-project",\n  storageBucket: "...",\n  messagingSenderId: "...",\n  appId: "..."\n};'}
            className="w-full h-56 rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">
              <AlertCircle size={16} className="shrink-0 mt-0.5" /> {error}
            </div>
          )}
          {saved && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
              <CheckCircle size={16} /> Saved. Starting Court Diary Pro…
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            <p className="text-[11px] text-slate-500 leading-snug">
              Saved only on this computer. Also make sure <b>localhost</b> is listed under
              Firebase → Authentication → Settings → Authorized domains (it is by default).
            </p>
            <button
              onClick={handleSave}
              disabled={!text.trim()}
              className="shrink-0 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
            >
              Save & Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
