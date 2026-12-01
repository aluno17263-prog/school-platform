// Uso (na pasta do site, com Node 18+):  node gerar-sitemap.mjs
// Gera o sitemap.xml com a página inicial e todas as notícias publicadas.
const SITE = 'https://noticias-alvaro-velho.netlify.app';
const API = 'https://jgztvmerymispkksukll.supabase.co/rest/v1/noticias';
const KEY = 'sb_publishable_ABfl8ZleRdR79xkZutkM6A_QgYE2WnZ';
import { writeFileSync } from 'node:fs';

const agora = new Date().toISOString();
const url = `${API}?select=id,publicado_em&estado=eq.publicado&or=(expira_em.is.null,expira_em.gt.${agora})&order=publicado_em.desc`;
const res = await fetch(url, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
if(!res.ok) throw new Error('Erro ao ler notícias: ' + res.status);
const noticias = await res.json();

const entradas = [`<url><loc>${SITE}/</loc></url>`,
  ...noticias.map(n => `<url><loc>${SITE}/noticia.html?id=${n.id}</loc><lastmod>${n.publicado_em.slice(0,10)}</lastmod></url>`)];
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entradas.join('\n')}\n</urlset>\n`);
console.log(`sitemap.xml criado com ${noticias.length} notícias.`);
