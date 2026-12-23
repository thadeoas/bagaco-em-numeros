"""Atualiza app/data.js com os jogos novos do site turmadobagaco.com.br.

Lê o calendário da temporada atual, baixa só os jogos que ainda não estão
nos dados ou que estavam sem placar, e regrava app/data.js no mesmo formato.
Uso: python scraper/atualizar.py
"""
import json, os, re, sys, time, datetime, pathlib
from urllib.parse import quote, unquote
import requests
from bs4 import BeautifulSoup

BASE = os.environ.get("BAGACO_SITE", "https://turmadobagaco.com.br")   # outro endereço só no ensaio (ferramentas/ensaio.py)
DATA = pathlib.Path(__file__).resolve().parent.parent / "app" / "data.js"
S = requests.Session()
S.headers["User-Agent"] = "BagacoEmNumeros/1.0 (estatisticas nao oficiais)"
ESPERA = float(os.environ.get("BAGACO_ESPERA", "1"))   # 0 no ensaio
# Páginas que o site publicou sem data. A data vem da arte ou da súmula (dia/mês no nome da foto); anotar a fonte.
SEM_DATA = {"chelsea-master-burnley-master": ("2026-12-12", "13:30")}   # 3º lugar Master; súmula 1212-JOGO3.jpeg


class NaoExiste(Exception):
    """A página saiu do site (erro 404)."""


def dia_de_hoje():
    """Hoje em Brasília. O GitHub roda em UTC, que às 21h já virou o dia."""
    fixo = os.environ.get("BAGACO_HOJE")   # só no ensaio
    return datetime.date.fromisoformat(fixo) if fixo else (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date()


def get(url):
    REQS["n"] += 1
    for tent in range(3):
        try:
            r = S.get(url, timeout=30)
            if r.status_code == 404:
                raise NaoExiste(url)
            r.raise_for_status()
            return r.text
        except requests.RequestException as e:
            print(f"  falha ({e}), tentando de novo...", file=sys.stderr)
            time.sleep(5 * (tent + 1) * ESPERA)
    raise RuntimeError(f"não consegui abrir {url}")


def slug(href, tipo):
    m = re.search(rf"/{tipo}/([^/?#]+)", href or "")
    return unquote(m.group(1)) if m else None


import unicodedata
def norm(t):
    return re.sub(r"[^a-z0-9 ]", "", unicodedata.normalize("NFD", t or "").encode("ascii", "ignore").decode().lower()).strip()


MAX_REQ = int(__import__("os").environ.get("MAX_REQ", "2500"))
REQS = {"n": 0}


def carregar():
    s = DATA.read_text(encoding="utf8")
    return json.loads(s[s.index("{"): s.rindex("}") + 1])


def salvar(D):
    DATA.write_text("window.BAGACO=" + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";", encoding="utf8")


def temporada(data_iso, comp=""):
    """O nome do campeonato manda: uma final jogada em julho ainda é do 1º semestre."""
    dito = re.search(r"([12])º\s*Semestre", comp, re.I)
    if dito:
        return f"{data_iso[:4]}-{dito.group(1)}º sem"
    a, m = int(data_iso[:4]), int(data_iso[5:7])
    return f"{a}-{'1' if m <= 6 else '2'}º sem"


def categoria(texto):
    t = texto.lower()
    if "super master" in t or "supermaster" in t:
        return "Super Master"
    if "master" in t:
        return "Master"
    return "Sênior"


def tipo_evento(txt):
    t = txt.lower()
    if "gol" in t:
        if "contra" in t:
            return "O"
        if "pênalti" in t or "penalti" in t:
            return "P"
        return "G"
    if "vermelho" in t and "amarelo" in t or "segundo" in t:
        return "Y2"
    if "vermelho" in t:
        return "R"
    if "amarelo" in t:
        return "Y"
    return None


def ler_jogo(url, D, antigo=None):
    """antigo: o jogo como já está nos dados, para quando o site apagou o cadastro do clube."""
    soup = BeautifulSoup(get(url), "html.parser")
    w = soup.select_one(".anwp-b-wrap.match")
    if not w:
        raise RuntimeError("página sem o bloco do jogo")
    jid = slug(url, "jogo")
    el_data, el_hora = w.select_one(".match__date-formatted"), w.select_one(".match__time-formatted")
    if el_data and el_data.get_text(strip=True):
        d, m, a = el_data.get_text(strip=True).split("/")
        data, hora = f"{a}-{m}-{d}", el_hora.get_text(strip=True) if el_hora else ""
    elif jid in SEM_DATA or antigo:
        data, hora = SEM_DATA.get(jid) or antigo[1:3]
    else:
        raise RuntimeError("página sem data: descubra o dia e anote em SEM_DATA, no scraper/atualizar.py")
    comp = w.select_one(".match-header__competition-link").get_text(" ", strip=True)
    clubes = []
    for i, lado in enumerate(("home", "away")):
        bloco = w.select_one(f".match-header__team-{lado}")
        link = bloco.select_one("a[href*='/clube/']")
        if not link and antigo:   # clube apagado do site (Super Master de 2022): vale o que já estava guardado
            clubes.append(antigo[6 + i])
            continue
        cid = slug(link["href"], "clube")
        nome = bloco.select_one(".match-header__team-title").get_text(strip=True)
        clubes.append(cid)
        if cid not in D["C"]:
            D["C"][cid] = [nome, categoria(nome)]
    nums = [n.get_text(strip=True) for n in w.select(".match__scores-number")]
    placar = [int(nums[0]), int(nums[-1])] if nums and all(x.isdigit() for x in (nums[0], nums[-1])) else [None, None]
    realizado = 1 if placar[0] is not None and "match-status__1" in w.get("class", []) else 0

    escal = {"h": [], "a": []}
    for lado, k in (("home", "h"), ("away", "a")):
        for bloco in w.select(f"[class*='match-lineups__{lado}-']"):
            if "coach" in " ".join(bloco.get("class", [])):
                continue
            titular = 1 if "starting" in " ".join(bloco.get("class", [])) else 0
            for p in bloco.select(".match__player-wrapper"):
                a_ = p.select_one("a.match__player-name")
                if not a_:
                    continue
                pid = slug(a_["href"], "jogador")
                D["P"].setdefault(pid, a_.get_text(strip=True))
                num = p.select_one(".match__player-number")
                pos = p.select_one(".match__player-position")
                escal[k].append([pid, num.get_text(strip=True) if num else "",
                                 pos.get_text(strip=True).lower() if pos else "", titular])

    eventos = []
    for r in w.select(".match__event-row"):
        tipo_el = r.select_one(".match__event-type")
        k = tipo_evento(tipo_el.get_text(strip=True)) if tipo_el else None
        if not k:
            continue
        times = r.select(".match__event-team-row")
        lado = "h" if times and times[0].select_one(".match__event-type") else "a"
        a_ = r.select_one("a.match__event-player-name")
        pid = slug(a_["href"], "jogador") if a_ else None
        if pid:
            D["P"].setdefault(pid, a_.get_text(strip=True))
        if k == "O":  # regra dos dados: o lado do gol contra é o time BENEFICIADO
            do_lado = {x[0] for x in escal[lado]}
            if pid in do_lado:
                lado = "a" if lado == "h" else "h"
        eventos.append([k, lado, pid])

    coord = []
    for lado in ("home", "away"):
        bloco = w.select_one(f"[class*='match-lineups__{lado}-coach']")
        cid = None
        if bloco:
            a_ = bloco.select_one("a[href]")
            if a_ and "/jogador/" in a_["href"]:
                cid = slug(a_["href"], "jogador")
            else:
                nome = (a_ or bloco).get_text(" ", strip=True)
                nome = re.sub(r"^(coordenador|t[ée]cnico|treinador|coach)\s*:?\s*", "", nome, flags=re.I).strip()
                if nome:
                    alvo = norm(nome)
                    cid = next((k for k, v in D["P"].items() if norm(v) == alvo), "nome:" + nome)
        coord.append(cid)
    # comentários do jogo (a liga usa para registrar jogadores de "bolsa", gols e observações)
    coments = []
    for c in soup.select("li.comment, article.comment, div.comment"):
        corpo = c.select_one(".comment-content, .comment-text, .comment-body") or c
        txt = corpo.get_text(" ", strip=True)
        txt = re.sub(r"\s*(Responder|Reply)\s*$", "", txt).strip()
        autor = c.select_one(".fn, .comment-author")
        if txt and txt not in [x["t"] for x in coments]:
            coments.append({"a": autor.get_text(" ", strip=True) if autor else "", "t": txt[:1500]})
    pen = None
    mp = re.search(r"P[êe]naltis\s*:?\s*(\d+)\s*[-x×]\s*(\d+)", w.get_text(" ", strip=True), re.I)
    if mp:
        pen = [int(mp.group(1)), int(mp.group(2))]
    # súmula (foto do "Resumo do Jogo") e local do jogo
    sumula = None
    for im in soup.select(".match-summary img, .anwp-b-wrap img, .entry-content img"):
        src = im.get("data-src") or im.get("src") or ""
        if re.search(r"/uploads/\d{4}/\d{2}/.+\.(jpe?g|png|webp)", src, re.I) and not re.search(r"logo|time_|escudo", src, re.I):
            sumula = re.sub(r"-\d+x\d+(\.\w+)$", r"\1", src.split("?")[0])
            break
    loc = w.select_one(".match__stadium-title")
    local = loc.get_text(" ", strip=True) if loc else None
    return [jid, data, hora, temporada(data, comp), categoria(comp + " " + D["C"][clubes[0]][0]), comp,
            clubes[0], clubes[1], placar[0], placar[1], realizado, escal["h"], escal["a"], eventos, pen, coord, coments, sumula, local]


def fotos(D):
    """Foto e mês/ano de nascimento de cada jogador, da página /jogador/<id>/ do site.
    Guarda só ano e mês (o app mostra a idade), nunca a data completa."""
    F = D.setdefault("F", {})
    for pid in list(D["P"]):
        if pid in F or REQS["n"] >= MAX_REQ:
            continue
        info = {}
        try:
            soup = BeautifulSoup(get(f"{BASE}/jogador/{pid}/"), "html.parser")
            w = soup.select_one(".anwp-b-wrap") or soup
            img = (w.select_one("[class*='player'][class*='photo'] img") or w.select_one("img[class*='photo']")
                   or next((i for i in w.select("img") if "/uploads/" in (i.get("src") or "") and not re.search(r"logo|flag|bandeira|time_", i.get("src"), re.I)), None))
            src = (img.get("data-src") or img.get("src") or "") if img else ""
            if src and not re.search(r"default|placeholder|empty|no-?image", src, re.I):
                info["f"] = src
            texto = w.get_text(" ", strip=True)
            mn = re.search(r"nascimento\s*:?\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})", texto, re.I) or \
                 re.search(r"(\d{1,2})[/.-](\d{1,2})[/.-](19\d{2}|20[0-2]\d)\s*\(?\s*\d{2}\s*anos", texto, re.I)
            if mn:
                info["n"] = f"{mn.group(3)}-{int(mn.group(2)):02d}"
            else:
                mi = re.search(r"idade\s*:?\s*(\d{2})", texto, re.I)
                if mi:
                    info["i"] = int(mi.group(1))  # só a idade, sem data
        except Exception as e:
            print(f"  sem perfil para {pid}: {e}", file=sys.stderr)
        F[pid] = info
        time.sleep(0.4 * ESPERA)


def fotos_novas(D, desde):
    """Quem jogou há pouco e ainda está com a imagem padrão do site (a mesma de vários atletas) é procurado de novo:
    no começo do ano a foto costuma entrar depois do cadastro."""
    F = D.setdefault("F", {})
    usos = {}
    for v in F.values():
        usos[v.get("f")] = usos.get(v.get("f"), 0) + 1
    jogou = {x[0] for m in D["M"] if m[1] >= desde for l in (m[11], m[12]) for x in l}
    antes = {p: F.pop(p) for p in sorted(jogou) if p in F and (not F[p].get("f") or usos[F[p]["f"]] > 2)}
    fotos(D)
    for p, v in antes.items():
        if not F.get(p):   # página fora do ar: fica o que havia
            F[p] = v


def elencos(D):
    """D["EL"]: {clube: [jogadores]} do semestre mais recente, da página do clube. Serve antes da 1ª rodada,
    quando ainda não há escalação: diz em que time está quem deve suspensão do campeonato anterior.
    Devolve os endereços dos últimos jogos de cada clube: o 3º lugar às vezes fica fora do calendário."""
    atual = max(m[3] for m in D["M"])
    EL, jogos = {}, {}
    for cid in sorted({c for m in D["M"] if m[3] == atual for c in (m[6], m[7])}):
        try:
            soup = BeautifulSoup(get(f"{BASE}/clube/{cid}/"), "html.parser")
        except Exception as e:
            print(f"  sem elenco de {cid}: {e}", file=sys.stderr)
            if cid in D.get("EL", {}):
                EL[cid] = D["EL"][cid]
            continue
        jogos.update({slug(a["href"], "jogo"): a["href"] for a in soup.select("a[href*='/jogo/']")})
        nomes = {}
        for a in soup.select(".squad a[href*='/jogador/']"):
            pid = slug(a["href"], "jogador")
            nomes[pid] = nomes.get(pid) or a.get_text(" ", strip=True)
        for pid, nome in nomes.items():
            if nome:
                D["P"].setdefault(pid, nome)
        ids = [p for p in nomes if p in D["P"]]
        if ids:
            EL[cid] = ids
        time.sleep(0.4 * ESPERA)
    D["EL"] = EL
    return jogos


def checar(D):
    avisos = []
    for m in D["M"]:
        if not m[10]:
            continue
        g = {"h": 0, "a": 0}
        for k, lado, _ in m[13]:
            if k in ("G", "P", "O"):
                g[lado] += 1
        if g["h"] > m[8] or g["a"] > m[9]:
            avisos.append(f"{m[0]}: mais gols registrados que o placar")
    ids = [m[0] for m in D["M"]]
    if len(ids) != len(set(ids)):
        avisos.append("jogos duplicados")
    return avisos


def calendario():
    """{id do jogo: (endereço, data, hora, placar ou None)}, na ordem da página do calendário."""
    cal = BeautifulSoup(get(f"{BASE}/calendario-de-jogos/"), "html.parser")
    out = {}
    for a in cal.select("a[href*='/jogo/']"):
        item = a.find_parent(attrs={"data-fl-game-datetime": True})
        quando = item["data-fl-game-datetime"] if item else ""
        if not re.match(r"20\d\d-", quando):
            quando = ""   # sem data, o site escreve "-001-11-30"
        nums = [n.get_text(strip=True) for n in item.select(".match-simple__scores-number")] if item else []
        placar = [int(nums[0]), int(nums[-1])] if len(nums) > 1 and nums[0].isdigit() and nums[-1].isdigit() else None
        out.setdefault(slug(a["href"], "jogo"), (a["href"], quando[:10], quando[11:16], placar))
    return out


def main():
    D = carregar()
    idx = {m[0]: i for i, m in enumerate(D["M"])}
    cal = calendario()
    hoje = dia_de_hoje()
    if not cal:
        print("O calendário do site está vazio (normal entre um campeonato e outro).")
    novos = atualizados = 0
    lidos = set()
    for jid, (url, data, hora, placar) in cal.items():
        existente = D["M"][idx[jid]] if jid in idx else None
        if existente:
            mudou = data and [data, hora] != existente[1:3]          # jogo remarcado
            if existente[10] and not mudou and (not placar or placar == existente[8:10]):
                continue  # já tem placar, e é o mesmo do calendário
            if not existente[10] and not mudou and not placar and existente[1] > hoje.isoformat():
                continue  # jogo futuro já cadastrado, sem mudança
        try:
            jogo = ler_jogo(url, D, existente)
        except Exception as e:
            print(f"ERRO em {jid}: {e}", file=sys.stderr)
            continue
        lidos.add(jid)
        if existente:
            if jogo != existente:
                D["M"][idx[jid]] = jogo
                atualizados += 1
        else:
            D["M"].append(jogo)
            idx[jid] = len(D["M"]) - 1
            novos += 1
        time.sleep(ESPERA)  # educado com o site
    # jogo sem placar que saiu do calendário do semestre: se a página também sumiu, foi cancelado ou publicado com outro endereço
    no_cal = {D["M"][idx[j]][3] for j in cal if j in idx}
    for m in [m for m in D["M"] if not m[10] and m[3] in no_cal and m[0] not in cal]:
        try:
            get(f"{BASE}/jogo/{m[0]}/")
        except NaoExiste:
            D["M"].remove(m)
            print(f"Jogo retirado do site: {m[0]}")
        except Exception as e:
            print(f"  não deu para ver {m[0]}: {e}", file=sys.stderr)
    # jogos antigos ainda sem pênaltis/coordenadores: relê uma vez (limitado por execução)
    recente = (hoje - datetime.timedelta(days=42)).isoformat()
    for i, m in enumerate(D["M"]):
        if REQS["n"] >= MAX_REQ:
            print("Limite de acessos desta execução atingido; continua na próxima.")
            break
        # relê jogos antigos sem os campos novos e os das últimas 6 semanas (comentários de bolsa chegam depois)
        if m[10] and m[0] not in lidos and (len(m) < 19 or m[1] >= recente):
            try:
                D["M"][i] = ler_jogo(f"{BASE}/jogo/{quote(m[0])}/", D, m)
                time.sleep(0.4 * ESPERA)
            except Exception as e:   # fica como estava
                print(f"ERRO ao reler {m[0]}: {e}", file=sys.stderr)
    # jogos que não estão no calendário: páginas sem data já conhecidas e as que aparecem na página dos clubes
    for jid, url in {**{j: f"{BASE}/jogo/{j}/" for j in SEM_DATA}, **elencos(D)}.items():
        if jid in idx or jid in cal:
            continue
        try:
            jogo = ler_jogo(url, D)
        except NaoExiste:
            continue
        except Exception as e:
            print(f"ERRO em {jid}: {e}", file=sys.stderr)
            continue
        D["M"].append(jogo)
        novos += 1
    fotos_novas(D, recente)
    # coordenadores que o site cita só pelo apelido: liga ao jogador pela tabela scraper/apelidos.json
    ap = json.loads((pathlib.Path(__file__).parent / "apelidos.json").read_text(encoding="utf8"))
    for m in D["M"]:
        if len(m) >= 16 and m[15]:
            m[15] = [ap.get(c[5:]) or c if c and c.startswith("nome:") else c for c in m[15]]
    D["M"].sort(key=lambda m: (m[1], m[2]))
    reais = [m[1] for m in D["M"] if m[10]]
    if reais:
        D["updated"] = max(reais)
    for a in checar(D):
        print("AVISO:", a)
    salvar(D)
    print(f"{novos} jogos novos, {atualizados} atualizados. Dados até {D['updated']}.")


if __name__ == "__main__":
    main()
