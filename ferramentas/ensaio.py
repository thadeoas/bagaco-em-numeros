"""Ensaio de uma temporada que ainda não existe, sem encostar no app de verdade.

Copia o projeto para uma pasta temporária, sobe um site de mentira (mesmo HTML que os robôs leem) com um campeonato
inventado e roda os robôs de verdade contra ele, em várias datas. Em cada data confere os dados e abre o app.
Uso: python3 ferramentas/ensaio.py                (todas as datas; termina com código 1 se algo quebrar)
     python3 ferramentas/ensaio.py rodada3        (só até essa etapa)
     python3 ferramentas/ensaio.py --fotos DIR    (salva também imagens das telas de cada etapa)
Cada etapa fica em /tmp/ensaio-bagaco/<etapa>, para olhar no navegador. Placares, elencos e tabela são INVENTADOS: nada daqui vai para app/.
"""
import collections, concurrent.futures, http.server, json, os, pathlib, random, re, shutil, subprocess, sys, threading
from urllib.parse import quote, unquote

RAIZ = pathlib.Path(__file__).resolve().parent.parent
DESTINO = pathlib.Path("/tmp/ensaio-bagaco")
REPO = DESTINO / "repo"
R = random.Random(2027)
TIMES = {"Sênior": ["Boca Juniors", "River Plate", "Racing", "Independiente", "Rosário Central"],
         "Master": ["Atlético Nacional", "Millonarios", "América de Cali", "Santa Fe", "Once Caldas"],
         "Super Master": ["Olimpia", "Cerro Porteño", "Libertad", "Guaraní", "Nacional"]}
SLUG = {"Sênior": "senior", "Master": "master", "Super Master": "super-master"}
HORAS = ["10:30", "12:00", "13:30", "15:00", "16:30"]
# (nome da etapa, dia de "hoje", rodadas já jogadas)
ETAPAS = [("tabela-publicada", "2027-01-20", 0), ("rodada1", "2027-01-31", 1), ("rodada3", "2027-02-21", 3), ("turno2", "2027-04-04", 9),
          ("semifinal", "2027-06-20", 18), ("fim", "2027-07-05", 20), ("semestre2", "2027-07-26", 20)]


def slug(t):
    import unicodedata
    return re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode().lower()).strip("-")


def ler_dados():
    s = (REPO / "app/data.js").read_text(encoding="utf8")
    return json.loads(s[s.index("{"): s.rindex("}") + 1])


class Campeonato:
    """Times, elencos, tabela e resultados inventados, sempre os mesmos (sorteio com semente fixa)."""

    def __init__(self, D):
        self.P = dict(D["P"])
        ult = {}
        for m in D["M"]:
            if m[1] >= "2026-01-01":
                for l in (m[11], m[12]):
                    for x in l:
                        ult[x[0]] = (m[4], x[2])
        grupos = {c: [p for p, (cat, pos) in ult.items() if cat == c and pos != "g"] for c in ("Sênior", "Master")}
        gol = [p for p, (cat, pos) in ult.items() if pos == "g"]
        for l in (*grupos.values(), gol):
            l.sort()
            R.shuffle(l)
        # Super Master volta: metade vem da Master (a mesma pessoa joga nas duas categorias) e há atletas que o app não conhece
        novos = [f"novato-{i}" for i in range(1, 25)]
        self.P.update({p: f"Novato {p.split('-')[1]}" for p in novos})
        self.P["novato-1"] = "D'Ávila <teste>"      # nome com caracteres que quebram HTML
        grupos["Super Master"] = grupos["Master"][:40] + novos
        self.clubes, self.elenco = {}, {}
        for cat, nomes in TIMES.items():
            for i, n in enumerate(nomes):
                cid = f"{slug(n)}-{SLUG[cat]}"
                self.clubes[cid] = (f"{n} - {cat}", cat)
                self.elenco[cid] = [gol.pop() if gol else f"goleiro-{cid}"] + grupos[cat][i::5][:15]
                for p in self.elenco[cid]:
                    self.P.setdefault(p, p.replace("-", " ").title())
        self.jogos = self.turnos()

    def jogo(self, dia, hora, cat, fase, casa, fora, rodada, sem="1º Semestre"):
        a, b = self.clubes[casa][0], self.clubes[fora][0]
        return dict(id=f"{slug(a)}-{slug(b)}-{dia}", dia=dia, hora=hora, cat=cat, comp=f"Campeonato Gigantes da América 2027 – {fase} – {cat} – {sem}", casa=casa, fora=fora, rodada=rodada)

    def turnos(self):
        """3 turnos de todos contra todos, montados pela ferramenta de tabela do projeto."""
        cfg = DESTINO / "config.json"
        cfg.write_text(json.dumps({"inicio": "2027-01-30", "semJogo": ["2027-02-06", "2027-03-27"], "fim": None, "horarios": HORAS, "turnos": 3, "categorias": TIMES, "semente": 7}))
        r = subprocess.run(["node", REPO / "ferramentas/tabela.mjs", cfg, DESTINO / "tabela.csv"], capture_output=True, text=True)
        if r.returncode:
            sys.exit("a tabela de jogos foi reprovada:\n" + r.stdout[-800:] + r.stderr)
        out, dias = [], []
        for l in (DESTINO / "tabela.csv").read_text(encoding="utf-8-sig").splitlines()[1:]:
            d, h, t, cat, a, b = l.split(";")
            d = "-".join(reversed(d.split("/")))
            if d not in dias:
                dias.append(d)
            out.append(self.jogo(d, h, cat, f"{t} Turno", f"{slug(a)}-{SLUG[cat]}", f"{slug(b)}-{SLUG[cat]}", len(dias)))
        self.dias = dias
        return out

    def jogar(self, m, fora=()):
        """Resultado inventado: escalação, gols e cartões coerentes com o placar."""
        g = random.Random(m["id"])
        m["esc"] = {l: [p for p in self.elenco[m[c]] if p not in fora][:14] for l, c in (("h", "casa"), ("a", "fora"))}
        m["placar"] = [g.choice([0, 0, 1, 1, 2, 3, 4]), g.choice([0, 1, 1, 2, 2, 3])]
        ev = []
        for l, n in zip("ha", m["placar"]):
            for _ in range(n):
                ev.append((g.choice(["Gol"] * 8 + ["Gol de Pênalti"]), l, g.choice(m["esc"][l][1:])))
            for p in g.sample(m["esc"][l], 2):
                ev.append(("Cartão Amarelo", l, p))
        if g.random() < .12:
            l = g.choice("ha")
            ev.append(("Cartão Vermelho", l, g.choice(m["esc"][l][1:])))
        m["ev"] = ev

    def classificacao(self, cat, turno):
        t = collections.Counter({c: 0 for c, (_, k) in self.clubes.items() if k == cat})
        for m in self.jogos:
            if m["cat"] == cat and turno in m["comp"] and m.get("placar"):
                a, b = m["placar"]
                t[m["casa"]] += 3 if a > b else a == b
                t[m["fora"]] += 3 if b > a else a == b
        return [c for c, _ in t.most_common()]

    def ate(self, n):
        """Deixa o campeonato como ele estaria depois de n rodadas. A lista de jogos cresce no mata-mata, como no site."""
        for r in range(1, n + 1):
            if r == 19 and len(self.dias) == 18:
                self.dias.append("2027-06-26")
                for i, cat in enumerate(TIMES):
                    c = self.classificacao(cat, "3º Turno")
                    for k, (a, b) in enumerate(((0, 3), (1, 2))):
                        self.jogos.append(self.jogo("2027-06-26", f"{9 + i * 3 + k:02d}:00", cat, "Semifinais", c[a], c[b], 19))
            if r == 20 and len(self.dias) == 19:
                self.dias.append("2027-07-03")      # final depois de 30/06: continua sendo do 1º semestre
                for i, cat in enumerate(TIMES):
                    s = [m for m in self.jogos if m["cat"] == cat and "Semi" in m["comp"]]
                    v = [m["casa"] if m["placar"][0] >= m["placar"][1] else m["fora"] for m in s]
                    d = [m["fora"] if x == m["casa"] else m["casa"] for m, x in zip(s, v)]
                    self.jogos.append(self.jogo("2027-07-03", f"{9 + i * 3:02d}:00", cat, "Finais", *v, 20))
                    self.jogos.append(self.jogo("2027-07-03", f"{10 + i * 3:02d}:30", cat, "3º Lugar", *d, 20))
            for m in self.jogos:
                if m["rodada"] == r and not m.get("placar") and not m.get("parado"):
                    self.jogar(m, SUSPENSOS if r == 1 else ())
                    if "Finais" in m["comp"] and m["placar"][0] == m["placar"][1]:
                        m["pen"] = (4, 2)


SUSPENSOS = set()


class Site:
    """HTML com as mesmas classes do plugin de campeonato do site oficial."""

    def __init__(self, camp):
        self.camp, self.jogos, self.arquivo = camp, [], []      # arquivo: jogos que saíram do calendário e continuam com página
        site = self

        class H(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                corpo = site.pagina(unquote(self.path).strip("/"))
                self.send_response(200 if corpo else 404)
                self.send_header("content-type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write((corpo or "não existe").encode())

            def log_message(self, *a):
                pass
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.srv.server_address[1]}"

    def pagina(self, p):
        tipo, _, x = p.partition("/")
        if p == "calendario-de-jogos":
            return "<h1>Calendário de Jogos</h1>" + "".join(self.item(m) for m in self.jogos if "3º Lugar" not in m["comp"])   # como em dez/2026
        if tipo == "jogo":
            m = next((m for m in self.jogos + self.arquivo if m["id"] == x), None)
            return m and self.jogo(m)
        if tipo == "clube" and x in self.camp.clubes:
            return f'<div class="anwp-b-wrap squad squad--shortcode">' + "".join(f'<div class="squad-rows__name"><a href="{self.url}/jogador/{p}/">{esc(self.camp.P[p])}</a></div>' for p in self.camp.elenco[x]) + "</div>" + "".join(self.item(m) for m in self.jogos if x in (m["casa"], m["fora"]))
        if tipo == "jogador":
            return f'<div class="anwp-b-wrap player"><img class="player__photo" src="{self.url}/wp-content/uploads/2027/01/{x}.jpg"> Data de Nascimento 05/03/1970</div>'

    def item(self, m):
        n = m.get("placar") or ["-", "-"]
        return (f'<div class="anwp-fl-game match-list__item game-status-{1 if m.get("placar") else 0}" data-fl-game-datetime="{m["dia"]}T{m["hora"]}:00-03:00">'
                f'<div class="match-simple__scores-number">{n[0]}</div><div class="match-simple__scores-number">{n[1]}</div><a class="anwp-link-cover" href="{self.url}/jogo/{quote(m["id"])}/"></a></div>')

    def jogo(self, m):
        C, P = self.camp.clubes, self.camp.P
        pl = m.get("placar")
        time = lambda l, c: f'<div class="match-header__team-{l}"><div class="match-header__team-title">{esc(C[c][0])}</div><a href="{self.url}/clube/{c}/"></a></div>'
        nums = "".join(f'<span class="match__scores-number">{x}</span>' for x in (pl or ["-", "-"]))
        cab = (f'<span class="match__date-formatted">{"/".join(reversed(m["dia"].split("-")))}</span><span class="match__time-formatted">{m["hora"]}</span>'
               f'<a class="match-header__competition-link" href="#">{esc(m["comp"])}</a>{time("home", m["casa"])}{nums}{time("away", m["fora"])}<a class="match__stadium-title">Centro da Coroa</a>')
        if m.get("pen"):
            cab += f"<div>Pênaltis: {m['pen'][0]} - {m['pen'][1]}</div>"
        esc_ = ev = ""
        for k, l in (("h", "home"), ("a", "away")) if pl else ():
            esc_ += f'<div class="match-lineups__{l}-starting">' + "".join(
                f'<div class="match__player-wrapper"><div class="match__player-number">{i + 1}</div><div class="match__player-position">{"g" if i == 0 else "dma"[i % 3]}</div><a class="match__player-name" href="{self.url}/jogador/{p}/">{esc(P[p])}</a></div>'
                for i, p in enumerate(m["esc"][k])) + "</div>"
        for t, l, p in m.get("ev", ()) if pl else ():
            corpo = f'<div class="match__event-type">{t}</div><a class="match__event-player-name" href="{self.url}/jogador/{p}/">{esc(P[p])}</a>'
            a, b = (corpo, "") if l == "h" else ("", corpo)
            ev += f'<div class="match__event-row"><div class="match__event-team-row">{a}</div><div class="match__event-team-row">{b}</div></div>'
        return f'<div class="anwp-b-wrap match match-status__{1 if pl else 0}">{cab}{ev}{esc_}</div>'


esc = lambda t: str(t).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def rodar(cmd, hoje, site, pasta=REPO):
    env = {**os.environ, "BAGACO_SITE": site.url, "BAGACO_HOJE": hoje, "BAGACO_ESPERA": "0"}
    return subprocess.run(cmd, cwd=pasta, env=env, capture_output=True, text=True)


def testar(nome, hoje, site, fotos):
    """Roda as duas ferramentas de conferência na cópia da etapa."""
    saida = []
    for cmd in (["node", "ferramentas/conferir.mjs"], ["node", "ferramentas/testar.mjs", *(["--fotos", str(fotos / nome)] if fotos else [])]):
        r = rodar(cmd, hoje, site, DESTINO / nome)
        erros = [l for l in r.stdout.splitlines() if l.startswith("ERRO")] or ([r.stderr[-500:]] if r.returncode else [])
        saida.append((r.returncode == 0, pathlib.Path(cmd[1]).name + "".join("\n          " + l for l in erros)[:1500]))
    return saida


def main():
    args = sys.argv[1:]
    fotos = None
    if "--fotos" in args:
        i = args.index("--fotos")
        fotos = pathlib.Path(args[i + 1]).resolve()
        del args[i:i + 2]
    ate = args[0] if args else ETAPAS[-1][0]
    if ate not in [e[0] for e in ETAPAS]:
        sys.exit("etapas: " + ", ".join(e[0] for e in ETAPAS))
    shutil.rmtree(DESTINO, ignore_errors=True)
    shutil.copytree(RAIZ, REPO, ignore=shutil.ignore_patterns(".git", "__pycache__", "node_modules"))
    subprocess.run("git init -q && git add -A", shell=True, cwd=REPO, check=True)
    D = ler_dados()
    antigos = {m[0] for m in D["M"]}
    camp = Campeonato(D)
    # quem deve suspensão de 2026 entra no elenco de um time de 2027 e fica fora da 1ª rodada
    for i, p in enumerate(["balceiro", "preto", "lui", "mbz-marcelo"]):
        alvo = list(camp.clubes)[(5 if i == 0 else 0) + i]
        if p in D["P"]:
            for l in camp.elenco.values():
                if p in l:
                    l.remove(p)
            camp.elenco[alvo].insert(3, p)
            SUSPENSOS.add(p)
    site, problemas, testes, fila = Site(camp), [], [], concurrent.futures.ThreadPoolExecutor(3)

    def espera(ok, texto):
        print(("  ok    " if ok else "  FALHA ") + texto)
        if not ok:
            problemas.append(texto)

    anterior = RAIZ
    for nome, hoje, rodadas in ETAPAS:
        print(f"\n== {nome} (hoje = {hoje}, {rodadas} rodadas jogadas)")
        remarcado = next(m for m in camp.jogos if m["rodada"] == 3)
        if nome == "rodada1":       # a liga muda data e horário de um jogo já publicado, sem mudar o endereço da página
            futuro = next(m for m in camp.jogos if m["rodada"] == 5)
            futuro["dia"], futuro["hora"] = "2027-05-01", "18:00"
            futuro["rodada"] = 12
            cancelado = next(m for m in camp.jogos if m["rodada"] == 6)
            camp.jogos.remove(cancelado)      # e tira outro do calendário, publicando de novo com endereço diferente
            novo = {**cancelado, "id": cancelado["id"][:-10] + "2027-05-08", "dia": "2027-05-08", "hora": "18:00", "rodada": 13}
            camp.jogos.append(novo)
        camp.ate(rodadas)
        if nome == "rodada3":       # um jogo passou e o placar ainda não saiu; outro teve o placar corrigido semanas depois
            remarcado.pop("placar")
        if nome == "turno2":
            camp.jogar(remarcado)
            corrigido = next(m for m in camp.jogos if m["rodada"] == 1)
            corrigido["placar"], corrigido["ev"] = [7, 0], []
        if nome == "semestre2":     # o calendário troca de semestre: só os jogos novos, com os mesmos times e o mesmo endereço de clube
            ids = {c: list(k for k, v in camp.clubes.items() if v[1] == c) for c in TIMES}
            site.arquivo, camp.jogos = camp.jogos, [camp.jogo("2027-07-31", HORAS[i], c, "1º Turno", l[0], l[1], 21, "2º Semestre") for i, (c, l) in enumerate(ids.items())]
        site.jogos = camp.jogos
        r = rodar([sys.executable, "scraper/atualizar.py"], hoje, site)
        b = rodar([sys.executable, "scraper/bolsa.py"], hoje, site)
        print("  robô:", r.stdout.strip().splitlines()[-1] if r.stdout.strip() else r.stderr[-300:])
        espera(r.returncode == 0 and b.returncode == 0, "os robôs terminam sem erro")
        for l in (r.stderr + r.stdout).splitlines():
            if l.startswith(("ERRO", "AVISO", "Trace")) and not antigos & set(re.split(r"[:\s]+", l)):   # páginas antigas não existem no site de mentira
                espera(False, "robô: " + l[:200])
        t = rodar(["node", "ferramentas/trava.mjs", "--antes", str(anterior / "app")], hoje, site)
        espera(t.returncode == 0, "a trava do robô libera a rodada" + ("" if t.returncode == 0 else ": " + (t.stdout + t.stderr)[:300]))
        N = ler_dados()
        no_app = {m[0]: m for m in N["M"] if m[1] >= "2027"}
        dif = [m["id"] for m in site.jogos if m["id"] not in no_app or no_app[m["id"]][1:3] != [m["dia"], m["hora"]] or no_app[m["id"]][8:10] != (m.get("placar") or [None, None])]
        espera(not dif, f"os {len(site.jogos)} jogos do site estão no app com a mesma data e o mesmo placar" + (f"; diferentes: {dif[:3]}" if dif else ""))
        if nome != "semestre2":
            sobra = set(no_app) - {m["id"] for m in site.jogos}
            espera(not sobra, "nenhum jogo cancelado ficou no app" + (f": {sorted(sobra)}" if sobra else ""))
        espera(all(m[3] == ("2027-2º sem" if m[0] in {j["id"] for j in site.jogos} and nome == "semestre2" else "2027-1º sem") for m in no_app.values()), "todos os jogos no semestre certo")
        espera([m for m in N["M"] if m[1] < "2027"] == D["M"], "os jogos até 2026 não mudaram")
        # as telas são testadas numa cópia da etapa, ao mesmo tempo que o robô segue para a próxima data
        shutil.copytree(REPO, DESTINO / nome)
        anterior = DESTINO / nome
        testes.append((nome, fila.submit(testar, nome, hoje, site, fotos)))
        if nome == ate:
            break
    print("\n== telas e conferência de cada etapa")
    for nome, f in testes:
        for ok, texto in f.result():
            espera(ok, f"{nome}: {texto}")
    print(f"\n{'REPROVADO: ' + str(len(problemas)) + ' problema(s).' if problemas else 'APROVADO: a temporada inteira passou.'} Cópia de cada etapa em {DESTINO}")
    sys.exit(1 if problemas else 0)


if __name__ == "__main__":
    main()
