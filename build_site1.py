#!/usr/bin/env python3
"""Build SITE 1 — AI Skill Factory (oficial) from rebranding-ouro/site-v4/index.html.
- Keeps all 18 products, prices and checkout links from destinos.csv (verified, not invented).
- Black Edition stays as partner brand: "Black Edition — a partner company of AI Skill Factory",
  no separate CNPJ/registration claim anywhere.
- Nav logo becomes the Arcanora premium logo; brand becomes AI Skill Factory.
- Single self-contained file: all images base64, no relative src.
"""
import base64, io, re, sys
from pathlib import Path

from PIL import Image

HOME = Path.home()
SRC = HOME / "workspace/rebranding-ouro/site-v4/index.html"
OUTDIR = HOME / "workspace/sites/ai-skill-factory"
OUT = OUTDIR / "index.html"
ARCANORA_LOGO = HOME / "workspace/rebranding-ouro/premium/media-generation-logo-arcanora-premium-0-46ab1a50-80ed-479f-aeaa-673208e74764.webp"

html = SRC.read_text(encoding="utf-8")
orig_len = len(html)

def must_replace(old, new, count=1):
    global html
    assert old in html, f"NOT FOUND: {old[:90]!r}"
    html = html.replace(old, new, count)

# --- 1. Title / meta ---
must_replace(
    "<title>Arcanora — Ferramentas que pagam em 1 clique</title>",
    "<title>AI Skill Factory — Arcanora | Ferramentas que pagam em 1 clique</title>",
)
must_replace(
    'content="Arcanora Ferramentas: 8 ferramentas BR na Hotmart, 10 na Capafy e a Black Edition. Preço antes do botão, compra em 1 clique."',
    'content="AI Skill Factory (Arcanora): 8 ferramentas BR na Hotmart, 10 na Capafy e a Black Edition, marca parceira. Preço antes do botão, compra em 1 clique."',
)

# --- 2. Nav logo: Arcanora logo + AI SKILL FACTORY text ---
img = Image.open(ARCANORA_LOGO)
if img.mode in ("RGBA", "LA", "P"):
    img = img.convert("RGB")
img = img.resize((96, 96), Image.LANCZOS)
buf = io.BytesIO()
img.save(buf, "WEBP", quality=85, method=6)
logo_uri = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
m = re.search(r'<a class="logo" href="#">.*?</a>', html, re.S)
assert m, "nav logo anchor not found"
html = html[: m.start()] + (
    f'<a class="logo" href="#"><img src="{logo_uri}" alt="Arcanora">AI SKILL FACTORY</a>'
) + html[m.end():]

# --- 3. Hero copy: Black Edition as partner brand ---
must_replace(
    'data-pt="8 ferramentas em reais na Hotmart, 10 em dólar na Capafy e a Black Edition. Preço antes do botão, sem surpresa no checkout." data-en="8 tools in reais on Hotmart, 10 in dollars on Capafy, plus Black Edition. Price before the button, no surprise at checkout.">8 ferramentas em reais na Hotmart, 10 em dólar na Capafy e a Black Edition. Preço antes do botão, sem surpresa no checkout.',
    'data-pt="8 ferramentas em reais na Hotmart, 10 em dólar na Capafy e a Black Edition, marca parceira. Preço antes do botão, sem surpresa no checkout." data-en="8 tools in reais on Hotmart, 10 in dollars on Capafy, plus Black Edition, our partner brand. Price before the button, no surprise at checkout.">8 ferramentas em reais na Hotmart, 10 em dólar na Capafy e a Black Edition, marca parceira. Preço antes do botão, sem surpresa no checkout.',
)
# eyebrow brand line above the hero H1
must_replace(
    '  <h1><span data-pt="Ferramentas que resolvem."',
    '  <p class="eyebrow" data-pt="AI SKILL FACTORY · por Arcanora" data-en="AI SKILL FACTORY · by Arcanora">AI SKILL FACTORY · por Arcanora</p>\n  <h1><span data-pt="Ferramentas que resolvem."',
)

# --- 4. Auth modal hint ---
must_replace(
    'data-pt="Conta do site Arcanora — grátis." data-en="Arcanora site account — free.">Conta do site Arcanora — grátis.',
    'data-pt="Conta do site AI Skill Factory — grátis." data-en="AI Skill Factory site account — free.">Conta do site AI Skill Factory — grátis.',
)

# --- 5. Footer: brand, partner-brand line kept verbatim, termos/privacidade links ---
must_replace(
    "<strong>Arcanora</strong> · CNPJ 66.949.885/0001-88 — Guilherme Cavalheiro Santos Moreira (MEI)<br>",
    "<strong>AI SKILL FACTORY</strong> · Arcanora — CNPJ 66.949.885/0001-88 — Guilherme Cavalheiro Santos Moreira (MEI)<br>",
)
must_replace(
    "A Black Edition está em revisão e ainda não está à venda.",
    "A Black Edition, marca parceira da AI Skill Factory, está em revisão e ainda não está à venda.",
)
# links to the full legal pages, next to the inline summaries
must_replace(
    """<details style="text-align:left;max-width:640px;margin:10px auto"><summary style="cursor:pointer;color:var(--gold)">Política de privacidade</summary>""",
    """<a href="termos.html">Termos de uso</a> · <a href="privacidade.html">Política de privacidade</a><br>
<details style="text-align:left;max-width:640px;margin:10px auto"><summary style="cursor:pointer;color:var(--gold)">Política de privacidade</summary>""",
)

# --- 6. CSS for the eyebrow ---
must_replace(
    ".hero h1{font-size:clamp(2.4rem,7vw,4.6rem);",
    ".eyebrow{font-family:'Cinzel',Georgia,serif;font-weight:700;letter-spacing:.28em;font-size:.85rem;color:var(--gold);margin-bottom:14px;text-transform:uppercase}\n.hero h1{font-size:clamp(2.4rem,7vw,4.6rem);",
)

# --- 7. Static text = PT (base file had EN static text in EN product cards):
# rewrite the inner text of plain <p data-pt="...">...</p> to the PT string, so the
# first paint is already PT even before JS runs.
import html as _html
def _fix_static(m):
    attrs = m.group(1)
    pt = re.search(r'data-pt="([^"]*)"', attrs)
    if not pt:
        return m.group(0)
    return "<p " + attrs + ">" + _html.escape(_html.unescape(pt.group(1))) + "</p>"
html, n_static = re.subn(r"<p ([^>]*data-pt=\"[^\"]*\"[^>]*)>[^<]*</p>", _fix_static, html)
print("static PT texts fixed:", n_static)

# --- 8. Apply saved language on load (default PT), not only when EN was saved ---
must_replace(
    "try{ const saved=localStorage.getItem(LANG_KEY); if(saved==='en') setLang('en'); }catch(e){}",
    "try{ const saved=localStorage.getItem(LANG_KEY); setLang(saved==='en'?'en':'pt'); }catch(e){ setLang('pt'); }",
)

# --- 9. Footer: termos/privacidade links above the inline summaries ---
must_replace(
    '<a href="termos.html">Termos de uso</a> · <a href="privacidade.html">Política de privacidade</a><br>\n<details style="text-align:left;max-width:640px;margin:10px auto"><summary style="cursor:pointer;color:var(--gold)">Política de privacidade</summary>',
    '<details style="text-align:left;max-width:640px;margin:10px auto"><summary style="cursor:pointer;color:var(--gold)">Política de privacidade</summary>',
)
must_replace(
    '<details style="text-align:left;max-width:640px;margin:10px auto"><summary style="cursor:pointer;color:var(--gold)">Termos de uso</summary>',
    '<a href="termos.html">Termos de uso</a> · <a href="privacidade.html">Política de privacidade</a><br>\n<details style="text-align:left;max-width:640px;margin:10px auto"><summary style="cursor:pointer;color:var(--gold)">Termos de uso</summary>',
)

# --- 10. Safety assertions ---
assert "Black Edition — a partner company of AI Skill Factory" in html
assert "CNPJ 66.949.885/0001-88" in html
assert "bunkercoinofc@gmail.com" in html
assert 'src="assets/' not in html and "src='assets/" not in html
assert "7 dias grátis" not in html.lower() and "7-day free" not in html.lower()
assert "7-day trial" not in html.lower()
# no claim of a separate Black Edition CNPJ/registration
for bad in ["Black Edition — CNPJ", "CNPJ da Black Edition", "Black Edition Ltda", "Black Edition registrada"]:
    assert bad not in html, bad

OUTDIR.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print(f"OK {OUT}  {orig_len} -> {len(html)} chars ({OUT.stat().st_size/1024:.0f} KB)")
print("data URIs:", html.count("data:image"))
print("Black Edition mentions:", html.count("Black Edition"))
print("AI Skill Factory mentions:", html.count("AI Skill Factory"))
