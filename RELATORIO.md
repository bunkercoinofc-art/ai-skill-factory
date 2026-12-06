# SITE 1 — AI Skill Factory (oficial) — Relatório de entrega

**Data:** 05/12/2026 · **Base:** `~/workspace/rebranding-ouro/site-v4/index.html` (v4, já com Destaques/carrossel, Free Trial, login, PT/EN)
**Pasta:** `~/workspace/sites/ai-skill-factory/` — `index.html` (1.678 KB, arquivo único autocontido), `termos.html`, `privacidade.html`, `build_site1.py` (script de build reproduzível)

## O que foi adaptado a partir da base
- Marca: **AI Skill Factory — Arcanora** (título, meta description, nav com logo premium Arcanora embutido, eyebrow "AI SKILL FACTORY · por Arcanora" no hero).
- **Black Edition mantida como marca parceira**, exatamente como esclarecido: "Black Edition — a partner company of AI Skill Factory" no rodapé e "A partner company of AI Skill Factory. Coming soon — in review, not on sale yet." na seção. **Nenhuma afirmação de CNPJ/registro separado** (verificado por busca: zero ocorrências de "Black Edition — CNPJ", "Black Edition Ltda", "Black Edition registrada"). Os 5 produtos Black Edition seguem "IN REVIEW / NOT SUBMITTED", sem botão de compra.
- Rodapé: CNPJ 66.949.885/0001-88, suporte bunkercoinofc@gmail.com, reembolso 7 dias Hotmart, links para `termos.html` e `privacidade.html` (páginas completas na pasta + resumos inline). Termos §4 atualizado: "marca parceira da AI Skill Factory, sem CNPJ ou registro separado".
- **Correção encontrada nos testes:** 19 textos estáticos da base estavam em inglês na primeira pintura (descrições dos 10 produtos Capafy + 5 Black Edition), apesar de `data-pt` correto. Corrigido: textos estáticos reescritos para PT no build (39) + `setLang()` aplicado no carregamento (default PT, respeita escolha salva).

## Conteúdo (verificado contra `destinos.csv` do handoff)
- **8 BR Hotmart:** Visita Clara R$ 47, Giro Pronto R$ 39, Banho em Dia R$ 39, Precifica Claro R$ 39, Ensaio STAR R$ 29, Revisa Já R$ 27, Agenda de Conteúdo R$ 27, Festa no Controle R$ 29 — links `pay.hotmart.com` conferidos um a um no CSV. ("Lote sem Retrabalho", presente no CSV, **não** entra: não faz parte da lista de 8 deste site.)
- **10 Capafy:** STORYFORGE X US$ 1, ClipProof US$ 9, CatalogShot US$ 12, DeckTrace US$ 19, HookRoute US$ 12, ContractBridge US$ 19, SewRelease US$ 9, AirRead US$ 12, ReleaseNote US$ 12, EnvHandoff US$ 14 — links `capafy.ai/agent/...` conferidos no CSV. Nenhuma URL inventada.
- **Destaques (carrossel horizontal):** 6 cards — STORYFORGE X primeiro (selo ★ MAIS VISITADO + selo ✦ TESTE GRÁTIS com link para a demo `https://arcanora-ferramentas.lightbookmark2.chatgpt.site/en/#try`), Visita Clara, ClipProof, ContractBridge, DeckTrace, Giro Pronto. Setas laterais (desktop), dots, autoplay 4,5 s com pausa na interação, arrastar com o mouse / toque nativo. **Sem promessa de "7 dias"**: o selo é só "TESTE GRÁTIS" ligando para a demo (a Capafy não oferece trial).
- Preço exibido **antes** do botão de compra em todos os 24 cards com checkout (6 carrossel + 8 BR + 10 EN). Checkout em 1 clique (link direto Hotmart/Capafy).
- Login/cadastro/recuperar senha: modal com 3 abas, campo nome só no cadastro, senha some na recuperação; hCaptcha **grátis** com placeholder de sitekey (`SUA_SITEKEY`, script `js.hcaptcha.com` comentado) + grade demo local de 9 imagens (5 categorias) com alternativa em áudio citada no texto. Tudo marcado como DEMO local — conta não é criada sem backend.
- Tradução PT/EN completa na página principal: 76 elementos com `data-pt`/`data-en` pareados; idioma salvo em `localStorage`.
- Imagens: 41 data URIs base64 embutidas (logo Arcanora, hero, 25 moedas premium, banners de seção); **zero `src` relativo**. Fonte Cinzel (títulos/preços), gradiente Gemini, dourado/preto.

## Testes
### Auditoria de conteúdo (Python + BeautifulSoup, contra `destinos.csv`)
- **52/52 PASS** após a correção (antes: 72 checks, 0 falhas de conteúdo — a divergência PT/EN estática foi achada na inspeção visual e coberta por check novo).
- Cobre: 18 produtos presentes com preço exato e link presente no CSV; carrossel começa com STORYFORGE X; trial link correto; ausência de "7-day trial"/"7 dias grátis"; CNPJ, e-mail, reembolso, links termos/privacidade, wording de parceria, ausência de CNPJ da Black Edition, pares PT/EN completos, preço antes do botão, placeholder hCaptcha, abas de auth.

### Navegador real — Chromium headless 158 via CDP (não havia binário headless funcional direto; o Chrome exige a política WebGL da Hatch — resolvido com `--hatch-webgl-allowed-domains-file` + SHA-256)
- **390 / 768 / 1920 px:** sem overflow horizontal (`scrollWidth == clientWidth`), 29 cards, 41 imagens, **0 imagens quebradas**, 0 erros JS da página, título correto, H1 presente.
- **Interações (as 3 larguras):** troca PT→EN altera os textos e volta; modal abre, aba "Criar conta" mostra o campo nome, submit exibe o captcha com 9 tiles; seta "próximo" do carrossel avança (scrollLeft 0 → 342) nas 3 larguras; 6 dots.
- **Screenshots verificados visualmente:** hero 390/768/1920, carrossel 390 e 1920, rodapé 390 — sem texto sem formatação, sem sobreposição (nav em 768 quebra os links em 2 linhas, sem overlap; setas do carrossel fora dos cards no desktop, ocultas no mobile).
- **Único ruído de rede:** 3× `ERR_TUNNEL_CONNECTION_FAILED` ao buscar a fonte Cinzel no Google Fonts (rede externa bloqueada nesta VM). Fallback aplicado: Georgia/serif — layout intacto. Em rede normal a Cinzel carrega.

## Limites / não feito
- Nada publicado no site oficial — só laboratório (arquivo local + link de armazenamento abaixo).
- Login/cadastro são **demo local**: sem backend, nenhuma conta é criada e nenhum e-mail é enviado; hCaptcha real exige sitekey gratuita + backend (placeholder documentado no código).
- Termos/privacidade são páginas em PT-BR (documentos legais); a tradução PT/EN completa cobre a página principal.
- Preços e links são os confirmados em 05/12/2026 no `destinos.csv`; checkout real não foi testado (compra não faz parte do escopo).

## Link final
- **Site (arquivo único, 1,7 MB):** https://muse.ai/files/1487091197812257/4678780292405192/5v882wbn9rlc8ozt26zoe4xk/index.html
- Expira em **07/12/2026 16:52 UTC** (link temporário do armazenamento Muse; qualquer pessoa com o link pode abrir). Para uso permanente, publicar o conteúdo de `~/workspace/sites/ai-skill-factory/` no hosting oficial quando Guilherme aprovar.
- `termos.html` e `privacidade.html` estão na pasta do workspace; no link acima, os resumos inline do rodapé cobrem o conteúdo (os links relativos só funcionam com a pasta completa).
