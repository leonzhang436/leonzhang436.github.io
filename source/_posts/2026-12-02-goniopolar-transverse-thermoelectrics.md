---
title: "Goniopolarity (p × n) & Rotated-Crystal Transverse Thermoelectrics"
date: 2026-12-02 12:10:00
author: LeonZhang
tags:
  - Goniopolarity
  - Transverse TE
  - Physics
description: "How opposite-polarity conduction along orthogonal crystal axes enables zero-field transverse thermoelectrics and how to simulate optimal cut angles in TE Station's Rotated-Crystal Lab."
---

Unlike conventional longitudinal thermoelectric modules that require alternating $p$-type and $n$-type legs connected electrically in series and thermally in parallel, **anisotropic single crystals** can generate a **zero-field transverse electric field** perpendicular to an applied temperature gradient $\nabla T$.

## Rotated-Frame Tensor Physics

When a crystal with distinct principal-axis Seebeck coefficients $S_\parallel \neq S_\perp$ is cut at an angle $\theta$ relative to its principal axes, the off-diagonal (transverse) Seebeck component becomes:

$$S_{yx}(\theta) = (S_\parallel - S_\perp)\sin\theta\cos\theta$$

While $|S_{yx}(\theta)|$ peaks at $\theta = 45^\circ$, the **transverse figure of merit** $z_{yx}T(\theta)$ also depends on the rotated thermal conductivity $\kappa_{xx}(\theta)$ and electrical resistivity $\rho_{yy}(\theta)$:

$$\kappa_{xx}(\theta) = \kappa_\parallel \cos^2\theta + \kappa_\perp \sin^2\theta, \qquad \rho_{yy}(\theta) = \rho_\parallel \sin^2\theta + \rho_\perp \cos^2\theta$$

$$z_{yx}T(\theta) = \frac{S_{yx}^2(\theta)\,T}{\kappa_{xx}(\theta)\,\rho_{yy}(\theta)}$$

When $\kappa$ and $\rho$ are strongly anisotropic, the optimal cut angle $\theta_{\mathrm{opt}}$ shifts away from $45^\circ$!

## Why Goniopolar ($p \times n$) Materials Stand Out

If a material exhibits **goniopolarity** (or axis-dependent conduction polarity, ADCP) — meaning $S_\parallel > 0$ ($p$-type) along one crystal axis and $S_\perp < 0$ ($n$-type) along an orthogonal axis — then $|S_\parallel - S_\perp| = |S_\parallel| + |S_\perp|$ adds constructively rather than subtracting.

You can explore all **10 goniopolar candidates** in the [Material Dossiers tab](/#tab=materials) and simulate **18 multi-axis presets** interactively in the [Rotated-Crystal TE Lab](/#tab=lab).
