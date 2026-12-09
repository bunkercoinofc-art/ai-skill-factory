# Telemetria gratuita e UTM — AI Skill Factory (PREPARACAO, sem token real)

> Estado atual: **inerte**. `assets/analytics.js` existe, mas
> `data-site-id=""` em `index.html` e `loja/index.html` — nenhum
> beacon e carregado, nenhuma requisicao de telemetria e feita,
> nenhum cookie proprio e criado. Este documento e o roteiro de
> ativacao futura pelo titular. Nada aqui foi ativado.

Provedor previsto: **Cloudflare Web Analytics** (manual via beacon),
gratuito, sem cookies proprios no nosso codigo, pensado para
metricas agregadas (pageviews/visitas), nao para identificar pessoas.

## 1. Como ativar (decisao do titular, etapa futura)

1. No dashboard Cloudflare (conta do projeto `ai-skill-factory`,
   plano gratuito, sem produto pago), abrir **Web Analytics** e
   criar/inspecionar a propriedade do site
   `https://ai-skill-factory.pages.dev`.
2. Copiar o **token do beacon** fornecido pelo dashboard.
   - Esse token aparece no codigo-fonte da pagina quando ativado;
     nao e uma chave de API secreta, mas **nesta etapa de preparacao
     nenhum token real deve ser commitado** — so preencher na
     ativacao, apos revisao.
3. Preencher `data-site-id="<token>"` **somente** nos dois scripts
   ja preparados:
   - `index.html` → `<script defer data-site-id="" src="assets/analytics.js"></script>`
   - `loja/index.html` → mesmo snippet (antes de `</body>`)
   - **Atencao ao caminho em `/loja/`:** o snippet literal
     `assets/analytics.js` resolve, a partir de `/loja/`, para
     `/loja/assets/analytics.js`. Antes de ativar, trocar para
     `../assets/analytics.js` nessa pagina (ou copiar o loader).
     Com o token vazio o efeito atual e apenas um 404 inerte.
4. Publicar pela ordem reversivel em `tools/CLOUDFLARE-DEPLOY.md`
   (branch `cloudflare-pages-migration` = producao Cloudflare),
   conferir no dashboard se a visita de teste aparece e conferir
   que preco/checkout nao mudaram.
5. Rollback da telemetria: esvaziar `data-site-id` (volta ao
   estado inerte) ou remover a tag. Nenhum outro arquivo depende
   do loader.

O loader (`assets/analytics.js`) so injeta
`https://static.cloudflareinsights.com/beacon.min.js` com
`data-cf-beacon={"token": ...}` se `data-site-id` estiver presente
e nao vazio no script chamador. Sem token, formato invalido ou
qualquer erro: nao injeta nada e nao quebra a pagina. Ele nao usa
cookies, `localStorage`, fingerprint nem tracker proprio.

## 2. Privacidade e consentimento (antes de ativar)

- **Sem cookies/trackers proprios** neste codigo: nenhum cookie e
  criado por nos; nenhum dado pessoal e enviado por este loader
  alem do que o beacon padrao da Cloudflare coleta para metricas
  agregadas do site.
- **Nao enviar PII:** nunca colocar e-mail, nome, telefone ou
  identificador de cliente em URL, UTM ou `data-*`.
- **Atualizar `privacidade.html` antes da ativacao:** a secao 8
  atual fala em GitHub Pages registrar acessos; com Cloudflare
  como primario e Web Analytics ativo, o texto deve mencionar a
  Cloudflare/Web Analytics (metricas agregadas, sem cookie proprio
  nosso), a finalidade (medir visitas para melhorar paginas) e o
  canal de direitos (LGPD, contato ja publicado no site). Nao
  ativar antes dessa revisao de texto — decisao do titular.
- Logs/metricas comerciais (Hotmart/Capafy/Kiwify) seguem nas
  plataformas de checkout; este site nao coleta senha nem dado de
  pagamento (ver resumo de privacidade ja publicado).

## 3. Convencao UTM para campanhas futuras

UTM vai **somente no link divulgado** (bio, post, video, mensagem).
Nunca entra em canonical, `og:url`, sitemap ou `robots.txt` —
esses permanecem limpos (`https://ai-skill-factory.pages.dev/...`).
Nomes em minusculas, sem espaco; `utm_campaign` com o slug do
produto/tema + ciclo curto.

| Canal | `utm_source` | `utm_medium` | Exemplo de link |
|---|---|---|---|
| Instagram (bio/post/story) | `instagram` | `organic` (ou `social` em anuncio futuro) | `https://ai-skill-factory.pages.dev/?utm_source=instagram&utm_medium=organic&utm_campaign=visita-clara_lancamento` |
| TikTok (bio/video) | `tiktok` | `organic` | `https://ai-skill-factory.pages.dev/loja/?utm_source=tiktok&utm_medium=organic&utm_campaign=primeira-venda-24h_lancamento` |
| YouTube (descricao/fixado) | `youtube` | `video` | `https://ai-skill-factory.pages.dev/produtos/visita-clara/?utm_source=youtube&utm_medium=video&utm_campaign=visita-clara_demo` |
| WhatsApp (status/lista) | `whatsapp` | `messaging` | `https://ai-skill-factory.pages.dev/loja/?utm_source=whatsapp&utm_medium=messaging&utm_campaign=catalogo_lancamento` |

Regras:

- Um link por canal/campanha; nao reutilizar a mesma UTM em dois
  canais (impossivel atribuir depois).
- Landing pode ser raiz, `/loja/` ou a pagina do produto — registrar
  qual no controle da campanha.
- Guardar a planilha/lista de links publicados (data, canal, UTM
  completa, destino). Sem esse registro, a UTM nao vira evidencia.
- Limitacao honesta: o beacon padrao mede pageviews da visita;
  UTMs ajudam a identificar a landing da campanha, mas nao provam
  venda. Venda so e confirmada na plataforma de checkout.

## 4. Funil mensuravel (sem inventar numeros)

```text
impressao/alcance na rede social (dashboard da propria rede)
  -> visita ao site (Cloudflare Web Analytics: visitas/pageviews
     da landing, idealmente com UTM registrada)
    -> visita ao produto (/loja/<produto>.html ou /produtos/<slug>/)
      -> clique para checkout (saida para hotmart/kiwify/capafy;
         o beacon padrao NAO confirma o clique como evento —
         nao tratar pageview como clique)
        -> checkout na plataforma (Hotmart / Kiwify / Capafy)
          -> venda CONFIRMADA somente no dashboard da plataforma
```

Como medir cada etapa, sem estimativa:

| Etapa | Fonte de verdade | O que registrar |
|---|---|---|
| Impressao | Plataforma social (Instagram/TikTok/YouTube/WhatsApp) | Alcance/impressoes do post/video, data, link com UTM |
| Visita | Cloudflare Web Analytics (apos ativacao) | Visitas e pageviews por periodo e por URL de entrada |
| Produto | Cloudflare Web Analytics | Pageviews das URLs de produto/loja no mesmo periodo |
| Clique | Hoje: nao instrumentado como evento; registrar apenas como etapa nao medida ate decisao propria em contrario | Nao inventar taxa de clique |
| Checkout/venda | Dashboard Hotmart, Kiwify ou Capafy | Pedidos/vendas confirmadas pela plataforma, por produto e periodo |

Taxa so e calculada quando numerador e denominador foram medidos
no mesmo periodo e pela mesma fonte declarada (ex.: visitas da
landing com UTM X → vendas confirmadas atribuidas com cautela,
dizendo "campanhas UTM coincidentes", nao "causa comprovada").
Relatorio semanal sugerido (planilha simples, sem numeros neste
documento): periodo | canal/UTM | destino | impressoes | visitas |
produto | cliques (se um dia medido) | vendas confirmadas na
plataforma | observacao. Campos sem medicao ficam "nao medido".

## 5. O que NAO fazer

- Nao colocar token real neste repositorio durante a preparacao.
- Nao adicionar cookie, pixel ou tracker novo sem atualizar a
  politica de privacidade e sem decisao expressa do titular.
- Nao alterar preco, produto ou link de checkout por causa de
  telemetria/UTM.
- Nao anunciar taxa de conversao sem as duas pontas medidas.
