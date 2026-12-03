import { GoogleGenAI } from '@google/genai';
import { Case } from '../types';

export type AIProvider = 'gemini' | 'openai' | 'claude' | 'groq' | 'deepseek' | 'openrouter' | 'custom';

export interface AIModelOption {
  id: string;
  name: string;
  provider: AIProvider;
  description: string;
  isRecommended?: boolean;
}

// Groq key: put it in .env.local as VITE_GROQ_API_KEY=gsk_... (baked in at build time),
// or paste it in the app under Settings & AI -> Groq API key (saved on this computer).
export const DEFAULT_GROQ_API_KEY: string = ((import.meta as any).env?.VITE_GROQ_API_KEY || '').trim();
export const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
export const DEFAULT_GEMINI_API_KEY = '';

export const SUPPORTED_MODELS: AIModelOption[] = [
  // Groq (Ultra fast & direct browser CORS compatible)
  { id: 'openai/gpt-oss-120b', name: 'GPT-OSS 120B (Groq)', provider: 'groq', description: 'Recommended • best for drafting and legal questions', isRecommended: true },
  { id: 'openai/gpt-oss-20b', name: 'GPT-OSS 20B (Groq)', provider: 'groq', description: 'Faster; good for short replies and client messages' },
  { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B (Groq)', provider: 'groq', description: 'Only if your Groq account has access' },
  { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B (Groq)', provider: 'groq', description: 'Only if your Groq account has access' },

  // Gemini (Google AI Studio)
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'gemini', description: 'Fast, reliable & intelligent for Indian legal drafting', isRecommended: true },
  { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', provider: 'gemini', description: 'High speed Google multimodal engine' },
  { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', provider: 'gemini', description: 'High stability standard Google model' },
  { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'gemini', description: 'Deep analytical intelligence for complex petitions' },

  // OpenRouter (Universal single key for 100+ models)
  { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash (via OpenRouter)', provider: 'openrouter', description: 'Works with any OpenRouter key', isRecommended: true },
  { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B (via OpenRouter)', provider: 'openrouter', description: 'OpenRouter Llama flagship model' },
  { id: 'deepseek/deepseek-chat', name: 'DeepSeek V3 (via OpenRouter)', provider: 'openrouter', description: 'DeepSeek chat via OpenRouter' },

  // OpenAI
  { id: 'gpt-4o', name: 'GPT-4o (Omni)', provider: 'openai', description: 'Flagship multimodal high-intelligence OpenAI model', isRecommended: true },
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'openai', description: 'Fast and affordable everyday OpenAI assistant' },
  { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', provider: 'openai', description: 'Classic lightweight OpenAI model' },
  
  // Anthropic Claude
  { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', provider: 'claude', description: 'Premier legal drafting & analytical nuance', isRecommended: true },
  { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', provider: 'claude', description: 'Ultra-responsive Claude assistant' },
  
  // DeepSeek
  { id: 'deepseek-chat', name: 'DeepSeek V3 (Chat)', provider: 'deepseek', description: 'High capability open-weights reasoning model' },
  { id: 'deepseek-reasoner', name: 'DeepSeek R1 (Reasoner)', provider: 'deepseek', description: 'Chain-of-thought mathematical and legal logic' },

  // Custom
  { id: 'custom-model', name: 'Custom OpenAI-compatible Model', provider: 'custom', description: 'Local Ollama / LM Studio / Private LLM endpoint' }
];

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  caseIdRef?: string;
  caseTitleRef?: string;
}

export interface AISettings {
  provider: AIProvider;
  model: string;
  apiKeys: Partial<Record<AIProvider, string>>;
  customEndpoint?: string;
  customModelName?: string;
  includeCaseContext: boolean;
  systemPromptPreset: string;
}

export const DEFAULT_SYSTEM_PROMPT = `You are "Court Diary Legal AI", a specialized litigation assistant and advocate co-pilot integrated directly into the Court Diary Pro application.
Your core expertise includes:
1. Indian Legal System & Jurisprudence (Constitution of India, Code of Civil Procedure - CPC, Code of Criminal Procedure - CrPC, Bharatiya Nyaya Sanhita - BNS, Bharatiya Nagarik Suraksha Sanhita - BNSS, Bharatiya Sakshya Adhiniyam - BSA, Specific Relief Act, Limitation Act, NI Act Section 138, Family Law, Commercial Courts Act, Consumer Protection Act, Arbitration & Conciliation Act, IBC, RERA, and Motor Vehicles Act).
2. Court Procedural Workflows: Adjournment applications, exemption petitions, drafting legal notices, vakalatnama verification, cause list preparation, interim relief applications, cross-examination question strategies, and case law precedents (Supreme Court and High Courts of India).
3. Client Communication: Concise WhatsApp and SMS court hearing updates, formal legal letters, fee invoice reminders, and case status explanations in clear, professional English or Hindi terms.

CRITICAL OUTPUT GUIDELINES:
- Output ONLY the direct, final response for the advocate in clean Markdown.
- STRICTLY DO NOT output any internal thinking process, reasoning monologue, scratchpad text, or <think>...</think> tags. Always begin immediately with the final answer.
- Provide clear, structured, well-formatted answers with markdown (bullet points, bold key legal sections, clear step-by-step drafting).
- Whenever drafting legal documents or notices, include standard legal headers, prayer clauses, and signature verification blanks.
- If case data is provided in the prompt context, reference the specific court, case number, hearing stage, and dates accurately.
- Always include standard legal disclaimer when providing advice: "Note: For formal court submissions, please verify latest High Court/Supreme Court rules and citations."`;

/**
 * Strips out all internal thinking processes, reasoning monologue,
 * <think>...</think> tags, scratchpad thoughts, and reasoning headers
 * so that ONLY the final result is presented to the user.
 */
export function cleanAIResponse(raw: string): string {
  if (!raw) return '';
  let cleaned = raw;

  // 1. Remove standard <think>...</think> tags (multiline and unclosed)
  cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '');
  cleaned = cleaned.replace(/^<think>[\s\S]*?(?=(?:\n\n[#A-Z0-9*]|\n\n\*\*|\n\n###|$))/i, '');

  // 2. Remove <thought>...</thought>, <reasoning>...</reasoning>, <scratchpad>...</scratchpad>
  cleaned = cleaned.replace(/<thought>[\s\S]*?<\/thought>/gi, '');
  cleaned = cleaned.replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '');
  cleaned = cleaned.replace(/<scratchpad>[\s\S]*?<\/scratchpad>/gi, '');

  // 3. Remove Markdown Thinking headers like "**Thinking Process:**", "### Thinking Process", "*Thought:*", etc.
  cleaned = cleaned.replace(/^(?:\*{0,2}|#{1,6}\s*)(?:Thinking Process|Thinking|Thought Process|Internal Thoughts|Reasoning Process|Reasoning)(?:\*{0,2}|:)?\s*[\s\S]*?(?=(?:\n\n(?:\*{0,2}[A-Z0-9#]|#{1,6}\s+[A-Z0-9])|\n\n---|\n\n[A-Z]|$))/gim, '');

  // 4. Remove leading horizontal rules or blank lines left over after stripping
  cleaned = cleaned.replace(/^(\s*---\s*)+/g, '').trim();

  // If over-aggressive cleaning emptied the string, fall back to removing only simple think tags
  if (!cleaned && raw.trim()) {
    cleaned = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  }

  return cleaned || raw.trim();
}

export const STORAGE_KEY_AI_SETTINGS = 'court_diary_ai_config';
export const STORAGE_KEY_AI_MESSAGES = 'court_diary_ai_chat_history';

// Auto-detect provider based on key prefix
export function detectProviderFromKey(key: string): AIProvider | null {
  const cleanKey = key.trim().replace(/^["']|["']$/g, '');
  if (!cleanKey) return null;
  if (cleanKey.startsWith('AIzaSy') || cleanKey.startsWith('AIza')) return 'gemini';
  if (cleanKey.startsWith('gsk_')) return 'groq';
  if (cleanKey.startsWith('sk-or-')) return 'openrouter';
  if (cleanKey.startsWith('sk-ant-')) return 'claude';
  if (cleanKey.startsWith('sk-proj-') || (cleanKey.startsWith('sk-') && cleanKey.length > 30)) return 'openai';
  return null;
}

export function cleanApiKey(key?: string): string {
  if (!key) return '';
  return key.trim().replace(/^["']|["']$/g, '').replace(/\r?\n|\r/g, '');
}

export function loadAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_AI_SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      const apiKeys = parsed.apiKeys || {};
      if (!apiKeys.groq) {
        apiKeys.groq = DEFAULT_GROQ_API_KEY;
      }
      if (apiKeys.gemini && apiKeys.gemini.startsWith('AQ.')) {
        apiKeys.gemini = '';
      }
      
      let activeProvider: AIProvider = parsed.provider || 'groq';
      // If provider was set to gemini without an AIza key, safely default to active Groq
      if (activeProvider === 'gemini' && (!apiKeys.gemini || !apiKeys.gemini.startsWith('AIza'))) {
        activeProvider = 'groq';
      }

      // If user had a decommissioned or unavailable model, migrate to the default Groq model
      let activeModel = parsed.model;
      const decommissionedOrRestricted = [
        'llama3-8b-8192',
        'llama3-70b-8192',
        'deepseek-r1-distill-llama-70b',
        'mixtral-8x7b-32768',
        'gemma2-9b-it',
        'llama-3.1-8b-instant',      // old default
        'llama-3.3-70b-versatile'    // previous default
      ];
      if (!activeModel || (activeProvider === 'groq' && decommissionedOrRestricted.includes(activeModel))) {
        activeModel = DEFAULT_GROQ_MODEL;
      }
      return {
        provider: activeProvider,
        model: activeModel,
        apiKeys: apiKeys,
        customEndpoint: parsed.customEndpoint || '',
        customModelName: parsed.customModelName || '',
        includeCaseContext: parsed.includeCaseContext ?? true,
        systemPromptPreset: parsed.systemPromptPreset || DEFAULT_SYSTEM_PROMPT
      };
    }
  } catch (err) {
    console.error('Failed to load AI settings from localStorage:', err);
  }

  return {
    provider: 'groq',
    model: DEFAULT_GROQ_MODEL,
    apiKeys: {
      groq: DEFAULT_GROQ_API_KEY,
      gemini: ''
    },
    customEndpoint: '',
    customModelName: '',
    includeCaseContext: true,
    systemPromptPreset: DEFAULT_SYSTEM_PROMPT
  };
}

export function saveAISettings(settings: AISettings): void {
  try {
    localStorage.setItem(STORAGE_KEY_AI_SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save AI settings to localStorage:', err);
  }
}

export function loadChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_AI_MESSAGES);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to load chat history:', err);
  }
  return [];
}

export function saveChatHistory(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_AI_MESSAGES, JSON.stringify(messages.slice(-60)));
  } catch (err) {
    console.error('Failed to save chat history:', err);
  }
}

// Build concise legal context string from active cases
export function buildCaseContextSummary(cases: Case[], selectedCase?: Case | null): string {
  if (selectedCase) {
    return `[SELECTED CASE IN FOCUS]
Title: ${selectedCase.title}
Case Number: ${selectedCase.caseNumber} (Year: ${selectedCase.year})
Court: ${selectedCase.courtName} (${selectedCase.courtType})
Category: ${selectedCase.category}
Stage: ${selectedCase.stage || 'N/A'}
Next Hearing Date: ${selectedCase.nextDate || 'Not scheduled'}
Previous Hearing Date: ${selectedCase.previousDate || 'N/A'}
Status: ${selectedCase.status}
Judge / Bench: ${selectedCase.judgeName || 'N/A'}
CNR Number: ${selectedCase.cnrNumber || 'N/A'}
Clients: ${selectedCase.clients?.map(c => `${c.name} (${c.mobile || c.email || 'No contact'})`).join(', ') || 'None'}
Advocate Notes / Remarks: ${selectedCase.advocateNotes || selectedCase.remarks || 'None'}
`;
  }

  if (!cases || cases.length === 0) {
    return 'No active cases currently in diary.';
  }

  const activeCases = cases.filter(c => c.status === 'Active').slice(0, 15);
  const summaryList = activeCases.map((c, i) => {
    return `${i + 1}. [${c.caseNumber}] "${c.title}" in ${c.courtName} | Stage: ${c.stage || 'Hearing'} | Next Date: ${c.nextDate || 'TBD'} | Client: ${c.clients?.[0]?.name || 'N/A'}`;
  }).join('\n');

  return `[ADVOCATE DIARY ACTIVE PORTFOLIO SUMMARY (Total: ${cases.length} cases)]:
${summaryList}`;
}

export async function sendAIChatRequest(
  messages: ChatMessage[],
  settings: AISettings,
  caseContext?: string
): Promise<string> {
  const currentKey = cleanApiKey(settings.apiKeys[settings.provider]) || (settings.provider === 'groq' ? DEFAULT_GROQ_API_KEY : '');

  if (!currentKey && settings.provider !== 'custom') {
    // If provider is missing key but Groq default is available, switch on the fly
    if (settings.provider === 'gemini' && DEFAULT_GROQ_API_KEY) {
      console.log('[AI Auto-Failover] No Gemini key provided, using default high-speed Groq engine.');
      const reply = await callGroqAPI(
        messages,
        'llama-3.1-8b-instant',
        DEFAULT_GROQ_API_KEY,
        `${settings.systemPromptPreset || DEFAULT_SYSTEM_PROMPT}${settings.includeCaseContext && caseContext ? `\n--- CURRENT COURT DIARY CONTEXT ---\n${caseContext}\n-----------------------------------\n` : ''}`
      );
      return cleanAIResponse(reply);
    }
    throw new Error(
      `API key missing for ${settings.provider.toUpperCase()}. Please paste your API key in AI Settings (⚙️) to continue.`
    );
  }

  const fullSystemPrompt = `${settings.systemPromptPreset || DEFAULT_SYSTEM_PROMPT}

${settings.includeCaseContext && caseContext ? `\n--- CURRENT COURT DIARY CONTEXT ---\n${caseContext}\n-----------------------------------\n` : ''}`;

  const isRecoverableError = (err: any): boolean => {
    const msg = (err?.message || '').toLowerCase();
    return (
      msg.includes('429') ||
      msg.includes('rate_limit') ||
      msg.includes('rate limit') ||
      msg.includes('quota') ||
      msg.includes('resource_exhausted') ||
      msg.includes('too many requests') ||
      msg.includes('limit reached') ||
      msg.includes('capacity') ||
      msg.includes('503') ||
      msg.includes('500') ||
      msg.includes('failed to fetch') ||
      msg.includes('network') ||
      msg.includes('403') ||
      msg.includes('permission') ||
      msg.includes('access denied') ||
      msg.includes('api_key_invalid') ||
      msg.includes('invalid') ||
      msg.includes('400')
    );
  };

  let response = '';

  switch (settings.provider) {
    case 'gemini': {
      try {
        response = await callGeminiAPI(messages, settings.model || 'gemini-2.5-flash', currentKey, fullSystemPrompt);
      } catch (geminiErr: any) {
        console.warn('[AI Service] Primary provider (Gemini) error:', geminiErr?.message);
        const groqKey = cleanApiKey(settings.apiKeys.groq) || DEFAULT_GROQ_API_KEY;
        if (groqKey && isRecoverableError(geminiErr)) {
          console.log('[AI Auto-Failover] Gemini error encountered. Shifting request seamlessly to Groq (Llama 3.1 8B)...');
          try {
            response = await callGroqAPI(messages, 'llama-3.1-8b-instant', groqKey, fullSystemPrompt);
            return cleanAIResponse(response);
          } catch (groqFallbackErr: any) {
            console.error('[AI Auto-Failover] Groq fallback also failed:', groqFallbackErr?.message);
          }
        }
        throw geminiErr;
      }
      break;
    }
    case 'groq': {
      try {
        response = await callGroqAPI(
          messages,
          settings.model || DEFAULT_GROQ_MODEL,
          currentKey,
          fullSystemPrompt
        );
      } catch (groqErr: any) {
        console.warn('[AI Service] Primary provider (Groq) error:', groqErr?.message);
        const geminiKey = cleanApiKey(settings.apiKeys.gemini);
        if (geminiKey && isRecoverableError(groqErr)) {
          console.log('[AI Auto-Failover] Rate limit/error reached on Groq. Shifting request seamlessly to Google Gemini (AI Studio)...');
          try {
            response = await callGeminiAPI(messages, 'gemini-2.5-flash', geminiKey, fullSystemPrompt);
            return cleanAIResponse(response);
          } catch (geminiFallbackErr: any) {
            console.error('[AI Auto-Failover] Gemini fallback also failed:', geminiFallbackErr?.message);
          }
        }
        throw groqErr;
      }
      break;
    }
    case 'openrouter': {
      response = await callOpenAICompatibleAPI(
        'https://openrouter.ai/api/v1/chat/completions',
        messages,
        settings.model || 'google/gemini-2.5-flash',
        currentKey,
        fullSystemPrompt,
        {
          'HTTP-Referer': typeof window !== 'undefined' ? window.location.origin : 'https://courtdiary.app',
          'X-Title': 'Court Diary Pro'
        }
      );
      break;
    }
    case 'openai': {
      response = await callOpenAICompatibleAPI(
        'https://api.openai.com/v1/chat/completions',
        messages,
        settings.model || 'gpt-4o-mini',
        currentKey,
        fullSystemPrompt
      );
      break;
    }
    case 'claude': {
      response = await callClaudeAPI(messages, settings.model || 'claude-3-5-sonnet-20241022', currentKey, fullSystemPrompt);
      break;
    }
    case 'deepseek': {
      response = await callOpenAICompatibleAPI(
        'https://api.deepseek.com/v1/chat/completions',
        messages,
        settings.model || 'deepseek-chat',
        currentKey,
        fullSystemPrompt
      );
      break;
    }
    case 'custom': {
      const endpoint = settings.customEndpoint?.trim() || 'http://localhost:11434/v1/chat/completions';
      const model = settings.customModelName?.trim() || settings.model || 'default';
      response = await callOpenAICompatibleAPI(endpoint, messages, model, currentKey || 'no-key-required', fullSystemPrompt);
      break;
    }
    default:
      throw new Error(`Unsupported AI provider: ${settings.provider}`);
  }

  return cleanAIResponse(response);
}

// Resilient Google Gemini execution with SDK + Direct REST dual-pathway fallback
async function callGeminiAPI(
  messages: ChatMessage[],
  modelName: string,
  apiKey: string,
  systemInstruction: string
): Promise<string> {
  const cleanKey = cleanApiKey(apiKey) || DEFAULT_GEMINI_API_KEY;
  if (!cleanKey) {
    throw new Error('Gemini API key is empty. Google AI Studio keys start with "AIzaSy...". Please enter your API key in settings.');
  }

  // Model fallback list if a requested model alias is not found or preview-restricted
  const candidateModels = [
    modelName || 'gemini-2.5-flash',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gemini-2.5-pro'
  ];
  // Remove duplicates while preserving order
  const uniqueModels = Array.from(new Set(candidateModels));

  let lastError: any = null;

  // 1. Try Direct Gemini REST API (most reliable across browser environments with clean CORS)
  for (const model of uniqueModels) {
    try {
      const formattedContents = messages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }]
        }));

      if (formattedContents.length === 0) {
        formattedContents.push({ role: 'user', parts: [{ text: 'Hello' }] });
      }

      // Try with x-goog-api-key header and query parameter
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`;

      const bodyPayload: any = {
        contents: formattedContents,
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048
        }
      };

      if (systemInstruction) {
        bodyPayload.systemInstruction = {
          parts: [{ text: systemInstruction }]
        };
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey
      };

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(bodyPayload)
      });

      if (res.ok) {
        const data = await res.json();
        const candidate = data?.candidates?.[0];
        // Filter out any internal thought parts to ensure only the final result is returned
        const parts = candidate?.content?.parts || [];
        const text = parts
          .filter((p: any) => !p.thought)
          .map((p: any) => p.text || '')
          .join('');

        if (text) {
          return cleanAIResponse(text);
        }
      } else {
        const errJson = await res.json().catch(() => null);
        const errMsg = errJson?.error?.message || res.statusText;
        lastError = new Error(`Gemini API Error (${res.status}): ${errMsg}`);
        
        if (res.status === 429 || errMsg?.includes('RESOURCE_EXHAUSTED') || errMsg?.includes('quota')) {
          throw new Error(`Gemini Rate Limit / Quota Exceeded (429): ${errMsg}`);
        }
        if (res.status === 400 && errMsg?.includes('API_KEY_INVALID')) {
          throw new Error('Invalid Gemini API Key. Google AI Studio keys start with "AIzaSy...". Please verify your key at https://aistudio.google.com/app/apikey.');
        }
        if (res.status === 403) {
          throw new Error(`Gemini API Access Denied (403): ${errMsg}. Note: Google AI Studio keys start with "AIzaSy...". Please verify permissions at https://aistudio.google.com/app/apikey.`);
        }
      }
    } catch (err: any) {
      lastError = err;
      const msg = err?.message || '';
      if (msg.includes('Rate Limit') || msg.includes('Quota Exceeded') || msg.includes('Invalid Gemini API Key') || msg.includes('Access Denied')) {
        throw err;
      }
    }
  }

  // 2. Fallback to @google/genai SDK
  try {
    const ai = new GoogleGenAI({ apiKey: cleanKey });
    const contents = messages
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }));

    const response = await ai.models.generateContent({
      model: modelName || 'gemini-2.5-flash',
      contents: contents.length > 0 ? contents : [{ role: 'user', parts: [{ text: 'Hello' }] }],
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.3
      }
    });

    if (response.text) {
      return cleanAIResponse(response.text);
    }
  } catch (sdkErr: any) {
    console.error('Gemini SDK attempt failed:', sdkErr);
  }

  throw lastError || new Error('Failed to connect to Google Gemini. Please check your API key and network connection.');
}

// Resilient Groq execution with automatic discovery & fallback across active models
async function callGroqAPI(
  messages: ChatMessage[],
  requestedModel: string,
  apiKey: string,
  systemPrompt: string
): Promise<string> {
  const cleanKey = cleanApiKey(apiKey);
  if (!cleanKey) {
    throw new Error('Groq API key is missing. Please enter your Groq API key.');
  }

  // Actively supported Groq production models (2025/2026)
  const fallbackModels = [
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant'
  ];

  // Try to dynamically fetch genuinely active models for this key
  let dynamicModels: string[] = [];
  try {
    const modelsRes = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { 'Authorization': `Bearer ${cleanKey}` }
    });
    if (modelsRes.ok) {
      const data = await modelsRes.json();
      if (Array.isArray(data?.data)) {
        dynamicModels = data.data
          .map((m: any) => m.id as string)
          .filter((id: string) => 
            !id.includes('whisper') && 
            !id.includes('guard') && 
            !id.includes('orpheus') && 
            !id.includes('allam') && 
            !id.includes('safeguard') && 
            !id.includes('tts') && 
            !id.includes('llama3-8b') && 
            !id.includes('llama3-70b')
          );
      }
    }
  } catch (fetchErr) {
    console.warn('[Groq AI] Could not dynamically fetch model list, using standard fallback list');
  }

  // Preferred models first, then whatever else this key can see.
  const candidateModels = [
    requestedModel,
    ...fallbackModels.filter((m) => dynamicModels.length === 0 || dynamicModels.includes(m)),
    ...dynamicModels,
  ].filter(Boolean);

  // Filter out known decommissioned model IDs
  const filteredCandidates = candidateModels.filter(m => 
    m !== 'llama3-8b-8192' && 
    m !== 'llama3-70b-8192' && 
    m !== 'deepseek-r1-distill-llama-70b'
  );

  const uniqueModels = Array.from(new Set(filteredCandidates));
  if (uniqueModels.length === 0) {
    uniqueModels.push(DEFAULT_GROQ_MODEL);
  }

  let lastError: any = null;

  for (const model of uniqueModels) {
    try {
      const result = await callOpenAICompatibleAPI(
        'https://api.groq.com/openai/v1/chat/completions',
        messages,
        model,
        cleanKey,
        systemPrompt
      );
      return result;
    } catch (err: any) {
      lastError = err;
      const errMsg = (err?.message || '').toLowerCase();

      // If invalid key (401), stop immediately and notify user
      if (errMsg.includes('401') || errMsg.includes('invalid api key') || errMsg.includes('invalid_api_key')) {
        throw new Error('Invalid Groq API Key. Please verify your key at https://console.groq.com/keys');
      }

      // If error is 400 (decommissioned/deprecated model) or 404 (does not exist/no access) or 429 (rate limit), continue to next model
      const isRecoverableError = 
        errMsg.includes('decommissioned') ||
        errMsg.includes('no longer supported') ||
        errMsg.includes('deprecated') ||
        errMsg.includes('404') ||
        errMsg.includes('does not exist') ||
        errMsg.includes('do not have access') ||
        errMsg.includes('model_not_found') ||
        errMsg.includes('403') ||
        errMsg.includes('permission') ||
        errMsg.includes('429') ||
        errMsg.includes('rate_limit') ||
        errMsg.includes('too many requests');

      if (isRecoverableError) {
        console.warn(`[Groq AI] Model "${model}" failed with recoverable error: ${err.message}. Trying next candidate model...`);
        continue;
      }

      throw err;
    }
  }

  throw lastError || new Error('All Groq models failed. Please try selecting a different model or check your Groq API key.');
}

// Universal OpenAI-compatible endpoint handler (Groq, OpenRouter, DeepSeek, OpenAI, Local Ollama)
async function callOpenAICompatibleAPI(
  endpoint: string,
  messages: ChatMessage[],
  model: string,
  apiKey: string,
  systemPrompt: string,
  extraHeaders: Record<string, string> = {}
): Promise<string> {
  const cleanKey = cleanApiKey(apiKey);
  const formattedMessages = [
    { role: 'system', content: systemPrompt },
    ...messages
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => ({ role: m.role, content: m.content }))
  ];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extraHeaders
  };

  if (cleanKey && cleanKey !== 'no-key-required') {
    headers['Authorization'] = `Bearer ${cleanKey}`;
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: formattedMessages,
        temperature: 0.4
      })
    });

    if (!res.ok) {
      let errDetail = '';
      try {
        const errJson = await res.json();
        errDetail = errJson?.error?.message || JSON.stringify(errJson);
      } catch {
        errDetail = await res.text();
      }
      throw new Error(`API error (${res.status}): ${errDetail || res.statusText}`);
    }

    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (!reply) {
      throw new Error('Empty response received from AI model.');
    }
    return reply;
  } catch (err: any) {
    if (err.message && err.message.includes('Failed to fetch')) {
      throw new Error(`Network/CORS error connecting to ${endpoint}. (Note: For browser direct calls, Google Gemini, Groq, and OpenRouter provide native CORS support).`);
    }
    throw err;
  }
}

// Anthropic Claude integration via direct REST messages API
async function callClaudeAPI(
  messages: ChatMessage[],
  model: string,
  apiKey: string,
  systemPrompt: string
): Promise<string> {
  const cleanKey = cleanApiKey(apiKey);
  const formattedMessages = messages
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(m => ({ role: m.role, content: m.content }));

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cleanKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        system: systemPrompt,
        messages: formattedMessages
      })
    });

    if (!res.ok) {
      let errDetail = '';
      try {
        const errJson = await res.json();
        errDetail = errJson?.error?.message || JSON.stringify(errJson);
      } catch {
        errDetail = await res.text();
      }
      throw new Error(`Claude API error (${res.status}): ${errDetail || res.statusText}`);
    }

    const data = await res.json();
    const text = data?.content?.map((c: any) => c.text).join('\n') || '';
    if (!text) {
      throw new Error('Empty response returned by Claude.');
    }
    return text;
  } catch (err: any) {
    if (err.message && err.message.includes('Failed to fetch')) {
      throw new Error('Direct browser call to Claude blocked by network or CORS. Tip: You can also use Claude via an OpenRouter key.');
    }
    throw err;
  }
}
