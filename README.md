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
``` 
🤝 Contributing
We welcome contributions from the global thermoelectric research community to help accelerate progress in the field. If you have published anisotropic thermoelectric transport data to share:

Open an Issue: Submit the publication's DOI along with key directional transport metrics.

Submit a Pull Request: Fork this repository, format your data according to the schema in data/, and open a Pull Request.

📄 License & Citation
This project is licensed under the MIT License — see the LICENSE file for details.

If you use data or tools from TE Station in your research, please cite both the original literature sources (DOIs) listed in the dataset and this repository:
```bibliography
>@misc{TEStation2026,
> author       = {LeonZhang},
>  title        = {TE Station: Anisotropic Thermoelectric Transport Database},
>  year         = {2026},
>  publisher    = {GitHub},
>  journal      = {GitHub repository},
>  howpublished = {\url{[https://github.com/leonzhang436/leonzhang436.github.io]
>  (https://github.com/leonzhang436/leonzhang436.github.io)}}
> }
```

### Quick Tip Before Committing
Since the license section links to `[LICENSE](LICENSE)`, remember to add a `LICENSE` file to your repository root later (GitHub makes this easy: click **Add file** → **Create new file**, name it `LICENSE`, and click the **"Choose a license template"** button to pick MIT).
