import sys, warnings
warnings.filterwarnings("ignore")
import pymupdf
pdf, destino, *paginas = sys.argv[1:]
d = pymupdf.open(pdf)
import os
os.makedirs(destino, exist_ok=True)
for p in paginas:
    i = int(p) - 1
    d[i].get_pixmap(dpi=70).save(f"{destino}/p{int(p):02d}.png")
print(d.page_count)
