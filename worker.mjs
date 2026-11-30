const action = 'annotation';
const maxBodyBytes = 16_384;

function reply(payload, status = 200) {
  return Response.json(payload, {status, headers: {'Cache-Control': 'no-store'}});
}

async function readSubmission(request) {
  if (!request.body || !request.headers.get('content-type')?.startsWith('application/json')) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let raw = '';
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > maxBodyBytes) {
      await reader.cancel();
      return null;
    }
    raw += decoder.decode(value, {stream: true});
  }
  try { return JSON.parse(raw + decoder.decode()); } catch { return null; }
}

function validText(value, limit) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
}

async function submitAnnotation(request, env, url) {
  if (request.method !== 'POST') return reply({error: '请使用 POST 提交批注。'}, 405);
  if (request.headers.get('origin') !== url.origin) return reply({error: '请从图谱页面提交。'}, 403);

  const data = await readSubmission(request);
  if (!data || ![data.id, data.revision, data.theory, data.domain, data.target, data.label, data.body, data.view, data.token].every(x => typeof x === 'string') ||
      !/^[a-zA-Z0-9._-]{1,40}$/.test(data.revision) ||
      !/^[a-zA-Z0-9:_-]{1,120}$/.test(data.target) ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(data.id) ||
      !data.view.startsWith('/versions/' + data.revision + '/') || !validText(data.view, 512) ||
      !validText(data.theory, 64) || !validText(data.domain, 64) ||
      !validText(data.label, 160) || !validText(data.body, 3000) || !validText(data.token, 2048)) {
    return reply({error: '请填写 1–3000 字的批注并完成人机验证。'}, 400);
  }

  const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({secret: env.TURNSTILE_SECRET, response: data.token})
  });
  if (!verify.ok) return reply({error: '验证服务暂时不可用，请稍后重试。'}, 503);
  const verdict = await verify.json();
  if (!verdict.success || verdict.hostname !== env.PUBLIC_HOST || verdict.action !== action) {
    return reply({error: '验证已过期，请重新验证后提交。'}, 403);
  }

  await env.ANNOTATIONS.prepare(
    'INSERT INTO annotations (id, revision, theory, domain, target, label, body, view) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING'
  ).bind(data.id, data.revision, data.theory, data.domain, data.target, data.label, data.body.trim(), data.view).run();
  return reply({id: data.id}, 201);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/annotations') return env.ASSETS.fetch(request);
    try {
      return await submitAnnotation(request, env, url);
    } catch (error) {
      console.error('Annotation submission failed', error.name);
      return reply({error: '批注暂时无法提交，请稍后重试。'}, 503);
    }
  }
};
