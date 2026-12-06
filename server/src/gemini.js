// Minimal Gemini REST client with model fallback and retries. No SDK needed.

const env = process.env;
const models = () => [env.GEMINI_PRIMARY_MODEL, env.GEMINI_SECONDARY_MODEL, env.GEMINI_FALLBACK_MODEL, 'gemini-2.5-flash']
  .filter((m, i, a) => m && a.indexOf(m) === i);
const sec = (v, d) => (Number.isFinite(+v) && +v > 0 ? +v : d) * 1000;

export const aiEnabled = () => Boolean(env.GEMINI_API_KEY);
export const aiModel = () => models()[0];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseJson(text) {
  const t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('Gemini did not return JSON');
}

async function callModel(model, system, prompt, temperature) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), sec(env.GEMINI_REQUEST_TIMEOUT, 40) + 20000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature },
      }),
    });
    if (!res.ok) {
      const err = new Error(`Gemini ${model} HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    return parseJson(text);
  } finally {
    clearTimeout(timer);
  }
}

export async function askJson(system, prompt, { temperature = 0.7, model: preferred } = {}) {
  if (!aiEnabled()) throw new Error('No GEMINI_API_KEY set');
  const retries = Math.max(0, +env.GEMINI_MAX_RETRIES || 1);
  let last;
  const list = preferred ? [preferred, ...models().filter((m) => m !== preferred)] : models();
  for (const model of list) {
    for (let i = 0; i <= retries; i++) {
      try {
        return await callModel(model, system, prompt, temperature);
      } catch (e) {
        last = e;
        if (e.status === 404 || e.status === 400 || e.status === 403) break; // try next model
        await sleep(Math.min(sec(env.GEMINI_BASE_RETRY_DELAY, 1) * 2 ** i, sec(env.GEMINI_MAX_RETRY_DELAY, 8)));
      }
    }
  }
  throw last || new Error('Gemini failed');
}

// Image generation: turns a 3D massing snapshot into a photoreal render (Gemini image model).
export async function renderImage(imageBase64, mime, prompt, extra = []) {
  if (!aiEnabled()) throw new Error('No GEMINI_API_KEY set');
  const list = [env.GEMINI_IMAGE_MODEL, 'gemini-2.5-flash-image', 'gemini-2.5-flash-image-preview', 'gemini-2.0-flash-preview-image-generation'].filter((m, i, a) => m && a.indexOf(m) === i);
  let last;
  for (const model of list) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 90000);
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ inlineData: { mimeType: mime, data: imageBase64 } }, ...extra.map((x) => ({ inlineData: { mimeType: x.mime, data: x.data } })), { text: prompt }] }],
          generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
        }),
      }).finally(() => clearTimeout(timer));
      if (!res.ok) { last = new Error(`${model} HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`); continue; }
      const data = await res.json();
      const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (part) return { model, mime: part.inlineData.mimeType || 'image/png', data: part.inlineData.data };
      last = new Error(`${model} returned no image`);
    } catch (e) { last = e; }
  }
  throw last || new Error('No image model available');
}
