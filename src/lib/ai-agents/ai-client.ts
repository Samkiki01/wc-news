/**
 * AI 客户端 — Gemini API (支持 API Key + OAuth Bearer 两种认证)
 */
const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

let callCount = 0;
let resetTime = Date.now();

export async function aiCall(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY;
  if (!key) return '';

  // Reset counter daily
  if (Date.now() - resetTime > 24 * 60 * 60 * 1000) { callCount = 0; resetTime = Date.now(); }
  callCount++;

  // Try API key format (key= in URL)
  try {
    const res = await fetch(`${GEMINI_API}?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json() as any;
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
    }
  } catch {}

  // Try OAuth Bearer token format
  try {
    const res = await fetch(GEMINI_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const data = await res.json() as any;
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
    }
  } catch {}

  return '';
}

export function getAIProvider() {
  const hasKey = !!(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY);
  return { provider: 'Gemini', model: 'gemini-2.5-flash', configured: hasKey };
}

export function getCallCount() { return callCount; }
