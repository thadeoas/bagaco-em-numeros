"""Atualiza app/data.js com os jogos novos do site turmadobagaco.com.br.

Lê o calendário da temporada atual, baixa só os jogos que ainda não estão
nos dados ou que estavam sem placar, e regrava app/data.js no mesmo formato.
Uso: python scraper/atualizar.py
"""
import json, re, sys, time, datetime, pathlib
from urllib.parse import unquote
import requests
from bs4 import BeautifulSoup

BASE = "https://turmadobagaco.com.br"
DATA = pathlib.Path(__file__).resolve().parent.parent / "app" / "data.js"
S = requests.Session()
S.headers["User-Agent"] = "BagacoEmNumeros/1.0 (estatisticas nao oficiais)"


def get(url):
    for tent in range(3):
        try:
            r = S.get(url, timeout=30)
            r.raise_for_status()
            return r.text
        except requests.RequestException as e:
            print(f"  falha ({e}), tentando de novo...", file=sys.stderr)
            time.sleep(5 * (tent + 1))
    raise RuntimeError(f"não consegui abrir {url}")


def slug(href, tipo):
    m = re.search(rf"/{tipo}/([^/?#]+)", href or "")
    return unquote(m.group(1)) if m else None


def carregar():
    s = DATA.read_text(encoding="utf8")
    return json.loads(s[s.index("{"): s.rindex("}") + 1])


def salvar(D):
    DATA.write_text("window.BAGACO=" + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";", encoding="utf8")


def temporada(data_iso):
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


def ler_jogo(url, D):
    soup = BeautifulSoup(get(url), "html.parser")
    w = soup.select_one(".anwp-b-wrap.match")
    if not w:
        raise RuntimeError("página sem o bloco do jogo")
    jid = slug(url, "jogo")
    d, m, a = w.select_one(".match__date-formatted").get_text(strip=True).split("/")
    data = f"{a}-{m}-{d}"
    hora = w.select_one(".match__time-formatted").get_text(strip=True)
    comp = w.select_one(".match-header__competition-link").get_text(" ", strip=True)
    clubes = []
    for lado in ("home", "away"):
        bloco = w.select_one(f".match-header__team-{lado}")
        cid = slug(bloco.select_one("a[href*='/clube/']")["href"], "clube")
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

    return [jid, data, hora, temporada(data), categoria(comp + " " + D["C"][clubes[0]][0]), comp,
            clubes[0], clubes[1], placar[0], placar[1], realizado, escal["h"], escal["a"], eventos]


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


def main():
    D = carregar()
    idx = {m[0]: i for i, m in enumerate(D["M"])}
    cal = BeautifulSoup(get(f"{BASE}/calendario-de-jogos/"), "html.parser")
    links = list(dict.fromkeys(a["href"] for a in cal.select("a[href*='/jogo/']")))
    hoje = datetime.date.today().isoformat()
    novos = atualizados = 0
    for url in links:
        jid = slug(url, "jogo")
        existente = D["M"][idx[jid]] if jid in idx else None
        if existente and existente[10]:
            continue  # já tem placar
        data_url = re.search(r"(\d{4}-\d{2}-\d{2})", jid)
        if existente and data_url and data_url.group(1) > hoje:
            continue  # jogo futuro já cadastrado
        try:
            jogo = ler_jogo(url, D)
        except Exception as e:
            print(f"ERRO em {jid}: {e}", file=sys.stderr)
            continue
        if existente:
            D["M"][idx[jid]] = jogo
            atualizados += 1
        else:
            D["M"].append(jogo)
            idx[jid] = len(D["M"]) - 1
            novos += 1
        time.sleep(1)  # educado com o site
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
