---
title: "Why Cross-Unit Heatmaps Mislead: Smart Physics Coloring & UCUM Normalization"
date: 2026-12-02 12:20:00
author: LeonZhang
tags:
  - Data Visualization
  - UCUM
  - Methodology
description: "Why applying a raw 3-color scale across heterogeneous thermoelectric properties distorts comparisons, and how TE Station fixes this with polarity badges and within-unit percentiles."
---

In flat spreadsheet exports of multi-property materials databases, applying a single 3-color conditional formatting scale (Red = `min`, Yellow = `P50`, Green = `max`) across the `value` column mixes physically incommensurate quantities — for example, dimensionless $ZT \approx 0.5$, Seebeck coefficients in $\mu\text{V/K}$, thermal conductivities in $\text{W/(m}\cdot\text{K)}$, and electrical resistivities in $\mu\Omega\cdot\text{cm}$.

## How TE Station Solves Cross-Unit Distortion

In **TE Station's Data Explorer**, the default **Smart Physics Value Coloring** mode separates physical dimensions before visualizing magnitude:

1. **Signed Polarity Badges ($p+$ / $n-$)** for thermopower, Nernst, and Peltier coefficients, immediately distinguishing hole-dominated ($+$) vs. electron-dominated ($-$) transport.
2. **Within-(Property + Unit) Percentile Bars**: Every numerical bar is normalized strictly among records sharing the exact same `property_name` and canonical `unit`.
3. **UCUM / QUDT SI Conversion**: Every canonical unit is mapped in [`/schema/units_ontology.json`](/schema/units_ontology.json) with SI conversion factors (`si_value`, `si_unit`) for interoperable machine learning pipelines.
4. **Side-by-Side Comparison**: Curious how raw spreadsheet color scales behave? You can still switch the Value Coloring dropdown to *Excel Raw Sheet 3-Color Scale* in the [Data Explorer](/#tab=explorer) to see the difference directly.
