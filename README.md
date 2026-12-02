# TE Station | Anisotropic Thermoelectric Transport Database

**TE Station** is an open-access online data workstation dedicated to advancing research in **Thermoelectric (TE) Materials**. Currently, this project focuses on building a systematic, searchable **Anisotropic Thermoelectric Transport Database**, providing researchers worldwide with benchmark transport parameters across different crystallographic orientations.

🔗 **Live Workstation**: [https://leonzhang436.github.io](https://leonzhang436.github.io)

---

## 📌 Core Scope & Collected Properties

This database highlights directional transport disparities in layered and low-symmetry crystalline materials (e.g., in-plane $a/b$-axis vs. out-of-plane $c$-axis). Core physical properties cataloged include:

* **Electrical Transport**: Electrical conductivity ($\sigma$), Seebeck coefficient ($S$), and power factor ($PF = S^2\sigma$)
* **Thermal Transport**: Total thermal conductivity ($\kappa_{total}$), lattice thermal conductivity ($\kappa_{lat}$), and electronic thermal conductivity ($\kappa_{ele}$)
* **Performance Metrics**: Dimensionless figure of merit ($zT$) and directional anisotropy ratios
* **Material Metadata**: Chemical formula, space group, crystal structure characteristics, temperature dependence, and original literature references (DOI)

---

## 🗂️ Repository Structure

As the dataset expands, the repository is organized as follows:

```text
leonzhang436.github.io/
├── index.html          # Frontend web interface for browsing and filtering data
├── data/               # Raw and curated thermoelectric transport datasets (CSV / JSON)
├── assets/             # Crystal structure diagrams, stylesheets, and frontend scripts
└── README.md           # Project documentation
