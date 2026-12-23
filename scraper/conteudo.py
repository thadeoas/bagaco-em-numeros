"""Copia o conteúdo institucional do site turmadobagaco.com.br para o app.

Gera app/conteudo.js (notícias, homenageados, páginas institucionais, documentos)
e baixa o logo oficial para app/img/, gerando os ícones do app a partir dele.
Uso: python scraper/conteudo.py
"""
import json, re, sys, html, pathlib, io, unicodedata
from urllib.parse import urljoin, urlparse, unquote
import requests
from bs4 import BeautifulSoup, Comment

BASE = "https://turmadobagaco.com.br"
APP = pathlib.Path(__file__).resolve().parent.parent / "app"
S = requests.Session()
S.headers["User-Agent"] = "BagacoEmNumeros/1.0 (app da Turma do Bagaco)"

# páginas do menu do site, na ordem em que aparecem no app
PAGINAS = [
    ("quem-faz-parte", "Quem faz parte", "👔"),
    ("nossa-historia", "Nossa História", "📜"),
    ("fundacao", "Fundação", "🏛️"),
    ("comissao-de-disciplina", "Comissão de Disciplina", "⚖️"),
    ("destaques", "Destaques", "⭐"),
    ("eventos", "Eventos", "🎉"),
    ("galeria-de-fotos", "Galeria de Fotos", "📷"),
    ("bagaco-tv", "Bagaço TV", "📺"),
    ("ouvidoria", "Ouvidoria", "📣"),
]
TAGS_OK = {"p", "h2", "h3", "h4", "h5", "strong", "b", "em", "i", "u", "ul", "ol", "li", "a", "img",
           "br", "table", "thead", "tbody", "tr", "td", "th", "figure", "figcaption", "blockquote", "iframe", "hr"}
# arquivos do site que não entram no app: não são para divulgação fora dele. Só o nome, sem endereço nem extensão
# (tamanhos e reenvios do WordPress, como "-644x1024" e "-1", são ignorados na comparação)
NUNCA = {"bolsa"}
MAX_FOTOS = 40   # por álbum novo da galeria; o resto fica no link do site


def get(url, **kw):
    r = S.get(url, timeout=40, **kw)
    r.raise_for_status()
    return r


def nome_arquivo(url):
    """Nome do arquivo sem pasta, extensão, tamanho e número de reenvio: .../Foto-1-300x200.jpg -> foto"""
    nome = re.sub(r"\.\w+$", "", unquote(urlparse(url or "").path).rsplit("/", 1)[-1]).lower()
    return re.sub(r"(-\d+x\d+|-scaled|-rotated|-e\d{9,}|-?\d{1,2})+$", "", nome)


def nunca(url):
    return "/wp-content/uploads/" in (url or "") and nome_arquivo(url) in NUNCA


def limpar(fragmento, base_url):
    """Deixa só HTML simples e seguro: texto, listas, tabelas, links, imagens e vídeos do YouTube."""
    soup = BeautifulSoup(fragmento, "html.parser")
    for c in soup.find_all(string=lambda t: isinstance(t, Comment)):
        c.extract()
    for t in soup(["script", "style", "noscript", "form", "input", "button", "svg", "nav", "header", "footer"]):
        t.decompose()
    for t in soup.find_all(["a", "img"]):
        if not t.decomposed and any(nunca(t.get(k)) for k in ("href", "data-src", "data-lazy-src", "src")):
            t.decompose()
    for t in soup.find_all(True):
        if t.name == "h1":
            t.name = "h2"
        if t.name not in TAGS_OK:
            t.unwrap()
            continue
        attrs = {}
        if t.name == "a" and t.get("href"):
            attrs["href"] = urljoin(base_url, t["href"])
            attrs["target"] = "_blank"
            attrs["rel"] = "noopener"
        if t.name == "img":
            src = t.get("data-src") or t.get("data-lazy-src") or t.get("src") or ""
            if src.startswith("data:"):
                src = ""
            if not src:
                t.decompose()
                continue
            attrs["src"] = urljoin(base_url, src)
            attrs["alt"] = t.get("alt", "")
            attrs["loading"] = "lazy"
        if t.name == "iframe":
            src = t.get("src") or t.get("data-src") or ""
            if not re.search(r"(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)/", src):
                t.decompose()
                continue
            attrs = {"src": src, "allowfullscreen": "", "loading": "lazy"}
        t.attrs = attrs
    texto = str(soup)
    texto = re.sub(r"\[/?vc_[^\]]*\]", "", texto)          # shortcodes que sobraram
    texto = re.sub(r"(<p>\s*(&nbsp;| )?\s*</p>\s*)+", "", texto)
    texto = re.sub(r"\n{3,}", "\n\n", texto)
    return texto.strip()


def conteudo_da_pagina(slug):
    url = f"{BASE}/{slug}/"
    soup = BeautifulSoup(get(url).text, "html.parser")
    alvo = (soup.select_one("#content .wpb-content-wrapper") or soup.select_one("#content article")
            or soup.select_one("#content") or soup.select_one("main"))
    if not alvo:
        raise RuntimeError("sem área de conteúdo")
    return limpar(str(alvo), url)


def noticias():
    r = get(f"{BASE}/wp-json/wp/v2/posts", params={"per_page": 40, "_embed": "wp:featuredmedia,wp:term"}).json()
    out = []
    for p in r:
        img = None
        try:
            img = p["_embedded"]["wp:featuredmedia"][0]["source_url"]
        except (KeyError, IndexError, TypeError):
            pass
        if nunca(img):
            img = None
        cats = []
        try:
            cats = [t["name"] for grupo in p["_embedded"]["wp:term"] for t in grupo if t.get("taxonomy") == "category"]
        except (KeyError, TypeError):
            pass
        titulo = html.unescape(BeautifulSoup(p["title"]["rendered"], "html.parser").get_text())
        resumo = html.unescape(BeautifulSoup(p.get("excerpt", {}).get("rendered", ""), "html.parser").get_text(" ", strip=True))
        out.append({
            "id": p["slug"], "data": p["date"][:10], "titulo": titulo.strip(), "img": img, "cats": cats,
            "resumo": re.sub(r"\s*(\[…\]|\[\.\.\.\]|…)\s*$", "…", resumo)[:220],
            "html": limpar(p["content"]["rendered"], p["link"]), "link": p["link"],
        })
    return out


def palavras(t):
    """"2026 – 1º Semestre" e "2026-1o-semestre" -> as mesmas palavras."""
    t = unicodedata.normalize("NFD", re.sub(r"(\d)[ºªo°]", r"\1", html.unescape(t).lower()))
    return set(re.findall(r"[a-z0-9]+", "".join(c for c in t if not unicodedata.combining(c))))


def fotos_do_album(fragmento, link):
    """[(foto grande, miniatura)] das fotos que estão na biblioteca do site."""
    out = []
    for i in BeautifulSoup(limpar(fragmento, link), "html.parser").find_all("img"):
        a = i.find_parent("a")
        grande = a["href"] if a and re.search(r"\.(jpe?g|png|webp)$", a.get("href", ""), re.I) else i["src"]
        if "/wp-content/uploads/" in grande:
            out.append((grande, i["src"]))
    return out


def albuns_novos(pagina):
    """Álbuns que já existem no site e a página geral da galeria ainda não mostra, do mais novo para o mais antigo."""
    chave = lambda u: re.sub(r"-\d+x\d+(?=\.\w+$)", "", urlparse(u).path)   # a mesma foto em qualquer tamanho
    atual = BeautifulSoup(pagina, "html.parser")
    links = {a["href"].rstrip("/") for a in atual.find_all("a", href=True)}
    titulos = [palavras(h.get_text(" ")) for h in atual.find_all(["h2", "h3"])]
    vistas = {chave(u) for u in links} | {chave(i["src"]) for i in atual.find_all("img", src=True)}
    r = get(f"{BASE}/wp-json/wp/v2/dt_gallery", params={"per_page": 50, "orderby": "date", "order": "desc", "_embed": "wp:featuredmedia"}).json()
    out = []
    for g in r:
        try:
            link = g["link"]
            titulo = BeautifulSoup(g["title"]["rendered"], "html.parser").get_text(" ", strip=True)
            if not titulo or link.rstrip("/") in links or any(palavras(titulo) <= t for t in titulos):
                continue
            fotos = fotos_do_album((g.get("content") or {}).get("rendered") or "", link)
            if not fotos:   # o tema guarda as fotos fora do texto do álbum: ler a página dele
                try:
                    fotos = fotos_do_album(conteudo_da_pagina(urlparse(link).path.strip("/")), link)
                except Exception as e:
                    print(f"AVISO: álbum sem fotos lidas ({titulo}): {e}", file=sys.stderr)
            if not fotos:
                try:
                    capa = g["_embedded"]["wp:featuredmedia"][0]["source_url"]
                    fotos = [] if nunca(capa) else [(capa, capa)]
                except (KeyError, IndexError, TypeError):
                    pass
            novas = []
            for grande, mini in fotos:
                if chave(grande) not in vistas:
                    vistas.add(chave(grande))
                    novas.append((grande, mini))
            if fotos and not novas:   # todas já estão na página, com outro título
                continue
            e = html.escape
            abre = lambda u: f'<a href="{e(u)}" rel="noopener" target="_blank">'
            out.append(f"<h2><strong>{e(titulo, quote=False)}</strong></h2>\n"
                       + "".join(f'{abre(a)}<img alt="" loading="lazy" src="{e(b)}"/></a>' for a, b in novas[:MAX_FOTOS])
                       + f"\n<p>{abre(link)}Ver o álbum no site</a></p>\n")
        except Exception as e:
            print(f"AVISO: álbum da galeria pulado: {e}", file=sys.stderr)
    return out


def documentos_e_logos():
    soup = BeautifulSoup(get(BASE + "/").text, "html.parser")
    docs, vistos = [], set()
    for a in soup.select("a[href$='.pdf'], a[href*='.pdf?']"):
        url = urljoin(BASE, a["href"])
        nome = a.get_text(" ", strip=True)
        if not nome or url in vistos or nunca(url):
            continue
        vistos.add(url)
        docs.append({"nome": nome, "url": url})
    logos = [urljoin(BASE, i.get("src")) for i in soup.select("img[src*='logo']")]
    return docs, list(dict.fromkeys(logos))


def baixar_logo(logos):
    """Salva o logo principal e gera os ícones do app (fundo azul, logo no centro)."""
    from PIL import Image
    pasta = APP / "img"
    pasta.mkdir(exist_ok=True)
    fonte = pasta / "logo-fonte.png"   # logo enviado pela Diretoria (maior que o do site): tem prioridade
    if fonte.exists():
        im = Image.open(fonte).convert("RGBA")
    else:
        principal = next((u for u in logos if "normal" in u), logos[0] if logos else None)
        if not principal:
            print("AVISO: logo não encontrado", file=sys.stderr)
            return
        im = Image.open(io.BytesIO(get(principal).content)).convert("RGBA")
    im.thumbnail((400, 400))
    im.save(pasta / "logo.png", optimize=True)
    for tam, nome in ((512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")):
        fundo = Image.new("RGBA", (tam, tam), (23, 60, 128, 255))
        lado = int(tam * 0.84)
        lg = im.resize((lado, round(lado * im.height / im.width)), Image.LANCZOS)
        fundo.alpha_composite(lg, ((tam - lg.width) // 2, (tam - lg.height) // 2))
        fundo.convert("RGB").save(APP / nome, optimize=True)


def main():
    C = {"atualizado": None, "noticias": [], "paginas": [], "documentos": []}
    try:
        C["noticias"] = noticias()
    except Exception as e:
        print(f"ERRO nas notícias: {e}", file=sys.stderr)
    for slug, titulo, icone in PAGINAS:
        try:
            C["paginas"].append({"id": slug, "titulo": titulo, "icone": icone, "html": conteudo_da_pagina(slug),
                                 "link": f"{BASE}/{slug}/"})
        except Exception as e:
            print(f"ERRO na página {slug}: {e}", file=sys.stderr)
    try:
        for p in C["paginas"]:
            if p["id"] == "galeria-de-fotos":
                p["html"] = "".join(albuns_novos(p["html"])) + p["html"]
    except Exception as e:
        print(f"ERRO nos álbuns novos (fica a página como está): {e}", file=sys.stderr)
    try:
        docs, logos = documentos_e_logos()
        C["documentos"] = docs
        baixar_logo(logos)
    except Exception as e:
        print(f"ERRO em documentos/logo: {e}", file=sys.stderr)
    import datetime
    C["atualizado"] = datetime.date.today().isoformat()
    (APP / "conteudo.js").write_text("window.BAGACO_SITE=" + json.dumps(C, ensure_ascii=False, separators=(",", ":")) + ";",
                                     encoding="utf8")
    print(f"{len(C['noticias'])} notícias, {len(C['paginas'])} páginas, {len(C['documentos'])} documentos.")


if __name__ == "__main__":
    main()
