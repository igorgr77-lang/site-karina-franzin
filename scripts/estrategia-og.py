"""Gera a imagem de prévia de link (banner-og.jpg, 1200x630) de uma corrida que não tem banner próprio.

A imagem leva a marca, o nome da prova, a distância, a data, a cidade, o desnível, o mapa do percurso
(percurso-mapa.webp) e a altimetria. Só é usada quando a pasta não tem banner.webp (o build gera o
banner-og.jpg a partir do banner quando ele existe).

Uso: python -I scripts/estrategia-og.py percursos/<slug> [percursos/<slug> ...]
"""
import json
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTES = os.path.join(RAIZ, "scripts", "marca", "fonts")
LOGO = os.path.join(RAIZ, "assets", "marca", "png", "kf-horizontal-escuro-1024.png")
W, H = 1200, 630
PRETO = (26, 26, 26)
LARANJA = (255, 107, 53)
BRANCO = (255, 255, 255)
CINZA = (200, 200, 200)
DIAS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"]


def fonte(nome, tam):
    return ImageFont.truetype(os.path.join(FONTES, nome), tam)


def course_data(pasta):
    # course-data.js é JavaScript (window.COURSE_DATA = {...}): o Node lê e devolve em JSON
    import subprocess
    arq = os.path.abspath(os.path.join(pasta, "course-data.js"))
    js = "global.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.COURSE_DATA))"
    return json.loads(subprocess.run(["node", "-e", js, arq], capture_output=True, check=True, encoding="utf-8").stdout)


def num(v, casas=0):
    return f"{v:.{casas}f}".replace(".", ",")


def gerar(pasta):
    if os.path.exists(os.path.join(pasta, "banner.webp")):
        print(f"   {pasta}: tem banner.webp, o build usa o banner")
        return
    cfg = json.load(open(os.path.join(pasta, "estrategia.config.json"), encoding="utf-8"))
    dados = course_data(pasta)
    pag, ev, race = cfg.get("pagina", {}), cfg.get("evento", {}), dados.get("race", {})
    card = pag.get("card", {})
    trilha = dados["cleanTrack"]

    img = Image.new("RGB", (W, H), PRETO)
    # brilho laranja suave no canto
    brilho = Image.new("RGB", (W, H), PRETO)
    ImageDraw.Draw(brilho).ellipse((-300, 250, 700, 1050), fill=(90, 38, 15))
    img = Image.blend(img, brilho.filter(ImageFilter.GaussianBlur(160)), 1.0)
    d = ImageDraw.Draw(img)

    # mapa à direita
    mapa_x, mapa_y, mapa_w, mapa_h = 630, 40, 530, 390
    mapa_arq = os.path.join(pasta, "percurso-mapa.webp")
    if os.path.exists(mapa_arq):
        m = Image.open(mapa_arq).convert("RGB")
        # tira a faixa de título (em cima) e a legenda (embaixo) do mapa gerado pelo build
        m = m.crop((0, round(m.height * 0.07), m.width, round(m.height * 0.93)))
        esc = max(mapa_w / m.width, mapa_h / m.height)
        m = m.resize((round(m.width * esc), round(m.height * esc)), Image.LANCZOS)
        cx, cy = (m.width - mapa_w) // 2, (m.height - mapa_h) // 2
        m = m.crop((cx, cy, cx + mapa_w, cy + mapa_h))
        masc = Image.new("L", (mapa_w, mapa_h), 0)
        ImageDraw.Draw(masc).rounded_rectangle((0, 0, mapa_w, mapa_h), 22, fill=255)
        img.paste(m, (mapa_x, mapa_y), masc)
        d.rounded_rectangle((mapa_x, mapa_y, mapa_x + mapa_w, mapa_y + mapa_h), 22, outline=LARANJA, width=3)

    # altimetria embaixo
    alt_y0, alt_y1 = 470, 600
    eles = [p["ele"] for p in trilha]
    mn, mx = min(eles), max(eles)
    total = trilha[-1]["dist"]
    passo = max(1, len(trilha) // 400)
    pts = [(40 + p["dist"] / total * (W - 80), alt_y1 - (p["ele"] - mn) / ((mx - mn) or 1) * (alt_y1 - alt_y0))
           for i, p in enumerate(trilha) if i % passo == 0 or i == len(trilha) - 1]
    area = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(area).polygon(pts + [(W - 40, alt_y1 + 10), (40, alt_y1 + 10)], fill=LARANJA + (70,))
    img.paste(area, (0, 0), area)
    d = ImageDraw.Draw(img)
    d.line(pts, fill=LARANJA, width=4, joint="curve")

    # logo
    logo = Image.open(LOGO).convert("RGBA")
    lw = 300
    logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
    img.paste(logo, (60, 48), logo)

    # textos
    nome = (ev.get("nomeOficial") or pag.get("nome") or "").upper()
    distancia = (card.get("distancia") or "").upper()
    x, y = 60, 150
    f_nome = fonte("BarlowCondensed-ExtraBoldItalic.ttf", 58)
    while d.textlength(nome, font=f_nome) > 560 and f_nome.size > 36:
        f_nome = fonte("BarlowCondensed-ExtraBoldItalic.ttf", f_nome.size - 2)
    for linha in quebra(d, nome, f_nome, 560)[:2]:
        d.text((x, y), linha, font=f_nome, fill=BRANCO)
        y += f_nome.size + 2
    f_dist = fonte("BarlowCondensed-ExtraBoldItalic.ttf", 104)
    d.text((x - 4, y - 6), distancia, font=f_dist, fill=LARANJA)
    y += 108
    f_sub = fonte("BarlowCondensed-SemiBold.ttf", 34)
    d.text((x, y), "PERCURSO E ESTRATÉGIA DE PROVA", font=f_sub, fill=BRANCO)
    y += 46
    data = race.get("date") or ""
    partes = []
    mt = re.match(r"(\d{4})-(\d{2})-(\d{2})", data)
    if mt:
        import datetime
        dt = datetime.date(int(mt[1]), int(mt[2]), int(mt[3]))
        partes.append(f"{mt[3]}/{mt[2]}/{mt[1]}")
    cidade = ev.get("cidade") or card.get("cidade") or ""
    if cidade:
        partes.append(f"{cidade}{(' – ' + ev['uf']) if ev.get('uf') else ''}")
    ganho = sum(max(0, b["ele"] - a["ele"]) for a, b in zip(trilha, trilha[1:]))
    f_info = fonte("BarlowCondensed-SemiBold.ttf", 28)
    d.text((x, y), "  ·  ".join(partes), font=f_info, fill=CINZA)
    d.text((x, y + 36), f"+{num(ganho)} m de subida  ·  GPX e pace de cada trecho", font=f_info, fill=CINZA)

    saida = os.path.join(pasta, "banner-og.jpg")
    img.save(saida, "JPEG", quality=85, optimize=True, progressive=True)
    print(f"   {saida}")


def quebra(d, texto, f, largura):
    linhas, atual = [], ""
    for p in texto.split():
        teste = (atual + " " + p).strip()
        if d.textlength(teste, font=f) <= largura:
            atual = teste
        else:
            linhas.append(atual)
            atual = p
    linhas.append(atual)
    return linhas


if __name__ == "__main__":
    for p in sys.argv[1:]:
        gerar(p)
