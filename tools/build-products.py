"""Build the international storefront, bio links and individual product pages.
No external dependencies. Run before committing static files for both hosts.
"""
import json, re
from pathlib import Path
from html import escape as esc
from urllib.parse import urlparse

ROOT=Path(__file__).resolve().parents[1]
BASE='https://ai-skill-factory.pages.dev/'
def read(name):
    return json.loads((ROOT/'assets/data'/name).read_text('utf-8'))
def write(path, text):
    (ROOT/path).write_text(text.strip()+'\n','utf-8')
def data(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
products=read('products.json')['products']
copy=read('copy.json')
transcripts=read('transcripts.json')
names='QuoteSplice|ShelfMotion|VitraBloom|STORYFORGE X|EnvHandoff|ReleaseNote Matrix|AirRead Packet|SewRelease Gate|ContractBridge|HookRoute Preflight|DeckTrace Studio|CatalogShot Studio|ClipProof Studio|IMMORTAL|MERCHANT X|GENESIS LAB|AEGIS X|Venue Replay Lab'.split('|')
slugs='quotesplice shelfmotion vitrabloom storyforge-x envhandoff releasenote-matrix airread-packet sewrelease-gate contractbridge hookroute-preflight decktrace catalogshot clipproof immortal merchant-x genesis-lab aegis-x venue-replay-lab'.split()
colors='7c5cff 2fbf9b e08a3c 3176f5 10c9ae 837af7 23c591 ec7c67 238bf7 8248f0 ba4bcc ec9127 189ed6 f01552 0cb783 b39ae7 70bdef f3943c'.split()
items={p['slug']:p for p in products}
assert len(products)==18 and set(slugs)==set(copy)==set(items)
categories={'all':('grid-2x2','All tools','Todas'),'media':('clapperboard','Content & media','Criação e mídia'),'dev':('code-xml','Development','Desenvolvimento'),'ops':('workflow','Operations','Operações'),'research':('flask-conical','Research','Pesquisa'),'black':('gem','Black Edition','Black Edition')}
order='quotesplice shelfmotion vitrabloom storyforge-x contractbridge decktrace catalogshot envhandoff hookroute-preflight clipproof releasenote-matrix airread-packet sewrelease-gate immortal merchant-x genesis-lab aegis-x venue-replay-lab'.split()
assert sorted(order)==sorted(slugs)
catalog={}
for k,n,c in zip(slugs,names,colors):
    item=items[k]
    href=item['capafy']['purchaseUrl']
    price=item['price']['amount']
    assert item['price']['currency']=='USD' and price>0
    assert urlparse(href).netloc=='capafy.ai' and urlparse(href).path.endswith('/'+item['id']) and '?ct=asf_web_' in href and href.startswith('https:')
    assert (ROOT/f'assets/products/marks/{k}.webp').is_file()
    catalog[k]=dict(name=n,price=price,id='capafy-'+item['id'],url=href,color='#'+c,cat=copy[k]['category'],black=bool(item['collection']))
# Preserve bag entries from the Brazilian storefront without merging currencies.
for f in sorted((ROOT/'produtos').glob('*/index.html')):
    html=f.read_text()
    code=re.search(r'href="(https://pay.hotmart.com/([a-zA-Z0-9]+))"',html)
    if code:
        name=re.search('<h1>(.*?)</h1>',html)[1]
        amount=re.search(r'class="offer">R[$] ([0-9,]+)',html)[1]
        catalog[f.parent.name]=dict(name=name,br=True,price=float(amount.replace(',','.')),url=code[1],id='hotmart-'+code[2])
def i(name):
    return f'<svg class="ic" aria-hidden="true"><use href="{pre}assets/brand/icons.svg#{name}"/></svg>'
def t(en,pt):
    if page!='home':return esc(pt if br else en)
    return f'<span data-pt="{esc(pt)}">{esc(en)}</span>'
def price(k):
    return f"${catalog[k]['price']:g}"
def detail(k):
    return pre+'produtos/'+k+'/'+('pt.html' if br else '')
def mark(k):
    return pre+'assets/products/marks/'+k+'.webp'
def head(path,title,desc,og='og-image.png',schema=None):
    url=BASE+path
    alt=url.removesuffix('pt.html')
    pt=alt+('pt.html' if page=='product' else '?lang=pt')
    return f"""<!doctype html>
<html lang="{'pt-BR' if br else 'en'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><meta name="robots" content="index,follow">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{alt}"><link rel="alternate" hreflang="x-default" href="{alt}">
{f'<link rel="alternate" hreflang="pt-BR" href="{pt}">' if page!='bio' else ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="AI Skill Factory">
<meta property="og:url" content="{url}"><meta property="og:image" content="{BASE+og.removeprefix(BASE)}"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#050913">
<link rel="icon" href="{pre}assets/brand/favicon-64.png"><link rel="preload" href="{pre}assets/brand/inter.woff2" as="font" type="font/woff2" crossorigin>
{'<link rel="preload" as="image" href="assets/brand/stage.webp">' if page=='home' else ''}
<link rel="stylesheet" href="{pre}assets/storefront.css">
<script type="application/ld+json">{data(schema or dict())}</script>
</head>
<body data-page="{page}" data-root="{pre}">
"""
def brand():
    return f'<a class="brand" href="{pre or "./"}"><span class="logo"><img src="{pre}assets/brand/symbol.webp" width="1024" height="1024" alt=""></span>SKILL FACTORY AI</a>'
def nav():
    root=pre
    return f"""
<a class="skip" href="#conteudo">{t('Skip to content','Ir ao conteúdo')}</a>
<header class="bar"><nav class="wrap" id="storeNav" aria-label="{'Principal' if br else 'Main'}">
{brand()}
<div id="storeLinks">
<a href="{root}#en">{t('Catalog','Catálogo')}</a>
<a href="{root}#demo">{t('Live demo','Demonstração')}</a>
<a href="{root}#como-comprar">{t('How it works','Como funciona')}</a>
<a href="{root}#suporte">{t('Support','Suporte')}</a>
<a class="authbtn" href="{root}#conta">{t('My orders','Meus pedidos')}</a>
<div class="prefs js"><button id="themeBtn" aria-label="Light / dark">{i('sun')}{i('moon')}</button>
<div class="lang"><button data-lang="en" lang="en" aria-label="English">EN</button><button data-lang="pt" lang="pt-BR" aria-label="Português">PT</button></div></div>
</div>
<div class="navtools js">
<button id="saved" title="Saved tools" aria-label="Saved tools" aria-pressed="false">{i('bookmark')}<span hidden></span></button>
<button id="bag" title="Shopping bag" aria-label="Shopping bag">{i('shopping-bag')}<span hidden></span></button>
<button id="storeMenu" aria-label="Menu" aria-controls="storeLinks" aria-expanded="false">{i('menu')}{i('x')}</button></div>
</nav></header>
<noscript><style>#storeLinks{{display:flex;position:static;flex-wrap:wrap}}nav{{flex-wrap:wrap}}.bar{{position:static}}</style></noscript>"""
def end():
    return f"""
<footer id="rodape"><div class="wrap">
<div class="tail">{brand()}
<div><a href="{pre}#en">{t('Catalog','Catálogo')}</a><a href="{pre}#conta">{t('My orders','Meus pedidos')}</a><a href="{pre}#faq">FAQ</a><a href="https://www.instagram.com/skillfactoryai/">{i('instagram')} @skillfactoryai</a></div></div>
<div class="tail"><small>© 2026 AI Skill Factory · Arcanora</small><div>
<a href="{pre}termos.html">{t('Terms','Termos')}</a><a href="{pre}privacidade.html">{t('Privacy','Privacidade')}</a>
<a href="{pre}ferramentas/calculadora-de-preco-de-venda/">{t('Pricing calculator (PT)','Calculadora de preços')}</a><a href="{pre}ferramentas/calculadora-custo-de-aluguel/">{t('Rent calculator (PT)','Calculadora de aluguel')}</a><a id="br" href="{pre}loja/">{t('Brazil store','Loja Brasil')} {i('arrow-up-right')}</a>
<a href="#conteudo">{t('Back to top','Início')} {i('arrow-up')}</a></div></div>
</div></footer>
<dialog id="cartDialog" aria-labelledby="bagTitle"><div class="row"><h2 id="bagTitle">{t('Your bag','Sua sacola')}</h2><button data-close aria-label="Close">{i('x')}</button></div><div id="cartContent"></div></dialog>
<dialog id="compareDialog" aria-labelledby="compareTitle"><div class="row"><h2 id="compareTitle">{t('Compare tools','Comparar')}</h2><button data-close aria-label="Close">{i('x')}</button></div><div id="comparison"></div></dialog>
<div role="status" id="toast"></div>
<script id="catalogData" type="application/json">{data(catalog)}</script>
<script defer src="{pre}assets/storefront.js"></script></body></html>"""
def save(k):
    return f'<button class="save sq js" data-save="{k}" aria-label="Save {catalog[k]["name"]}" aria-pressed="false">{i("bookmark")}</button>'
def cart(k):
    return f'<button class="basket sq js" data-cart="{k}" aria-label="Add {catalog[k]["name"]} to bag">{i("shopping-bag")}</button>'
def card(k):
    v=catalog[k];n=v['name'];c=copy[k]
    keywords=' '.join(x[field] for x in (c['en'],c['pt']) for field in ('line','keywords','output'))
    return f"""<article class="card" style="--hue:{v['color']}" data-slug="{k}" data-en-spec="{esc(c['en']['limit'])}" data-pt-spec="{esc(c['pt']['limit'])}" data-search="{esc(keywords)}">
<div class="portrait"><a class="product-detail-link" href="{detail(k)}" aria-label="{n}"><img src="{mark(k)}" width="900" height="900" alt="" loading="lazy"></a>
{save(k)}{'<small class="edition">'+i('gem')+' Black Edition</small>' if v['black'] else ''}</div>
<div class="copy"><div class="row"><h3><a class="product-name-link" href="{detail(k)}">{n}</a></h3><b>{price(k)}</b></div>
<p>{t(c['en']['line'],c['pt']['line'])}</p>
<div class="actions"><a href="{detail(k)}" class="view">{t('View tool','Ver detalhes')} {i('arrow-right')}</a><a href="{v['url']}" class="view primary"><span data-pt="Comprar na Capafy · {price(k)}">Buy on Capafy · {price(k)}</span></a>{cart(k)}</div>
<button data-compare="{k}" aria-pressed="false" class="compare js">{i('scale')} {t('Compare','Comparar')}</button></div></article>"""
def hero():
    return f"""<section class="hero" aria-labelledby="headline">
<div class="visual"><img class="stage" src="assets/brand/stage.webp" alt="" fetchpriority="high" width="1942" height="809"><div class="emblem"><img src="assets/brand/symbol.webp" width="1024" height="1024" alt="" fetchpriority="high"></div></div>
<div class="wrap"><div class="intro">
<div class="eyebrow"><span></span>{t('Digital tool store','Loja de ferramentas digitais')}</div>
<h1 id="headline">{t('AI tools for','IA para')}<br><em>{t('real projects.','projetos reais.')}</em></h1>
<p>{t('Catch plot holes, trace slide claims and check API changes. Try a free example before you buy.','Confira roteiros, fontes de slides e mudanças de API. Teste um exemplo grátis antes de comprar.')}</p>
<div class="hero-actions"><a class="cta primary" href="#en">{t('Explore tools','Ver ferramentas')}{i('arrow-right')}</a><a class="cta glass" href="produtos/storyforge-x/?ref=hero#storyboard">{i('play')}{t('Create a storyboard','Criar storyboard')}</a></div></div></div>
</section>"""
def social_links():
    """Offer direct links even when an in-app browser omits the referring URL."""
    picks=[]
    for k in ('decktrace','contractbridge','storyforge-x'):
        name=catalog[k]['name']
        url=detail(k)+'?ref=instagram_panel'
        picks.append(f'<a href="{url}"><img src="{mark(k)}" width="900" height="900" alt=""><span>{name}<small>{price(k)} USD</small></span>{i("arrow-up-right")}</a>')
    return f"""<section id="instagram" aria-labelledby="instagramTitle"><div class="wrap reelLinks">
<h2 id="instagramTitle"><a href="links-ai-skill-factory/">{i('instagram')}{t('From Instagram · All 12','Do Instagram · Ver os 12')}{i('chevron-right')}</a></h2>
<div>{''.join(picks)}</div></div></section>"""
def grid():
    buttons=''.join(f'<button data-category="{key}" aria-pressed="{str(key=="all").lower()}">{i(icon)}{t(a,b)}</button>' for key,(icon,a,b) in categories.items())
    return f"""<section class="wrap catalog" id="en" aria-labelledby="listTitle"><div id="toolbar">
<div class="row heading"><h2 id="listTitle">{t('Tool catalog','Catálogo')} <span id="count" aria-live="polite">18</span></h2>
<div class="searchbox js"><div class="search">{i('search')}<input id="searchInput" type="search" maxlength="100" autocomplete="off" aria-label="Search tools" placeholder="Search tools…"><button type="button" aria-label="Clear search" id="clearSearch" hidden>{i('x')}</button></div>
<label class="sort">{i('arrow-up-down')}<select id="sort" aria-label="Sort tools"><option value="featured" data-pt="Destaques">Featured</option><option value="low" data-pt="Menor preço">Price ↑</option><option value="high" data-pt="Maior preço">Price ↓</option><option value="alpha">A–Z</option></select></label></div></div>
<div class="categories js">{buttons}</div>
<div class="filter-msg" hidden><strong></strong><button data-reset>{t('Clear filters','Limpar filtros')}</button></div>
</div>
<div class="grid">{''.join(card(k) for k in order)}</div>
<div class="empty" hidden><h3></h3><p></p><button class="cta" data-reset>{t('Show all tools','Mostrar todas')}</button></div>
<div id="compareTray" hidden><button class="primary cta" id="showCompare">{t('Compare','Comparar')} <span></span></button><button id="clearCompare" aria-label="Clear comparison">{i('x')}</button></div>
<p class="note">{t('Prices in USD. Check the current price and access terms on Capafy before you pay.','Preços em USD. Confirme o valor e os termos de acesso na Capafy antes de pagar.')}</p></section>"""

def extra():
    trio=[('compass','Choose a tool','Escolha','Compare examples, inputs and software requirements.','Compare exemplos, dados de entrada e requisitos.'),('shopping-bag','Buy on Capafy','Compre na Capafy','Review the listing, price and access terms. Each tool has its own checkout.','Confira o preço e os termos. Cada ferramenta tem seu próprio checkout.'),('package','Open your purchase','Acesse a compra','Follow the instructions in your Capafy account or confirmation email.','Siga as instruções na conta da Capafy ou no e-mail de confirmação.')]
    steps=''.join(f'<li>{i(ic)}<h3>{t(a,b)}</h3><p>{t(x,y)}</p></li>' for ic,a,b,x,y in trio)
    faq=[
     ('Do I need to code?','Preciso programar?','Some tools run as local HTML files in a browser. Others require Python. Each product page lists the setup you need.','Algumas ferramentas rodam no navegador como arquivos HTML locais. Outras exigem Python. Consulte os requisitos na página do produto.'),
     ('Can I preview a tool?','Posso experimentar?', 'Try the free STORYFORGE X example above. The DeckTrace Studio, STORYFORGE X and ContractBridge pages also include short walkthroughs.','Teste o exemplo gratuito do STORYFORGE X acima. DeckTrace Studio, STORYFORGE X e ContractBridge também têm vídeos curtos.'),
     ('What is Black Edition?','O que é a Black Edition?', 'A partner collection of five specialized tools for research, lead review and workflow testing. You can view each listing on Capafy.', 'Uma coleção parceira de cinco ferramentas para pesquisa, revisão de leads e testes de fluxos de trabalho. Veja cada oferta na Capafy.'),
     ('How do refunds work?','Como pedir reembolso?','Check the terms on your purchase platform and use its order support. For help locating your order, email us with the product name. Never send passwords or card details.','Consulte os termos e o suporte na plataforma de compra. Se precisar de ajuda, envie um e-mail com o nome do produto. Nunca envie senhas nem dados do cartão.')]
    questions=''.join(f'<details><summary>{t(a,b)}{i("plus")}</summary><p>{t(x,y)}</p></details>' for a,b,x,y in faq)
    black=''.join(f'<a href="{detail(k)}" aria-label="{catalog[k]["name"]}"><img src="{mark(k)}" width="900" height="900" loading="lazy" alt=""></a>' for k in order if catalog[k]['black'])
    return f"""
<section class="wrap collection" id="black"><div><div class="eyebrow">{i('gem')}{t('Partner collection','Coleção parceira')}</div><h2>Black Edition</h2>
<a class="goto" href="?category=black#en">{t('Explore all five tools','Conhecer as cinco ferramentas')} {i('arrow-right')}</a></div>
<div class="lineup">{black}</div></section>
<section id="demo" class="wrap panel">
<div><div class="eyebrow">{i('sparkle')}{t('Interactive example','Exemplo interativo')}</div>
<h2>{t('Can you spot the plot hole?','Descubra o erro na história')}</h2><p>{t('In this story, the harbor bell can only ring at low tide. The script says it rings in scene four. Try changing the tide.','Nesta história, o sino do porto só pode tocar na maré baixa. Ele toca na cena quatro. Experimente mudar a maré.')}</p>
<a href="produtos/storyforge-x/" class="goto">{t('Explore STORYFORGE X','Conhecer STORYFORGE X')} {i('arrow-right')}</a></div>
<div class="demoBox"><div class="row"><h3>{t('Scene 04 · The harbor','Cena 04 · O porto')}</h3><img src="{mark('storyforge-x')}" width="54" height="54" loading="lazy" alt=""></div>
<label for="demoTide">{t('When does the bell ring?','Quando o sino toca?')}</label>
<select id="demoTide"><option value="high" data-pt="Na maré alta">At high tide</option><option value="low" data-pt="Na maré baixa">At low tide</option></select>
<button id="demoCheck" class="cta primary js">{t('Check continuity','Verificar coerência')}{i('arrow-right')}</button>
<p id="demoResult" role="status"></p>
<details><summary>{t('Compare your own scene','Comparar sua própria cena')}{i('plus')}</summary>
<form id="ruleForm"><label>{t('Required condition','Condição exigida')}<input required maxlength="100" id="demoRule"></label><label>{t('Condition in the scene','Condição na cena')}<input required maxlength="100" id="demoActual"></label><button class="cta">{t('Compare text','Comparar texto')}</button><p id="ruleResult" role="status"></p></form></details>
<small>{t('A simple local rule check. The full tool is sold separately.','Verificação local simples. A ferramenta completa é vendida separadamente.')}</small><noscript>Only low tide matches the rule.</noscript></div></section>
<section id="como-comprar" class="wrap steps"><h2>{t('How it works','Como funciona')}</h2><ol>{steps}</ol></section>
<section class="wrap help"><div id="faq"><h2>{t('Common questions','Perguntas frequentes')}</h2>{questions}</div>
<div><section id="conta"><h2>{t('My orders','Meus pedidos')}</h2><p>{t('Use the same account you used at checkout. For Brazilian products, check your Hotmart or Kiwify receipt.','Use a conta da compra. Para produtos brasileiros, confira o recibo da Hotmart ou Kiwify.')}</p>
<a href="https://capafy.ai/" class="goto">{t('Open Capafy','Abrir Capafy')} {i('arrow-up-right')}</a></section>
<section id="suporte"><h2>{t('Need help?','Precisa de ajuda?')}</h2><a href="mailto:skillfactoryai@gmail.com" class="goto">{i('mail')} skillfactoryai@gmail.com</a>
<button class="js copyEmail">{t('Copy email','Copiar e-mail')}</button></section></div></section>"""
def sample(k):
    if k not in ('decktrace','contractbridge','storyforge-x'):return ''
    if k=='storyforge-x':
        title=t('Catch a plot hole','Encontre uma falha no roteiro')
        hint=t('Mara opens the vault before she learns the code. Change either scene number to fix the timeline.','Mara abre o cofre antes de saber a senha. Altere uma das cenas para corrigir a sequência.')
        fields=[(t('Character','Personagem'),'Mara'),(t('Learns the code in scene','Aprende a senha na cena'),'4'),(t('Opens the vault in scene','Abre o cofre na cena'),'2')]
        payoff=t('Keep track of more characters and world rules with STORYFORGE X.','Organize mais personagens e regras do seu universo com STORYFORGE X.')
    elif k=='decktrace':
        title=t('Check a slide claim','Confira uma afirmação')
        hint=t('Compare two values for the same metric. Add a source so a reviewer can trace your calculation.','Compare dois valores do mesmo indicador. Inclua a fonte para que outra pessoa possa conferir a conta.')
        fields=[(t('Previous sales (units)','Vendas anteriores (unidades)'),'100'),(t('Current sales (units)','Vendas atuais (unidades)'),'112'),(t('Source reference (optional)','Referência da fonte (opcional)'),'' )]
        payoff=t('Turn a structured JSON brief into an editable deck and evidence register with DeckTrace Studio.','Transforme um roteiro em JSON em slides editáveis com registro de fontes no DeckTrace Studio.')
    else:
        title=t('Test a field rename','Teste a troca de um campo')
        hint=t('Checkout still sends user_id. Change the field it sends to match the new contract.','O Checkout ainda envia user_id. Altere o campo enviado para atender ao novo contrato.')
        fields=[(t('App','Aplicativo'),'Checkout'),(t('Field sent','Campo enviado'),'user_id'),(t('Field required','Campo obrigatório'),'customer_id')]
        payoff=t('Map multiple consumers and generate migration checklists from local JSON with ContractBridge.','Mapeie consumidores e gere listas de migração a partir de JSON local com ContractBridge.')
    inputs=''
    for j,(label,value) in enumerate(fields):
        number=(k=='decktrace' and j<2) or (k=='storyforge-x' and j>0)
        kind=('type="number" step="1" max="999999999" min="'+('0' if k=='decktrace' and j==1 else '1')+'"') if number else 'type="text" maxlength="85"'
        inputs+=f'<label>{label}<input {kind} autocomplete="off" value="{value}"></label>'
    return f"""<section class="trial js" id="try" data-tool="{k}" aria-labelledby="tryTitle">
<div><div class="eyebrow">{i('sparkle')}{t('Free interactive sample','Exemplo interativo gratuito')}</div>
<h2 id="tryTitle">{title}</h2><p>{hint}</p><div class="trialFields">{inputs}</div>
<small>{t('Runs in your browser. Your entries stay on this device.','Os dados ficam no seu dispositivo. A simulação roda no navegador.')}</small></div>
<div class="trialCard"><div class="row"><h3>{t('Your worksheet','Sua ficha')}</h3><button class="startOver">{t('Reset','Restaurar')}</button></div>
<p role="status" aria-atomic="true" class="answer"></p>
<button class="cta getNotes">{t('Download free worksheet','Baixar ficha grátis')} · TXT</button>
<div class="nextStep"><p>{payoff}</p><a class="goto" href="{catalog[k]['url']}?utm_source=ai_skill_factory&amp;utm_medium=referral&amp;utm_campaign=free_samples&amp;utm_content={k}">{t('View on Capafy','Ver na Capafy')} · {price(k)} USD {i('arrow-up-right')}</a></div></div></section>"""

def storyboard():
    shots=[
      ('wide',t('Wide shot','Plano geral'),t('A traveler in an orange jacket on a pier beneath a full moon.','Uma pessoa de jaqueta laranja em um píer sob a lua cheia.')),
      ('shoulder',t('Over the shoulder','Sobre o ombro'),t('Moonlight on the lake beyond the orange hood.','Luz da lua sobre o lago, vista por cima do capuz laranja.')),
      ('detail',t('Insert shot','Plano detalhe'),t('A hand holding a wet brass compass.','Uma mão segura uma bússola de latão molhada.'))]
    frames=''.join(f'<figure><img src="../../assets/storyboard/{key}.webp" loading="lazy" width="800" height="1000" alt="{alt}"><figcaption><span>0{n}</span>{label}</figcaption></figure>' for n,(key,label,alt) in enumerate(shots,1))
    return f"""<section id="storyboard" class="board" aria-labelledby="boardTitle">
<div class="eyebrow">{i('clapperboard')}{t('Free creative exercise','Exercício criativo grátis')}</div>
<h2 id="boardTitle">{t('A story in three shots','Uma história em três planos')}</h2>
<p>{t('Start with the setting. Show what the traveler sees. End on a clue.','Comece pelo cenário. Mostre o que a pessoa vê. Termine com uma pista.')}</p>
<div class="frames">{frames}</div>
<small>{t('AI-generated reference frames. Your choices change the written prompts below.','Imagens de referência geradas por IA. Suas escolhas mudam os prompts abaixo.')}</small>
<a class="goto shotReference" href="../../assets/storyboard/wide.webp" download="AI-Skill-Factory-Reference.webp">{t('Download the first reference image','Baixar a primeira imagem de referência')}↓</a>
<div class="shotwork js">
<div><h3>{t('Direct your scene','Dirija sua cena')}</h3>
<label for="storyPlace">{t('Setting','Cenário')}</label><input id="storyPlace" type="text" maxlength="90" autocomplete="off" value="{t('A pier on a mountain lake','Um píer em um lago entre montanhas')}">
<label for="storyClue">{t('Clue','Pista')}</label><select id="storyClue">
<option value="compass">{t('A brass compass','Uma bússola de latão')}</option>
<option value="key">{t('A rusty key','Uma chave enferrujada')}</option>
<option value="photograph">{t('A torn photograph','Uma fotografia rasgada')}</option>
<option value="ticket">{t('A one-way ticket','Uma passagem só de ida')}</option>
</select><label for="storyLight">{t('Lighting','Iluminação')}</label><select id="storyLight">
<option>{t('Silver moonlight','Luar prateado')}</option><option>{t('Soft dawn light','Luz suave do amanhecer')}</option><option>{t('Amber light through fog','Luz âmbar na neblina')}</option>
</select><button id="resetShots">{t('Restore example','Restaurar exemplo')}</button></div>
<div class="shotPanel"><h3>{t('Your shot list','Seu roteiro visual')}</h3>
<ol id="shotResult"></ol><p id="storyQuestion"></p>
<div class="shotButtons"><button class="cta primary" id="saveShots">{t('Download TXT','Baixar TXT')}</button>
<button class="cta" id="copyShots">{t('Copy prompts','Copiar prompts')}</button></div>
<small>{t('Works on this device. Paste the prompts into your preferred image tool.','Os dados ficam neste dispositivo. Cole os prompts na ferramenta de imagem que preferir.')}</small></div>
</div></section>"""

def product(k):
    v=catalog[k]; n=v['name']; c=copy[k]['pt' if br else 'en']
    path='produtos/'+k+'/'+('pt.html' if br else '')
    schema={'@context':'https://schema.org','@type':'Product','name':n,'description':c['line'],'image':BASE+items[k]['artwork']['detail'],'url':BASE+path,'offers':{'@type':'Offer','price':v['price'],'priceCurrency':'USD','url':v['url']}}
    section='black' if v['black'] else v['cat']
    related=sorted((j for j in order if j!=k), key=lambda j:(catalog[j]['cat']!=v['cat'],catalog[j]['black']!=v['black']))[:3]
    points=[('box','What you provide','Dados de entrada','input'),('file-check-2','What you get','Resultado','output'),('monitor-play','Requirements & limits','Requisitos e limites','limit')]
    features=''.join(f'<li>{i(icon)}<h3>{t(a,b)}</h3><p>{esc(c[key])}</p></li>' for icon,a,b,key in points)
    film=''
    trial=k in ('contractbridge','decktrace','storyforge-x')
    if trial or k in ('catalogshot','clipproof','envhandoff'):
        film=f"""<div class="film"><video controls playsinline preload="none" poster="../../assets/films/{k}.jpg" aria-label="{n} · English"><source src="../../assets/films/{k}.mp4" type="video/mp4"><track kind="captions" label="English" src="../../assets/films/{k}.vtt" srclang="en"></video></div>"""
    audio=f'<audio lang="en" aria-label="{n} · English" controls preload="none" src="../../assets/audio/{k}.mp3"></audio>' if not film and (ROOT/f'assets/audio/{k}.mp3').is_file() else ''
    quick=t('English workspace · JSON backups','Área de trabalho em inglês · Backup em JSON') if k=='storyforge-x' else ('Python 3.10+ · '+('python-pptx 1.0.2' if k=='decktrace' else 'JSON'))
    return head(path,n+' | AI Skill Factory',c['line'],items[k]['artwork']['og'],schema)+nav()+f"""
<main class="wrap product" id="conteudo" style="--hue:{v['color']}">
<a href="../../?lang={'pt' if br else 'en'}#en" class="back">{i('arrow-left')} {t('All tools','Todas as ferramentas')}</a>
<div class="feature">
<div class="art"><img width="900" height="900" fetchpriority="high" src="../../assets/products/{k}.webp" alt="{n}"></div>
<div><div class="eyebrow">{i(categories[section][0])}{t(*categories[section][1:])}</div>
<h1>{n}</h1><p>{esc(c['line'])}</p>
<p class="money">{price(k)} <small>USD</small></p>
{f'<p class="prereq">{quick}</p>' if trial else ''}<div class="actions"><a class="cta primary checkout" href="{v['url']}">{t('View on Capafy','Ver na Capafy')}{i('arrow-up-right')}</a>{cart(k)}{save(k)}</div>
<small>{t('Checkout and access via Capafy. Confirm the current terms before purchasing.','Pagamento e acesso pela Capafy. Confira as condições antes da compra.')}</small>
<div class="actions textActions">
{f'<a class="js jumpTrial" href="#try">{t("Try free sample","Testar grátis")}</a>' if trial else ''}{f'<a href="#storyboard">{t("Create a storyboard","Criar storyboard")}</a>' if k=='storyforge-x' else ''}<a href="#requirements">{t('Check requirements','Ver requisitos')}{i('chevron-down')}</a><a href="#example">{i("play")}{t("Watch example","Ver exemplo") if film else t("Listen","Ouvir")}</a><button class="js share">{i('share-2')}{t('Share','Compartilhar')}</button></div></div></div>
{sample(k)}{storyboard() if k=='storyforge-x' else ''}<section id="requirements" class="steps"><h2>{t('Before you buy','Antes de comprar')}</h2><ol>{features}</ol></section>
<section class="example" id="example"><div><div class="eyebrow">{i('layers')}{t('Example workflow','Exemplo de uso')}</div><h2>{t('How it works','Como funciona')}</h2><p>{esc(c['example'])}</p>
{audio}<details class="transcript"><summary>{t("English transcript","Transcrição em inglês")} {i("plus")}</summary><p lang="en">{esc(transcripts[k])}</p></details>
{f'<a class="goto" href="../../#demo">{t("Try a sample","Testar exemplo")}{i("arrow-right")}</a>' if k=="storyforge-x" else ''}
<a class="goto" href="{v['url']}">{t('See listing','Ver oferta')} · {price(k)} USD {i('arrow-up-right')}</a></div>
{film or f'<img src="{mark(k)}" width="900" height="900" alt="" loading="lazy">'}</section>
<section class="more"><h2>{t('More tools','Outras ferramentas')}</h2><div class="grid">{''.join(card(j) for j in related)}</div></section>
</main>"""+end()
def bio(black):
    keys=order[13:] if black else ['quotesplice','shelfmotion','vitrabloom','storyforge-x','decktrace','contractbridge','airread-packet','sewrelease-gate','catalogshot','releasenote-matrix','merchant-x','clipproof','hookroute-preflight','venue-replay-lab','envhandoff']
    title='Black Edition' if black else 'AI Skill Factory'
    links=''
    for idx,k in enumerate(keys):
        if not black and idx in (0,3):
            links+='<h2>'+('Free samples' if idx==0 else 'More from Instagram')+'</h2>'
        links+=f'<a href="{detail(k)}?utm_source=instagram&amp;utm_medium=organic_social&amp;utm_campaign=tool_examples&amp;utm_content=bio_{k}"><img src="{mark(k)}" width="900" height="900" alt=""><span><strong>{catalog[k]["name"]} · {price(k)}</strong>{esc(copy[k]["en"]["line"])}</span>{i("arrow-right")}</a>'
    ig='blackeditioncapafy' if black else 'skillfactoryai'
    return head('links/' if black else 'links-ai-skill-factory/',title+' | Explore tools','Product examples, digital tools and order support.',schema={'@context':'https://schema.org','@type':'CollectionPage','name':title})+f"""
<main class="bio">{brand()}<h1>{'Black Edition' if black else 'Find the tool you saw.'}</h1>
<p>Prices in USD · Checkout on Capafy</p>
{'' if black else '<a class="cta primary" href="../produtos/storyforge-x/?ref=ig_studio#storyboard">Create a storyboard · Free</a><a class="cta" href="../produtos/storyforge-x/?ref=ig_sample#try">Try the free story worksheet</a>'}
<div class="bioItems">{links}</div>
<a class="cta primary" href="../?lang=en&amp;utm_source=instagram&amp;utm_medium=organic_social&amp;utm_campaign=tool_examples&amp;utm_content=bio_catalog#en">Explore all 18 tools {i('arrow-right')}</a>
{f'<a class="cta" href="../#demo">{i("play")} Try the story demo</a>' if black else ''}
<p><a href="../#conta">My orders</a> · <a href="../loja/">Loja Brasil</a> · <a href="../#suporte">Support</a></p>
<p><a href="https://www.instagram.com/{ig}/">@{ig}</a> · <a href="https://www.tiktok.com/@skillfactoryai">TikTok</a></p></main></body></html>"""
page='home'
pre=''
br=False
listing={'@context':'https://schema.org','@type':'ItemList','itemListElement':[{'@type':'ListItem','position':j,'url':BASE+detail(k),'name':catalog[k]['name']} for j,k in enumerate(order,1)]}
home=head('','AI Skill Factory | Tools for creators and developers','Explore 18 digital tools for presentations, API development, video and workflows. Compare requirements, try a story demo and see prices in USD.',schema=listing)
write('index.html',home+nav()+'<main id="conteudo">'+hero()+social_links()+grid()+extra()+'</main>'+end())
page='bio'
pre='../'
for hub in ['links','links-ai-skill-factory']:
    write(hub+'/index.html',bio(hub=='links'))
page='product'
pre='../../'
for k in slugs:
    for br in [False,True]:
        write(detail(k).removeprefix(pre)+('' if br else 'index.html'),product(k))
