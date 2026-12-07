"""Auditoria independente dos números do Bagaço em Números.
Recalcula tudo a partir dos dados brutos (data.js + manual.js), sem usar o código do app,
e compara com (1) o que o app mostra e (2) o site oficial (artilharia e 3º turno)."""
import json, re, unicodedata, collections

raw = json.load(open('raw.json')); A = json.load(open('app.json'))
M, P, C = raw['M'], raw['P'], raw['C']
SEM = '2026-2º sem'
achados = collections.defaultdict(list)

def norm(s):
    s = unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

# ---------- 1. integridade dos dados ----------
for m in M:
    mid, fin, hs, as_ = m[0], m[10], m[8], m[9]
    hl, al, ev = m[11], m[12], m[13]
    ids_h = [x[0] for x in hl]; ids_a = [x[0] for x in al]
    for lado, ids in (('mandante', ids_h), ('visitante', ids_a)):
        dup = [p for p, n in collections.Counter(ids).items() if n > 1]
        if dup: achados['jogador repetido na mesma escalação'].append(f'{mid} ({lado}): {dup}')
    ambos = set(ids_h) & set(ids_a)
    if ambos: achados['jogador nos dois times do mesmo jogo'].append(f'{mid}: {sorted(ambos)}')
    if not fin: continue
    gols = {'h': 0, 'a': 0}
    for k, s, p in (e[:3] for e in ev):
        if k in ('G', 'P', 'O'): gols[s] += 1
        if p and k in ('G', 'P', 'Y', 'Y2', 'R'):
            dono = ids_h if s == 'h' else ids_a
            if (ids_h or ids_a) and p not in dono and p not in (ids_a if s == 'h' else ids_h):
                achados['evento de quem não está em nenhuma escalação'].append(f'{mid}: {k} {p} ({s})')
            elif p in (ids_a if s == 'h' else ids_h) and k != 'O':
                achados['evento no lado do time adversário'].append(f'{mid}: {k} {p} marcado no lado {s}')
    for j, l, p, n, *_ in raw['BG']:
        if j == mid: gols[l] += n
    if gols['h'] > hs or gols['a'] > as_:
        achados['mais gols registrados do que o placar'].append(f"{mid}: placar {hs}x{as_}, eventos {gols['h']}x{gols['a']}")
    if m[3] == SEM and (gols['h'] < hs or gols['a'] < as_):
        achados[f'gols sem autor ({SEM})'].append(f"{mid}: placar {hs}x{as_}, com autor {gols['h']}x{gols['a']}")

# ---------- 2. números por jogador, recalculados ----------
def res(m, s):
    if not m[10] or m[8] is None: return None
    if m[8] == m[9]: return 'e'
    return 'v' if (s == 'h') == (m[8] > m[9]) else 'd'

def calc(filt):
    o = collections.defaultdict(lambda: dict(j=0, v=0, e=0, d=0, g=0, pen=0, gc=0, y=0, r=0))
    for m in M:
        if not filt(m): continue
        for s, l in (('h', m[11]), ('a', m[12])):
            for x in l:
                r = res(m, s)
                if r: o[x[0]]['j'] += 1; o[x[0]][r] += 1
        for k, s, p in (e[:3] for e in m[13]):
            if not p: continue
            if k in ('G', 'P'): o[p]['g'] += 1
            if k == 'P': o[p]['pen'] += 1
            if k == 'O': o[p]['gc'] += 1
            if k == 'Y': o[p]['y'] += 1
            if k in ('R', 'Y2'): o[p]['r'] += 1
        for j, l, p, n, *_ in raw['BG']:
            if j == m[0]: o[p]['g'] += n
    return o

def comparar(nome, py, app):
    dif = []
    for p in set(py) | set(app):
        a, b = py.get(p, {}), app.get(p, {})
        for k in ('j', 'v', 'e', 'd', 'g', 'pen', 'gc', 'y', 'r'):
            if a.get(k, 0) != b.get(k, 0): dif.append(f'{P.get(p, p)}: {k} recalculado {a.get(k, 0)} × app {b.get(k, 0)}')
    if dif: achados[f'diferença app × recálculo ({nome})'] += dif[:30] + ([f'... e mais {len(dif) - 30}'] if len(dif) > 30 else [])
    return len(dif)

n_geral = comparar('carreira', calc(lambda m: True), A['app']['geral'])
n_sem = 0
for chave, app in A['app']['porSem'].items():
    se, cat = chave.split('|')
    n_sem += comparar(chave, calc(lambda m, se=se, cat=cat: m[3] == se and m[4] == cat), app)

# ---------- 3. artilharia × site oficial ----------
of = [l.split(';') for l in open('oficial_artilharia.txt', encoding='utf8').read().strip().splitlines()]
sem = {'S': calc(lambda m: m[3] == SEM and m[4] == 'Sênior'), 'M': calc(lambda m: m[3] == SEM and m[4] == 'Master')}
por_nome = {}
for p, n in P.items(): por_nome.setdefault(norm(n), []).append(p)
vistos = {'S': set(), 'M': set()}
for cat, nome, g in of:
    ids = por_nome.get(norm(nome), [])
    ids = [p for p in ids if sem[cat].get(p, {}).get('j') or sem[cat].get(p, {}).get('g')] or ids
    if not ids: achados['artilharia oficial: jogador não encontrado no app'].append(f'{cat} {nome} ({g})'); continue
    meu = sum(sem[cat].get(p, {}).get('g', 0) for p in ids); vistos[cat] |= set(ids)
    if meu != int(g): achados['artilharia: app × site oficial'].append(f'{cat} {nome}: site {g}, app {meu}')
for cat in 'SM':
    for p, s in sem[cat].items():
        if s['g'] and p not in vistos[cat]: achados['artilharia: gols no app, mas fora da lista oficial'].append(f"{cat} {P.get(p, p)}: {s['g']}")

# ---------- 4. 3º turno × site oficial (J V E D) e tabelas do app ----------
for linha in open('oficial_3turno.txt', encoding='utf8').read().strip().splitlines():
    cat, clube, j, v, e, d, pts = linha.split(';'); cat = 'Sênior' if cat == 'S' else 'Master'
    cid = next((k for k, x in C.items() if norm(x[0]).startswith(norm(clube)) and x[1] == cat and any(m[3] == SEM and k in (m[6], m[7]) for m in M)), None)
    ms = [m for m in M if m[3] == SEM and m[4] == cat and m[10] and re.search(r'3º\s*Turno', m[5]) and cid in (m[6], m[7])]
    rr = collections.Counter(res(m, 'h' if m[6] == cid else 'a') for m in ms)
    meu = (len(ms), rr['v'], rr['e'], rr['d'])
    if meu != (int(j), int(v), int(e), int(d)): achados['3º turno: recálculo × site oficial'].append(f'{cat} {clube}: site {j}J {v}V {e}E {d}D, recálculo {meu[0]}J {meu[1]}V {meu[2]}E {meu[3]}D')
    bonus = int(pts) - (3 * rr['v'] + rr['e'])
    if bonus: achados['3º turno: pontos de bônus do site (o app não soma)'].append(f'{cat} {clube}: +{bonus}')
    # tabela do 3º turno no app
    app_t = A['tabs'].get(f'{cat}|t2', [])
    linha_app = next((r for r in app_t if norm(r[1]).replace('man ', 'manchester ').startswith(norm(clube))), None)
    if linha_app:
        jj, vv, ee, dd = map(int, linha_app[3:7])
        if (jj, vv, ee, dd) != meu: achados['3º turno: tabela do app × recálculo'].append(f'{cat} {clube}: app {linha_app[3:7]}, recálculo {meu}')
    else: achados['3º turno: clube não achado na tabela do app'].append(f'{cat} {clube}')

# ---------- 5. tabela geral do app × recálculo ----------
for cat in ('Sênior', 'Master'):
    ms = [m for m in M if m[3] == SEM and m[4] == cat and m[10] and re.search(r'\dº\s*Turno', m[5])]
    t = collections.defaultdict(lambda: [0] * 7)
    for m in ms:
        for c, a, b in ((m[6], m[8], m[9]), (m[7], m[9], m[8])):
            x = t[c]; x[0] += 1; x[1 if a > b else 2 if a == b else 3] += 1; x[4] += a; x[5] += b; x[6] = 3 * x[1] + x[2]
    for r in A['tabs'].get(f'{cat}|geral', []):
        c = next((k for k in t if norm(C[k][0]).replace('manchester', 'man') .startswith(norm(r[1]).replace('manchester', 'man'))), None)
        if not c: achados['tabela geral: clube não achado'].append(f'{cat} {r[1]}'); continue
        x = t[c]; app = list(map(int, [r[3], r[4], r[5], r[6], r[7], r[8], r[2]]))
        if app != x: achados['tabela geral: app × recálculo'].append(f'{cat} {r[1]}: app J V E D GP GC Pts {app}, recálculo {x}')

# ---------- 6. goleiros: gols sofridos (regra do app) ----------
gk = collections.defaultdict(lambda: [0, 0])
for m in M:
    if not m[10] or m[8] is None: continue
    for s, l, sofr in (('h', m[11], m[9]), ('a', m[12], m[8])):
        gks = [x for x in l if x[2] == 'g']
        expl = [x for x in gks if len(x) > 4 and x[4] is not None]
        if expl:
            for x in expl: gk[x[0]][0] += 1; gk[x[0]][1] += x[4]
        elif len(gks) == 1: gk[gks[0][0]][0] += 1; gk[gks[0][0]][1] += sofr
tab = next((t for t in A['gk'] if 'Sofridos' in t['h']), None)
if tab:
    for r in tab['r']:
        ids = por_nome.get(norm(r[1]), []) or [p for p, n in P.items() if norm(re.split(r'\s+[-–]\s*', n)[0]) == norm(r[1]) and (gk[p][0] or 'oleiro' in n)]
        if not ids: achados['goleiros: nome não achado'].append(r[1]); continue
        ids = sorted(ids, key=lambda p: -gk[p][0])
        j, s = int(r[2]), int(r[3]); mj, ms_ = gk[ids[0]]
        if (j, s) != (mj, ms_): achados['goleiros: app × recálculo (página Goleiros)'].append(f'{r[1]}: app {j} jogos/{s} sofridos, recálculo {mj}/{ms_}')

# ---------- relatório ----------
print(f'Comparações por jogador: carreira {len(A["app"]["geral"])} jogadores, {len(A["app"]["porSem"])} semestres×categoria')
print(f'Diferenças app × recálculo: carreira {n_geral}, por semestre {n_sem}\n')
for k, v in sorted(achados.items(), key=lambda x: -len(x[1])):
    print(f'## {k} ({len(v)})')
    for x in v[:40]: print('  -', x)
    if len(v) > 40: print(f'  ... e mais {len(v) - 40}')
json.dump(achados, open('achados.json', 'w'), ensure_ascii=False, indent=1)
