import { useState } from 'react';
import { Bot, Eye, EyeOff, CheckCircle, AlertTriangle, Loader2, ExternalLink } from 'lucide-react';
import {
  DEFAULT_GROQ_API_KEY,
  DEFAULT_GROQ_MODEL,
  SUPPORTED_MODELS,
  cleanApiKey,
  loadAISettings,
  saveAISettings,
} from '../services/aiChatService';

/** The one place to put the Groq key used by the AI assistant. */
export default function GroqKeyCard() {
  const initial = loadAISettings();
  const savedKey = cleanApiKey(initial.apiKeys.groq);
  const [key, setKey] = useState(savedKey && savedKey !== DEFAULT_GROQ_API_KEY ? savedKey : '');
  const [model, setModel] = useState(initial.provider === 'groq' && initial.model ? initial.model : DEFAULT_GROQ_MODEL);
  const [show, setShow] = useState(false);
  const [state, setState] = useState<{ kind: 'idle' | 'testing' | 'ok' | 'err'; msg?: string }>({ kind: 'idle' });
  const groqModels = SUPPORTED_MODELS.filter((m) => m.provider === 'groq');
  const builtIn = !!DEFAULT_GROQ_API_KEY;

  const save = async () => {
    const finalKey = cleanApiKey(key) || DEFAULT_GROQ_API_KEY;
    if (!finalKey) {
      setState({ kind: 'err', msg: 'Paste your Groq key first. It starts with gsk_' });
      return;
    }
    if (!finalKey.startsWith('gsk_')) {
      setState({ kind: 'err', msg: 'That does not look like a Groq key. Groq keys start with gsk_' });
      return;
    }
    setState({ kind: 'testing' });
    try {
      const res = await fetch('https://api.groq.com/openai/v1/models', { headers: { Authorization: `Bearer ${finalKey}` } });
      if (!res.ok) throw new Error(res.status === 401 ? 'Groq rejected this key. Check you copied all of it.' : `Groq replied with error ${res.status}.`);
      const current = loadAISettings();
      saveAISettings({ ...current, provider: 'groq', model, apiKeys: { ...current.apiKeys, groq: cleanApiKey(key) } });
      window.dispatchEvent(new Event('cdp-ai-settings-changed'));
      setState({ kind: 'ok', msg: 'Key works and is saved. The AI assistant is ready.' });
    } catch (err: any) {
      setState({ kind: 'err', msg: err?.message?.includes('fetch') ? 'Could not reach Groq. Check your internet connection.' : err?.message || 'Could not verify the key.' });
    }
  };

  return (
    <div className="bg-surface rounded-xl border border-slate-200 p-6 space-y-4" id="groq-key-card">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <Bot size={16} className="text-amber-500" /> AI Assistant (Groq)
        </h3>
        {builtIn && !key ? (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">Key built in</span>
        ) : null}
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-slate-700">Groq API key</span>
        <div className="flex items-center gap-2">
          <input
            type={show ? 'text' : 'password'}
            value={key}
            onChange={(e) => { setKey(e.target.value); setState({ kind: 'idle' }); }}
            placeholder={builtIn ? 'Using the key built into this app — paste a new one to replace it' : 'gsk_...'}
            className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900"
            id="groq-key-input"
            spellCheck={false}
          />
          <button type="button" onClick={() => setShow(!show)} className="p-2 rounded-lg border border-slate-300 text-slate-500 hover:text-slate-900 cursor-pointer" title={show ? 'Hide' : 'Show'}>
            {show ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-slate-700">Model</span>
        <select value={model} onChange={(e) => setModel(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900">
          {groqModels.map((m) => (
            <option key={m.id} value={m.id}>{m.name} — {m.description}</option>
          ))}
        </select>
      </label>

      {state.kind === 'ok' && (
        <p className="flex items-start gap-1.5 text-xs text-emerald-700"><CheckCircle size={14} className="mt-0.5 shrink-0" /> {state.msg}</p>
      )}
      {state.kind === 'err' && (
        <p className="flex items-start gap-1.5 text-xs text-rose-700"><AlertTriangle size={14} className="mt-0.5 shrink-0" /> {state.msg}</p>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={state.kind === 'testing'}
          className="flex-1 bg-amber-500 hover:bg-amber-400 font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          id="groq-key-save-btn"
        >
          {state.kind === 'testing' ? <><Loader2 size={14} className="animate-spin" /> Checking key…</> : 'Save & test key'}
        </button>
        <button
          type="button"
          onClick={() => document.getElementById('floating-ai-trigger-btn')?.click()}
          className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
        >
          Open chat
        </button>
      </div>

      <p className="text-[11px] leading-relaxed text-slate-500">
        Get a free key at{' '}
        <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="font-semibold text-amber-600 hover:underline inline-flex items-center gap-0.5">
          console.groq.com/keys <ExternalLink size={10} />
        </a>
        {' '}→ Create API Key → copy it here. It is saved only on this computer.
      </p>
    </div>
  );
}
