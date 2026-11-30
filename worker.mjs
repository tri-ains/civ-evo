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

async function verifyChallenge(env, token) {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({secret: env.TURNSTILE_SECRET, response: token})
  });
  if (!response.ok) return reply({error: '验证服务暂时不可用，请稍后重试。'}, 503);
  const verdict = await response.json();
  if (!verdict.success || verdict.hostname !== env.PUBLIC_HOST || verdict.action !== action) {
    return reply({error: '验证已过期，请重新验证后提交。'}, 403);
  }
}

async function submitAnnotation(request, env) {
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

  const challengeError = await verifyChallenge(env, data.token);
  if (challengeError) return challengeError;

  await env.ANNOTATIONS.prepare(
    'INSERT INTO annotations (id, revision, theory, domain, target, label, body, view) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING'
  ).bind(data.id, data.revision, data.theory, data.domain, data.target, data.label, data.body.trim(), data.view).run();
  return reply({id: data.id}, 201);
}

// 30 seconds, 16 kHz mono PCM. The request body is also bounded before decoding.
const maxWavBytes = 44 + 30 * 16_000 * 2;
const maxTranscriptionsPerDay = 100;

async function transcribe(request, env) {
  const token = request.headers.get('X-Turnstile-Token');
  if (!validText(token, 2048)) return reply({error: '请先完成人机验证。'}, 403);
  const length = Number(request.headers.get('content-length'));
  if (request.headers.get('content-type') !== 'audio/wav' || !Number.isInteger(length) ||
      length <= 44 || length > maxWavBytes) {
    return reply({error: '请录制不超过 30 秒的语音。'}, 400);
  }

  const challengeError = await verifyChallenge(env, token);
  if (challengeError) return challengeError;
  const audio = await request.arrayBuffer();
  if (audio.byteLength !== length || (length - 44) % 2 !== 0) return reply({error: '录音格式无法读取。'}, 400);
  const wav = new DataView(audio);
  if (wav.getUint32(0) !== 0x52494646 || wav.getUint32(4, true) !== length - 8 ||
      wav.getUint32(8) !== 0x57415645 || wav.getUint32(12) !== 0x666d7420 ||
      wav.getUint32(16, true) !== 16 || wav.getUint16(20, true) !== 1 ||
      wav.getUint16(22, true) !== 1 || wav.getUint32(24, true) !== 16_000 ||
      wav.getUint32(28, true) !== 32_000 || wav.getUint16(32, true) !== 2 ||
      wav.getUint16(34, true) !== 16 || wav.getUint32(36) !== 0x64617461 ||
      wav.getUint32(40, true) !== length - 44) {
    return reply({error: '录音格式无法读取。'}, 400);
  }

  const day = new Date().toISOString().slice(0, 10);
  const slot = await env.ANNOTATIONS.prepare(
    'INSERT INTO voice_quota (day, requests) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET requests = requests + 1 WHERE requests < ? RETURNING requests'
  ).bind(day, maxTranscriptionsPerDay).first();
  if (!slot) return reply({error: '今日语音额度已用完，仍可提交文字批注。'}, 429);
  const response = await env.WHISPER.fetch('https://whisper.internal/', {
    method: 'POST',
    headers: {'Content-Type':'audio/wav'},
    body: audio
  });
  if (!response.ok) return reply({error: '语音暂时无法转写，仍可提交文字批注。'}, 503);
  const result = await response.json();
  const text = result.text?.trim();
  if (!text) return reply({error: '没识别到清晰的语音，请重试或输入文字。'}, 422);
  return reply({text});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const voice = url.pathname === '/api/transcribe';
    if (!voice && url.pathname !== '/api/annotations') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return reply({error: '请使用 POST。'}, 405);
    if (request.headers.get('origin') !== url.origin) return reply({error: '请从图谱页面提交。'}, 403);
    try {
      if (voice) return await transcribe(request, env);
      return await submitAnnotation(request, env);
    } catch (error) {
      console.error(voice ? 'Transcription failed' : 'Annotation submission failed', error.name);
      return reply({error: voice ? '语音暂时无法转写，仍可提交文字批注。' : '批注暂时无法提交，请稍后重试。'}, 503);
    }
  }
};
