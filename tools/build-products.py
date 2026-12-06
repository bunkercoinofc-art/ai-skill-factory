from pathlib import Path
from lxml import html
from html import escape
import re, sys, unicodedata, json
from urllib.parse import urlsplit

BASE='https://bunkercoinofc-art.github.io/ai-skill-factory/'
ROOT=Path(__file__).resolve().parents[1]
def slug(name):
 return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',name).encode('ascii','ignore').decode().lower()).strip('-')
def e(s): return escape(str(s),quote=True)
def field(node): return ' '.join(node.text_content().split())
def hasclass(c):return 'contains(concat(" ",normalize-space(@class)," ")," '+c+' ")'
def prodid(link):
 if not link:return ''
 u=urlsplit(link); assert u.scheme=='https'
 if u.hostname=='pay.hotmart.com':return 'hotmart-'+u.path.split('/')[1]
 assert u.hostname=='capafy.ai'
 return 'capafy-'+u.path.split('/')[3]
path=ROOT/'index.html'
src=path.read_text()
original=src
src=re.sub(r'<a class="product-detail-link"[^>]*>.*?</a>','',src)
src=re.sub(r'\n<!-- Product detail integration -->.*?<!-- /Product detail integration -->\n','\n',src,flags=re.S)
src=re.sub(r'(<h3>)<a class="product-name-link"[^>]*>(.*?)</a>(</h3>)',r'\1\2\3',src,flags=re.S)
tree=html.fromstring(src)
data={}
stories={}
for row in (ROOT/'tools/product-stories.txt').read_text().splitlines():
 if row.strip():
  n,art,*vals=row.split('|');assert len(vals)==8,n
  stories[n]=(art,vals)
for sec,region in [('br','Hotmart'),('en','Capafy'),('black','Black Edition')]:
 for a in tree.xpath(f'//section[@id="{sec}"]//article[h3]'):
  name=field(a.find('h3'))
  p=a.xpath('./p')[0]; price=a.xpath('./div['+hasclass('price')+']')[0]
  buys=a.xpath('.//a['+hasclass('buy')+']/@href')
  extra=a.xpath('.//a[starts-with(@href,"https://pay.kiwify.com.br/")]/@href')
  data[name]={'sec':sec,'region':region,'slug':slug(name),'pt':p.get('data-pt') or field(p),'en':p.get('data-en') or field(p),'price':field(price),'url':buys[0] if buys else '', 'kiwify':extra[0] if extra else ''}
assert len(data)==23 and len(stories)==18
ids=','.join(prodid(d['url']) for d in data.values() if d['url'])
catalog_urls={}
for name,d in data.items():
 black=d['sec']=='black'
 catalog_urls[d['slug']]=f'produtos/{d["slug"]}/'
 if not black: art,val=stories[name]
 else: art,val='technical',None
 for lang in ('en','pt'):
  pt=lang=='pt'
  T=lambda p,en: p if pt else en
  canonical=BASE+catalog_urls[d['slug']]
  localized=canonical+('pt.html' if pt else '')
  self_en=canonical if not black else './'
  self_pt=canonical+'pt.html'
  slug_path=ROOT/catalog_urls[d['slug']]
  slug_path.mkdir(parents=True,exist_ok=True)
  go=lambda fragment='': '../../'+ ('?lang=pt' if pt else '?lang=en')+fragment
  category=(val[0 if pt else 1] if val else 'Black Edition')
  lead=(val[2 if pt else 3] if val else T('Em breve. Ainda não está à venda.','Coming soon. Not available to buy yet.'))
  feature=(val[4 if pt else 5] if val else '')
  sample=(val[6 if pt else 7] if val else '')
  desc=d[lang]
  if black:
   desc=(T('O produto ainda não foi enviado para análise. A compra não está habilitada.','This product has not been submitted for review yet. Purchase is not enabled.') if name=='NEXUS'
         else T('No último status confirmado, o produto estava em análise na Capafy. A compra não está habilitada.','At the last confirmed update, Capafy was reviewing this product. Purchase is not enabled.'))
  if name=='STORYFORGE X':
   price=T('Confira o preço atual na Capafy','See current price on Capafy')
  elif black: price=T('Lançamento futuro','Upcoming release')
  else: price=d['price']+' · '+d['region']
  buttons=[]
  if d['url']:
   label=(T('Ver na Capafy','View on Capafy') if d['region']=='Capafy' else T('Continuar na Hotmart','Continue to Hotmart'))
   buttons.append(f'<a class="button primary checkout" href="{e(d["url"])}" rel="noopener noreferrer" target="_blank">{label} →</a>')
   buttons.append(f'<button class="button" type="button" id="add" hidden>{T("Adicionar ao carrinho","Add to cart")}</button>')
   buttons.append(f'<a class="button" href="{go("#cart")}" id="view-cart" hidden>{T("Ver carrinho","View cart")} →</a>')
  if d['kiwify']:buttons.append(f'<a class="button checkout" href="{e(d["kiwify"])}" rel="noopener noreferrer" target="_blank">{T("Alternativa: Kiwify","Alternative: Kiwify")} →</a>')
  if name=='STORYFORGE X':buttons.append(f'<a class="button" href="{go("#demo")}">{T("Testar a demo grátis","Try the free demo")} →</a>')
  if not black:
   extra_section=f'''<section class="shell content" aria-label="{T('Detalhes','Details')}">
   <div class="box"><span class="kicker">01</span><h2>{T('O que você pode fazer','What it helps you do')}</h2><p>{e(feature)}.</p></div>
   <div class="box"><span class="kicker">02 · {T('Exemplo ilustrativo','Illustrative example')}</span><h2>{T('Como isso se aplica','What this looks like')}</h2><p>{e(sample)}</p></div>
   <div class="box"><span class="kicker">03</span><h2>{T('Como comprar','How to buy')}</h2><p>{T('A compra acontece na plataforma indicada no botão. Confira preço, meios de pagamento e requisitos na página de destino.','You buy on the platform shown on the button. Confirm price, payment methods and requirements on the destination page.')}</p></div>
   <div class="box"><span class="kicker">04</span><h2>{T('Precisa de ajuda?','Need help?')}</h2><p><a href="{go('#conta')}">{T('Meus pedidos','My orders')}</a> · <a href="mailto:skillfactoryai@gmail.com">{T('Fale com o suporte','Contact support')}</a></p></div>
   </section>'''
  else:
   extra_section=f'''<section class="shell content" aria-label="{T('Status do lançamento','Release status')}"><div class="box"><span class="kicker">Black Edition</span><h2>{T('Marca parceira','Partner brand')}</h2><p>{T('Esta página informa o status. Não há pagamento, reserva ou pré-venda.','This page is a status notice. There is no payment, reservation or preorder.')}</p></div></section>'''
  group=[(n,x) for n,x in data.items() if x['sec']==d['sec'] and n!=name]
  group.sort(key=lambda i: 0 if stories.get(i[0],('',))[0]==art else 1)
  related=''.join(f'<a class="button" href="../{x["slug"]}/'+('pt.html' if pt else '')+f'">{e(n)} →</a>' for n,x in group[:3])
  idx='noindex,follow' if black else 'index,follow'
  art_path=f'../media/{art}.webp'
  image_absolute=f'{BASE}produtos/media/{art}.webp'
  note=T('Checkout externo. Nenhuma cobrança neste site.','External checkout. No charge is made on this site.') if not black else ''
  page=f'''<!doctype html>
<html lang="{T('pt-BR','en')}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="{idx}">
<meta name="description" content="{e(desc)}"><title>{e(name)} | AI Skill Factory</title>
<link rel="canonical" href="{localized}"><link rel="alternate" hreflang="en" href="{canonical}"><link rel="alternate" hreflang="pt-BR" href="{canonical}pt.html"><link rel="alternate" hreflang="x-default" href="{canonical}">
<meta property="og:type" content="website"><meta property="og:title" content="{e(name)} | AI Skill Factory"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{localized}"><meta property="og:image" content="{image_absolute}"><meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="../product.css"><script defer src="../product.js"></script></head>
<body><a class="skip" href="#main">{T('Pular para o conteúdo','Skip to content')}</a>
<header class="top"><div class="shell"><a class="brand" href="{go()}"><span class="brandmark" aria-hidden="true">A</span>AI Skill Factory</a><nav class="langs" aria-label="{T('Idioma','Language')}"><a lang="en" href="./" data-remember="en"{'' if pt else ' aria-current="page"'}>EN</a><a lang="pt-BR" href="pt.html" data-remember="pt"{' aria-current="page"' if pt else ''}>PT</a></nav></div></header>
<main id="main" data-product="{prodid(d['url'])}" data-catalog="{ids}">
<section class="hero shell"><a class="back" href="{go('#'+d['sec'])}">← {T('Voltar ao catálogo','Back to catalog')}</a>
<div class="layout"><div><p class="tag">{e(category)}</p><h1>{e(name)}</h1><p class="lead">{e(lead)}</p><p class="desc">{e(desc)}</p><p class="offer">{e(price)}</p><div class="buttons">{''.join(buttons)}</div><p class="fine">{e(note)}</p><p class="status" role="status" id="cart-status"></p></div>
<figure class="visual"><img src="{art_path}" alt="" width="1024" height="573" fetchpriority="high"><figcaption>{T('Arte conceitual · AI Skill Factory','Concept artwork · AI Skill Factory')}</figcaption></figure></div></section>
{extra_section}
<section class="shell related"><h2>{T('Veja também','Explore more')}</h2><div class="buttons">{related}</div></section></main>
<footer class="footer"><div class="shell"><span>AI Skill Factory</span><a href="../../termos.html">{T('Termos','Terms')}</a><a href="../../privacidade.html">{T('Privacidade','Privacy')}</a><a href="mailto:skillfactoryai@gmail.com">{T('Suporte','Support')}</a></div></footer></body></html>
'''
  (slug_path/('pt.html' if pt else 'index.html')).write_text(page)
def add_link(m):
 a=m.group(0); hm=re.search(r'<h3>([^<]+)</h3>',a)
 if not hm or hm.group(1) not in data: return a
 n=hm.group(1)
 link=catalog_urls[data[n]['slug']]
 a=a[:hm.start()]+'<h3><a class="product-name-link" href="'+link+'">'+e(n)+'</a></h3>'+a[hm.end():]
 button=f'<a class="product-detail-link" href="{link}" data-pt="Ver detalhes →" data-en="View details →">View details →</a>'
 # Keep checkout and cart selectors independent. On the home page, details sit before checkout.
 if '<a class="buy"' in a: return a.replace('<a class="buy"',button+'<a class="buy"',1)
 return a.removesuffix('</article>')+button+'</article>'
src,n=re.subn(r'<article\b[^>]*>.*?</article>',add_link,src,flags=re.S);assert n>=29
css='''
<style>.product-name-link{color:inherit;text-decoration-color:#a8a2db;text-decoration-thickness:1px;text-underline-offset:.18em}.product-name-link:hover{text-decoration-thickness:2px}.product-detail-link{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 12px;margin:5px 5px 5px 0;border-radius:11px;border:1px solid #8182a9;color:inherit;text-underline-offset:3px;transition:transform .18s,border-color .18s}.product-detail-link:hover{border-color:currentColor;transform:translateY(-1px)}@media(prefers-reduced-motion:reduce){.product-detail-link{transition:none}}</style>
'''
js='''
<script>
(function(){
  const arg=new URLSearchParams(location.search).get('lang');
  if(arg==='pt'||arg==='en')setLang(arg);
  function syncDetailLinks(){
    const pt=document.documentElement.lang==='pt-BR';
    document.querySelectorAll('a.product-detail-link,a.product-name-link').forEach(a=>{
      a.setAttribute('href',a.getAttribute('href').replace(/pt\\.html$/,'')+(pt?'pt.html':''));
    });
  }
  syncDetailLinks();
  new MutationObserver(syncDetailLinks).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  if(location.hash==='#cart')document.getElementById('cartFab')?.click();
})();
</script>
'''
src=src.replace('</body>','\n<!-- Product detail integration -->'+css+js+'<!-- /Product detail integration -->\n</body>')
# Share first-party details rather than sending buyers straight to the payment provider.
src=src.replace("function cardLink(c){", "function publicProductLink(c){ var a=c.querySelector('a.product-name-link'); return a?new URL(a.href).href:cardLink(c); }\nfunction cardLink(c){",1) if 'function publicProductLink' not in src else src
src=src.replace("u = cardLink(c)", "u = publicProductLink(c)")
src=src.replace("var url=cardLink(c), title=cardName(c);", "var url=publicProductLink(c), title=cardName(c);").replace("cardPrice(c)+' — '+cardLink(c)", "cardPrice(c)+' — '+publicProductLink(c)")
path.write_text(src)
site=ROOT/'sitemap.xml'
xml=re.sub(r'\s*<url><loc>[^<]+/produtos/.*?</url>','',site.read_text(),flags=re.S)
entries=[]
for d in data.values():
 if not d['url']:continue
 en=BASE+f'produtos/{d["slug"]}/'; pt=en+'pt.html'
 for loc in [en,pt]:
  entries.append(f'  <url><loc>{loc}</loc><xhtml:link rel="alternate" hreflang="en" href="{en}"/><xhtml:link rel="alternate" hreflang="pt-BR" href="{pt}"/><xhtml:link rel="alternate" hreflang="x-default" href="{en}"/></url>')
site.write_text(xml.replace('</urlset>','\n'.join(entries)+'\n</urlset>'))
print(f'{n} cards, {len(data)} products, {len(entries)} indexable pages')
