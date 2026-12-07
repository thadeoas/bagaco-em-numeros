"""Recorta o rosto de cada foto de atleta (do site oficial) num quadrado padrão.

Para cada atleta com foto em app/data.js (F[id].f), baixa a foto, acha o rosto com o detector
do OpenCV e salva um recorte quadrado de 160x160 com o rosto centralizado e sempre do mesmo
tamanho em app/rostos/<arquivo>.jpg. Grava app/rostos.js com { id: "arquivo.jpg" }.

Fotos já processadas (mesma URL e mesma VERSAO) são puladas. Quando não acha rosto, usa a parte de
cima da foto e lista o atleta em scraper/rostos_revisar.md.

Detector: YuNet (rede neural do OpenCV, modelo em scraper/modelos/). Até 07/12/2026 era o Haar
cascade, que confundia o escudo da camisa verde de goleiro com rosto e recortava o corpo.
Depois de recortar, o rosto é procurado de novo no recorte e tem de estar no centro; se não estiver, o atleta vai para
a lista de revisão e o app mostra a foto original.
"""
import hashlib
import json
import pathlib
import time

import cv2
import numpy as np
import requests

RAIZ = pathlib.Path(__file__).resolve().parent.parent
DATA = RAIZ / "app" / "data.js"
PASTA = RAIZ / "app" / "rostos"
SAIDA = RAIZ / "app" / "rostos.js"
CACHE = RAIZ / "scraper" / "rostos_cache.json"
REVISAR = RAIZ / "scraper" / "rostos_revisar.md"
LADO = 160          # tamanho final (px)
MARGEM = 2.6        # o quadrado tem 2,6x a largura do rosto (caixa do YuNet): rosto sempre do mesmo tamanho
VERSAO = 3          # mude para reprocessar todas as fotos
MODELO = RAIZ / "scraper" / "modelos" / "face_detection_yunet_2023mar.onnx"

texto = DATA.read_text(encoding="utf8")
D = json.loads(texto[texto.index("{"): texto.rindex("}") + 1])
F, P = D.get("F", {}), D.get("P", {})
cache = json.loads(CACHE.read_text(encoding="utf8")) if CACHE.exists() else {}
PASTA.mkdir(exist_ok=True)

detector = cv2.FaceDetectorYN.create(str(MODELO), "", (320, 320), 0.8, 0.3, 5000)
sess = requests.Session()
sess.headers["User-Agent"] = "Mozilla/5.0 (bagaco-em-numeros)"


def detecta(img, confianca=0.8):
    """Lista de (x, y, w, h, score) dos rostos achados pelo YuNet."""
    h, w = img.shape[:2]
    escala = max(1.0, 400 / min(h, w))  # foto pequena: amplia para achar rosto miúdo
    if escala > 1:
        img = cv2.resize(img, None, fx=escala, fy=escala, interpolation=cv2.INTER_CUBIC)
    detector.setScoreThreshold(confianca)
    detector.setInputSize((img.shape[1], img.shape[0]))
    _, r = detector.detect(img)
    if r is None:
        return []
    return [(f[0] / escala, f[1] / escala, f[2] / escala, f[3] / escala, float(f[14])) for f in r]


def candidatos(img):
    """Rostos achados, do mais provável para o menos: (x, y, w, h)."""
    h = img.shape[0]
    achados = [f for f in detecta(img) if f[2] >= 12]
    # a confiança pesa mais (alambrado e janela podem virar "rosto" com nota ~0,8; rosto real ~0,9+);
    # depois, prefere o rosto grande e alto na imagem
    return [f[:4] for f in sorted(achados, key=lambda f: -(f[4] ** 8) * f[2] * f[3] * (1.5 - f[1] / h))]


def confere(q):
    """O recorte tem um rosto no centro, do tamanho esperado?"""
    for x, y, w, h, _ in detecta(q, 0.6):
        cx, cy = x + w / 2, y + h / 2
        if abs(cx - LADO / 2) < LADO * 0.18 and abs(cy - LADO / 2) < LADO * 0.22 and w > LADO * 0.22:
            return True
    return False


def recorta(img, rosto):
    h, w = img.shape[:2]
    if rosto is not None:
        x, y, fw, fh = rosto
        cx, cy, lado = x + fw / 2, y + fh * 0.52, fw * MARGEM
    else:  # sem rosto: parte de cima e do meio (fotos de corpo inteiro)
        lado = min(w, h) * (0.45 if h > w * 1.2 else 0.8)
        cx, cy = w / 2, lado * 0.55
    # recorte com borda repetida quando o quadrado passa da foto
    pad = int(lado)
    grande = cv2.copyMakeBorder(img, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
    x0, y0 = int(cx - lado / 2) + pad, int(cy - lado / 2) + pad
    q = grande[y0:y0 + int(lado), x0:x0 + int(lado)]
    return cv2.resize(q, (LADO, LADO), interpolation=cv2.INTER_AREA)


saida, sem_rosto, erros, novos = {}, [], [], 0
for pid, info in F.items():
    url = (info or {}).get("f")
    if not url:
        continue
    nome = "r" + hashlib.md5(pid.encode()).hexdigest()[:10] + ".jpg"
    c = cache.get(pid)
    if c and c.get("url") == url and c.get("v") == VERSAO and (PASTA / nome).exists():
        saida[pid] = nome
        if not c.get("rosto"):
            sem_rosto.append(pid)
        continue
    try:
        r = sess.get(url, timeout=30)
        r.raise_for_status()
        img = cv2.imdecode(np.frombuffer(r.content, np.uint8), cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("imagem ilegível")
    except Exception as e:  # noqa: BLE001
        erros.append(f"{pid}: {e}")
        continue
    rosto, q = None, None
    for f in candidatos(img)[:4]:  # o primeiro candidato cujo recorte passa na conferência
        q = recorta(img, f)
        if confere(q):
            rosto = f
            break
    if rosto is None:
        q = recorta(img, None)
    cv2.imwrite(str(PASTA / nome), q, [cv2.IMWRITE_JPEG_QUALITY, 84])
    cache[pid] = {"url": url, "rosto": rosto is not None, "v": VERSAO}
    saida[pid] = nome
    novos += 1
    if rosto is None:
        sem_rosto.append(pid)
    time.sleep(0.2)

# apaga recortes de atletas que não têm mais foto
for arq in PASTA.glob("r*.jpg"):
    if arq.name not in set(saida.values()):
        arq.unlink()

# só entra no app quem teve o rosto encontrado; os outros continuam com a foto original
usar = {p: n for p, n in saida.items() if p not in set(sem_rosto)}
SAIDA.write_text("window.BAGACO_ROSTO=" + json.dumps(usar, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + ";\n", encoding="utf8")
CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=0, sort_keys=True), encoding="utf8")
linhas = ["# Fotos para conferir", "", "Rosto não encontrado automaticamente; o app mostra a foto original desses atletas.", ""]
linhas += [f"- {P.get(p, p)} (`{p}`)" for p in sorted(sem_rosto)]
if erros:
    linhas += ["", "## Não deu para baixar", ""] + [f"- {e}" for e in erros]
REVISAR.write_text("\n".join(linhas) + "\n", encoding="utf8")
print(f"{len(saida)} recortes ({novos} novos), {len(sem_rosto)} sem rosto detectado, {len(erros)} erros")
