#!/usr/bin/env python3
"""Lê uma ficha baixada como texto simples e escreve o item dela para o fichas.json.
Uso: python3 ferramentas/secoes.py ficha.txt
Conta as palavras de cada seção "NC03-S1 | Título" e para no glossário."""
import json, re, sys

t = open(sys.argv[1], encoding="utf-8-sig").read()
c = re.search(r"\b((?:MG|NC|FT)\d+)\b", t)[1]
ms = list(re.finditer(r"(?m)^\W*" + c + r"-(S\d+) \| (.+)$", t))
if not ms:
    sys.exit("Não achei nenhuma linha no formato " + c + "-S1 | Título.")
secoes = []
for i, m in enumerate(ms):
    b = t[m.end(): ms[i + 1].start() if i + 1 < len(ms) else len(t)]
    g = re.search(r"(?mi)^\W*(gloss[áa]rio|consigo explicar)", b)
    if g:
        b = b[: g.start()]
    secoes.append({"id": m[1], "t": re.sub(r"\s*\([^()]*\)\s*$", "", m[2].strip()), "p": len(b.split())})
print(' {"id": "%s", "n": "NOME CURTO", "de": "de NOME CURTO", "secoes": [' % c)
print(",\n".join("  " + json.dumps(s, ensure_ascii=False) for s in secoes))
print(" ]}")
