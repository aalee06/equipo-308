"""Utilidades PDF con PyMuPDF.
  paginas.py buscar <pdf> <claves.json> <salida.json>   → página (1-based) donde aparece cada texto tras la marca §§CONTENIDO§§
  paginas.py unir   <portada.pdf> <cuerpo.pdf> <salida.pdf> <marcadores.json> <titulo> <autor>
"""
import json
import re
import sys
import warnings

warnings.filterwarnings("ignore")
import pymupdf as fitz  # noqa: E402


def norm(t):
    return re.sub(r"\s+", " ", t).strip()


def buscar(pdf, claves, salida):
    d = fitz.open(pdf)
    textos = [norm(p.get_text()) for p in d]
    inicio = next((i for i, t in enumerate(textos) if "§§CONTENIDO§§" in t), 0)
    claves = json.load(open(claves, encoding="utf-8"))
    res, faltan = {}, []
    for k, txt in claves.items():
        n = norm(txt)[:42]
        for i in range(inicio, len(d)):
            if n in textos[i]:
                res[k] = i + 1
                break
        else:
            faltan.append(k)
    json.dump({"paginas": res, "faltan": faltan, "total": len(d), "inicio": inicio + 1}, open(salida, "w", encoding="utf-8"))


def unir(portada, cuerpo, salida, marcadores, titulo, autor):
    out = fitz.open()
    out.insert_pdf(fitz.open(portada))
    out.insert_pdf(fitz.open(cuerpo))
    ms = json.load(open(marcadores, encoding="utf-8"))
    toc = [[m["nivel"], m["titulo"], m["pagina"] + 1] for m in ms if m.get("pagina")]
    # La jerarquía del marcador no puede saltar niveles
    prev = 0
    for t in toc:
        t[0] = min(t[0], prev + 1)
        prev = t[0]
    if toc:
        out.set_toc(toc)
    out.set_metadata({"title": titulo, "author": autor, "subject": "Ingeniería del Software · Universidad de Córdoba", "creator": "SG-CICT build"})
    out.save(salida, garbage=4, deflate=True)
    print("paginas", out.page_count)


if __name__ == "__main__":
    if sys.argv[1] == "buscar":
        buscar(*sys.argv[2:5])
    else:
        unir(*sys.argv[2:8])
