"""Lê os gols de jogadores de "bolsa" escritos nos comentários dos jogos.

Só aceita um gol quando dá para saber, sem chute, quem fez e para qual time, e quando
o placar do jogo tem gols sem autor suficientes daquele lado. O resto vai para
scraper/bolsa_revisar.md, para alguém conferir.
Grava em data.js o campo "BG": [[jogo_id, lado h/a, jogador_id, gols, trecho do comentário], ...]
"""
import json, re, pathlib, unicodedata

APP = pathlib.Path(__file__).resolve().parent.parent / "app"
REV = pathlib.Path(__file__).resolve().parent / "bolsa_revisar.md"
NUM = {"um": 1, "uma": 1, "dois": 2, "duas": 2, "tres": 3, "quatro": 4, "cinco": 5}
APELIDOS_TIME = {"city": "manchester city", "united": "manchester united", "wolver": "wolverhampton", "villareal": "villarreal",
                 "atletico madrid": "atletico de madrid", "parma": "parma calcio", "rayo": "rayo vallecano",
                 "celta": "celta de vigo"}


def norm(t):
    t = unicodedata.normalize("NFD", t or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", t)).strip()


def base_time(nome):
    n = norm(re.split(r" [-–] ", nome)[0])
    return n.replace("man ", "manchester ")


def achar_jogador(nome, P, idx):
    n = norm(re.sub(r"\((master|senior|s[eê]nior|super master)\)", "", nome, flags=re.I))
    n = re.sub(r"^(bolsa\s+)?((o|a|os|as)\s+)?(jogador(es)?\s+)?", "", n)
    n = re.sub(r"\s+bolsa$", "", n)
    n = re.sub(r"\s+(goleiro|no gol)$", "", n).strip()
    if not n:
        return None, "nome vazio"
    if n in idx:
        return (idx[n], None) if len(idx[n]) == 1 else (None, "nome repetido")
    # nome curto: aceita se só um jogador tem esse nome como palavra inicial ou como apelido antes do " - "
    limpo = lambda v: norm(re.sub(r"\s*[-–]\s*goleiro$", "", v, flags=re.I))
    cands = [pid for pid, v in P.items() if limpo(v) == n]
    if not cands:
        cands = [pid for pid, v in P.items() if limpo(v).split(" ")[: len(n.split())] == n.split()
                 or limpo(v.split(" - ")[0]) == n]
    if len(cands) == 1:
        return [cands[0]], None
    return None, ("vários jogadores com esse nome" if cands else "não achei esse jogador")


def lado_do_time(txt, m, C):
    t = norm(txt)
    t = APELIDOS_TIME.get(t, t)
    for lado, cid in (("h", m[6]), ("a", m[7])):
        b = base_time(C.get(cid, [cid])[0])
        if t and (t == b or b.startswith(t) or t in b.split(" ") or b.endswith(" " + t)):
            return lado
    return None


PADROES = [
    # "MOLINA JOGOU PARA O CHELSEA E FEZ GOL", "TONHÃO JOGOU PARA O FLUMINENSE E FEZ O GOL"
    re.compile(r"(?P<nome>[A-ZÀ-Úa-zà-ú][\wÀ-ú .'-]{1,40}?)\s+JOGOU\s+(?:PARA|PELO|PELA)\s+(?:O\s+|A\s+)?(?P<time>[A-ZÀ-Úa-zà-ú .]{2,30}?)\s+E\s+(?:FEZ|MARCOU)\s+(?P<qtd>UM DOS GOLS|UM GOL|O GOL|GOL|\d+\s+GOLS?)", re.I),
    # "CHARLES FEZ UM DOS GOLS PARA O CITY", "MARCO PACCES (MASTER) FEZ GOL PARA O BRAGANTINO", "X FEZ 2 GOLS"
    re.compile(r"(?P<nome>[A-ZÀ-Úa-zà-ú][\wÀ-ú .()'-]{1,40}?)\s+(?:FEZ|MARCOU|ANOTOU)\s+(?P<qtd>UM DOS GOLS|UM GOL|O GOL|GOL|\d+\s+GOLS|DOIS GOLS|TR[EÊ]S GOLS|OS DOIS GOLS)"
               r"(?:\s+(?:PARA|DO|DA|PELO|PELA|NO|NA)\s+(?:O\s+|A\s+)?(?P<time>[A-ZÀ-Úa-zà-ú .]{2,30}))?", re.I),
    # "Gol do Leicester – Molina ( Bolsa )"
    re.compile(r"GOLS?\s+D[OA]\s+(?P<time>[A-ZÀ-Úa-zà-ú .]{2,30}?)\s*[–-]\s*(?P<nome>[A-ZÀ-Úa-zà-ú .'-]{2,40}?)\s*(?:\(\s*bolsa\s*\)|$|\.)", re.I),
]


def qtd_gols(q):
    q = norm(q)
    m = re.match(r"(\d+)", q)
    if m:
        return int(m.group(1))
    for k, v in NUM.items():
        if q.startswith(k + " gol") or q.startswith("os " + k):
            return v
    return 1


def main():
    s = (APP / "data.js").read_text(encoding="utf8")
    D = json.loads(s[s.index("{"): s.rindex("}") + 1])
    P, C = D["P"], D["C"]
    idx = {}
    for pid, v in P.items():
        idx.setdefault(norm(v), []).append(pid)
    aceitos, revisar = [], []
    for m in D["M"]:
        if len(m) < 17 or not m[16] or not m[10]:
            continue
        reg = {"h": 0, "a": 0}
        for k, lado, *_ in m[13]:
            if k in ("G", "P", "O"):
                reg[lado] += 1
        falta = {"h": max(0, (m[8] or 0) - reg["h"]), "a": max(0, (m[9] or 0) - reg["a"])}
        for c in m[16]:
            txt = re.sub(r"^.*?disse:\s*\S+\s*em\s*\S+\s*", "", c["t"])
            for frase in re.split(r"(?<=[.;])\s+|\s+[–-]\s+(?=[A-ZÀ-Ú]+\s+(?:FEZ|MARCOU))", txt):
                for pad in PADROES:
                    for g in pad.finditer(frase):
                        nome, time = g.group("nome").strip(" .–-"), (g.groupdict().get("time") or "").strip(" .")
                        time = re.split(r"\s+E\s+|\s+COM\s+|,|\s+NO\s+JOGO", time, flags=re.I)[0].strip()
                        nome = re.split(r"\s*[–-]\s+", nome)[-1]
                        if re.search(r"\bcontra\b", frase[g.start(): g.end() + 12], re.I):
                            revisar.append((m, nome, time, 1, "gol contra de jogador de bolsa (conferir para qual time contou)", frase))
                            continue
                        nome = re.split(r"\s+E\s+|,", nome, flags=re.I)[-1].strip()  # "X E Y FEZ" -> ambíguo, fica o último
                        n = qtd_gols(g.groupdict().get("qtd") or "gol")
                        pid, erro = achar_jogador(nome, P, idx)
                        lado = lado_do_time(time, m, C) if time else None
                        if not lado and not time:
                            faltando = [l for l in ("h", "a") if falta[l] > 0]
                            lado = faltando[0] if len(faltando) == 1 else None
                        motivo = erro or (None if lado else f"não sei de qual time é '{time or '?'}'")
                        if not motivo and falta[lado] < n:
                            motivo = "o placar não tem gol sem autor sobrando desse lado"
                        item = [m[0], lado, pid[0] if pid else None, n, frase[:200]]
                        if motivo:
                            revisar.append((m, nome, time, n, motivo, frase))
                        else:
                            falta[lado] -= n
                            aceitos.append(item)
                    if pad.search(frase):
                        break
    D["BG"] = aceitos
    (APP / "data.js").write_text("window.BAGACO=" + json.dumps(D, ensure_ascii=False, separators=(",", ":")) + ";", encoding="utf8")
    linhas = ["# Gols de bolsa para conferir", "",
              "Comentários que citam gol de bolsa, mas que o app não conseguiu ligar a um jogador e a um time com certeza.",
              "Para corrigir, avise quem é o jogador (ou ajuste o comentário no site).", ""]
    for m, nome, time, n, motivo, frase in revisar:
        linhas.append(f"- **{m[1]}** {C.get(m[6], [m[6]])[0]} {m[8]}×{m[9]} {C.get(m[7], [m[7]])[0]} · \"{frase.strip()}\" → {motivo}")
    REV.write_text("\n".join(linhas) + "\n", encoding="utf8")
    print(f"Gols de bolsa: {sum(a[3] for a in aceitos)} aceitos em {len(aceitos)} registros, {len(revisar)} para conferir.")


if __name__ == "__main__":
    main()
