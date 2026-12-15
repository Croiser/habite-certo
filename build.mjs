import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import matter from 'gray-matter';
import { lpBody } from './lp.mjs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

// cache-busting: o nginx manda guardar /assets/ por 7 dias, então o endereço muda quando o conteúdo muda
const ver = f => crypto.createHash('sha1').update(fs.readFileSync(path.join('public', f))).digest('hex').slice(0, 8);
const CSS_V = ver('assets/style.css'), JS_V = ver('assets/app.js');

const SITE = 'https://habitecerto.com.br';
const WA = '5545999960366';
const ROOT = process.cwd();
const OUT = path.join(ROOT, 'dist');
const rd = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const write = (rel, data) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, data);
};
const waHref = m => `https://wa.me/${WA}?text=${encodeURIComponent(m)}`;
const fmtDate = d => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });

const bg = rd('src/partials/bg.html');
const nav = rd('src/partials/nav.html');
const footer = rd('src/partials/footer.html');
const brand = nav.match(/<a href="\/" class="brand".*?<\/a>/s)[0];
const lpNav = `<header class="nav"><div class="wrap"><nav class="bar glass" aria-label="Principal">${brand}<a class="btn btn-primary btn-sm wa-link" href="${waHref('Olá! Vim pela página do site e quero um diagnóstico gratuito.')}" data-msg="Olá! Vim pela página do site e quero um diagnóstico gratuito.">Falar no WhatsApp</a></nav></div></header>`;

function layout({ title, description, urlPath, body, ld = [], keywords, ogType = 'website', lp = false, origem = '' }) {
  const url = SITE + urlPath;
  const ldTags = ld.map(j => `<script type="application/ld+json">\n${typeof j === 'string' ? j : JSON.stringify(j)}\n</script>`).join('\n');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${keywords ? `<meta name="keywords" content="${esc(keywords)}">\n` : ''}<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="geo.region" content="BR-PR">
<meta name="geo.placename" content="Foz do Iguaçu">
<meta name="theme-color" content="#0B2545">
<meta property="og:type" content="${ogType}">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Habite Certo Engenharia">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og-image.png?v=3">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og-image.png?v=3">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="Blog Habite Certo" href="/blog/feed.xml">
<link rel="preload" href="/assets/fonts/montserrat-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v=${CSS_V}">
<noscript><style>.reveal{opacity:1!important;transform:none!important}</style></noscript>
${ldTags}
</head>
<body${origem ? ` data-origem="${esc(origem)}"` : ''}>

${bg}

${lp ? lpNav : nav}

<main>
${body}
</main>

${footer}
<script src="/assets/app.js?v=${JS_V}" defer></script>
</body>
</html>
`;
}

const breadcrumbLd = items => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it[0], item: SITE + it[1] })),
});
const faqLd = faq => ({
  '@context': 'https://schema.org', '@type': 'FAQPage',
  mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
const crumbs = items => `<nav class="crumbs" aria-label="Você está em">${items.map((it, i) => (i < items.length - 1 ? `<a href="${it[1]}">${esc(it[0])}</a>` : `<span>${esc(it[0])}</span>`)).join(' <i>/</i> ')}</nav>`;
const cta = (h, p, msg, label = 'Falar com o engenheiro') => `<section><div class="wrap"><div class="final glass"><h2>${h}</h2><p>${p}</p><a class="btn btn-primary wa-link" href="${waHref(msg)}" data-msg="${esc(msg)}">${label}</a></div></div></section>`;
const readDir = d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.md')).map(f => {
  const { data, content } = matter(rd(d, f));
  return { ...data, html: marked.parse(content), file: f, src: path.posix.join(d, f) };
});
// o builder da VPS clona com --depth 1: busca o histórico para as datas do sitemap ficarem corretas
try {
  if (execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() === 'true')
    execFileSync('git', ['fetch', '--unshallow', '--quiet'], { cwd: ROOT, stdio: 'ignore', timeout: 60000 });
} catch { /* sem rede ou sem git: segue com a data do build */ }
// data da última alteração (git) dos arquivos de origem, para o <lastmod> do sitemap; sem git, usa a data do build
const gitDate = (...files) => {
  try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null; }
  catch { return null; }
};

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'public'), OUT, { recursive: true });
const urls = [];
const today = new Date().toISOString().slice(0, 10);

// HOME
{
  const home = rd('src/pages/home.html');
  write('index.html', layout({
    origem: 'Página inicial',
    title: 'Engenheiro Civil em Foz do Iguaçu | Habite Certo Engenharia',
    description: 'Regularização de imóveis em Foz do Iguaçu com engenheiro civil: averbação, Habite-se, laudos e projetos com ART. Diagnóstico gratuito pelo WhatsApp.',
    keywords: 'regularização de imóveis Foz do Iguaçu, averbação de construção, habite-se Foz do Iguaçu, engenheiro civil Foz do Iguaçu, laudo técnico',
    urlPath: '/', body: home, ld: [rd('src/pages/home.ld1.json'), rd('src/pages/home.ld2.json')],
  }));
  urls.push(['/', gitDate('src/pages', 'src/partials') || today, '1.0']);
}

// PÁGINAS AVULSAS
for (const pg of [
  { slug: 'checklist-documentos', origem: 'Checklist de documentos', nome: 'Checklist de documentos',
    title: 'Checklist de Documentos para Regularizar Imóvel | Habite Certo',
    description: 'Lista gratuita dos documentos para regularizar o seu imóvel. Marque o que já tem, imprima ou envie para o engenheiro pelo WhatsApp.' },
]) {
  const p = `/${pg.slug}/`, src = `src/pages/${pg.slug}.html`;
  write(`${pg.slug}/index.html`, layout({ title: pg.title, description: pg.description, urlPath: p, body: rd(src), lp: pg.lp, origem: pg.origem,
    ld: [breadcrumbLd([['Início', '/'], [pg.nome, p]])] }));
  urls.push([p, gitDate(src) || today, '0.7']);
}

// SERVIÇOS
const servicos = readDir('content/servicos').sort((a, b) => a.order - b.order);
for (const s of servicos) {
  const p = `/${s.slug}/`;
  const trail = [['Início', '/'], [s.nav || s.h1, p]];
  const faq = s.faq || [];
  const related = (s.related || []).map(r => servicos.find(x => x.slug === r)).filter(Boolean);
  const body = lpBody(s, { esc, waHref, related });
  write(`${s.slug}/index.html`, layout({
    title: s.title, description: s.description, keywords: s.keywords, urlPath: p, body, lp: true, origem: s.nav || s.h1,
    ld: [breadcrumbLd(trail), { '@context': 'https://schema.org', '@type': 'Service', name: s.h1, description: s.description, areaServed: 'Foz do Iguaçu, PR', provider: { '@type': 'ProfessionalService', name: 'Habite Certo Engenharia e Regularizações', url: SITE + '/', telephone: '+55-45-99996-0366' } }, ...(faq.length ? [faqLd(faq)] : [])],
  }));
  urls.push([p, gitDate(s.src, 'lp.mjs') || today, '0.9']);
}

// BLOG
const posts = readDir('content/blog').filter(p => !p.draft).sort((a, b) => new Date(b.date) - new Date(a.date));
for (const [i, post] of posts.entries()) {
  const p = `/blog/${post.slug}/`;
  const trail = [['Início', '/'], ['Blog', '/blog/'], [post.title, p]];
  const more = posts.filter(x => x.slug !== post.slug).slice(0, 2);
  const msg = post.waMsg || `Olá! Li o artigo "${post.title}" e quero tirar uma dúvida sobre meu imóvel.`;
  const body = `<section class="page-hero"><div class="wrap narrow">
${crumbs(trail)}
<span class="eyebrow">${esc((post.tags && post.tags[0]) || 'Artigo')}</span>
<h1>${esc(post.title)}</h1>
<p class="meta">Por <a href="/#sobre">Eng. Civil Giovani Geraldo da Silva</a> (CREA-PR 136651/D) · <time datetime="${new Date(post.date).toISOString().slice(0, 10)}">${fmtDate(post.date)}</time> · ${post.read || 4} min de leitura</p>
</div></section>
<section class="page-body"><div class="wrap narrow"><article class="prose glass">${post.html}</article></div></section>
${more.length ? `<section class="page-body"><div class="wrap narrow"><div class="head"><h2>Continue lendo</h2></div><div class="cards">${more.map(r => `<a class="card glass" href="/blog/${r.slug}/"><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p><span class="more">Ler artigo →</span></a>`).join('')}</div></div></section>` : ''}
${cta('Seu imóvel está regular?', 'Mande a matrícula ou o IPTU pelo WhatsApp e receba uma orientação do engenheiro, sem compromisso.', msg)}`;
  write(`blog/${post.slug}/index.html`, layout({
    title: (post.title + ' | Habite Certo').length > 60 ? post.title : `${post.title} | Habite Certo`, description: post.description, urlPath: p, body, ogType: 'article', origem: 'Artigo: ' + post.title,
    ld: [breadcrumbLd(trail), { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.description, datePublished: new Date(post.date).toISOString(), dateModified: new Date(post.updated || post.date).toISOString(), mainEntityOfPage: SITE + p, image: SITE + '/og-image.png', author: { '@type': 'Person', name: 'Giovani Geraldo da Silva', jobTitle: 'Engenheiro Civil', identifier: 'CREA-PR 136651/D', url: SITE + '/#sobre' }, publisher: { '@type': 'Organization', name: 'Habite Certo Engenharia e Regularizações', url: SITE + '/' } }],
  }));
  urls.push([p, new Date(post.updated || post.date).toISOString().slice(0, 10), '0.7']);
}
{
  const trail = [['Início', '/'], ['Blog', '/blog/']];
  const body = `<section class="page-hero"><div class="wrap narrow">
${crumbs(trail)}
<span class="eyebrow">Blog</span>
<h1>Regularização de imóveis explicada com clareza</h1>
<p class="lead">Guias práticos do engenheiro civil Giovani sobre averbação, Habite-se, laudos, financiamento e documentação de imóveis em Foz do Iguaçu e região.</p>
</div></section>
<section class="page-body"><div class="wrap narrow"><div class="cards one">${posts.map(r => `<a class="card glass" href="/blog/${r.slug}/"><span class="tagline">${esc((r.tags && r.tags[0]) || 'Artigo')} · ${fmtDate(r.date)}</span><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p><span class="more">Ler artigo →</span></a>`).join('')}</div></div></section>
${cta('Ficou com dúvida?', 'Fale direto com o engenheiro pelo WhatsApp e tire a sua dúvida sobre regularização.', 'Olá! Vim pelo blog e tenho uma dúvida sobre regularização de imóvel.')}`;
  write('blog/index.html', layout({ origem: 'Blog', title: 'Blog sobre Regularização de Imóveis | Habite Certo', description: 'Artigos sobre regularização de imóveis, averbação, Habite-se, laudos técnicos e obras, escritos por engenheiro civil de Foz do Iguaçu.', urlPath: '/blog/', body, ld: [breadcrumbLd(trail)] }));
  urls.push(['/blog/', gitDate('content/blog') || today, '0.8']);
  const items = posts.map(r => `<item><title>${esc(r.title)}</title><link>${SITE}/blog/${r.slug}/</link><guid>${SITE}/blog/${r.slug}/</guid><pubDate>${new Date(r.date).toUTCString()}</pubDate><description>${esc(r.description)}</description></item>`).join('');
  write('blog/feed.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Blog Habite Certo</title><link>${SITE}/blog/</link><description>Regularização de imóveis em Foz do Iguaçu</description><language>pt-BR</language>${items}</channel></rss>`);
}

// EM CONSTRUÇÃO: página única servida em habitecerto.com.br (o nginx manda todo o resto para cá).
// Usada enquanto o lançamento não é liberado. O site completo fica em habitecerto.dodile.com.br (homologação).
{
  const OFICIAL = 'https://habitecerto.com.br';
  const msg = 'Olá! Vim pelo site habitecerto.com.br e quero um diagnóstico gratuito do meu imóvel.';
  const t = 'Habite Certo Engenharia e Regularizações | Site em construção';
  const d = 'Regularização de imóveis em Foz do Iguaçu com engenheiro civil (CREA-PR 136651/D). Nosso site está em construção: fale com a gente pelo WhatsApp.';
  write('em-construcao/index.html', `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}">
<link rel="canonical" href="${OFICIAL}/">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#0B2545">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(t)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:url" content="${OFICIAL}/">
<meta property="og:image" content="${OFICIAL}/og-image.png?v=3">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/montserrat-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v=${CSS_V}">
<style>
.soon{min-height:100vh;display:grid;place-items:center;padding:40px 20px;text-align:center}
.soon .card{max-width:640px;padding:48px 36px}
.soon .logo{width:min(320px,80%);height:auto;margin:0 auto 28px;display:block}
.soon h1{font-size:clamp(1.8rem,5vw,2.8rem);font-weight:900;text-transform:uppercase;margin:14px 0}
.soon p{color:var(--muted);font-size:1.05rem;margin:0 0 26px}
.soon .ctas{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
.soon small{display:block;margin-top:28px;color:var(--muted);font-size:.85rem}
</style>
</head>
<body>
${bg}
<main class="soon">
  <div class="card glass">
    <img class="logo" src="/assets/logo-habite-certo.png" alt="Habite Certo Engenharia e Regularizações">
    <span class="eyebrow">Site em construção</span>
    <h1>Seu imóvel do jeito certo!</h1>
    <p>Estamos preparando o nosso novo site. Enquanto isso, a gente atende você pelo WhatsApp: regularização de imóveis, averbação, Habite-se, laudos e projetos em Foz do Iguaçu e região.</p>
    <div class="ctas">
      <a class="btn btn-primary" href="${waHref(msg)}" target="_blank" rel="noopener">Falar no WhatsApp</a>
      <a class="btn btn-ghost" href="https://www.instagram.com/habite.certo/" target="_blank" rel="noopener">Ver o Instagram</a>
    </div>
    <small>Eng. Civil Giovani Geraldo da Silva · CREA-PR 136651/D</small>
  </div>
</main>
</body>
</html>
`);
}

// 404, sitemap, robots
write('404.html', layout({ title: 'Página não encontrada | Habite Certo', description: 'Página não encontrada.', urlPath: '/404.html', body: `<section class="page-hero"><div class="wrap narrow"><h1>Página não encontrada</h1><p class="lead">O endereço que você tentou abrir não existe mais ou mudou de lugar.</p><div class="ctas"><a class="btn btn-primary" href="/">Voltar ao início</a><a class="btn btn-ghost" href="/blog/">Ver o blog</a></div></div></section>` }).replace('index, follow', 'noindex'));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u[0]}</loc><lastmod>${u[1]}</lastmod><priority>${u[2]}</priority></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`ok: ${urls.length} páginas (${servicos.length} serviços, ${posts.length} posts)`);
