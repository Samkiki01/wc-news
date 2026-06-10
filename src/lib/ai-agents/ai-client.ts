/**
 * 统一 AI 客户端 — 支持多个免费大模型
 * 优先 Groq (无限免费) → 回退 Gemini
 */

// Groq: free tier, no daily cap, rate limited per minute
const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile'; // Free on Groq

// Gemini: fallback
const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

let callCount = 0;
let resetTime = Date.now();

/** Call Groq API (primary — unlimited free tier) */
async function callGroq(prompt: string): Promise<string> {
  const key = process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY;
  // If no Groq key, skip
  if (!process.env.GROQ_API_KEY) return '';

  try {
    const res = await fetch(GROQ_API, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return '';
    const data = await res.json() as any;
    return data.choices?.[0]?.message?.content || '';
  } catch {
    return '';
  }
}

/** Call Gemini API (fallback) */
async function callGemini(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return '';

  const tryCall = async (url: string, headers: Record<string, string>) => {
    const res = await fetch(url, {
      method: 'POST', headers,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return '';
    const data = await res.json() as any;
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  };

  try {
    // Method 1: API key in URL (AIzaSy... format)
    let result = await tryCall(`${GEMINI_API}?key=${key}`, { 'Content-Type': 'application/json' });
    if (result) return result;

    // Method 2: OAuth Bearer token (AQ.Ab8... format)
    result = await tryCall(GEMINI_API, {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
    });
    if (result) return result;
  } catch { /* fall through */ }

  return '';
}

/** Main call: tries Groq first, falls back to Gemini */
export async function aiCall(prompt: string): Promise<string> {
  // Reset counter daily
  if (Date.now() - resetTime > 24 * 60 * 60 * 1000) {
    callCount = 0;
    resetTime = Date.now();
  }

  callCount++;

  // Try Groq first (unlimited free tier)
  if (process.env.GROQ_API_KEY) {
    const result = await callGroq(prompt);
    if (result) return result;
  }

  // Fallback to Gemini
  if (process.env.GEMINI_API_KEY) {
    const result = await callGemini(prompt);
    if (result) return result;
  }

  return '';
}

/** Get current AI provider info */
export function getAIProvider(): { provider: string; model: string; configured: boolean } {
  if (process.env.GROQ_API_KEY) {
    return { provider: 'Groq', model: GROQ_MODEL, configured: true };
  }
  if (process.env.GEMINI_API_KEY) {
    return { provider: 'Gemini', model: 'gemini-1.5-flash', configured: true };
  }
  return { provider: 'None', model: '', configured: false };
}

export function getCallCount(): number {
  return callCount;
}
