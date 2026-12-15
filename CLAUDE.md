# Habite Certo — Site institucional

Site de alta conversão + SEO local para a **Habite Certo Engenharia e Regularizações** (Foz do Iguaçu - PR).
Responsável técnico: Eng. Civil Giovani Geraldo da Silva, CREA-PR 136651/D (Foz do Iguaçu e oeste do PR). Instagram: @habite.certo. WhatsApp: +55 45 99996-0366.
Domínio oficial https://habitecerto.com.br (por enquanto só a página "Em construção") · Site completo em homologação: https://habitecerto.dodile.com.br (noindex) · Repositório: https://github.com/Croiser/habite-certo (branch `main`).

## Stack
- Gerador estático próprio: `build.mjs` (Node 22, `marked` + `gray-matter`) gera `dist/`. Comandos: `npm install`, `npm run build`.
- Home: `src/pages/home.html` + JSON-LD em `src/pages/home.ld*.json`. Partes comuns em `src/partials/` (nav, footer, bg).
- Landing pages de serviço: `content/servicos/*.md` (frontmatter: slug, title, description, h1, lead, promise, benefits, steps, faq, related, waMsg). Layout em `lp.mjs`.
- Blog: `content/blog/*.md` (frontmatter: slug, title, description, date, read, tags; `draft: true` oculta). Gera `/blog/`, posts e `/blog/feed.xml`.
- `build.mjs` também gera `sitemap.xml`, `robots.txt`, `404.html`, JSON-LD (Service, FAQPage, BlogPosting, BreadcrumbList).
- CSS/JS/imagens em `public/` (`assets/style.css`, `assets/app.js`, `og-image.png`, `assets/logo-habite-certo.png`, `favicon.ico`, `favicon-48.png`, `favicon-512.png`, `apple-touch-icon.png`). `legacy/` = versão antiga de arquivo único (fora do build).
- Fonte: Montserrat em todo o site, hospedada em `public/assets/fonts/` (woff2 variável 400–900, latin + latin-ext, licença OFL). Sem Google Fonts: a CSP só permite `font-src 'self'`. Visual: glassmorphism, azul-marinho, scroll reveal (desligado com `prefers-reduced-motion`). Brilho do mouse, tilt 3D e faixa rolando foram removidos (menos cara de template); títulos sem caixa-alta. Topo da home: `public/assets/hero-foz.webp` (ilustração de Foz com o marcador). Logo oficial no topo (`src/partials/nav.html`, reaproveitado nas landing pages).
- Atenção YAML: textos com `: ` no frontmatter precisam de aspas.
- Auditoria completa (notas, top 10, roadmap): `docs/AUDITORIA.md`.
- Sem parcerias: o cliente não quer página nem oferta de parceria com corretores/imobiliárias (página `/para-corretores/` removida em 2026-12-09).
- Regra de conteúdo: nada de depoimentos, números, prazos ou garantias que não sejam comprovados pelo cliente.

## Páginas no ar
- `/` home · `/blog/` (4 posts-modelo)
- Páginas avulsas (`src/pages/*.html`, montadas no laço "PÁGINAS AVULSAS" de `build.mjs`): `/checklist-documentos/` (checklist interativo salvo em localStorage, imprimível, envia pelo WhatsApp). Linkada no rodapé (coluna "Para você").
- Landing pages: `/projeto-arquitetonico/` (galeria de renders ilustrativos em `public/assets/projetos/`), `/regularizacao-de-imoveis/`, `/averbacao-de-construcao/`, `/habite-se/`, `/laudos-tecnicos/`, `/execucao-de-obras/`, `/projetos-e-acessibilidade/` (menu enxuto, hero com cartão de diagnóstico, galeria opcional, benefícios, 4 passos, FAQ, CTA e barra fixa de WhatsApp no celular). Galeria: frontmatter `gallery` (src, w, h, alt, cap, big), `galleryTitle`, `galleryNote`, `galleryId`, `galleryMosaic`.
- Cards de Serviços da home: 01 Projeto Arquitetônico (com imagem), 02 Regularização e Averbação (links para regularização, averbação e Habite-se), 03 Laudos, 04 Acessibilidade PCD, 05 Execução de Obras + card de CTA. Habite-se não é mais card (pedido do cliente), mas a página continua.
- Fotos reais de obra ficam só em `/execucao-de-obras/` (mosaico), não na home.

## Infra (VPS Hostinger)
- VPS id `1386409` (AlmaLinux 10, IP `187.77.45.37`), compartilhada com ~15 outros apps. Não mexer nos demais projetos Docker.
- DNS: registro A `habitecerto` -> `187.77.45.37` na zona `dodile.com.br` (Hostinger DNS).
- Projeto Docker `habitecerto` (via MCP/API Hostinger): serviço `builder` (node:22-alpine) clona o GitHub, roda `npm ci` + `node build.mjs`, copia `dist/` para o volume `dist` e `nginx.conf` para o volume `conf`; serviço `site` (nginx:alpine, container `habitecerto-site`) serve o volume na porta host `3200`.
- Domínio `habitecerto.com.br` (titular: Giovani, Registro.br, expira 12/01/2028): DNS do próprio Registro.br, registros A `@` e `www` -> `187.77.45.37`.
- HTTPS: Nginx Proxy Manager (container `nginx-proxy-manager`) tem 2 Proxy Hosts -> `http://187.77.45.37:3200`, ambos com Let's Encrypt, Force SSL e HTTP/2: `habitecerto.dodile.com.br` e `habitecerto.com.br` + `www` (este com HSTS).
- O painel do NPM só escuta em `127.0.0.1:81` na VPS (seguro, não abrir para a internet). Para usar: túnel `ssh -N -L 8181:127.0.0.1:81 root@187.77.45.37` e abrir `http://localhost:8181` (o usuário faz o login).
- `nginx.conf` tem 3 server{}: `habitecerto.com.br` (por enquanto só `dist/em-construcao/index.html`, gerada no `build.mjs`; qualquer outro caminho volta para `/`), o padrão `_` (homologação habitecerto.dodile.com.br, site completo, `X-Robots-Tag: noindex`) e `www.habitecerto.com.br` (301 para o domínio sem www).
- `SITE` em `build.mjs` já é `https://habitecerto.com.br` (canonical, sitemap, og), mesmo na homologação.
- LANÇAMENTO (só quando o usuário mandar): copiar `deploy/nginx-lancamento.conf` por cima de `nginx.conf` (já testado com `nginx -t`), opcionalmente remover o bloco "EM CONSTRUÇÃO" do `build.mjs`, push, reiniciar 2 vezes, conferir e enviar o sitemap ao Search Console.
- Contador de cliques no WhatsApp: `app.js` manda beacon para `/c?p=<página>&b=<botão>`; o nginx do domínio oficial grava só data, página e botão (sem IP) em `/var/log/nginx/wa.log`. Ler: `ssh root@187.77.45.37 docker exec habitecerto-site cat /var/log/nginx/wa.log`. A homologação não conta.
- Backup do site antes das melhorias de SEO/marketing: tag/branch `backup-antes-melhorias-2026-12-15` no GitHub.
- Portas fora de 80/443 não são acessíveis de fora (firewall); só o NPM alcança a 3200.
- Atualizar o site: `git push` na `main` e reiniciar o projeto `habitecerto` (operação `vps_docker_restart`); o `builder` reroda e o nginx serve o conteúdo novo. O restart não espera o builder: se o `nginx.conf` mudou, reinicie 2 vezes para o nginx carregar a conf nova. A API às vezes devolve erro 500 mesmo reiniciando; confira com `vps_docker_containers`.
- Limites da API Hostinger: `vps_docker_create` aceita no máximo 8192 caracteres de compose e NÃO faz `docker build` (por isso o container `builder`). Não existe upload de arquivos nem exec; transcrever arquivos grandes pela conversa corrompe base64 (já causou 502).
- CSS/JS têm cache de 7 dias: `build.mjs` acrescenta `?v=<hash do conteúdo>` em `style.css` e `app.js`, então o navegador baixa a versão nova sozinho a cada deploy.
- `nginx.conf` define os cabeçalhos de segurança (CSP com `script-src 'self'`, HSTS, X-Frame-Options, Permissions-Policy). Sem JS inline nem `onclick`. Não use `add_header` dentro de `location` (anula os do server).
- Nunca guardar credenciais no repositório nem em chat. A senha do NPM foi exposta na conversa e deve ser trocada.

## Identidade
- Cores: navy `#0B2545`, azul `#1E6FD9`, azul claro `#5AB0FF`, amarelo `#FFC93C`.
- Tom: técnico, educativo, confiável. Slogan: "Seu imóvel do jeito certo!" / "Regularize hoje, valorize o futuro".

## SEO
- Palavra-chave principal: "regularização de imóveis Foz do Iguaçu".
- Secundárias: averbação de construção, Habite-se Foz do Iguaçu, engenheiro civil Foz do Iguaçu, laudo técnico, Habite-se/CVCO, acessibilidade PCD. (Financiamento CAIXA foi removido do site.)
- JSON-LD: ProfessionalService/LocalBusiness + FAQPage (manter FAQ visível e schema sincronizados). Canonical/og:url já em habitecerto.dodile.com.br.

## Conversão
- Todos os CTAs usam `.wa-link` com `data-msg` (mensagem pré-preenchida do WhatsApp).
- Origem: cada página tem `<body data-origem="...">` (parâmetro `origem` de `layout()`), e `app.js` acrescenta "(Vim pela página: ...)" à mensagem do WhatsApp para saber quais páginas trazem clientes.
- Quiz de diagnóstico (3 perguntas) na home envia respostas no WhatsApp.

## Pendências (TODO)
- [ ] Trocar a senha do Nginx Proxy Manager (exposta em chat)
- [ ] Foto profissional do Giovani (hoje o card "Quem assina" usa o logo)
- [ ] Galeria de obras (`/execucao-de-obras/#obras`, `public/assets/obras/*.webp`): 4 fotos recortadas do Instagram (640px) + casa concluída. Giovani confirmar que são obras dele e mandar os originais
- [ ] Giovani confirmar se os renders (fachada moderna, capela) são projetos dele (hoje marcados como ilustrativos)
- [ ] Logo em vetor (SVG) para substituir o PNG recortado
- [ ] Depoimentos reais com autorização (hoje a seção só aponta para as avaliações do Google)
- [ ] Textos exclusivos para cada página de serviço e artigos com as perguntas reais do WhatsApp
- [ ] Rodapé com CNPJ, endereço/área, horário, e-mail @habitecerto.com.br e link da consulta pública do CREA-PR (dados do Giovani)
- [ ] Decidir a ordem dos cards: Regularização ou Projeto Arquitetônico em primeiro
- [ ] Giovani revisar textos das landing pages e dos 4 posts (rascunhos sem dados inventados)
- [ ] Converter posts reais do Instagram em artigos do blog
- [ ] Google Business Profile vinculado ao site
- [ ] Enviar `sitemap.xml` ao Google Search Console
- [ ] Lançar o site completo em habitecerto.com.br quando o usuário mandar (hoje: página "Em construção")
- [x] Domínio habitecerto.com.br com HTTPS; Force SSL nos dois domínios; homologação fora do Google
- [x] CREA real (CREA-PR 136651/D) no site e no JSON-LD
- [x] Auditoria aplicada: removidos depoimentos fictícios, números provisórios, "resultado garantido", prazo de 24h e Financiamento CAIXA
- [x] Cabeçalhos de segurança (CSP, HSTS, X-Frame-Options, Permissions-Policy) no ar
- [x] Menu vira botão ☰ abaixo de 1000px; quiz com Voltar/Refazer; hero com animação só em CSS (aparece sem JS) + fallback `<noscript>` para `.reveal`
- [x] Montserrat auto-hospedada em todo o site (sem Google Fonts, LGPD)
- [x] Logo oficial no topo e favicons (ico, png, apple-touch-icon)
- [x] `og-image.png` refeita com o logo oficial (meta usa `?v=2`; ao trocar a imagem, subir a versão em `build.mjs`)
- [x] Limpar projeto `habitecerto-up` e volume `habitecerto_site` na VPS
- [x] Domínio habitecerto.dodile.com.br + DNS + HTTPS
- [x] og-image.png, sitemap.xml, robots.txt, 404
- [x] Landing pages por serviço (6 frentes) e blog com 4 posts-modelo
- [x] Repositório GitHub e deploy na VPS via container builder
