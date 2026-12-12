#!/usr/bin/env python3
"""Build the existing public static site for a separate Cloudflare Pages deployment."""
import os, re, shutil, subprocess, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
OLD = "https://bunkercoinofc-art.github.io/ai-skill-factory"
NEW = "https://ai-skill-factory.pages.dev"
ROOT_FILES = {"index.html","privacidade.html","termos.html","robots.txt","sitemap.xml","og-image.png","404.html","_headers"}
PUBLIC_DIRS = {"assets","ferramentas","links","links-ai-skill-factory","loja","posts","produtos"}
TEXT = {".html",".css",".js",".json",".xml",".txt"}
EXT = TEXT | {".png",".jpg",".jpeg",".webp",".svg",".ico",".woff",".woff2",".mp4",".vtt",".mp3"}
def rewrite(value):
    value = re.sub(re.escape(OLD) + r"(?=[/\s\"'?#<]|$)", NEW, value)
    return re.sub(r'(?<=[\"\'])/ai-skill-factory/', '/', value)
def build():
    tracked = subprocess.check_output(["git","ls-files","-z"],cwd=ROOT).decode().split("\0")
    files = []
    for name in tracked:
        if not name: continue
        p=Path(name)
        if p.is_absolute() or ".." in p.parts or any(x.startswith(".") for x in p.parts): continue
        if not (name in ROOT_FILES or p.parts[0] in PUBLIC_DIRS): continue
        if p.suffix.lower() not in EXT and name != "_headers": continue
        src=ROOT/p
        if not src.is_file() or src.is_symlink(): raise ValueError("Unsafe source: "+name)
        files.append(p)
    if not ROOT_FILES.issubset({str(p) for p in files}): raise ValueError("Missing required root files")
    out=ROOT/"dist"
    if out.exists() or out.is_symlink(): raise ValueError("dist already exists; use a clean build checkout")
    with tempfile.TemporaryDirectory(dir=ROOT,prefix=".pages-build-") as tmp:
        stage=Path(tmp)/"site"; stage.mkdir()
        for p in files:
            src=ROOT/p; dst=stage/p; dst.parent.mkdir(parents=True,exist_ok=True)
            if p.suffix.lower() in TEXT:
                dst.write_text(rewrite(src.read_text(encoding="utf-8")),encoding="utf-8")
            else: shutil.copyfile(src,dst)
        for p in (Path("index.html"),Path("loja/index.html"),Path("sitemap.xml")):
            if not (stage/p).is_file(): raise ValueError("Missing required page: "+str(p))
        if OLD in (stage/"index.html").read_text(): raise ValueError("Old homepage URL remains")
        stage.rename(out)
    print(f"Pages build: {len(files)} public assets; target {NEW}")
if __name__=="__main__":
    assert rewrite(OLD+"/loja/")==NEW+"/loja/"
    assert rewrite('href="/ai-skill-factory/produtos/"')=='href="/produtos/"'
    assert rewrite("https://capafy.ai/agent/example")=="https://capafy.ai/agent/example"
    assert rewrite(OLD+"-other")==OLD+"-other"
    build()
