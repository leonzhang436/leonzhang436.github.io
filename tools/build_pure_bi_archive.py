#!/usr/bin/env python3
"""
Build the structured, categorized Pure Bismuth (Bi, R-3m) SCS/CCS Tensor Archive
for TE Station (leonzhang436.github.io):
  - SCS Effective Tensor Database (3x3 matrices: nominal diag(T_in, T_in, T_out)
    + EBSD-rotated full 3x3 effective tensor T_SCS = R^-1 T_CCS R per Qin et al. 2026 Eqs. 2-6)
  - CCS Intrinsic Tensor Database (diag(T_aa, T_aa, T_cc) for Binary & Trigonal axes
    across Gallo 1963, Yim 1972, Lenoir 1996, and Qin 2026 Tensor Inversion)
  - 10 categorized one-click export CSVs under TE_Station/data/pure_bi/
  - Copies original Fig. 2(a)-(c) images & verified overlays into assets/bi_figs/
  - Writes pure_bi_archive.json (embedded into te_station_bundle.js by build_fair_package.py)
"""
from __future__ import annotations

import csv
import json
import math
import os
import shutil
from pathlib import Path

import numpy as np

DB_DIR = Path(r"D:\Ai4S\Trait_Trawler\Anisotropic_TE_database")
PURE_BI_DIR = DB_DIR / "Pure_bismuth_data"
DIGI_DIR = PURE_BI_DIR / "digitized_csv"
IMG_DIR = PURE_BI_DIR / "images"

TE_DIR = DB_DIR / "TE_Station"
OUT_BI_DIR = TE_DIR / "data" / "pure_bi"
SRC_BI_DIR = TE_DIR / "source" / "data" / "pure_bi"
THEME_FIGS_DIR = TE_DIR / "themes" / "te-station" / "source" / "assets" / "bi_figs"
ROOT_FIGS_DIR = TE_DIR / "assets" / "bi_figs"

for d in (OUT_BI_DIR, SRC_BI_DIR, THEME_FIGS_DIR, ROOT_FIGS_DIR):
    d.mkdir(parents=True, exist_ok=True)

# EBSD Euler angles from Qin et al., Chin. Phys. Lett. 43, 020802 (2026), Sec. 2 (line 43 of full.md)
EULER_IN = (118.4, 16.5, 3.0)     # (phi1, Phi, phi2) in degrees
EULER_OUT = (151.0, 80.2, 47.5)   # (phi1, Phi, phi2) in degrees

FIG_FILES = {
    "fig2a": {
        "orig": "7e989ac5ad696b8d455daa78cd7a3e42d3a7978411af71ad6a57390c2d0bf37b.jpg",
        "overlay": "fig2a_rho_all_series_overlay.png",
        "dst_orig": "fig2a_rho.jpg",
        "dst_overlay": "fig2a_rho_overlay.png",
    },
    "fig2b": {
        "orig": "2033531f5c84c70658ccb01745ff1a8d9006405cf4455abde6d8417404f13f02.jpg",
        "overlay": "fig2b_kappa_all_series_overlay.png",
        "dst_orig": "fig2b_kappa.jpg",
        "dst_overlay": "fig2b_kappa_overlay.png",
    },
    "fig2c": {
        "orig": "cb3c266db3efe1800ad788314bb765486069ce496978cb433b8ea0da0ebcdd7d.jpg",
        "overlay": "fig2c_Seebeck_all_series_overlay.png",
        "dst_orig": "fig2c_seebeck.jpg",
        "dst_overlay": "fig2c_seebeck_overlay.png",
    },
}

PAPERS_META = {
    "Qin2026": {
        "key": "Qin2026",
        "short": "Qin et al. (2026)",
        "label_zh": "Qin et al. (2026) · 实测 SCS + 张量反演",
        "label_en": "Qin et al. (2026) · Measured SCS + Tensor Inversion",
        "frame": "SCS & CCS (Tensor Inversion)",
        "doi": "10.1088/0256-307X/43/2/020802",
        "original_doi": "10.1088/0256-307X/43/2/020802",
        "title": "Determination of Anisotropic Thermoelectric Properties of Bismuth Using a Tensor Inversion Method",
        "journal": "Chin. Phys. Lett. 43, 020802 (2026)",
        "year": 2026,
        "citation": "Qin, X. et al., Chin. Phys. Lett. 43, 020802 (2026). Determination of Anisotropic Thermoelectric Properties of Bismuth Using a Tensor Inversion Method.",
        "is_compilation": False,
        "color": "#c82832",
    },
    "Gallo1963": {
        "key": "Gallo1963",
        "short": "Gallo et al. (1963)",
        "label_zh": "Gallo et al. (1963) [Ref. 30] · CCS 主轴",
        "label_en": "Gallo et al. (1963) [Ref. 30] · CCS Principal Axes",
        "frame": "CCS",
        "doi": "10.1088/0256-307X/43/2/020802",
        "original_doi": "10.1063/1.1729056",
        "title": "Transport Properties of Bismuth Single Crystals",
        "journal": "J. Appl. Phys. 34, 144–152 (1963)",
        "year": 1963,
        "citation": "C. F. Gallo, B. S. Chandrasekhar, and P. H. Sutter, J. Appl. Phys. 34, 144–152 (1963) [Ref. 30 in Qin et al., 2026]",
        "is_compilation": True,
        "color": "#2b6cb0",
    },
    "Yim1972": {
        "key": "Yim1972",
        "short": "Yim & Amith (1972)",
        "label_zh": "Yim & Amith (1972) [Ref. 28] · CCS 主轴",
        "label_en": "Yim & Amith (1972) [Ref. 28] · CCS Principal Axes",
        "frame": "CCS",
        "doi": "10.1088/0256-307X/43/2/020802",
        "original_doi": "10.1016/0038-1101(72)90173-6",
        "title": "Bi–Sb alloys for magneto-thermoelectric and thermomagnetic cooling",
        "journal": "Solid-State Electron. 15, 1141–1165 (1972)",
        "year": 1972,
        "citation": "W. M. Yim and A. Amith, Solid-State Electron. 15, 1141–1165 (1972) [Ref. 28 in Qin et al., 2026]",
        "is_compilation": True,
        "color": "#2f855a",
    },
    "Lenoir1996": {
        "key": "Lenoir1996",
        "short": "Lenoir & Scherrer (1996)",
        "label_zh": "Lenoir & Scherrer (1996) [Ref. 29] · CCS 主轴",
        "label_en": "Lenoir & Scherrer (1996) [Ref. 29] · CCS Principal Axes",
        "frame": "CCS",
        "doi": "10.1088/0256-307X/43/2/020802",
        "original_doi": "10.1016/0022-3697(95)00148-4",
        "title": "Transport properties of Bi-rich Bi–Sb alloys",
        "journal": "J. Phys. Chem. Solids 57, 89–99 (1996)",
        "year": 1996,
        "citation": "B. Lenoir, M. Cassart, J.-P. Michenaud, H. Scherrer, and S. Scherrer, J. Phys. Chem. Solids 57, 89–99 (1996) [Ref. 29 in Qin et al., 2026]",
        "is_compilation": True,
        "color": "#dd6b20",
    },
}


def passive_rz(deg: float) -> np.ndarray:
    t = math.radians(deg)
    c, s = math.cos(t), math.sin(t)
    return np.array([[c, s, 0.0], [-s, c, 0.0], [0.0, 0.0, 1.0]])


def passive_rx(deg: float) -> np.ndarray:
    t = math.radians(deg)
    c, s = math.cos(t), math.sin(t)
    return np.array([[1.0, 0.0, 0.0], [0.0, c, s], [0.0, -s, c]])


def rotation_matrix_eq2(phi1: float, Phi: float, phi2: float) -> np.ndarray:
    """Passive rotation matrix [R] = R_Z(phi1) x R_X(Phi) x R_Z(phi2), Eq. (2) of Qin et al. (2026)."""
    return passive_rz(phi1) @ passive_rx(Phi) @ passive_rz(phi2)


def solve_ccs_from_scs(t_in: float, t_out: float, R_in: np.ndarray, R_out: np.ndarray) -> tuple[float, float]:
    """Invert Eq. (6) of Qin et al. (2026) to recover intrinsic CCS components (T_aa, T_cc)."""
    A = np.array([
        [R_in[0, 0] ** 2 + R_in[1, 0] ** 2, R_in[2, 0] ** 2],
        [R_out[0, 0] ** 2 + R_out[1, 0] ** 2, R_out[2, 0] ** 2],
    ])
    t_aa, t_cc = np.linalg.solve(A, np.array([t_in, t_out]))
    return float(t_aa), float(t_cc)


def transform_ccs_to_scs(t_aa: float, t_cc: float, R: np.ndarray) -> np.ndarray:
    """Eq. (4): T_SCS = R^-1 * T_CCS * R = R^T * diag(T_aa, T_aa, T_cc) * R."""
    T_ccs = np.diag([t_aa, t_aa, t_cc])
    return R.T @ T_ccs @ R


def fmt_num(v: float | None, ndigits: int = 4) -> str:
    if v is None:
        return ""
    return f"{round(float(v), ndigits):.{ndigits}f}"


def r_opt(v: float | None, ndigits: int = 4) -> float | None:
    if v is None:
        return None
    return round(float(v), ndigits)


def load_wide_csv(path: Path) -> list[dict]:
    rows = []
    with open(path, "r", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            out = {"Temperature_K": int(float(r["Temperature_K"]))}
            for k, v in r.items():
                if k == "Temperature_K":
                    continue
                s = (v or "").strip()
                out[k] = float(s) if s != "" else None
            rows.append(out)
    return rows


def write_csv_both(filename: str, fieldnames: list[str], rows: list[dict]) -> int:
    for base in (OUT_BI_DIR, SRC_BI_DIR):
        p = base / filename
        with open(p, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.DictWriter(f, fieldnames=fieldnames)
            w.writeheader()
            w.writerows(rows)
    return len(rows)


def main() -> int:
    # 1. Copy original Fig. 2(a)-(c) images & verified overlays
    for key, cfg in FIG_FILES.items():
        for dst_dir in (THEME_FIGS_DIR, ROOT_FIGS_DIR):
            shutil.copy2(IMG_DIR / cfg["orig"], dst_dir / cfg["dst_orig"])
            shutil.copy2(DIGI_DIR / cfg["overlay"], dst_dir / cfg["dst_overlay"])

    # 2. Load digitized Fig. 2(a), 2(b), 2(c) wide tables + audit JSONs
    rho_rows = load_wide_csv(DIGI_DIR / "fig2a_rho_all_series.csv")
    kap_rows = load_wide_csv(DIGI_DIR / "fig2b_kappa_all_series.csv")
    s_rows = load_wide_csv(DIGI_DIR / "fig2c_Seebeck_all_series.csv")

    audits = {
        "rho": json.loads((DIGI_DIR / "fig2a_rho_all_series.audit.json").read_text(encoding="utf-8")),
        "kappa": json.loads((DIGI_DIR / "fig2b_kappa_all_series.audit.json").read_text(encoding="utf-8")),
        "S": json.loads((DIGI_DIR / "fig2c_Seebeck_all_series.audit.json").read_text(encoding="utf-8")),
    }

    R_in = rotation_matrix_eq2(*EULER_IN)
    R_out = rotation_matrix_eq2(*EULER_OUT)

    # 3. Build SCS Effective Tensor DB (3x3 matrices) & CCS Intrinsic Tensor DB (diag(Taa, Taa, Tcc))
    scs_csv_rows = []
    ccs_csv_rows = []

    scs_json = {"rho": {}, "kappa": {}, "S": {}}
    ccs_json = {"rho": {}, "kappa": {}, "S": {}}

    prop_configs = [
        ("rho", "electrical_resistivity", "uOhm*cm", "uOhm*m", 100.0, 1.0, "Fig. 2(a)", rho_rows),
        ("kappa", "thermal_conductivity", "W/(m*K)", "W/(m*K)", 1.0, 1.0, "Fig. 2(b)", kap_rows),
        ("S", "seebeck_coefficient", "uV/K", "uV/K (|S|)", 1.0, -1.0, "Fig. 2(c)", s_rows),
    ]

    for pkey, prop_name, unit, raw_unit, scale, sign, fig_panel, table in prop_configs:
        for row in table:
            t_k = row["Temperature_K"]
            t_str = str(t_k)

            # --- A. Qin et al. (2026) SCS Effective Tensors & Tensor-Inverted CCS ---
            raw_in = row.get("This_work_In_plane")
            raw_out = row.get("This_work_Out_of_plane")
            if raw_in is not None and raw_out is not None:
                v_in = sign * scale * raw_in
                v_out = sign * scale * raw_out
                t_aa_inv, t_cc_inv = solve_ccs_from_scs(v_in, v_out, R_in, R_out)

                M_nominal = np.diag([v_in, v_in, v_out])
                M_scs_in = transform_ccs_to_scs(t_aa_inv, t_cc_inv, R_in)
                M_scs_out = transform_ccs_to_scs(t_aa_inv, t_cc_inv, R_out)

                scs_json[pkey][t_str] = {
                    "temperature_k": t_k,
                    "unit": unit,
                    "raw_unit": raw_unit,
                    "measured_in_plane": r_opt(v_in),
                    "measured_out_of_plane": r_opt(v_out),
                    "raw_in_plane": r_opt(raw_in),
                    "raw_out_of_plane": r_opt(raw_out),
                    "anisotropy_out_over_in": r_opt(v_out / v_in, 4),
                    "nominal_3x3": [[r_opt(x) for x in r] for r in M_nominal.tolist()],
                    "ebsd_in_plane_3x3": [[r_opt(x) for x in r] for r in M_scs_in.tolist()],
                    "ebsd_out_of_plane_3x3": [[r_opt(x) for x in r] for r in M_scs_out.tolist()],
                }

                for mode_name, cut_label, euler_str, M in [
                    ("nominal_effective_diag", "In-plane & Out-of-plane nominal SCS diag(T_in, T_in, T_out)", "In:(118.4,16.5,3.0) | Out:(151.0,80.2,47.5)", M_nominal),
                    ("ebsd_full_3x3_in_plane", "In-plane sample coordinate transform T_SCS = R^-1 T_CCS R", "118.4, 16.5, 3.0", M_scs_in),
                    ("ebsd_full_3x3_out_of_plane", "Out-of-plane sample coordinate transform T_SCS = R^-1 T_CCS R", "151.0, 80.2, 47.5", M_scs_out),
                ]:
                    scs_csv_rows.append({
                        "record_id": f"BI-SCS-{pkey.upper()}-{mode_name.upper()}-{t_k}K",
                        "frame": "SCS",
                        "matrix_representation": mode_name,
                        "sample_cut": cut_label,
                        "ebsd_euler_deg": euler_str,
                        "material_formula": "Bi",
                        "crystal_system": "rhombohedral",
                        "space_group": "R-3m",
                        "property_name": prop_name,
                        "figure_panel": fig_panel,
                        "temperature_k": t_k,
                        "unit": unit,
                        "T_in_plane_measured": fmt_num(v_in),
                        "T_out_of_plane_measured": fmt_num(v_out),
                        "T11": fmt_num(M[0, 0]),
                        "T12": fmt_num(M[0, 1]),
                        "T13": fmt_num(M[0, 2]),
                        "T21": fmt_num(M[1, 0]),
                        "T22": fmt_num(M[1, 1]),
                        "T23": fmt_num(M[1, 2]),
                        "T31": fmt_num(M[2, 0]),
                        "T32": fmt_num(M[2, 1]),
                        "T33": fmt_num(M[2, 2]),
                        "anisotropy_out_over_in": fmt_num(v_out / v_in),
                        "source_paper": PAPERS_META["Qin2026"]["short"],
                        "doi": PAPERS_META["Qin2026"]["doi"],
                        "is_compilation": False,
                    })

                # Also store Qin2026 Tensor-Inverted CCS entry
                ccs_json[pkey].setdefault("Qin2026_TI", {})[t_str] = {
                    "temperature_k": t_k,
                    "unit": unit,
                    "T_aa": r_opt(t_aa_inv),
                    "T_cc": r_opt(t_cc_inv),
                    "anisotropy_cc_over_aa": r_opt(t_cc_inv / t_aa_inv, 4),
                    "diag_3x3": [[r_opt(t_aa_inv), 0.0, 0.0], [0.0, r_opt(t_aa_inv), 0.0], [0.0, 0.0, r_opt(t_cc_inv)]],
                }
                ccs_csv_rows.append({
                    "record_id": f"BI-CCS-QIN2026TI-{pkey.upper()}-{t_k}K",
                    "frame": "CCS",
                    "method_origin": "EBSD Tensor Inversion (Eq. 2-6 from SCS)",
                    "material_formula": "Bi",
                    "crystal_system": "rhombohedral",
                    "space_group": "R-3m",
                    "property_name": prop_name,
                    "figure_panel": f"{fig_panel} -> Eq. (6)",
                    "temperature_k": t_k,
                    "unit": unit,
                    "T_aa_binary": fmt_num(t_aa_inv),
                    "T_bb_bisectrix": fmt_num(t_aa_inv),
                    "T_cc_trigonal": fmt_num(t_cc_inv),
                    "T_offdiag": "0.0000",
                    "anisotropy_Tcc_over_Taa": fmt_num(t_cc_inv / t_aa_inv),
                    "source_paper": "Qin et al. (2026) [Tensor Inversion]",
                    "original_citation": "",
                    "citing_doi": PAPERS_META["Qin2026"]["doi"],
                    "is_compilation": False,
                })

            # --- B. Literature CCS Intrinsic Tensors: Gallo 1963, Yim 1972, Lenoir 1996 ---
            for src_key, col_bin, col_tri in [
                ("Gallo1963", "Gallo_Binary", "Gallo_Trigonal"),
                ("Yim1972", "Yim_Binary", "Yim_Trigonal"),
                ("Lenoir1996", "Lenoir_Binary", "Lenoir_Trigonal"),
            ]:
                raw_bin = row.get(col_bin)
                raw_tri = row.get(col_tri)
                if raw_bin is None and raw_tri is None:
                    continue
                v_aa = sign * scale * raw_bin if raw_bin is not None else None
                v_cc = sign * scale * raw_tri if raw_tri is not None else None
                ratio = (v_cc / v_aa) if (v_aa is not None and v_cc is not None and v_aa != 0) else None

                ccs_json[pkey].setdefault(src_key, {})[t_str] = {
                    "temperature_k": t_k,
                    "unit": unit,
                    "T_aa": r_opt(v_aa),
                    "T_cc": r_opt(v_cc),
                    "anisotropy_cc_over_aa": r_opt(ratio, 4),
                    "diag_3x3": [
                        [r_opt(v_aa), 0.0, 0.0],
                        [0.0, r_opt(v_aa), 0.0],
                        [0.0, 0.0, r_opt(v_cc)],
                    ],
                }
                ccs_csv_rows.append({
                    "record_id": f"BI-CCS-{src_key.upper()}-{pkey.upper()}-{t_k}K",
                    "frame": "CCS",
                    "method_origin": "Principal-axis single-crystal literature data (digitized from Fig. 2)",
                    "material_formula": "Bi",
                    "crystal_system": "rhombohedral",
                    "space_group": "R-3m",
                    "property_name": prop_name,
                    "figure_panel": fig_panel,
                    "temperature_k": t_k,
                    "unit": unit,
                    "T_aa_binary": fmt_num(v_aa),
                    "T_bb_bisectrix": fmt_num(v_aa),
                    "T_cc_trigonal": fmt_num(v_cc),
                    "T_offdiag": "0.0000",
                    "anisotropy_Tcc_over_Taa": fmt_num(ratio),
                    "source_paper": PAPERS_META[src_key]["short"],
                    "original_citation": PAPERS_META[src_key]["citation"],
                    "citing_doi": PAPERS_META["Qin2026"]["doi"],
                    "is_compilation": True,
                })

    # 4. Write SCS & CCS CSVs
    n_scs = write_csv_both(
        "bi_scs_effective_tensors.csv",
        [
            "record_id", "frame", "matrix_representation", "sample_cut", "ebsd_euler_deg",
            "material_formula", "crystal_system", "space_group", "property_name", "figure_panel",
            "temperature_k", "unit", "T_in_plane_measured", "T_out_of_plane_measured",
            "T11", "T12", "T13", "T21", "T22", "T23", "T31", "T32", "T33",
            "anisotropy_out_over_in", "source_paper", "doi", "is_compilation",
        ],
        scs_csv_rows,
    )
    n_ccs = write_csv_both(
        "bi_ccs_intrinsic_tensors.csv",
        [
            "record_id", "frame", "method_origin", "material_formula", "crystal_system", "space_group",
            "property_name", "figure_panel", "temperature_k", "unit",
            "T_aa_binary", "T_bb_bisectrix", "T_cc_trigonal", "T_offdiag", "anisotropy_Tcc_over_Taa",
            "source_paper", "original_citation", "citing_doi", "is_compilation",
        ],
        ccs_csv_rows,
    )

    # 5. Write Fig. 2(a), 2(b), 2(c) categorized wide CSVs (with canonical units + raw figure units)
    fig2a_export = []
    for r in rho_rows:
        out = {"Temperature_K": r["Temperature_K"]}
        for k in [
            "This_work_Out_of_plane", "This_work_In_plane",
            "Gallo_Trigonal", "Gallo_Binary",
            "Yim_Trigonal", "Yim_Binary",
            "Lenoir_Trigonal", "Lenoir_Binary",
        ]:
            v = r.get(k)
            out[f"{k}_uOhm_cm"] = fmt_num(v * 100.0) if v is not None else ""
            out[f"{k}_raw_uOhm_m"] = fmt_num(v) if v is not None else ""
        fig2a_export.append(out)
    n_f2a = write_csv_both("bi_fig2a_resistivity_rho.csv", list(fig2a_export[0].keys()), fig2a_export)

    fig2b_export = []
    for r in kap_rows:
        out = {"Temperature_K": r["Temperature_K"]}
        for k in [
            "This_work_Out_of_plane", "This_work_In_plane",
            "Gallo_Trigonal", "Gallo_Binary",
            "Yim_Trigonal", "Yim_Binary",
            "Lenoir_Binary",
        ]:
            v = r.get(k)
            out[f"{k}_W_per_mK"] = fmt_num(v) if v is not None else ""
        fig2b_export.append(out)
    n_f2b = write_csv_both("bi_fig2b_thermal_conductivity_kappa.csv", list(fig2b_export[0].keys()), fig2b_export)

    fig2c_export = []
    for r in s_rows:
        out = {"Temperature_K": r["Temperature_K"]}
        for k in [
            "This_work_Out_of_plane", "This_work_In_plane",
            "Gallo_Trigonal", "Gallo_Binary",
            "Yim_Trigonal", "Yim_Binary",
            "Lenoir_Trigonal", "Lenoir_Binary",
        ]:
            v = r.get(k)
            out[f"{k}_signed_uV_per_K"] = fmt_num(-abs(v)) if v is not None else ""
            out[f"{k}_abs_uV_per_K"] = fmt_num(abs(v)) if v is not None else ""
        fig2c_export.append(out)
    n_f2c = write_csv_both("bi_fig2c_seebeck_S.csv", list(fig2c_export[0].keys()), fig2c_export)

    # 6. Load master CSV (278 grounded records) & split by the 4 literature sources
    master_rows = list(csv.DictReader(open(DIGI_DIR / "pure_bi_4papers_master.csv", "r", encoding="utf-8")))
    master_fields = list(master_rows[0].keys())
    # Add tensor_frame classification column
    enriched_fields = [
        "record_id", "claim_id", "ledger_id", "tensor_frame", "source_category",
        "paper_source_tag", "is_compilation", "original_citation", "citing_paper_doi",
        "figure_panel", "material_formula", "crystal_system", "space_group", "sample_form",
        "property_name", "tensor_component", "axis_or_orientation",
        "temperature_k", "magnetic_field_t",
        "value", "unit", "raw_figure_value", "raw_figure_unit",
        "method_type", "image_sha256", "overlay_path", "verbatim_quote",
    ]

    by_source = {"Qin2026": [], "Gallo1963": [], "Yim1972": [], "Lenoir1996": []}
    enriched_master = []
    for r in master_rows:
        rid = r["record_id"]
        comp = r["tensor_component"]
        frame = "SCS" if "SCS" in comp else "CCS"
        if rid.startswith("BI-QIN2026"):
            scat = "Qin2026"
        elif rid.startswith("BI-GALLO1963"):
            scat = "Gallo1963"
        elif rid.startswith("BI-YIM1972"):
            scat = "Yim1972"
        elif rid.startswith("BI-LENOIR1996"):
            scat = "Lenoir1996"
        else:
            scat = "RefCompilation"
        er = dict(r)
        er["crystal_system"] = "rhombohedral"
        er["tensor_frame"] = frame
        er["source_category"] = scat
        enriched_master.append(er)
        if scat in by_source:
            by_source[scat].append(er)

    n_master = write_csv_both("bi_all_4papers_master.csv", enriched_fields, enriched_master)
    n_qin = write_csv_both("bi_source_qin2026_scs.csv", enriched_fields, by_source["Qin2026"])
    n_gallo = write_csv_both("bi_source_gallo1963_ccs.csv", enriched_fields, by_source["Gallo1963"])
    n_yim = write_csv_both("bi_source_yim1972_ccs.csv", enriched_fields, by_source["Yim1972"])
    n_lenoir = write_csv_both("bi_source_lenoir1996_ccs.csv", enriched_fields, by_source["Lenoir1996"])

    # 7. Build structured JSON payload for TE_Station GUI
    def build_plot_series(table: list[dict], scale: float, sign: float, include_lenoir_tri: bool = True) -> dict:
        series_defs = [
            ("Qin2026_Out", "This_work_Out_of_plane", "Qin2026", "SCS", "Out-of-plane (SCS)", "#c82832", "solid", "circle"),
            ("Qin2026_In", "This_work_In_plane", "Qin2026", "SCS", "In-plane (SCS)", "#c82832", "dashed", "square"),
            ("Gallo1963_Tri", "Gallo_Trigonal", "Gallo1963", "CCS", "Gallo 1963 · Trigonal (z)", "#2b6cb0", "none", "xcircle"),
            ("Gallo1963_Bin", "Gallo_Binary", "Gallo1963", "CCS", "Gallo 1963 · Binary (x)", "#2b6cb0", "none", "circle"),
            ("Yim1972_Tri", "Yim_Trigonal", "Yim1972", "CCS", "Yim 1972 · Trigonal (z)", "#2f855a", "none", "xsquare"),
            ("Yim1972_Bin", "Yim_Binary", "Yim1972", "CCS", "Yim 1972 · Binary (x)", "#2f855a", "none", "square"),
        ]
        if include_lenoir_tri:
            series_defs.append(("Lenoir1996_Tri", "Lenoir_Trigonal", "Lenoir1996", "CCS", "Lenoir 1996 · Trigonal (z)", "#dd6b20", "none", "xtriangle"))
        series_defs.append(("Lenoir1996_Bin", "Lenoir_Binary", "Lenoir1996", "CCS", "Lenoir 1996 · Binary (x)", "#dd6b20", "none", "triangle"))

        out = []
        for sid, col, skey, frame, label, color, line_style, marker in series_defs:
            pts = []
            for r in table:
                v = r.get(col)
                if v is None:
                    continue
                pts.append({
                    "T": r["Temperature_K"],
                    "val": r_opt(sign * scale * v, 4),
                    "raw": r_opt(v, 4),
                })
            out.append({
                "id": sid,
                "source": skey,
                "frame": frame,
                "label": label,
                "color": color,
                "lineStyle": line_style,
                "marker": marker,
                "points": pts,
            })
        return out

    exports_catalog = [
        {
            "group": "frame",
            "id": "scs_effective",
            "label_zh": "SCS 有效张量矩阵 (3×3)",
            "label_en": "SCS Effective Tensors (3×3)",
            "desc_zh": "Qin et al. (2026) Out-of-plane / In-plane 及 EBSD 旋转全 3×3 矩阵",
            "desc_en": "Qin et al. (2026) Out/In-plane & EBSD-rotated full 3×3 matrices",
            "file": "data/pure_bi/bi_scs_effective_tensors.csv",
            "rows": n_scs,
        },
        {
            "group": "frame",
            "id": "ccs_intrinsic",
            "label_zh": "CCS 固有张量 diag(Taa,Taa,Tcc)",
            "label_en": "CCS Intrinsic Tensors diag(Taa,Taa,Tcc)",
            "desc_zh": "Binary (Taa) & Trigonal (Tcc) 本征对角张量（4 篇文献全覆盖）",
            "desc_en": "Binary (Taa) & Trigonal (Tcc) diagonal tensors across all 4 papers",
            "file": "data/pure_bi/bi_ccs_intrinsic_tensors.csv",
            "rows": n_ccs,
        },
        {
            "group": "source",
            "id": "qin2026",
            "label_zh": "Qin et al. (2026) [This work]",
            "label_en": "Qin et al. (2026) [This work]",
            "desc_zh": "SCS 实测曲线 (Fig. 2) + 张量反演各向异性比 & zT (Figs. 3–4)",
            "desc_en": "Measured SCS curves (Fig. 2) + tensor-inverted ratios & zT (Figs. 3–4)",
            "file": "data/pure_bi/bi_source_qin2026_scs.csv",
            "rows": n_qin,
        },
        {
            "group": "source",
            "id": "gallo1963",
            "label_zh": "Gallo et al. (1963) [Ref. 30]",
            "label_en": "Gallo et al. (1963) [Ref. 30]",
            "desc_zh": "CCS Trigonal & Binary 主轴实测基准（引自 Fig. 2a–c）",
            "desc_en": "CCS Trigonal & Binary principal-axis benchmarks (cited in Fig. 2a–c)",
            "file": "data/pure_bi/bi_source_gallo1963_ccs.csv",
            "rows": n_gallo,
        },
        {
            "group": "source",
            "id": "yim1972",
            "label_zh": "Yim & Amith (1972) [Ref. 28]",
            "label_en": "Yim & Amith (1972) [Ref. 28]",
            "desc_zh": "CCS Trigonal & Binary 主轴实测基准（引自 Fig. 2a–c）",
            "desc_en": "CCS Trigonal & Binary principal-axis benchmarks (cited in Fig. 2a–c)",
            "file": "data/pure_bi/bi_source_yim1972_ccs.csv",
            "rows": n_yim,
        },
        {
            "group": "source",
            "id": "lenoir1996",
            "label_zh": "Lenoir & Scherrer (1996) [Ref. 29]",
            "label_en": "Lenoir & Scherrer (1996) [Ref. 29]",
            "desc_zh": "CCS Trigonal & Binary 主轴实测基准（引自 Fig. 2a–c）",
            "desc_en": "CCS Trigonal & Binary principal-axis benchmarks (cited in Fig. 2a–c)",
            "file": "data/pure_bi/bi_source_lenoir1996_ccs.csv",
            "rows": n_lenoir,
        },
        {
            "group": "figure",
            "id": "fig2a_rho",
            "label_zh": "Fig. 2(a) 电阻率 ρ(T) 宽表",
            "label_en": "Fig. 2(a) Resistivity ρ(T) Wide CSV",
            "desc_zh": "四文献 100–300 K 电阻率（含 uOhm·cm 标准单位与 uOhm·m 原图单位）",
            "desc_en": "4-paper 100–300 K resistivity (both uOhm·cm canonical & uOhm·m raw)",
            "file": "data/pure_bi/bi_fig2a_resistivity_rho.csv",
            "rows": n_f2a,
        },
        {
            "group": "figure",
            "id": "fig2b_kappa",
            "label_zh": "Fig. 2(b) 热导率 κ(T) 宽表",
            "label_en": "Fig. 2(b) Thermal Conductivity κ(T) Wide CSV",
            "desc_zh": "四文献 100–300 K 热导率（W·m⁻¹·K⁻¹；原文献未提及 Lenoir Trigonal 轴热导率，共 7 条曲线）",
            "desc_en": "4-paper 100–300 K thermal conductivity (W·m⁻¹·K⁻¹; 7 curves — Lenoir Trigonal-axis κ not reported in original literature)",
            "file": "data/pure_bi/bi_fig2b_thermal_conductivity_kappa.csv",
            "rows": n_f2b,
        },
        {
            "group": "figure",
            "id": "fig2c_seebeck",
            "label_zh": "Fig. 2(c) 塞贝克系数 S(T) 宽表",
            "label_en": "Fig. 2(c) Seebeck S(T) Wide CSV",
            "desc_zh": "四文献 100–300 K 塞贝克系数（含 n 型有符号 S 及原图 |S|）",
            "desc_en": "4-paper 100–300 K Seebeck (both signed n-type S & raw |S|)",
            "file": "data/pure_bi/bi_fig2c_seebeck_S.csv",
            "rows": n_f2c,
        },
        {
            "group": "figure",
            "id": "master_all",
            "label_zh": "纯 Bi 全量分类主表 (278 条)",
            "label_en": "Pure Bi Complete Classified Master (278 rows)",
            "desc_zh": "包含全部 4 篇文献、SCS/CCS 分类标签、唯一 ID 与 SHA-256 溯源",
            "desc_en": "All 4 papers with SCS/CCS frame tags, persistent IDs & SHA-256 grounding",
            "file": "data/pure_bi/bi_all_4papers_master.csv",
            "rows": n_master,
        },
    ]

    archive_payload = {
        "material": {
            "formula": "Bi",
            "crystal_system": "rhombohedral",
            "space_group": "R-3m",
            "point_group": "-3m",
            "structure_type": "Rhombohedral A7 layered semimetal",
            "euler_in_plane_deg": list(EULER_IN),
            "euler_out_of_plane_deg": list(EULER_OUT),
            "R_in_plane": [[round(float(x), 5) for x in r] for r in R_in.tolist()],
            "R_out_of_plane": [[round(float(x), 5) for x in r] for r in R_out.tolist()],
        },
        "temperatures_k": [100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300],
        "papers": PAPERS_META,
        "scs": scs_json,
        "ccs": ccs_json,
        "figures": {
            "fig2a": {
                "id": "fig2a",
                "propKey": "rho",
                "title_zh": "Fig. 2(a) 电阻率 ρ(T)",
                "title_en": "Fig. 2(a) Electrical Resistivity ρ(T)",
                "yLabel_canon": "ρ (μΩ·cm)",
                "yLabel_raw": "ρ (μΩ·m)",
                "yRange_canon": [30.0, 150.0],
                "yRange_raw": [0.30, 1.50],
                "origImg": "assets/bi_figs/fig2a_rho.jpg",
                "overlayImg": "assets/bi_figs/fig2a_rho_overlay.png",
                "imageSha256": audits["rho"]["image_sha256"],
                "calibration": audits["rho"]["calibration"],
                "csvFile": "data/pure_bi/bi_fig2a_resistivity_rho.csv",
                "series": build_plot_series(rho_rows, 100.0, 1.0, True),
            },
            "fig2b": {
                "id": "fig2b",
                "propKey": "kappa",
                "title_zh": "Fig. 2(b) 热导率 κ(T)",
                "title_en": "Fig. 2(b) Thermal Conductivity κ(T)",
                "yLabel_canon": "κ (W·m⁻¹·K⁻¹)",
                "yLabel_raw": "κ (W·m⁻¹·K⁻¹)",
                "yRange_canon": [4.0, 20.0],
                "yRange_raw": [4.0, 20.0],
                "origImg": "assets/bi_figs/fig2b_kappa.jpg",
                "overlayImg": "assets/bi_figs/fig2b_kappa_overlay.png",
                "imageSha256": audits["kappa"]["image_sha256"],
                "calibration": audits["kappa"]["calibration"],
                "csvFile": "data/pure_bi/bi_fig2b_thermal_conductivity_kappa.csv",
                "note_zh": "注：由于原文献中未提及 Lenoir (1996) 沿 Trigonal 三重轴方向的热导率数据，Fig. 2(b) 仅包含 7 条曲线。",
                "note_en": "Note: Trigonal-axis thermal conductivity from Lenoir (1996) is not reported in the original literature, so Fig. 2(b) contains 7 curves.",
                "series": build_plot_series(kap_rows, 1.0, 1.0, False),
            },
            "fig2c": {
                "id": "fig2c",
                "propKey": "S",
                "title_zh": "Fig. 2(c) 塞贝克系数 |S|(T) / S(T)",
                "title_en": "Fig. 2(c) Seebeck Coefficient |S|(T) / S(T)",
                "yLabel_canon": "|S| (μV·K⁻¹) [n-type: S < 0]",
                "yLabel_raw": "|S| (μV·K⁻¹)",
                "yRange_canon": [20.0, 125.0],
                "yRange_raw": [20.0, 125.0],
                "origImg": "assets/bi_figs/fig2c_seebeck.jpg",
                "overlayImg": "assets/bi_figs/fig2c_seebeck_overlay.png",
                "imageSha256": audits["S"]["image_sha256"],
                "calibration": audits["S"]["calibration"],
                "csvFile": "data/pure_bi/bi_fig2c_seebeck_S.csv",
                "note_zh": "注：原图 Fig. 2(c) 绘制 |S|；纯 Bi 单晶为 n 型（S < 0），数据库导出同时保留有符号值与原图绝对值。",
                "note_en": "Note: Original Fig. 2(c) plots |S|; pure Bi is n-type (S < 0). Exports include both signed S and raw |S|.",
                "series": build_plot_series(s_rows, 1.0, -1.0, True),
            },
        },
        "exports": exports_catalog,
        "counts": {
            "total_records": n_master,
            "scs_matrix_rows": n_scs,
            "ccs_matrix_rows": n_ccs,
            "Qin2026": n_qin,
            "Gallo1963": n_gallo,
            "Yim1972": n_yim,
            "Lenoir1996": n_lenoir,
        },
    }

    for base in (OUT_BI_DIR, SRC_BI_DIR):
        (base / "pure_bi_archive.json").write_text(
            json.dumps(archive_payload, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )

    print("SUCCESS! Built Pure Bi SCS/CCS Tensor Archive:")
    print(f"  SCS effective tensor rows: {n_scs}")
    print(f"  CCS intrinsic tensor rows: {n_ccs}")
    print(f"  Fig. 2 wide CSVs: 2a={n_f2a}, 2b={n_f2b}, 2c={n_f2c}")
    print(f"  Per-source CSVs: Qin2026={n_qin}, Gallo1963={n_gallo}, Yim1972={n_yim}, Lenoir1996={n_lenoir}, Master={n_master}")
    print(f"  Copied 6 Fig. 2 images & overlays to {THEME_FIGS_DIR}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
