# TE Station | Anisotropic Thermoelectric Transport Database

[![Live Workstation](https://img.shields.io/badge/Live_Workstation-leonzhang436.github.io-0284c7?style=flat-square)](https://leonzhang436.github.io)
[![FAIR Principles](https://img.shields.io/badge/FAIR_Compliant-F%20%C2%B7%20A%20%C2%B7%20I%20%C2%B7%20R-10b981?style=flat-square)](https://leonzhang436.github.io/#tab=fair)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square)](LICENSE)

**TE Station** is an open-access, **FAIR-compliant** online data workstation dedicated to advancing research in **Thermoelectric (TE) Materials**. Currently, this project focuses on a systematic, searchable **Anisotropic & Transverse Thermoelectric Transport Database** (**685 100% verbatim-grounded records across 169 material systems from 46 peer-reviewed publications**), providing researchers worldwide with benchmark transport parameters across crystallographic orientations.

🔗 **Live Workstation**: [https://leonzhang436.github.io](https://leonzhang436.github.io)

---

## 📌 Core Scope & Collected Properties

This database highlights directional transport disparities in layered, low-symmetry, topological, and magnetic materials (e.g., in-plane $a/b$-axis vs. out-of-plane $c$-axis, rotated-crystal off-diagonal responses, and goniopolar $p \times n$ transport). Core physical properties cataloged include:

* **Electrical & Thermoelectric Transport**: Principal & off-diagonal Seebeck coefficients ($S_{ii}, S_{xy}$), anomalous/ordinary Nernst thermopower ($S_{xy}^A$), electrical conductivity/resistivity ($\sigma, \rho$), and power factor ($PF = S^2\sigma$)
* **Thermal Transport**: Directional thermal conductivity ($\kappa_{ii}$) across principal axes
* **Performance Metrics**: Longitudinal figure of merit ($zT$), transverse figure of merit ($z_{yx}T$), and directional anisotropy ratios ($\Delta S$, $\rho_{\parallel}/\rho_{\perp}$)
* **Provenance & Material Metadata**: Chemical formula, IUPAC element indexing, crystal system, space group, sample form, temperature $T$, magnetic field $B$, DOI, PDF `SHA-256` checksum, page number, and deterministic verbatim quotes

---

## 🖥️ Interactive Workstation Capabilities

1. **Data Explorer & Periodic Table Filter (`#tab=explorer`)**: 51-element IUPAC periodic table filter (`AND`/`OR`), multi-facet property/symmetry/condition filtering, **Smart Physics Value Coloring** ($p/n$ polarity + within-property/unit percentiles), and one-click CSV/JSON/JSON-LD/BibTeX export.
2. **Material Dossiers (`#tab=materials`)**: 169 system profiles highlighting **10 Goniopolar ($p \times n$) candidates** and directional Seebeck spans.
3. **Unit-Commensurate Visual Analytics (`#tab=analytics`)**: Interactive SVG scatter plots ($T$, $B$, $\theta$, Year vs. commensurate transport properties) linked directly to PDF quotes.
4. **Rotated-Crystal Transverse TE Lab (`#tab=lab`)**: Tensor rotation simulator for $S_{yx}(\theta) = (S_\parallel - S_\perp)\sin\theta\cos\theta$, optimal crystal cut angle $\theta_{\mathrm{opt}}$, and $z_{yx}T(\theta)$ across 18 database presets.
5. **FAIR & Provenance Hub (`#tab=fair`)**: Persistent record PIDs (`urn:uuid:<claim_id>`), W3C PROV-O / Darwin Core metadata, Frictionless `datapackage.json`, JSON Schema 2020-12, and UCUM/QUDT unit ontology.

---

## 🗂️ Repository Structure

```text
leonzhang436.github.io/
├── index.html          # Frontend web workstation (FAIR Signposting + Schema.org JSON-LD)
├── datapackage.json    # Frictionless Data Package v1 descriptor
├── data/               # Open thermoelectric transport datasets (CSV / JSON / BibTeX / JS bundle)
├── schema/             # JSON Schema (2020-12) & UCUM/QUDT unit conversion ontology
├── metadata/           # Standalone W3C PROV-O + Schema.org JSON-LD metadata
├── assets/             # Stylesheets and zero-dependency interactive visualization engine
├── tools/              # Reproducible FAIR data builder & Hexo sync scripts
├── LICENSE             # MIT License
└── README.md           # Project documentation
```

---

## 🤝 Contributing

We welcome contributions from the global thermoelectric research community to help accelerate progress in the field. If you have published anisotropic thermoelectric transport data to share:

* **Open an Issue**: Submit the publication's DOI along with key directional transport metrics.
* **Submit a Pull Request**: Fork this repository, format your data according to [`schema/anisotropic_te.schema.json`](schema/anisotropic_te.schema.json) and [`data/`](data/), and open a Pull Request.

---

## 📄 License & Citation

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

If you use data or tools from **TE Station** in your research, please cite both the original literature sources (DOIs) listed in the dataset and this repository:

```bibtex
@misc{TEStation2026,
  author       = {LeonZhang},
  title        = {TE Station: Anisotropic Thermoelectric Transport Database},
  year         = {2026},
  publisher    = {GitHub},
  journal      = {GitHub repository},
  howpublished = {\url{https://github.com/leonzhang436/leonzhang436.github.io}},
  url          = {https://leonzhang436.github.io}
}
```
