# números como o app calcula (roda o app de verdade num navegador)
import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8765/'); pg.wait_for_timeout(2000)
    app = pg.evaluate("""() => {
      const B = window.BG, out = { geral: {}, porSem: {} };
      const pick = s => ({ j: s.j, v: s.v, e: s.e, d: s.d, g: s.g, pen: s.pen, gc: s.gc, y: s.y, r: s.r });
      for (const p of B.allPlayers()) out.geral[p] = pick(B.aggregate(p));
      for (const se of B.seasons) for (const c of B.CATS) { const f = B.filterFn(c, se);
        for (const p of B.allPlayers()) { const s = B.aggregate(p, f); if (s.j || s.g || s.y || s.r) (out.porSem[se + '|' + c] ||= {})[p] = pick(s); } }
      return out; }""")
    # tabelas do semestre atual, como aparecem na tela (Geral e cada turno)
    tabs = {}
    for cat in ['Sênior', 'Master']:
        for fase in ['geral', 't0', 't1', 't2']:
            pg.goto(f'http://localhost:8765/#/tabelas?cat={cat}&fase={fase}'); pg.wait_for_timeout(900)
            rows = pg.evaluate("""() => [...document.querySelectorAll('#app table')[0].querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.trim()))""")
            tabs[cat + '|' + fase] = rows
    # goleiros do semestre atual (página Goleiros)
    pg.goto('http://localhost:8765/#/goleiros'); pg.wait_for_timeout(1200)
    gk = pg.evaluate("""() => [...document.querySelectorAll('#app table')].map(t => ({ h: [...t.querySelectorAll('th')].map(x => x.innerText.trim()), r: [...t.querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.trim()), ) }))""")
    json.dump({'app': app, 'tabs': tabs, 'gk': gk, 'errs': errs}, open('app.json', 'w'))
    print('erros de página:', errs); b.close()
