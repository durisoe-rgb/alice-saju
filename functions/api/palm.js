/* 손금 사진 분석 — 그록(Groq) 호출을 서버에서 대신 해 주는 함수
   키는 Cloudflare Pages 환경변수(GROQ_API_KEY)에만 있고, 사이트 파일에는 없습니다. */

const MODEL = 'qwen/qwen3.8-27b';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.GROQ_API_KEY) return json({ error: 'no_key' }, 503);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }

  const messages = body && body.messages;
  if (!Array.isArray(messages) || !messages.length) return json({ error: 'bad_request' }, 400);

  const upstream = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.8,
      max_tokens: 900,
      messages,
    }),
  });

  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequest({ request }) {
  if (request.method === 'POST') return; // handled above
  return json({ error: 'method_not_allowed' }, 405);
}
