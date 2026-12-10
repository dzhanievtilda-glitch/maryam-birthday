const maximumBodySize = 2048;

function json(status, body, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Vary': 'Origin',
      ...(origin && { 'Access-Control-Allow-Origin': origin }),
    },
  });
}

async function readRsvp(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximumBodySize) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }

    const input = JSON.parse(text + decoder.decode());
    const name = typeof input?.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
    const attendance = input?.attendance;
    if (!name || name.length > 100 || !['yes', 'no'].includes(attendance)) return null;
    return { name, attendance };
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/rsvp') return json(404, { sent: false });
    const origin = request.headers.get('Origin');
    if (!origin || origin !== env.SITE_ORIGIN) return json(403, { sent: false });

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Vary': 'Origin',
        },
      });
    }
    if (request.method !== 'POST') return json(405, { sent: false }, origin);
    const contentType = request.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
    if (contentType !== 'application/json') {
      return json(415, { sent: false }, origin);
    }
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      return json(503, { sent: false }, origin);
    }
    const rsvp = await readRsvp(request);
    if (!rsvp) return json(400, { sent: false }, origin);

    try {
      const client = request.headers.get('CF-Connecting-IP');
      if (env.RSVP_LIMITER && client) {
        const attempt = await env.RSVP_LIMITER.limit({ key: client });
        if (!attempt.success) return json(429, { sent: false }, origin);
      }

      const reply = rsvp.attendance === 'yes' ? 'Я приду' : 'Не получится прийти';
      const response = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: ['Подтверждение на день рождения Maryam', rsvp.name, reply].join('\n'),
          link_preview_options: { is_disabled: true },
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok || (await response.json()).ok !== true) {
        return json(502, { sent: false }, origin);
      }
    } catch {
      return json(502, { sent: false }, origin);
    }
    return json(200, { sent: true }, origin);
  },
};
