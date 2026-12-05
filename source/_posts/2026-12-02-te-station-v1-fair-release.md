---
title: "TE Station v1.0.0: Launching a FAIR Anisotropic Thermoelectric Database"
date: 2026-12-02 12:00:00
author: LeonZhang
tags:
  - Release
  - FAIR Data
  - Thermoelectrics
description: "Overview of the TE Station v1.0.0 release: 685 verbatim-quote grounded transport records across 169 anisotropic & transverse thermoelectric material systems from 46 peer-reviewed papers."
---

Welcome to **TE Station** — an open-access, **FAIR-compliant** workstation built with **Hexo** for researchers investigating anisotropic and transverse thermoelectric transport.

## Corpus Highlights (v1.0.0)

Every record in TE Station is anchored to a SHA-256 checksummed PDF, exact page number, and deterministic verbatim quote verified by 5 domain-physics validation hooks:

| Metric | Value |
| :--- | :--- |
| **Verified Quantitative Records** | 685 |
| **Unique Material Systems** | 169 |
| **Peer-Reviewed Source Papers** | 46 |
| **Goniopolar ($p \times n$) Candidates** | 10 |
| **License** | MIT License |

## FAIR Machine-Actionable Endpoints

All datasets and schemas are served directly via open HTTPS endpoints without authentication:

- **Full FAIR CSV (50 columns, W3C PROV-O / DwC / UCUM)**: [`/data/anisotropic_te_full.csv`](/data/anisotropic_te_full.csv)
- **Curated Clean CSV (27 columns)**: [`/data/anisotropic_te_clean.csv`](/data/anisotropic_te_clean.csv)
- **Structured JSON API**: [`/data/anisotropic_te_records.json`](/data/anisotropic_te_records.json)
- **Frictionless Data Package**: [`/datapackage.json`](/datapackage.json)
- **JSON Schema (Draft 2020-12)**: [`/schema/anisotropic_te.schema.json`](/schema/anisotropic_te.schema.json)
- **Corpus BibTeX**: [`/data/papers_bibliography.bib`](/data/papers_bibliography.bib)

```python
import pandas as pd

df = pd.read_csv("https://leonzhang436.github.io/data/anisotropic_te_full.csv")
print(df[["material_formula", "tensor_component", "value", "unit", "temperature_k"]].head())
```
