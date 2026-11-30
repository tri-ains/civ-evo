export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response(null, {status: 405});
    const audio = await request.arrayBuffer();
    const result = await env.AI.run('@cf/openai/whisper-large-v3-turbo', {
      audio: new Uint8Array(audio).toBase64(), task: 'transcribe', language: 'zh', vad_filter: true
    });
    return Response.json({text: result.text});
  }
};
