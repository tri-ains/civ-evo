export default {
  fetch(request) {
    const destination = new URL(request.url);
    destination.protocol = 'https:';
    destination.host = 'civil-map-1fq.pages.dev';
    if (request.method === 'GET' || request.method === 'HEAD') {
      return Response.redirect(destination.toString(), 308);
    }
    return Response.json({error: '站点地址已更新，请在新地址重新打开图谱。'}, {
      status: 409,
      headers: {Location: destination.toString(), 'Cache-Control': 'no-store'}
    });
  }
};
