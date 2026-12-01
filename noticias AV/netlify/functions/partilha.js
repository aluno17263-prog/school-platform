const SUPABASE_URL = "https://jgztvmerymispkksukll.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ABfl8ZleRdR79xkZutkM6A_QgYE2WnZ";
const SITE = "https://noticias-alvaro-velho.netlify.app";

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

exports.handler = async (event) => {
  // Apanha o ID (uuid) no query string ou no endereço original, o que vier.
  const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const q = event.queryStringParameters || {};
  const id =
    (q.id || "").match(uuid)?.[0] ||
    (event.rawUrl || "").match(uuid)?.[0] ||
    (event.path || "").match(uuid)?.[0] ||
    "";
  const destino = id ? `${SITE}/noticia.html?id=${id}` : `${SITE}/index.html`;

  let n = null;
  try {
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/noticias?id=eq.${encodeURIComponent(id)}&select=titulo,corpo,imagem_url&estado=eq.publicado&limit=1`,
      { headers: { apikey: SUPABASE_ANON_KEY } }
    );
    const dados = await r.json();
    n = Array.isArray(dados) ? dados[0] : null;
  } catch (e) {}

  const titulo = n?.titulo ? `${n.titulo} | Notícias Álvaro Velho` : "Notícias Álvaro Velho";
  const desc = (n?.corpo ? n.corpo.replace(/\s+/g, " ").trim() : "Jornal dos alunos da escola Álvaro Velho").slice(0, 200);
  const img = n?.imagem_url || `${SITE}/favicon-512.png`;

  const html = `<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="utf-8">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Notícias Álvaro Velho">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:url" content="${SITE}/n/${esc(id)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(img)}">
<meta http-equiv="refresh" content="0;url=${esc(destino)}">
</head>
<body><script>location.replace(${JSON.stringify(destino)});</script></body>
</html>`;

  return {
    statusCode: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" },
    body: html,
  };
};
