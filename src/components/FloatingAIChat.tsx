import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Bot,
  X,
  Send,
  Settings as SettingsIcon,
  Trash2,
  Copy,
  Check,
  Key,
  ExternalLink,
  ShieldCheck,
  ChevronDown,
  Paperclip,
  RotateCw,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Gavel,
  BookOpen,
  MessageSquare,
  FileText,
  Zap,
  Info
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Case } from '../types';
import {
  AIProvider,
  SUPPORTED_MODELS,
  ChatMessage,
  AISettings,
  loadAISettings,
  saveAISettings,
  loadChatHistory,
  saveChatHistory,
  buildCaseContextSummary,
  sendAIChatRequest,
  cleanApiKey,
  cleanAIResponse,
  detectProviderFromKey,
  DEFAULT_GROQ_API_KEY,
  DEFAULT_GEMINI_API_KEY
} from '../services/aiChatService';

interface FloatingAIChatProps {
  cases: Case[];
  selectedCase?: Case | null;
  userDisplayName?: string;
}

export default function FloatingAIChat({ cases, selectedCase, userDisplayName }: FloatingAIChatProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [settings, setSettings] = useState<AISettings>(loadAISettings);
  const [messages, setMessages] = useState<ChatMessage[]>(loadChatHistory);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  
  // Specific case attachment for immediate context
  const [attachedCaseId, setAttachedCaseId] = useState<string>(selectedCase?.id || '');
  
  const getDefaultKeyForProvider = (prov: AIProvider) => {
    if (prov === 'groq') return DEFAULT_GROQ_API_KEY;
    if (prov === 'gemini') return DEFAULT_GEMINI_API_KEY;
    return '';
  };

  // Settings form temporary states
  const [tempApiKey, setTempApiKey] = useState<string>(() => settings.apiKeys[settings.provider] || getDefaultKeyForProvider(settings.provider));
  const [showKeyText, setShowKeyText] = useState<boolean>(false);
  const [isTestingKey, setIsTestingKey] = useState<boolean>(false);
  const [testKeyStatus, setTestKeyStatus] = useState<{ success?: boolean; message?: string; latency?: number } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync settings and chat history to storage
  useEffect(() => {
    saveAISettings(settings);
  }, [settings]);

  // Pick up a key saved from the Settings page without reopening the app
  useEffect(() => {
    const reload = () => {
      const fresh = loadAISettings();
      setSettings(fresh);
      setTempApiKey(fresh.apiKeys[fresh.provider] || getDefaultKeyForProvider(fresh.provider));
    };
    window.addEventListener('cdp-ai-settings-changed', reload);
    return () => window.removeEventListener('cdp-ai-settings-changed', reload);
  }, []);

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  // Update temp key field when provider changes
  useEffect(() => {
    const keyForProvider = settings.apiKeys[settings.provider] || getDefaultKeyForProvider(settings.provider);
    setTempApiKey(keyForProvider);
    setTestKeyStatus(null);
  }, [settings.provider]);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isLoading]);

  // If a case was passed in props, update attachment
  useEffect(() => {
    if (selectedCase?.id) {
      setAttachedCaseId(selectedCase.id);
    }
  }, [selectedCase]);

  // Auto-save key on change & auto-detect provider
  const handleKeyChange = (newKey: string) => {
    setTempApiKey(newKey);
    const cleaned = cleanApiKey(newKey);
    
    // Auto-detect provider if user pasted a recognizable key
    const detected = detectProviderFromKey(cleaned);
    const targetProvider = detected || settings.provider;
    
    setSettings(prev => {
      const updatedKeys = { ...prev.apiKeys, [targetProvider]: cleaned };
      const defaultModelForProvider = SUPPORTED_MODELS.find(m => m.provider === targetProvider)?.id || prev.model;
      return {
        ...prev,
        provider: targetProvider,
        model: detected ? defaultModelForProvider : prev.model,
        apiKeys: updatedKeys
      };
    });
  };

  // Test current provider & key connection
  const handleTestConnection = async () => {
    const keyToTest = cleanApiKey(tempApiKey) || cleanApiKey(settings.apiKeys[settings.provider]) || getDefaultKeyForProvider(settings.provider);
    if (!keyToTest && settings.provider !== 'custom') {
      setTestKeyStatus({ success: false, message: `Please enter an API key for ${settings.provider.toUpperCase()} first.` });
      return;
    }

    setIsTestingKey(true);
    setTestKeyStatus(null);
    const startTime = Date.now();

    try {
      const testSettings: AISettings = {
        ...settings,
        apiKeys: { ...settings.apiKeys, [settings.provider]: keyToTest }
      };

      const reply = await sendAIChatRequest(
        [{ id: 'test', role: 'user', content: 'Say "Connected successfully!" in 3 words.', timestamp: '' }],
        testSettings,
        'Connection Test'
      );

      const elapsed = Date.now() - startTime;
      setSettings(testSettings);
      setTestKeyStatus({
        success: true,
        latency: elapsed,
        message: `Verified! Response (${elapsed}ms): "${reply.trim().slice(0, 60)}"`
      });
      setErrorMessage(null);
    } catch (err: any) {
      setTestKeyStatus({
        success: false,
        message: err?.message || 'Connection test failed. Please verify your API key.'
      });
    } finally {
      setIsTestingKey(false);
    }
  };

  // Copy message content
  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  // Clear chat
  const handleClearChat = () => {
    if (window.confirm('Are you sure you want to clear this conversation?')) {
      setMessages([]);
      localStorage.removeItem('court_diary_ai_chat_history');
    }
  };

  // Send a chat message
  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = (customPrompt || inputPrompt).trim();
    if (!textToSend || isLoading) return;

    const currentKey = cleanApiKey(settings.apiKeys[settings.provider]) || cleanApiKey(tempApiKey) || getDefaultKeyForProvider(settings.provider);
    if (!currentKey && settings.provider !== 'custom') {
      setErrorMessage(`Please enter your ${settings.provider.toUpperCase()} API key in settings (⚙️).`);
      setShowSettings(true);
      return;
    }

    // Ensure settings has the latest key
    const activeSettings: AISettings = {
      ...settings,
      apiKeys: { ...settings.apiKeys, [settings.provider]: currentKey }
    };
    if (currentKey !== settings.apiKeys[settings.provider]) {
      setSettings(activeSettings);
    }

    setErrorMessage(null);

    // Determine targeted case context
    const targetedCase = attachedCaseId ? cases.find(c => c.id === attachedCaseId) || null : null;
    const contextSummary = buildCaseContextSummary(cases, targetedCase);

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      caseIdRef: targetedCase?.id,
      caseTitleRef: targetedCase ? `${targetedCase.caseNumber} - ${targetedCase.title}` : undefined
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputPrompt('');
    setIsLoading(true);

    try {
      const aiReplyText = await sendAIChatRequest(updatedMessages, activeSettings, contextSummary);
      const cleanedReply = cleanAIResponse(aiReplyText);

      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: cleanedReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages([...updatedMessages, aiMessage]);
    } catch (err: any) {
      console.error('Chat error:', err);
      setErrorMessage(err?.message || 'Failed to get a response from AI.');
    } finally {
      setIsLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickPrompts = [
    {
      title: 'Draft Adjournment Application',
      icon: <Gavel size={14} className="text-amber-600" />,
      prompt: 'Draft a formal application for adjournment before the court on behalf of the petitioner/plaintiff citing genuine personal inconvenience of arguing counsel with prayer for the next available date.'
    },
    {
      title: 'Section 138 NI Act Notice',
      icon: <FileText size={14} className="text-blue-600" />,
      prompt: 'Draft a statutory legal demand notice under Section 138 of the Negotiable Instruments Act for cheque dishonour with 15-day compliance window.'
    },
    {
      title: 'WhatsApp Client Update',
      icon: <MessageSquare size={14} className="text-emerald-600" />,
      prompt: 'Draft a concise WhatsApp update message for a client summarizing today\'s court proceeding, next date of hearing, and pending document requirements in professional English/Hindi.'
    },
    {
      title: 'Analyze Active Cases',
      icon: <BookOpen size={14} className="text-purple-600" />,
      prompt: 'Based on my court diary and active case list in the context, give me an analytical breakdown of upcoming urgent hearing dates and recommended action items.'
    }
  ];

  const currentModelOption = SUPPORTED_MODELS.find(m => m.id === settings.model);
  const activeKey = cleanApiKey(settings.apiKeys[settings.provider]) || cleanApiKey(tempApiKey) || (settings.provider === 'groq' ? DEFAULT_GROQ_API_KEY : '');
  const hasKeyConfigured = Boolean(activeKey) || settings.provider === 'custom';

  return (
    <>
      {/* Floating AI Action Trigger Button */}
      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2" id="floating-ai-button-container">
        {!isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, x: 10 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface/95 text-slate-800 text-xs font-semibold shadow-lg backdrop-blur-md border border-slate-200 pointer-events-none"
          >
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <Sparkles size={14} className="text-amber-500" />
            <span>AI Legal Co-Pilot</span>
          </motion.div>
        )}

        <motion.button
          id="floating-ai-trigger-btn"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            setIsOpen(!isOpen);
            setErrorMessage(null);
          }}
          className={`relative p-3.5 sm:p-4 rounded-full shadow-xl transition-all duration-300 flex items-center justify-center cursor-pointer border ${
            isOpen
              ? 'bg-surface text-slate-700 border-slate-300 hover:bg-slate-50'
              : 'bg-amber-500 text-slate-950 border-amber-300 ring-4 ring-amber-500/20 hover:shadow-amber-500/30'
          }`}
          title="Open AI Legal Assistant (Powered by Groq Llama 3.3 70B & Gemini)"
          aria-label="Open AI Legal Assistant"
        >
          {isOpen ? (
            <X size={22} className="stroke-[2.5] text-slate-700" />
          ) : (
            <>
              <Bot size={24} className="stroke-[2.2]" />
              <span className="absolute -top-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500 border-2 border-white items-center justify-center text-[8px] font-black text-slate-950">
                  AI
                </span>
              </span>
            </>
          )}
        </motion.button>
      </div>

      {/* Floating Chat Modal / Light Tone Aesthetic Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="floating-ai-chat-window"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed bottom-20 right-3 sm:right-6 z-50 w-[calc(100vw-24px)] sm:w-[480px] h-[660px] max-h-[85vh] bg-surface text-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden backdrop-blur-xl"
          >
            {/* Header (Light Executive Style) */}
            <div className="px-4 py-3.5 bg-amber-50/80 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-slate-950 font-bold shadow-xs">
                  <Bot size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm text-slate-900 font-sans tracking-tight">Court Diary Legal AI</h3>
                    <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold border border-amber-300/80">
                      {settings.provider.toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate max-w-[220px] flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${hasKeyConfigured ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`} />
                    <span>{hasKeyConfigured ? (currentModelOption?.name || settings.model) : 'API Key Setup Needed'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    showSettings ? 'bg-amber-500 text-slate-950 font-bold shadow-xs' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                  title="Configure AI Provider & API Key"
                >
                  <SettingsIcon size={17} />
                </button>
                {messages.length > 0 && !showSettings && (
                  <button
                    onClick={handleClearChat}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="Clear Conversation"
                  >
                    <Trash2 size={17} />
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  title="Minimize AI Chat"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Error Notification Banner */}
            {errorMessage && (
              <div className="px-4 py-2.5 bg-rose-50 border-b border-rose-200 text-rose-900 text-xs flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5">
                  <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                  <span className="leading-tight font-medium">{errorMessage}</span>
                </div>
                <button
                  onClick={() => setErrorMessage(null)}
                  className="text-rose-500 hover:text-rose-800 shrink-0 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Settings Overlay Drawer (Light Theme) */}
            {showSettings ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70 text-slate-800 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-1.5 text-amber-700 font-bold text-sm">
                    <Key size={16} />
                    <span>AI Provider & Key Setup</span>
                  </div>
                  <button
                    onClick={() => setShowSettings(false)}
                    className="px-3 py-1 rounded-lg bg-surface hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
                  >
                    Back to Chat
                  </button>
                </div>

                {/* Provider Selection */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    Choose AI Engine
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'groq', label: 'Groq (Llama)', desc: 'Pre-configured • Fast', badge: 'Active Key' },
                      { id: 'gemini', label: 'Google Gemini', desc: 'Google AI Studio', badge: 'Multimodal' },
                      { id: 'openrouter', label: 'OpenRouter', desc: '100+ Models', badge: 'Universal' },
                      { id: 'openai', label: 'OpenAI', desc: 'GPT-4o', badge: 'Popular' },
                      { id: 'claude', label: 'Claude', desc: 'Anthropic', badge: 'Drafting' },
                      { id: 'deepseek', label: 'DeepSeek', desc: 'V3 / R1', badge: 'Logic' },
                    ].map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          const prov = p.id as AIProvider;
                          const defaultModel = SUPPORTED_MODELS.find(m => m.provider === prov)?.id || '';
                          setSettings(prev => ({
                            ...prev,
                            provider: prov,
                            model: defaultModel || prev.model
                          }));
                          const initialKey = settings.apiKeys[prov] || (prov === 'groq' ? DEFAULT_GROQ_API_KEY : '');
                          setTempApiKey(initialKey);
                          setTestKeyStatus(null);
                        }}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          settings.provider === p.id
                            ? 'bg-amber-50 border-amber-500 text-amber-950 font-bold shadow-xs ring-1 ring-amber-400/30'
                            : 'bg-surface border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[11px] block">{p.label}</span>
                        </div>
                        <span className="text-[9px] text-slate-500 block truncate">{p.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Model Selection */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                    Select Model
                  </label>
                  <select
                    value={settings.model}
                    onChange={(e) => setSettings(prev => ({ ...prev, model: e.target.value }))}
                    className="w-full px-3 py-2.5 bg-surface border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-amber-500 font-sans text-xs shadow-2xs"
                  >
                    {SUPPORTED_MODELS.filter(m => m.provider === settings.provider).map(m => (
                      <option key={m.id} value={m.id}>
                        {m.name} {m.isRecommended ? '⭐ (Best)' : ''}
                      </option>
                    ))}
                  </select>
                  {currentModelOption && (
                    <span className="text-[10px] text-slate-500 block">
                      {currentModelOption.description}
                    </span>
                  )}
                </div>

                {/* API Key Input */}
                <div className="space-y-2 pt-1 bg-surface p-3.5 rounded-xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Key size={13} className="text-amber-600" />
                      <span>{settings.provider.toUpperCase()} API Key</span>
                    </label>
                    
                    {/* Direct link to get key */}
                    {settings.provider === 'groq' && (
                      <a
                        href="https://console.groq.com/keys"
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 text-[10px] font-semibold"
                      >
                        <span>Get Groq Free Key</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                    {settings.provider === 'gemini' && (
                      <a
                        href="https://aistudio.google.com/app/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 text-[10px] font-semibold"
                      >
                        <span>Get Google AI Studio Key</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                    {settings.provider === 'openrouter' && (
                      <a
                        href="https://openrouter.ai/keys"
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 text-[10px] font-semibold"
                      >
                        <span>OpenRouter Keys</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                    {settings.provider === 'openai' && (
                      <a
                        href="https://platform.openai.com/api-keys"
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 text-[10px] font-semibold"
                      >
                        <span>OpenAI API Keys</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>

                  {settings.provider === 'gemini' && (
                    <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-[10.5px] flex items-start gap-1.5 leading-snug">
                      <Info size={13} className="text-blue-600 shrink-0 mt-0.5" />
                      <span>
                        Google AI Studio API keys begin with <code className="font-mono font-bold bg-surface px-1 rounded text-blue-950">AIzaSy...</code>. Generate your key for free at Google AI Studio.
                      </span>
                    </div>
                  )}

                  <div className="relative">
                    <input
                      type={showKeyText ? 'text' : 'password'}
                      value={tempApiKey}
                      onChange={(e) => handleKeyChange(e.target.value)}
                      placeholder={settings.provider === 'gemini' ? 'AIzaSy...' : `Enter ${settings.provider} API key...`}
                      className="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono text-xs focus:outline-none focus:border-amber-500 focus:bg-surface placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKeyText(!showKeyText)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showKeyText ? "Hide key" : "Show key"}
                    >
                      {showKeyText ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleTestConnection}
                      disabled={isTestingKey}
                      className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <RotateCw size={14} className={isTestingKey ? 'animate-spin' : ''} />
                      <span>{isTestingKey ? 'Verifying Key Connection...' : 'Test Connection & Verify'}</span>
                    </button>
                  </div>

                  {testKeyStatus && (
                    <div
                      className={`p-3 rounded-xl text-xs leading-relaxed border flex items-start gap-2 ${
                        testKeyStatus.success
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-900'
                      }`}
                    >
                      {testKeyStatus.success ? (
                        <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <span className="font-semibold block">
                          {testKeyStatus.success ? 'Connection Verified Successfully!' : 'Connection Failed'}
                        </span>
                        <span className="text-[11px] opacity-90">{testKeyStatus.message}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Case Context Injection Toggle */}
                <div className="p-3.5 bg-surface rounded-xl border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 block text-xs">Attach Active Diary & Cases Context</span>
                      <span className="text-[10px] text-slate-500 block">
                        Allows AI to know your active court cases, hearing dates & client names for tailored drafting.
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.includeCaseContext}
                        onChange={(e) => setSettings(prev => ({ ...prev, includeCaseContext: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-surface after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-amber-500"></div>
                    </label>
                  </div>
                </div>

                <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-200 leading-normal flex items-start gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>Your API keys are stored securely inside your browser's private localStorage and are never sent to external third parties.</span>
                </div>
              </div>
            ) : (
              /* Chat Conversation Messages Area (Light Clean Background) */
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/60 text-slate-800 text-xs">
                {/* When chat is empty, show welcome & quick prompts */}
                {messages.length === 0 && (
                  <div className="space-y-4 py-2">
                    <div className="p-5 rounded-2xl bg-surface border border-slate-200/80 text-center space-y-2.5 shadow-sm">
                      <div className="w-11 h-11 rounded-2xl bg-amber-100 border border-amber-300/80 text-amber-700 flex items-center justify-center mx-auto shadow-2xs">
                        <Sparkles size={22} />
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 font-sans">
                        Advocate Co-Pilot & Legal AI
                      </h4>
                      <p className="text-[11.5px] text-slate-600 leading-relaxed max-w-xs mx-auto">
                        Ask legal queries on Indian Law (BNS, BNSS, BSA, CPC, CrPC), draft court petitions, prepare client WhatsApp notices, or analyze upcoming hearings.
                      </p>
                      {!hasKeyConfigured && (
                        <button
                          type="button"
                          onClick={() => setShowSettings(true)}
                          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm transition-all cursor-pointer"
                        >
                          <Key size={14} />
                          <span>Configure {settings.provider.toUpperCase()} API Key</span>
                        </button>
                      )}
                    </div>

                    {/* Quick Suggestion Chips */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block px-1">
                        Quick Legal Action Drafts
                      </span>
                      <div className="grid grid-cols-1 gap-2">
                        {quickPrompts.map((qp, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleSendMessage(qp.prompt)}
                            className="p-3 rounded-xl bg-surface hover:bg-amber-50/50 border border-slate-200 hover:border-amber-400 text-left transition-all flex items-center justify-between group cursor-pointer shadow-2xs hover:shadow-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="p-1.5 rounded-lg bg-slate-50 border border-slate-200 shrink-0">
                                {qp.icon}
                              </span>
                              <span className="font-semibold text-slate-800 text-xs group-hover:text-amber-900 transition-colors">
                                {qp.title}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400 group-hover:text-amber-700 font-bold">Draft ➔</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Message stream */}
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
                    >
                      {/* Attached case label if user attached one */}
                      {msg.caseTitleRef && (
                        <span className="text-[9.5px] px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-mono">
                          📎 Focus: {msg.caseTitleRef}
                        </span>
                      )}

                      <div
                        className={`group relative max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm ${
                          isUser
                            ? 'bg-amber-500 text-slate-950 rounded-br-xs font-medium'
                            : 'bg-surface text-slate-800 border border-slate-200 rounded-bl-xs'
                        }`}
                      >
                        {isUser ? (
                          <div className="whitespace-pre-wrap">{msg.content}</div>
                        ) : (
                          <div className="prose prose-slate prose-xs max-w-none space-y-2 leading-relaxed text-slate-800">
                            <ReactMarkdown
                              components={{
                                p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                                ul: ({ children }) => <ul className="list-disc pl-4 space-y-1 my-2">{children}</ul>,
                                ol: ({ children }) => <ol className="list-decimal pl-4 space-y-1 my-2">{children}</ol>,
                                li: ({ children }) => <li className="my-0.5">{children}</li>,
                                strong: ({ children }) => <strong className="font-bold text-slate-900">{children}</strong>,
                                code: ({ children }) => <code className="px-1.5 py-0.5 rounded bg-slate-100 text-amber-900 font-mono text-[11px] border border-slate-200">{children}</code>,
                                pre: ({ children }) => <pre className="p-3 rounded-xl bg-ink-900 border border-ink-800 text-slate-100 overflow-x-auto text-[11px] my-2">{children}</pre>
                              }}
                            >
                              {cleanAIResponse(msg.content)}
                            </ReactMarkdown>
                          </div>
                        )}

                        {/* Copy / Actions overlay on Assistant message */}
                        {!isUser && (
                          <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                            <span className="text-[9px] font-mono text-slate-400">{msg.timestamp}</span>
                            <button
                              onClick={() => handleCopyMessage(msg.id, cleanAIResponse(msg.content))}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 hover:bg-amber-50 text-slate-600 hover:text-amber-900 border border-slate-200 transition-colors cursor-pointer"
                              title="Copy response to clipboard"
                            >
                              {copiedMsgId === msg.id ? (
                                <>
                                  <Check size={12} className="text-emerald-600" />
                                  <span className="text-emerald-700 font-semibold">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={12} />
                                  <span>Copy Text</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Loading indicator */}
                {isLoading && (
                  <div className="flex items-start gap-2.5 text-slate-600">
                    <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0">
                      <Gavel size={16} className="animate-bounce" />
                    </div>
                    <div className="p-3.5 rounded-2xl rounded-bl-xs bg-surface border border-slate-200 text-xs flex items-center gap-2.5 shadow-2xs">
                      <div className="flex gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse delay-100"></span>
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse delay-200"></span>
                      </div>
                      <span className="text-xs text-slate-700 font-medium">
                        {settings.provider.toUpperCase()} ({settings.model}) analyzing legal jurisprudence...
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Case Attachment & Focus Bar */}
            {!showSettings && cases.length > 0 && (
              <div className="px-3.5 py-2 bg-slate-100/90 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-slate-600 truncate flex-1">
                  <Paperclip size={13} className="text-amber-600 shrink-0" />
                  <span className="text-[10.5px] text-slate-500 shrink-0">Case Context:</span>
                  <select
                    value={attachedCaseId}
                    onChange={(e) => setAttachedCaseId(e.target.value)}
                    className="bg-surface border border-slate-200 rounded-lg px-2 py-1 text-slate-800 text-[10.5px] font-sans truncate focus:outline-none focus:border-amber-500 w-full max-w-[240px] shadow-2xs"
                  >
                    <option value="">All Active Cases in Diary</option>
                    {cases.map(c => (
                      <option key={c.id} value={c.id}>
                        [{c.caseNumber}] {c.title.slice(0, 32)}
                      </option>
                    ))}
                  </select>
                </div>

                {attachedCaseId && (
                  <button
                    type="button"
                    onClick={() => setAttachedCaseId('')}
                    className="text-[10px] text-slate-500 hover:text-rose-600 px-1 cursor-pointer font-medium"
                    title="Remove case focus"
                  >
                    Clear Focus
                  </button>
                )}
              </div>
            )}

            {/* Input & Send Area (Light Theme) */}
            {!showSettings && (
              <div className="p-3.5 bg-surface border-t border-slate-200 shrink-0">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-end gap-2"
                >
                  <textarea
                    ref={textareaRef}
                    rows={2}
                    value={inputPrompt}
                    onChange={(e) => setInputPrompt(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      hasKeyConfigured
                        ? 'Ask legal queries, draft petitions, or type Shift+Enter for newline...'
                        : 'Configure your API key in Settings (⚙️) to chat...'
                    }
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500 focus:bg-surface resize-none font-sans leading-relaxed transition-colors"
                  />

                  <button
                    type="submit"
                    disabled={!inputPrompt.trim() || isLoading}
                    className="p-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:hover:bg-amber-500 text-slate-950 font-bold transition-all shadow-sm cursor-pointer flex items-center justify-center shrink-0"
                    title="Send message (Enter)"
                  >
                    <Send size={16} />
                  </button>
                </form>
                <div className="flex items-center justify-between mt-2 text-[10px] text-slate-400">
                  <span>Enter to send • Shift+Enter for new line</span>
                  <span className="font-mono text-amber-700 font-semibold">Active: {settings.provider.toUpperCase()}</span>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
