#!/usr/bin/env python3
"""
TE Station — FAIR Data Package & Bundle Builder
Generates standardized FAIR data files (CSV, JSON, JSON Schema Draft 2020-12,
QUDT/UCUM Units Ontology, BibTeX, and offline-capable JS bundle) from either
TraitTrawler v6.2 raw outputs or existing curated workspace JSON records.
"""
import argparse
import ast
import csv
import json
import os
import re
import shutil
from collections import Counter, defaultdict

DB_DIR = os.environ.get("ANISO_TE_DB_DIR", r"D:\Ai4S\Trait_Trawler\Anisotropic_TE_database")
OUT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HEXO_SOURCE_DIR = os.path.join(OUT_DIR, "source")
BASE_URL = "https://leonzhang436.github.io"
DATASET_VERSION = "1.2.0"
GENERATED_DATE = "2026-12-05"

for sub in ["data", "schema", "metadata"]:
    os.makedirs(os.path.join(OUT_DIR, sub), exist_ok=True)
    if os.path.isdir(HEXO_SOURCE_DIR):
        os.makedirs(os.path.join(HEXO_SOURCE_DIR, sub), exist_ok=True)

VALID_ELEMENTS = {
    "H","He","Li","Be","B","C","N","O","F","Ne","Na","Mg","Al","Si","P","S","Cl","Ar",
    "K","Ca","Sc","Ti","V","Cr","Mn","Fe","Co","Ni","Cu","Zn","Ga","Ge","As","Se","Br","Kr",
    "Rb","Sr","Y","Zr","Nb","Mo","Tc","Ru","Rh","Pd","Ag","Cd","In","Sn","Sb","Te","I","Xe",
    "Cs","Ba","La","Ce","Pr","Nd","Pm","Sm","Eu","Gd","Tb","Dy","Ho","Er","Tm","Yb","Lu",
    "Hf","Ta","W","Re","Os","Ir","Pt","Au","Hg","Tl","Pb","Bi","Po","At","Rn",
    "Fr","Ra","Ac","Th","Pa","U","Np","Pu","Am"
}

SPECIAL_FORMULA_ELEMENTS = {
    "C-BPN": ["C"],
    "CBN": ["C"],
    "Graphdiyne": ["C"],
    "Graphene": ["C"],
    "Graphene (defective)": ["C"],
    "Graphene (H2S-adsorbed)": ["C", "H", "S"],
    "Graphene nanoribbon (armchair)": ["C"],
    "Graphene nanoribbon (zigzag)": ["C"],
    "Graphenylene": ["C"],
    "Graphyne": ["C"],
    "gamma-Graphyne": ["C"],
    "Penta-graphene": ["C"],
    "Penta-graphene (strained)": ["C"],
    "Phagraphene": ["C"],
    "TPDH-graphene": ["C"],
    "hTPDH-graphene": ["C", "H"],
    "hydrogenated germanene": ["Ge", "H"],
    "Permalloy (Py)": ["Ni", "Fe"],
    "Permalloy-Pt thermocouple": ["Ni", "Fe", "Pt"],
}

STRIP_PATTERNS = [
    r"\(PMA\)", r"\bMTJ\b", r"\bATML\b", r"\bT2SL\b", r"\(\d+,\d+\)-SL",
    r"\(\d+ML\)", r"\bL21-", r"\bJanus\b", r"\bpentagonal\b", r"\bspin-valve\b",
    r"\bthermopile\b", r"\bthermocouple\b", r"\beutectic\b", r"\bbarrier\b",
    r"\bn-type\b", r"\bp-type\b", r"\bn-Si", r"\bp-Si"
]

# Space group normalization (short Hermann-Mauguin standard)
SPACE_GROUP_NORMALIZATION = {
    "P12_1/m_1": "P2_1/m",
    "P12_1/m1": "P2_1/m",
    "P 2_1/m": "P2_1/m",
}

# Verified Hermann-Mauguin space group -> crystallographic point group
SPACE_GROUP_TO_POINT_GROUP = {
    "C2": "2",
    "P2_1/m": "2/m",
    "C2/m": "2/m",
    "Cmcm": "mmm",
    "Pmmm": "mmm",
    "Pnma": "mmm",
    "Pbca": "mmm",
    "Immm": "mmm",
    "Pmn2_1": "mm2",
    "Cmc2_1": "mm2",
    "I4/mmm": "4/mmm",
    "P4/nmm": "4/mmm",
    "P4_2/nmc": "4/mmm",
    "P4/mmm": "4/mmm",
    "P-3m1": "-3m",
    "R-3m": "-3m",
    "P6/mmm": "6/mmm",
    "P6_3/mmc": "6/mmm",
    "Fm-3m": "m-3m",
    "Pm-3m": "m-3m",
    "Im-3m": "m-3m",
    "Fd-3m": "m-3m",
    "F-43m": "-43m",
}

TRUE_CRYSTAL_SYSTEMS = {
    "triclinic", "monoclinic", "orthorhombic", "tetragonal",
    "rhombohedral", "trigonal", "hexagonal", "cubic"
}

UNIT_NORMALIZATION = {
    "percent": "%",
}

# Complete QUDT / UCUM Unit Ontology Mapping (covers all 46 distinct units in dataset)
UNITS_ONTOLOGY = {
    "uV/K": {"symbol_display": "μV·K⁻¹", "ucum": "uV.K-1", "qudt": "http://qudt.org/vocab/unit/MicroV-PER-K", "dimension": "thermopower", "si_factor": 1e-6, "si_unit": "V/K"},
    "mV/K": {"symbol_display": "mV·K⁻¹", "ucum": "mV.K-1", "qudt": "http://qudt.org/vocab/unit/MilliV-PER-K", "dimension": "thermopower", "si_factor": 1e-3, "si_unit": "V/K"},
    "nV/K": {"symbol_display": "nV·K⁻¹", "ucum": "nV.K-1", "qudt": "http://qudt.org/vocab/unit/NanoV-PER-K", "dimension": "thermopower", "si_factor": 1e-9, "si_unit": "V/K"},
    "k_B/e": {"symbol_display": "k_B/e", "ucum": "uV.K-1", "qudt": None, "dimension": "thermopower", "si_factor": 8.617333262e-5, "si_unit": "V/K"},
    "uV/(K*T)": {"symbol_display": "μV·K⁻¹·T⁻¹", "ucum": "uV.K-1.T-1", "qudt": None, "dimension": "nernst_coefficient", "si_factor": 1e-6, "si_unit": "V/(K*T)"},
    "uV/K^2": {"symbol_display": "μV·K⁻²", "ucum": "uV.K-2", "qudt": None, "dimension": "temperature_normalized_thermopower", "si_factor": 1e-6, "si_unit": "V/K^2"},
    "nV/K^2": {"symbol_display": "nV·K⁻²", "ucum": "nV.K-2", "qudt": None, "dimension": "temperature_normalized_thermopower", "si_factor": 1e-9, "si_unit": "V/K^2"},
    "W/(m*K)": {"symbol_display": "W·m⁻¹·K⁻¹", "ucum": "W.m-1.K-1", "qudt": "http://qudt.org/vocab/unit/W-PER-M-K", "dimension": "thermal_conductivity", "si_factor": 1.0, "si_unit": "W/(m*K)"},
    "nW/K": {"symbol_display": "nW·K⁻¹", "ucum": "nW.K-1", "qudt": "http://qudt.org/vocab/unit/NanoW-PER-K", "dimension": "thermal_conductance", "si_factor": 1e-9, "si_unit": "W/K"},
    "uOhm*cm": {"symbol_display": "μΩ·cm", "ucum": "uOhm.cm", "qudt": "http://qudt.org/vocab/unit/MicroOHM-CentiM", "dimension": "electrical_resistivity", "si_factor": 1e-8, "si_unit": "Ohm*m"},
    "mOhm*cm": {"symbol_display": "mΩ·cm", "ucum": "mOhm.cm", "qudt": "http://qudt.org/vocab/unit/MilliOHM-CentiM", "dimension": "electrical_resistivity", "si_factor": 1e-5, "si_unit": "Ohm*m"},
    "Ohm*cm": {"symbol_display": "Ω·cm", "ucum": "Ohm.cm", "qudt": "http://qudt.org/vocab/unit/OHM-CentiM", "dimension": "electrical_resistivity", "si_factor": 1e-2, "si_unit": "Ohm*m"},
    "uOhm*cm^2": {"symbol_display": "μΩ·cm²", "ucum": "uOhm.cm2", "qudt": None, "dimension": "resistance_area_product", "si_factor": 1e-10, "si_unit": "Ohm*m^2"},
    "Ohm": {"symbol_display": "Ω", "ucum": "Ohm", "qudt": "http://qudt.org/vocab/unit/OHM", "dimension": "electrical_resistance", "si_factor": 1.0, "si_unit": "Ohm"},
    "mOhm": {"symbol_display": "mΩ", "ucum": "mOhm", "qudt": "http://qudt.org/vocab/unit/MilliOHM", "dimension": "electrical_resistance", "si_factor": 1e-3, "si_unit": "Ohm"},
    "S/cm": {"symbol_display": "S·cm⁻¹", "ucum": "S.cm-1", "qudt": "http://qudt.org/vocab/unit/S-PER-CentiM", "dimension": "electrical_conductivity", "si_factor": 100.0, "si_unit": "S/m"},
    "S/m": {"symbol_display": "S·m⁻¹", "ucum": "S.m-1", "qudt": "http://qudt.org/vocab/unit/S-PER-M", "dimension": "electrical_conductivity", "si_factor": 1.0, "si_unit": "S/m"},
    "A/(m*K)": {"symbol_display": "A·m⁻¹·K⁻¹", "ucum": "A.m-1.K-1", "qudt": None, "dimension": "thermoelectric_conductivity", "si_factor": 1.0, "si_unit": "A/(m*K)"},
    "uW/(m*K^2)": {"symbol_display": "μW·m⁻¹·K⁻²", "ucum": "uW.m-1.K-2", "qudt": None, "dimension": "power_factor", "si_factor": 1e-6, "si_unit": "W/(m*K^2)"},
    "mW/(m*K^2)": {"symbol_display": "mW·m⁻¹·K⁻²", "ucum": "mW.m-1.K-2", "qudt": None, "dimension": "power_factor", "si_factor": 1e-3, "si_unit": "W/(m*K^2)"},
    "W/(m*K^2)": {"symbol_display": "W·m⁻¹·K⁻²", "ucum": "W.m-1.K-2", "qudt": None, "dimension": "power_factor", "si_factor": 1.0, "si_unit": "W/(m*K^2)"},
    "uW/(cm*K^2)": {"symbol_display": "μW·cm⁻¹·K⁻²", "ucum": "uW.cm-1.K-2", "qudt": None, "dimension": "power_factor", "si_factor": 1e-4, "si_unit": "W/(m*K^2)"},
    "dimensionless": {"symbol_display": "— (dimensionless)", "ucum": "1", "qudt": "http://qudt.org/vocab/unit/UNITLESS", "dimension": "dimensionless", "si_factor": 1.0, "si_unit": "1"},
    "%": {"symbol_display": "%", "ucum": "%", "qudt": "http://qudt.org/vocab/unit/PERCENT", "dimension": "ratio_percent", "si_factor": 0.01, "si_unit": "1"},
    "%/100K": {"symbol_display": "%·(100 K)⁻¹", "ucum": "%/(100.K)", "qudt": None, "dimension": "temperature_coefficient", "si_factor": 1e-4, "si_unit": "K^-1"},
    "%/eV": {"symbol_display": "%·eV⁻¹", "ucum": "%/eV", "qudt": None, "dimension": "energy_sensitivity", "si_factor": 6.24150907446e16, "si_unit": "J^-1"},
    "V": {"symbol_display": "V", "ucum": "V", "qudt": "http://qudt.org/vocab/unit/V", "dimension": "voltage", "si_factor": 1.0, "si_unit": "V"},
    "mV": {"symbol_display": "mV", "ucum": "mV", "qudt": "http://qudt.org/vocab/unit/MilliV", "dimension": "voltage_or_peltier", "si_factor": 1e-3, "si_unit": "V"},
    "uV": {"symbol_display": "μV", "ucum": "uV", "qudt": "http://qudt.org/vocab/unit/MicroV", "dimension": "voltage", "si_factor": 1e-6, "si_unit": "V"},
    "nV": {"symbol_display": "nV", "ucum": "nV", "qudt": "http://qudt.org/vocab/unit/NanoV", "dimension": "voltage", "si_factor": 1e-9, "si_unit": "V"},
    "uV/mm": {"symbol_display": "μV·mm⁻¹", "ucum": "uV.mm-1", "qudt": None, "dimension": "electric_field", "si_factor": 1e-3, "si_unit": "V/m"},
    "nA": {"symbol_display": "nA", "ucum": "nA", "qudt": "http://qudt.org/vocab/unit/NanoA", "dimension": "electric_current", "si_factor": 1e-9, "si_unit": "A"},
    "mW": {"symbol_display": "mW", "ucum": "mW", "qudt": "http://qudt.org/vocab/unit/MilliW", "dimension": "power", "si_factor": 1e-3, "si_unit": "W"},
    "uW": {"symbol_display": "μW", "ucum": "uW", "qudt": "http://qudt.org/vocab/unit/MicroW", "dimension": "power", "si_factor": 1e-6, "si_unit": "W"},
    "mW/cm^2": {"symbol_display": "mW·cm⁻²", "ucum": "mW.cm-2", "qudt": "http://qudt.org/vocab/unit/MilliW-PER-CentiM2", "dimension": "power_density", "si_factor": 10.0, "si_unit": "W/m^2"},
    "uW/cm^2": {"symbol_display": "μW·cm⁻²", "ucum": "uW.cm-2", "qudt": "http://qudt.org/vocab/unit/MicroW-PER-CentiM2", "dimension": "power_density", "si_factor": 1e-2, "si_unit": "W/m^2"},
    "mW/(cm^2*(K/mm)^2)": {"symbol_display": "mW·cm⁻²·(K·mm⁻¹)⁻²", "ucum": "mW.cm-2.K-2.mm2", "qudt": None, "dimension": "normalized_power_density", "si_factor": 1e-5, "si_unit": "W/K^2"},
    "uV*m^2/W": {"symbol_display": "μV·m²·W⁻¹", "ucum": "uV.m2.W-1", "qudt": None, "dimension": "heat_flux_sensitivity", "si_factor": 1e-6, "si_unit": "V*m^2/W"},
    "1e-7 V*m^2/W": {"symbol_display": "10⁻⁷ V·m²·W⁻¹", "ucum": "10*-7.V.m2.W-1", "qudt": None, "dimension": "heat_flux_sensitivity", "si_factor": 1e-7, "si_unit": "V*m^2/W"},
    "K": {"symbol_display": "K", "ucum": "K", "qudt": "http://qudt.org/vocab/unit/K", "dimension": "temperature", "si_factor": 1.0, "si_unit": "K"},
    "T": {"symbol_display": "T", "ucum": "T", "qudt": "http://qudt.org/vocab/unit/T", "dimension": "magnetic_flux_density", "si_factor": 1.0, "si_unit": "T"},
    "deg": {"symbol_display": "°", "ucum": "deg", "qudt": "http://qudt.org/vocab/unit/DEG", "dimension": "plane_angle", "si_factor": 0.017453292519943295, "si_unit": "rad"},
    "Angstrom": {"symbol_display": "Å", "ucum": "Ao", "qudt": "http://qudt.org/vocab/unit/ANGSTROM", "dimension": "length", "si_factor": 1e-10, "si_unit": "m"},
    "meV": {"symbol_display": "meV", "ucum": "meV", "qudt": "http://qudt.org/vocab/unit/MilliEV", "dimension": "energy", "si_factor": 1.602176634e-22, "si_unit": "J"},
    "eV": {"symbol_display": "eV", "ucum": "eV", "qudt": "http://qudt.org/vocab/unit/EV", "dimension": "energy", "si_factor": 1.602176634e-19, "si_unit": "J"},
    "cm^2/(V*s)": {"symbol_display": "cm²·V⁻¹·s⁻¹", "ucum": "cm2.V-1.s-1", "qudt": "http://qudt.org/vocab/unit/CentiM2-PER-V-SEC", "dimension": "carrier_mobility", "si_factor": 1e-4, "si_unit": "m^2/(V*s)"},
    "10^13 W/(m*K*s)": {"symbol_display": "10¹³ W·m⁻¹·K⁻¹·s⁻¹", "ucum": "10*13.W.m-1.K-1.s-1", "qudt": None, "dimension": "thermal_conductivity_per_tau", "si_factor": 1e13, "si_unit": "W/(m*K*s)"},
    "10^20 Ohm^-1 m^-1 s^-1": {"symbol_display": "10²⁰ Ω⁻¹·m⁻¹·s⁻¹", "ucum": "10*20.Ohm-1.m-1.s-1", "qudt": None, "dimension": "electrical_conductivity_per_tau", "si_factor": 1e20, "si_unit": "S/(m*s)"},
    "1e19/(Ohm*m*s)": {"symbol_display": "10¹⁹ Ω⁻¹·m⁻¹·s⁻¹", "ucum": "10*19.Ohm-1.m-1.s-1", "qudt": None, "dimension": "electrical_conductivity_per_tau", "si_factor": 1e19, "si_unit": "S/(m*s)"},
    "1e10 W/(m*K^2*s)": {"symbol_display": "10¹⁰ W·m⁻¹·K⁻²·s⁻¹", "ucum": "10*10.W.m-1.K-2.s-1", "qudt": None, "dimension": "power_factor_per_tau", "si_factor": 1e10, "si_unit": "W/(m*K^2*s)"},
}

SIGNED_POLARITY_PROPS = {
    "seebeck_coefficient",
    "transverse_seebeck_coefficient",
    "nernst_thermopower",
    "anomalous_nernst_thermopower",
    "peltier_coefficient",
    "transverse_peltier_coefficient",
    "seebeck_over_t",
    "seebeck_anisotropy_difference",
}

SAMPLE_FORM_PRIORITY = {
    "single_crystal": 0,
    "thin_film": 1,
    "theoretical_model": 2,
    "eutectic_composite": 3,
}

CLEAN_CSV_COLS = [
    "material_formula", "research_track", "material_class", "crystal_system", "space_group",
    "sample_form", "property_name", "effect_mechanism", "tensor_component", "axis_or_orientation",
    "tilt_angle_deg", "value", "value_uncertainty", "unit", "temperature_k", "magnetic_field_t",
    "is_symmetrized_in_b", "strain_percent", "method_type", "measurement_technique",
    "is_compilation", "first_author", "year", "doi", "page", "original_citation", "verbatim_quote"
]


def extract_elements(formula: str) -> list:
    if not formula:
        return []
    fm = formula.strip()
    if fm in SPECIAL_FORMULA_ELEMENTS:
        return list(SPECIAL_FORMULA_ELEMENTS[fm])
    has_si = bool(re.search(r"\b[np]-Si\b|\b[np]-type\s+Si\b", fm))
    cleaned = fm
    for pat in STRIP_PATTERNS:
        cleaned = re.sub(pat, " ", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\b[xq]\b", " ", cleaned)
    tokens = re.findall(r"[A-Z][a-z]?", cleaned)
    els = []
    for t in tokens:
        if t in VALID_ELEMENTS and t not in els:
            els.append(t)
    if has_si and "Si" not in els:
        els.append("Si")
    return els


def parse_float(v):
    if v is None or str(v).strip() == "":
        return None
    try:
        return float(v)
    except Exception:
        return None


def parse_int(v):
    if v is None or str(v).strip() == "":
        return None
    try:
        return int(float(v))
    except Exception:
        return None


def parse_bool(v):
    if v is None or str(v).strip() == "":
        return None
    if isinstance(v, bool):
        return v
    s = str(v).strip().lower()
    if s in ("true", "1", "yes"):
        return True
    if s in ("false", "0", "no"):
        return False
    return None


def normalize_space_group(sg):
    if not sg:
        return None
    s = str(sg).strip()
    if not s:
        return None
    return SPACE_GROUP_NORMALIZATION.get(s, s)


def space_group_to_point_group(sg):
    """Deterministically derive crystallographic point group from Hermann-Mauguin space group."""
    if not sg:
        return None
    norm = normalize_space_group(sg)
    if norm in SPACE_GROUP_TO_POINT_GROUP:
        return SPACE_GROUP_TO_POINT_GROUP[norm]
    # Generic Hermann-Mauguin fallback: strip centering, replace screw axes and glide planes
    body = re.sub(r"^[PABCIFR]\s*", "", norm)
    body = re.sub(r"([2346])_\d+", r"\1", body)
    body = re.sub(r"[abcnde]", "m", body)
    body = re.sub(r"1$", "", body)
    return body or None


def clean_latex_title(title):
    if not title:
        return title
    t = str(title)
    # Replace \texorpdfstring{...}{fallback} -> fallback
    t = re.sub(r"\\texorpdfstring\{[^}]*\}\{([^}]*)\}", r"\1", t)
    # Replace $_2$ or $_{2}$ -> 2
    t = re.sub(r"\$_\{([^}]+)\}\$", r"\1", t)
    t = re.sub(r"\$_([0-9A-Za-z]+)\$", r"\1", t)
    # Replace inline $...$ (e.g., $β$) -> contents
    t = re.sub(r"\$([^$]+)\$", r"\1", t)
    # Strip any stray $
    t = t.replace("$", "")
    # Clean spacing before colon
    t = re.sub(r"\s+:", ":", t)
    t = re.sub(r"\s{2,}", " ", t).strip()
    return t


def normalize_doi_and_arxiv(raw_doi, raw_arxiv):
    """Separate arXiv IDs wrongly placed in doi field; doi is strictly 10.* or None."""
    doi = (raw_doi or "").strip() or None
    arxiv_id = (raw_arxiv or "").strip() or None

    if arxiv_id and arxiv_id.lower().startswith("arxiv:"):
        arxiv_id = arxiv_id.split(":", 1)[1].strip() or None

    if doi:
        if doi.lower().startswith("arxiv:"):
            extracted = doi.split(":", 1)[1].strip()
            if not arxiv_id and extracted:
                arxiv_id = extracted
            doi = None
        elif not doi.startswith("10."):
            # Non-standard DOI: if looks like arXiv ID (YYMM.NNNNN...), move to arxiv_id
            if re.match(r"^\d{4}\.\d{4,5}(v\d+)?$", doi):
                if not arxiv_id:
                    arxiv_id = doi
            doi = None

    return doi, arxiv_id


def compute_si_value(val, unit):
    if val is None or not unit:
        return None, None, None
    uinfo = UNITS_ONTOLOGY.get(unit)
    if not uinfo:
        return None, None, None
    factor = uinfo.get("si_factor")
    si_unit = uinfo.get("si_unit")
    ucum = uinfo.get("ucum")
    if factor is None:
        return ucum, None, si_unit
    si_val = float(f"{val * factor:.12g}")
    return ucum, si_val, si_unit


def is_mtj_or_multilayer(rec):
    if rec.get("material_class") == "multilayer":
        return True
    fm = rec.get("material_formula") or ""
    if re.search(r"\bMTJ\b|/MgO/|/MgAl2O4/|/Al2O3/", fm, re.IGNORECASE):
        return True
    return False


def extract_principal_axis(rec):
    """Return canonical principal crystallographic axis for Seebeck tensor, or None if isotropic/MTJ/unsigned."""
    comp = (rec.get("tensor_component") or "").strip()
    axis = (rec.get("axis_or_orientation") or "").strip().lower()
    if not comp:
        return None
    # Reject unsigned magnitudes, isotropic/polycrystal averages, and MTJ parallel/antiparallel states
    if comp.startswith("|") or comp in ("S_avg", "S_poly", "S_iso", "S_S", "S_Pt", "S_p", "S_ap", "S_P", "S_AP", "S_zz_P", "S_zz_AP", "S_p,MgO", "S_p,MAO"):
        return None
    if "isotropic" in axis or "polycrystal" in axis or "barrier" in axis or "parallel (" in axis or "antiparallel" in axis:
        return None
    m = re.match(r"^S_(aa|bb|cc|xx|yy|zz|ab|a|b|c|x|y|z)$", comp)
    if not m:
        return None
    tok = m.group(1)
    if len(tok) == 2 and tok[0] == tok[1]:
        return tok[0]
    return tok


def load_from_raw():
    cands_by_doi = {}
    cands_by_sha = {}
    with open(os.path.join(DB_DIR, "candidates.jsonl"), "r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            c = json.loads(line)
            if c.get("doi"):
                cands_by_doi[c["doi"].strip().lower()] = c
            if c.get("sha256"):
                cands_by_sha[c["sha256"].strip().lower()] = c

    with open(os.path.join(DB_DIR, "Anisotropic_TE_clean.csv"), "r", encoding="utf-8-sig") as f:
        clean_rows = list(csv.DictReader(f))
    with open(os.path.join(DB_DIR, "results.csv"), "r", encoding="utf-8-sig") as f:
        res_rows = list(csv.DictReader(f))

    raw_records = []
    paper_authors_by_key = {}
    for idx, (c, r) in enumerate(zip(clean_rows, res_rows), start=1):
        raw_doi = (c.get("doi") or r.get("doi") or "").strip()
        sha = (r.get("sha256") or "").strip()
        cand = cands_by_doi.get(raw_doi.lower()) or cands_by_sha.get(sha.lower()) or {}

        unc_raw = r.get("uncertainty") or ""
        unc_obj = None
        if unc_raw:
            try:
                unc_obj = ast.literal_eval(unc_raw)
            except Exception:
                unc_obj = None

        claim_id = (r.get("claim_id") or f"tt-aniso-{idx:04d}").strip()
        rec = {
            "id": idx,
            "claim_id": claim_id,
            "pid": f"urn:uuid:{claim_id}" if re.match(r"^[0-9a-fA-F-]{32,36}$", claim_id) else f"urn:te-station:{claim_id}",
            "ledger_id": (r.get("ledger_id") or "").strip() or None,
            "material_formula": c["material_formula"].strip(),
            "research_track": (c.get("research_track") or "").strip(),
            "material_class": (c.get("material_class") or "").strip() or "other",
            "crystal_system": (c.get("crystal_system") or "").strip() or "unknown",
            "space_group": (c.get("space_group") or "").strip() or None,
            "sample_form": (c.get("sample_form") or "").strip() or "unknown",
            "property_name": (c.get("property_name") or "").strip(),
            "effect_mechanism": (c.get("effect_mechanism") or "").strip() or "other",
            "tensor_component": (c.get("tensor_component") or "").strip(),
            "axis_or_orientation": (c.get("axis_or_orientation") or "").strip() or None,
            "tilt_angle_deg": parse_float(c.get("tilt_angle_deg")),
            "value": parse_float(c.get("value")),
            "value_uncertainty": parse_float(c.get("value_uncertainty")),
            "unit": (c.get("unit") or "").strip(),
            "temperature_k": parse_float(c.get("temperature_k")),
            "magnetic_field_t": parse_float(c.get("magnetic_field_t")),
            "is_symmetrized_in_b": parse_bool(c.get("is_symmetrized_in_b")),
            "strain_percent": parse_float(c.get("strain_percent")),
            "method_type": (c.get("method_type") or "").strip() or "other",
            "measurement_technique": (c.get("measurement_technique") or "").strip() or None,
            "is_compilation": bool(parse_bool(c.get("is_compilation"))),
            "first_author": (c.get("first_author") or "").strip() or None,
            "year": parse_int(c.get("year")),
            "doi": raw_doi or None,
            "arxiv_id": cand.get("arxiv_id") or None,
            "paper_title": cand.get("title") or None,
            "dcterms_source": (r.get("dcterms_source") or "").strip() or None,
            "pav_authoredBy": (r.get("pav_authoredBy") or "").strip() or None,
            "original_citation": (c.get("original_citation") or "").strip() or None,
            "page": parse_int(c.get("page")),
            "verbatim_quote": (c.get("verbatim_quote") or "").strip(),
            "quote_preceding_10w": (r.get("quote_preceding_10w") or "").strip() or None,
            "quote_following_10w": (r.get("quote_following_10w") or "").strip() or None,
            "notes": (r.get("notes") or "").strip() or None,
            "sha256": sha or None,
            "notation_style": (r.get("notation_style") or "").strip() or None,
            "source_modality": (r.get("source_modality") or "").strip() or None,
            "source_type": (r.get("source_type") or "").strip() or None,
            "dwc_basisOfRecord": (r.get("dwc_basisOfRecord") or "MachineObservation").strip(),
            "dwc_identificationVerificationStatus": (r.get("dwc_identificationVerificationStatus") or "PredictedByMachine").strip(),
            "dwc_recordedBy": (r.get("dwc_recordedBy") or "TraitTrawler v6.2").strip(),
            "dcterms_created": (r.get("dcterms_created") or "").strip() or None,
            "uncertainty": unc_obj,
        }
        raw_records.append(rec)
        if cand.get("authors"):
            if sha:
                paper_authors_by_key[sha.lower()] = cand["authors"]
            if raw_doi:
                paper_authors_by_key[raw_doi.lower()] = cand["authors"]

    return raw_records, paper_authors_by_key


def load_from_existing():
    records_path = os.path.join(OUT_DIR, "data", "anisotropic_te_records.json")
    with open(records_path, "r", encoding="utf-8") as f:
        raw_records = json.load(f)

    paper_authors_by_key = {}
    bundle_path = os.path.join(OUT_DIR, "data", "te_station_bundle.js")
    if os.path.exists(bundle_path):
        with open(bundle_path, "r", encoding="utf-8") as f:
            js_text = f.read()
        marker = "window.TE_STATION_DATA = "
        if marker in js_text:
            payload = json.loads(js_text.split(marker, 1)[1].rstrip(";\n\r "))
            for p in payload.get("papers", []):
                authors = p.get("authors") or []
                if not authors:
                    continue
                if p.get("sha256"):
                    paper_authors_by_key[p["sha256"].lower()] = authors
                if p.get("doi"):
                    paper_authors_by_key[p["doi"].lower()] = authors
                if p.get("arxiv_id"):
                    paper_authors_by_key[f"arxiv:{p['arxiv_id'].lower()}"] = authors
                if p.get("paper_key"):
                    paper_authors_by_key[p["paper_key"].lower()] = authors

    return raw_records, paper_authors_by_key


DEVICE_OR_PLACEHOLDER_RE = re.compile(
    r"\bMTJ\b|/MgO\b|/MgO\(|/MgAl2O4/|/Al2O3/|n-Si\(|p-Si\(|thermocouple|thermopile|barrier|spin-valve|L21-Co2MnGa/[np]-Si",
    re.IGNORECASE,
)


def is_uncertain_or_misattributed(rec):
    """Return reason string if record should be pruned (misattributed, uncertain crystal, or device placeholder)."""
    fm = (rec.get("material_formula") or "").strip()
    csys = (rec.get("crystal_system") or "").strip() or "unknown"
    sform = (rec.get("sample_form") or "").strip() or "unknown"

    # Bi polycrystal records (#95, #96) come from MnBi paper as secondary reference values; Bi is strictly single_crystal R-3m
    if fm == "Bi" and sform != "single_crystal":
        return "bi_mnbi_misattribution"
    # Uncertain or non-crystalline systems
    if csys not in TRUE_CRYSTAL_SYSTEMS:
        return "uncertain_crystal_system"
    # Unverified sample form
    if sform == "unknown":
        return "unknown_sample_form"
    # Non-specific device / MTJ heterostructure / placeholder labels
    if DEVICE_OR_PLACEHOLDER_RE.search(fm):
        return "device_or_placeholder"
    return None


def curate_records(raw_records, paper_authors_by_key):
    curated = []
    seen_exact = set()
    removed_duplicates = 0
    pruned_counts = Counter()

    for raw in raw_records:
        rec = dict(raw)
        formula = (rec.get("material_formula") or "").strip()
        rec["material_formula"] = formula

        prune_reason = None if rec.get("manual_override") else is_uncertain_or_misattributed(rec)
        if prune_reason:
            pruned_counts[prune_reason] += 1
            continue

        rec["elements"] = extract_elements(formula)

        # Space group & point group hygiene
        sg = normalize_space_group(rec.get("space_group"))
        # Elemental Bi single crystal: rhombohedral crystal system (R-3m, point group -3m / D_3d);
        # "trigonal" designates the 3-fold rotational axis (z), not the crystal system type.
        if formula == "Bi" and rec.get("sample_form") == "single_crystal":
            if not sg:
                sg = "R-3m"
            rec["crystal_system"] = "rhombohedral"
            ax_ori = rec.get("axis_or_orientation") or ""
            if "trigonal (z)" in ax_ori and "3-fold" not in ax_ori:
                rec["axis_or_orientation"] = ax_ori.replace(
                    "trigonal (z)", "trigonal (z, 3-fold axis / 三重轴)"
                )
        rec["space_group"] = sg
        rec["point_group"] = space_group_to_point_group(sg)

        # Preserve manual verification status if already verified; otherwise default to needs_manual_review
        if rec.get("verification_status") == "verified":
            rec["verification_status"] = "verified"
            rec["dwc_identificationVerificationStatus"] = "Verified (已人工核查)"
        else:
            rec["verification_status"] = "needs_manual_review"
            rec["dwc_identificationVerificationStatus"] = "Needs Manual Verification (需人工核查)"

        # Unit normalization & SI conversion
        unit = (rec.get("unit") or "").strip()
        unit = UNIT_NORMALIZATION.get(unit, unit)
        rec["unit"] = unit
        val = parse_float(rec.get("value"))
        rec["value"] = val
        ucum, si_val, si_unit = compute_si_value(val, unit)
        rec["unit_ucum"] = ucum
        rec["si_value"] = si_val
        rec["si_unit"] = si_unit
        rec["is_signed_polarity"] = (rec.get("property_name") or "").strip() in SIGNED_POLARITY_PROPS

        # DOI vs arXiv separation
        doi, arxiv_id = normalize_doi_and_arxiv(rec.get("doi"), rec.get("arxiv_id"))
        rec["doi"] = doi
        rec["arxiv_id"] = arxiv_id

        # Clean LaTeX artifacts in paper title
        rec["paper_title"] = clean_latex_title(rec.get("paper_title"))

        # Exact duplicate guard (keeps distinct sample_form, method_type, notes, or verbatim_quote)
        dedup_key = (
            rec["material_formula"],
            rec.get("property_name"),
            rec.get("tensor_component"),
            rec.get("axis_or_orientation"),
            rec.get("value"),
            rec.get("unit"),
            rec.get("temperature_k"),
            rec.get("magnetic_field_t"),
            rec.get("strain_percent"),
            rec.get("tilt_angle_deg"),
            rec.get("sample_form"),
            rec.get("method_type"),
            rec.get("doi"),
            rec.get("arxiv_id"),
            rec.get("notes"),
            rec.get("verbatim_quote"),
        )
        if dedup_key in seen_exact:
            removed_duplicates += 1
            continue
        seen_exact.add(dedup_key)
        curated.append(rec)

    # Re-assign sequential IDs if any duplicates were removed
    for idx, rec in enumerate(curated, start=1):
        rec["id"] = idx

    # Build papers_map
    papers_map = {}
    for idx, rec in enumerate(curated, start=1):
        doi = rec["doi"]
        arxiv_id = rec["arxiv_id"]
        sha = rec.get("sha256")
        pkey = doi or (f"arXiv:{arxiv_id}" if arxiv_id else None) or sha or f"paper_{idx}"
        if pkey not in papers_map:
            authors = None
            for lookup in (sha, doi, f"arxiv:{arxiv_id}" if arxiv_id else None, pkey):
                if lookup and lookup.lower() in paper_authors_by_key:
                    authors = paper_authors_by_key[lookup.lower()]
                    break
            if not authors:
                authors = [x.strip() for x in (rec.get("pav_authoredBy") or "").split(",") if x.strip()]
            papers_map[pkey] = {
                "paper_key": pkey,
                "doi": doi,
                "arxiv_id": arxiv_id,
                "title": rec["paper_title"],
                "authors": authors,
                "first_author": rec.get("first_author"),
                "year": rec.get("year"),
                "citation": rec.get("dcterms_source"),
                "sha256": sha,
                "record_count": 0,
                "materials": set(),
                "tracks": set(),
            }
        papers_map[pkey]["record_count"] += 1
        papers_map[pkey]["materials"].add(rec["material_formula"])
        if rec.get("research_track"):
            papers_map[pkey]["tracks"].add(rec["research_track"])

    return curated, papers_map, removed_duplicates, pruned_counts


def rho_to_uohm_cm(val, unit):
    if val is None or val <= 0:
        return None
    if unit == "uOhm*cm":
        return val
    if unit == "mOhm*cm":
        return val * 1e3
    if unit == "Ohm*cm":
        return val * 1e6
    return None


def build_transverse_preset(fm, mrecs, mat_entry, is_goniopolar):
    """Build a genuine zero-field anisotropic preset ONLY for non-cubic, non-MTJ,
    non-polycrystal materials with >=2 distinct crystallographic principal axes at matching T."""
    if mat_entry["crystal_system"] in ("cubic", "amorphous_or_polycrystalline"):
        return None
    if any(is_mtj_or_multilayer(r) for r in mrecs):
        return None

    # Strictly zero-field (B === 0.0), principal-axis Seebeck in uV/K, non-polycrystal
    s_recs = []
    for r in mrecs:
        if r["property_name"] != "seebeck_coefficient" or r["unit"] != "uV/K" or r["value"] is None:
            continue
        if r["magnetic_field_t"] is None or r["magnetic_field_t"] != 0.0:
            continue
        if r["sample_form"] not in SAMPLE_FORM_PRIORITY:
            continue
        ax = extract_principal_axis(r)
        if not ax:
            continue
        s_recs.append((ax, r))

    if len(s_recs) < 2:
        return None

    # Group by (temperature_k, sample_form) so axis pairs come from matching T & sample form
    by_tsf = defaultdict(lambda: defaultdict(list))
    for ax, r in s_recs:
        by_tsf[(r["temperature_k"], r["sample_form"])][ax].append(r)

    valid_groups = []
    for (temp_k, sform), ax_map in by_tsf.items():
        if len(ax_map) < 2:
            continue
        # Pick representative value per axis (extremal for largest anisotropy contrast)
        ax_vals = {}
        for ax, rlist in ax_map.items():
            # Prefer mean or primary; if multiple samples along same axis, pick representative
            vals = [x["value"] for x in rlist]
            # Use max if positive-dominant, min if negative-dominant, else max magnitude
            pos = [v for v in vals if v >= 0]
            neg = [v for v in vals if v < 0]
            if len(pos) >= len(neg):
                ax_vals[ax] = max(vals)
            else:
                ax_vals[ax] = min(vals)
        axes_sorted = sorted(ax_vals.items(), key=lambda kv: kv[1], reverse=True)
        ax1, s1 = axes_sorted[0]
        ax2, s2 = axes_sorted[-1]
        delta_s = abs(s1 - s2)
        if delta_s >= 5.0:
            valid_groups.append((
                SAMPLE_FORM_PRIORITY.get(sform, 99),
                0 if temp_k == 300.0 else 1,
                -delta_s,
                temp_k, sform, ax1, s1, ax2, s2
            ))

    if not valid_groups:
        return None

    valid_groups.sort()
    _, _, _, temp_k, sform, ax1, s1, ax2, s2 = valid_groups[0]

    # Collect measured zero-field thermal conductivity & electrical resistivity (prefer matching temp_k, aligned to axes)
    kap_by_ax_t = {}
    kap_by_ax = {}
    kap_all_t = []
    kap_all = []
    for r in mrecs:
        if r["property_name"] == "thermal_conductivity" and r["unit"] == "W/(m*K)" and r["value"] and r["value"] > 0:
            if r["magnetic_field_t"] in (0.0, None) and r["sample_form"] != "polycrystal":
                t_match = (temp_k is not None and r.get("temperature_k") == temp_k)
                kap_all.append(r["value"])
                if t_match:
                    kap_all_t.append(r["value"])
                m_ax = re.match(r"^kappa_(aa|bb|cc|xx|yy|zz|ab|a|b|c|x|y|z)$", (r.get("tensor_component") or "").strip())
                if m_ax:
                    k_ax = m_ax.group(1)
                    if len(k_ax) == 2 and k_ax[0] == k_ax[1]:
                        k_ax = k_ax[0]
                    kap_by_ax.setdefault(k_ax, r["value"])
                    if t_match:
                        kap_by_ax_t.setdefault(k_ax, r["value"])

    rho_by_ax_t = {}
    rho_by_ax = {}
    rho_all_t = []
    rho_all = []
    for r in mrecs:
        if r["property_name"] == "electrical_resistivity" and r["value"] and r["value"] > 0:
            rv = rho_to_uohm_cm(r["value"], r["unit"])
            if rv is not None and r["magnetic_field_t"] in (0.0, None) and r["sample_form"] != "polycrystal":
                t_match = (temp_k is not None and r.get("temperature_k") == temp_k)
                rho_all.append(rv)
                if t_match:
                    rho_all_t.append(rv)
                m_ax = re.match(r"^rho_(aa|bb|cc|xx|yy|zz|ab|a|b|c|x|y|z)$", (r.get("tensor_component") or "").strip())
                if m_ax:
                    r_ax = m_ax.group(1)
                    if len(r_ax) == 2 and r_ax[0] == r_ax[1]:
                        r_ax = r_ax[0]
                    rho_by_ax.setdefault(r_ax, rv)
                    if t_match:
                        rho_by_ax_t.setdefault(r_ax, rv)

    kap_pool = kap_all_t or kap_all
    rho_pool = rho_all_t or rho_all
    k1 = kap_by_ax_t.get(ax1, kap_by_ax.get(ax1, kap_pool[0] if kap_pool else 3.0))
    k2 = kap_by_ax_t.get(ax2, kap_by_ax.get(ax2, kap_pool[-1] if len(kap_pool) >= 2 else (kap_pool[0] if kap_pool else 3.0)))
    r1 = rho_by_ax_t.get(ax1, rho_by_ax.get(ax1, rho_pool[0] if rho_pool else 100.0))
    r2 = rho_by_ax_t.get(ax2, rho_by_ax.get(ax2, rho_pool[-1] if len(rho_pool) >= 2 else (rho_pool[0] if rho_pool else 100.0)))

    return {
        "material_formula": fm,
        "crystal_system": mat_entry["crystal_system"],
        "space_group": mat_entry["space_group"],
        "point_group": mat_entry["point_group"],
        "sample_form": sform,
        "temperature_k": temp_k,
        "axis1_label": ax1,
        "axis2_label": ax2,
        "S_axis1_uVK": s1,
        "S_axis2_uVK": s2,
        "kappa_axis1_WmK": k1,
        "kappa_axis2_WmK": k2,
        "rho_axis1_uOhmcm": r1,
        "rho_axis2_uOhmcm": r2,
        "has_measured_kappa": len(kap_all) > 0,
        "has_measured_rho": len(rho_all) > 0,
        "is_goniopolar": is_goniopolar,
        "doi": mat_entry["dois"][0] if mat_entry["dois"] else None,
        "arxiv_id": mat_entry["arxiv_ids"][0] if mat_entry["arxiv_ids"] else None,
    }


def sync_to_hexo(rel_path):
    src = os.path.join(OUT_DIR, rel_path)
    dst = os.path.join(HEXO_SOURCE_DIR, rel_path)
    if os.path.isdir(HEXO_SOURCE_DIR) and os.path.exists(src):
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(src, dst)


def main():
    parser = argparse.ArgumentParser(description="TE Station FAIR Data Package & Bundle Builder")
    parser.add_argument("--from-raw", action="store_true", help="Read raw TraitTrawler files from ANISO_TE_DB_DIR instead of existing workspace JSON")
    args = parser.parse_args()

    if args.from_raw and os.path.isdir(DB_DIR):
        raw_records, paper_authors_by_key = load_from_raw()
        source_mode = "raw"
    else:
        raw_records, paper_authors_by_key = load_from_existing()
        source_mode = "existing"

    records, papers_map, removed_dups, pruned_counts = curate_records(raw_records, paper_authors_by_key)

    # Compute within-(property_name, unit) percentile & global percentile
    by_prop_unit = defaultdict(list)
    all_vals = sorted(r["value"] for r in records if r["value"] is not None)
    for rec in records:
        if rec["value"] is not None:
            by_prop_unit[(rec["property_name"], rec["unit"])].append(rec["value"])

    prop_unit_stats = {}
    for (prop, unit), vals in by_prop_unit.items():
        svals = sorted(vals)
        n = len(svals)
        prop_unit_stats[f"{prop}||{unit}"] = {
            "property_name": prop,
            "unit": unit,
            "count": n,
            "min": svals[0],
            "p50": svals[n // 2],
            "max": svals[-1],
        }

    for rec in records:
        v = rec["value"]
        if v is not None:
            svals = sorted(by_prop_unit[(rec["property_name"], rec["unit"])])
            if len(svals) == 1:
                rec["prop_pct"] = 0.5
            else:
                lo = sum(1 for x in svals if x < v)
                eq = sum(1 for x in svals if x == v)
                rec["prop_pct"] = round((lo + 0.5 * (eq - 1)) / (len(svals) - 1), 4)

            glo = sum(1 for x in all_vals if x < v)
            geq = sum(1 for x in all_vals if x == v)
            rec["global_pct"] = round((glo + 0.5 * (geq - 1)) / (len(all_vals) - 1), 4)
        else:
            rec["prop_pct"] = None
            rec["global_pct"] = None

    # Write Clean CSV (27 columns, curated space_group, unit, doi)
    clean_csv_path = os.path.join(OUT_DIR, "data", "anisotropic_te_clean.csv")
    with open(clean_csv_path, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(CLEAN_CSV_COLS)
        for rec in records:
            row = []
            for k in CLEAN_CSV_COLS:
                val = rec.get(k)
                if val is None:
                    val = ""
                row.append(val)
            w.writerow(row)

    # Write Full FAIR CSV (includes point_group, arxiv_id, unit_ucum, si_value, si_unit)
    full_cols = [
        "id", "claim_id", "pid", "ledger_id", "material_formula", "elements",
        "research_track", "material_class", "crystal_system", "space_group", "point_group", "sample_form",
        "property_name", "effect_mechanism", "tensor_component", "axis_or_orientation",
        "tilt_angle_deg", "value", "value_uncertainty", "unit", "unit_ucum", "si_value", "si_unit",
        "temperature_k", "magnetic_field_t", "is_symmetrized_in_b", "strain_percent",
        "method_type", "measurement_technique", "is_compilation", "first_author", "year",
        "doi", "arxiv_id", "paper_title", "dcterms_source", "pav_authoredBy", "original_citation",
        "page", "verbatim_quote", "quote_preceding_10w", "quote_following_10w", "notes",
        "sha256", "notation_style", "source_modality", "source_type",
        "dwc_basisOfRecord", "dwc_identificationVerificationStatus", "verification_status", "dwc_recordedBy", "dcterms_created"
    ]
    full_csv_path = os.path.join(OUT_DIR, "data", "anisotropic_te_full.csv")
    with open(full_csv_path, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(full_cols)
        for rec in records:
            row = []
            for k in full_cols:
                val = rec.get(k)
                if isinstance(val, list):
                    val = ";".join(val)
                elif val is None:
                    val = ""
                row.append(val)
            w.writerow(row)

    # Build Materials Index + genuine zero-field Rotated-Crystal Transverse TE Lab presets
    mat_groups = defaultdict(list)
    for rec in records:
        mat_groups[rec["material_formula"]].append(rec)

    materials_index = []
    transverse_presets = []

    for fm in sorted(mat_groups.keys()):
        mrecs = mat_groups[fm]
        classes = [r["material_class"] for r in mrecs if r["material_class"] and r["material_class"] != "other"]

        # Prefer true crystal systems over amorphous_or_polycrystalline and unknown
        true_csys = [r["crystal_system"] for r in mrecs if r["crystal_system"] in TRUE_CRYSTAL_SYSTEMS]
        other_csys = [r["crystal_system"] for r in mrecs if r["crystal_system"] and r["crystal_system"] != "unknown"]
        if true_csys:
            primary_csys = Counter(true_csys).most_common(1)[0][0]
        elif other_csys:
            primary_csys = Counter(other_csys).most_common(1)[0][0]
        else:
            primary_csys = "unknown"

        sgs = [r["space_group"] for r in mrecs if r["space_group"]]
        distinct_sgs = sorted(set(sgs))
        primary_sg = Counter(sgs).most_common(1)[0][0] if sgs else None
        pgs = [r["point_group"] for r in mrecs if r.get("point_group")]
        primary_pg = space_group_to_point_group(primary_sg) if primary_sg else (Counter(pgs).most_common(1)[0][0] if pgs else None)

        forms = sorted({r["sample_form"] for r in mrecs if r["sample_form"]})
        tracks = sorted({r["research_track"] for r in mrecs if r["research_track"]})
        props = sorted({r["property_name"] for r in mrecs if r["property_name"]})
        dois = sorted({r["doi"] for r in mrecs if r["doi"]})
        arxiv_ids = sorted({r["arxiv_id"] for r in mrecs if r["arxiv_id"]})
        paper_ids = {r["doi"] or (f"arXiv:{r['arxiv_id']}" if r["arxiv_id"] else None) or r["sha256"] for r in mrecs}
        paper_ids.discard(None)
        els = mrecs[0]["elements"]

        # Summary highlights
        seebeck_vals = [r["value"] for r in mrecs if r["property_name"] == "seebeck_coefficient" and r["unit"] == "uV/K" and r["value"] is not None]
        zt_vals = [r["value"] for r in mrecs if r["property_name"] in ("zt", "transverse_zt") and r["value"] is not None]
        ane_vals = [r["value"] for r in mrecs if r["property_name"] == "anomalous_nernst_thermopower" and r["unit"] == "uV/K" and r["value"] is not None]
        tseebeck_vals = [r["value"] for r in mrecs if r["property_name"] == "transverse_seebeck_coefficient" and r["unit"] == "uV/K" and r["value"] is not None]

        # Strict goniopolar candidate: B === 0.0 (excluding B===None and B!==0), opposite-polarity
        # principal-axis seebeck_coefficient on non-MTJ, non-polycrystal materials
        gonio_axis_vals = defaultdict(list)
        if not any(is_mtj_or_multilayer(r) for r in mrecs):
            for r in mrecs:
                if r["property_name"] != "seebeck_coefficient" or r["unit"] != "uV/K" or r["value"] is None:
                    continue
                if r["magnetic_field_t"] is None or r["magnetic_field_t"] != 0.0:
                    continue
                if r["sample_form"] in ("polycrystal", "unknown"):
                    continue
                ax = extract_principal_axis(r)
                if ax:
                    gonio_axis_vals[ax].append(r["value"])

        is_goniopolar_candidate = False
        if len(gonio_axis_vals) >= 2:
            has_pos_ax = any(any(v > 0 for v in vs) for vs in gonio_axis_vals.values())
            has_neg_ax = any(any(v < 0 for v in vs) for vs in gonio_axis_vals.values())
            # Ensure opposite signs come from distinct axes
            if has_pos_ax and has_neg_ax:
                for ax1, vs1 in gonio_axis_vals.items():
                    for ax2, vs2 in gonio_axis_vals.items():
                        if ax1 != ax2 and any(v > 0 for v in vs1) and any(v < 0 for v in vs2):
                            is_goniopolar_candidate = True
                            break
                    if is_goniopolar_candidate:
                        break

        delta_s_max = round(max(seebeck_vals) - min(seebeck_vals), 3) if len(seebeck_vals) >= 2 else None

        all_verified = bool(mrecs) and all(r.get("verification_status") == "verified" for r in mrecs)
        mat_entry = {
            "material_formula": fm,
            "elements": els,
            "primary_class": Counter(classes).most_common(1)[0][0] if classes else mrecs[0]["material_class"],
            "crystal_system": primary_csys,
            "space_group": primary_sg,
            "space_groups": distinct_sgs,
            "point_group": primary_pg,
            "sample_forms": forms,
            "research_tracks": tracks,
            "properties": props,
            "record_count": len(mrecs),
            "paper_count": len(paper_ids) if paper_ids else 1,
            "dois": dois,
            "arxiv_ids": arxiv_ids,
            "seebeck_min_uVK": min(seebeck_vals) if seebeck_vals else None,
            "seebeck_max_uVK": max(seebeck_vals) if seebeck_vals else None,
            "delta_seebeck_uVK": delta_s_max,
            "is_goniopolar_candidate": is_goniopolar_candidate,
            "max_zt": max(zt_vals) if zt_vals else None,
            "max_abs_ane_uVK": max((abs(x) for x in ane_vals), default=None),
            "max_abs_transverse_S_uVK": max((abs(x) for x in tseebeck_vals), default=None),
            "verification_status": "verified" if all_verified else "needs_manual_review",
        }
        materials_index.append(mat_entry)

        preset = build_transverse_preset(fm, mrecs, mat_entry, is_goniopolar_candidate)
        if preset is not None:
            transverse_presets.append(preset)

    transverse_presets.sort(key=lambda x: abs(x["S_axis1_uVK"] - x["S_axis2_uVK"]), reverse=True)

    # Papers list + BibTeX
    papers_list = []
    bib_entries = []
    for i, (pk, p) in enumerate(sorted(papers_map.items(), key=lambda kv: (-(kv[1]["year"] or 0), kv[1]["first_author"] or "")), start=1):
        title_clean = clean_latex_title(p["title"]) or (p["citation"] or "Source Article")
        p_serial = {
            "paper_key": p["paper_key"],
            "doi": p["doi"],
            "arxiv_id": p["arxiv_id"],
            "title": title_clean,
            "authors": p["authors"],
            "first_author": p["first_author"],
            "year": p["year"],
            "citation": p["citation"],
            "sha256": p["sha256"],
            "record_count": p["record_count"],
            "materials": sorted(p["materials"]),
            "tracks": sorted(p["tracks"]),
        }
        papers_list.append(p_serial)

        cite_key = re.sub(r"[^a-zA-Z0-9]", "", (p["first_author"] or "Paper")) + str(p["year"] or "202X") + f"_{i}"
        author_str = " and ".join(p["authors"]) if p["authors"] else (p["first_author"] or "Unknown")
        bib = [
            f"@article{{{cite_key},",
            f"  author = {{{author_str}}},",
            f"  title = {{{title_clean}}},",
            f"  year = {{{p['year'] or ''}}},",
        ]
        if p["doi"]:
            bib.append(f"  doi = {{{p['doi']}}},")
            bib.append(f"  url = {{https://doi.org/{p['doi']}}},")
        if p["arxiv_id"]:
            bib.append(f"  eprint = {{{p['arxiv_id']}}},")
            bib.append("  archivePrefix = {arXiv},")
            if not p["doi"]:
                bib.append(f"  url = {{https://arxiv.org/abs/{p['arxiv_id']}}},")
        if p["citation"]:
            bib.append(f"  note = {{{p['citation']}}},")
        bib.append("}")
        bib_entries.append("\n".join(bib))

    with open(os.path.join(OUT_DIR, "data", "papers_bibliography.bib"), "w", encoding="utf-8") as f:
        f.write("% TE Station — Source Corpus Bibliography (BibTeX)\n% Generated: " + GENERATED_DATE + "\n\n")
        f.write("\n\n".join(bib_entries) + "\n")

    # Save JSON datasets
    with open(os.path.join(OUT_DIR, "data", "anisotropic_te_records.json"), "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, indent=2)

    with open(os.path.join(OUT_DIR, "data", "materials_index.json"), "w", encoding="utf-8") as f:
        json.dump(materials_index, f, ensure_ascii=False, indent=2)

    with open(os.path.join(OUT_DIR, "schema", "units_ontology.json"), "w", encoding="utf-8") as f:
        json.dump(UNITS_ONTOLOGY, f, ensure_ascii=False, indent=2)

    # Update JSON Schema Draft 2020-12 with point_group, arxiv_id, si_unit
    schema_path = os.path.join(OUT_DIR, "schema", "anisotropic_te.schema.json")
    with open(schema_path, "r", encoding="utf-8") as f:
        json_schema = json.load(f)

    json_schema["properties"]["id"] = {"type": "integer", "description": f"Sequential record integer ID (1..{len(records)})"}
    json_schema["properties"]["space_group"] = {
        "description": "Normalized Hermann-Mauguin space group symbol if reported (e.g., P4/nmm, P2_1/m).",
        "type": ["string", "null"],
    }
    json_schema["properties"]["point_group"] = {
        "description": "Crystallographic point group derived deterministically from Hermann-Mauguin space_group (e.g., 4/mmm, -3m, mmm).",
        "type": ["string", "null"],
    }
    json_schema["properties"]["doi"] = {
        "description": "Canonical Crossref/DataCite DOI starting with 10.* (null for arXiv-only preprints).",
        "type": ["string", "null"],
    }
    json_schema["properties"]["arxiv_id"] = {
        "description": "Bare arXiv identifier without 'arXiv:' prefix (e.g., 2408.14006v1) if applicable.",
        "type": ["string", "null"],
    }
    json_schema["properties"]["si_unit"] = {
        "description": "Base SI unit corresponding to si_value.",
        "type": ["string", "null"],
    }
    json_schema["properties"]["verification_status"] = {
        "description": "Manual curation status of the record (e.g., needs_manual_review, verified).",
        "type": "string",
        "enum": ["needs_manual_review", "verified"],
    }
    if "crystal_system" in json_schema["properties"]:
        cs_enum = json_schema["properties"]["crystal_system"].get("enum", [])
        if "rhombohedral" not in cs_enum:
            insert_idx = cs_enum.index("trigonal") if "trigonal" in cs_enum else len(cs_enum)
            cs_enum.insert(insert_idx, "rhombohedral")
            json_schema["properties"]["crystal_system"]["enum"] = cs_enum
    if "dwc_identificationVerificationStatus" in json_schema["properties"]:
        enum_vals = json_schema["properties"]["dwc_identificationVerificationStatus"].get("enum", [])
        if "Needs Manual Verification (需人工核查)" not in enum_vals:
            enum_vals.append("Needs Manual Verification (需人工核查)")
            json_schema["properties"]["dwc_identificationVerificationStatus"]["enum"] = enum_vals
    with open(schema_path, "w", encoding="utf-8") as f:
        json.dump(json_schema, f, ensure_ascii=False, indent=2)

    # Update metadata/dataset-jsonld.json with accurate dynamic counts & MIT license
    jsonld_path = os.path.join(OUT_DIR, "metadata", "dataset-jsonld.json")
    if os.path.exists(jsonld_path):
        with open(jsonld_path, "r", encoding="utf-8") as f:
            jsonld = json.load(f)
        jsonld["version"] = DATASET_VERSION
        jsonld["dateModified"] = GENERATED_DATE
        jsonld["license"] = "https://opensource.org/licenses/MIT"
        jsonld["description"] = (
            f"FAIR-compliant open scientific database of {len(records)} PDF-grounded anisotropic and transverse "
            f"thermoelectric property records across {len(materials_index)} confirmed crystalline material systems "
            f"(extracted from {len(papers_list)} publications; crystal attribution and values awaiting manual review)."
        )
        with open(jsonld_path, "w", encoding="utf-8") as f:
            json.dump(jsonld, f, ensure_ascii=False, indent=2)

    # Validation hooks documentation metadata
    hooks_meta = [
        {"id": "physical_bounds_and_temperature", "name": "Physical Bounds & Temperature Check", "desc": "Enforces T > 0 K and non-negativity of scalar transport properties (σ, ρ, κ, PF, ZT, z_T T)."},
        {"id": "sign_preservation_in_quote", "name": "Thermopower Polarity & Sign Preservation", "desc": "Verifies p-type (+) vs n-type (−) sign consistency between extracted signed value and verbatim quote."},
        {"id": "tensor_component_format", "name": "Crystallographic Tensor Component Specification", "desc": "Rejects generic labels without crystallographic axis, tensor indices (S_aa, S_xy, ZT_zz), or anisotropy ratio expressions."},
        {"id": "transverse_magnetic_vs_anisotropy_check", "name": "Off-Diagonal vs Magnetic-Field Consistency", "desc": "Separates zero-field crystal-anisotropy transverse effects (ADCP/goniopolarity) from B-field-driven Nernst/Umkehr effects."},
        {"id": "unit_property_consistency", "name": "Dimensional & Canonical Unit Consistency", "desc": "Validates dimensional compatibility between canonical property_name and unit (mapped to UCUM / QUDT)."}
    ]

    # Embed Pure Bi SCS/CCS Tensor Archive if present
    pure_bi_archive = None
    pure_bi_path = os.path.join(OUT_DIR, "data", "pure_bi", "pure_bi_archive.json")
    if os.path.exists(pure_bi_path):
        with open(pure_bi_path, "r", encoding="utf-8") as f:
            pure_bi_archive = json.load(f)

    # Embed custom UI label overrides if present
    ui_labels = {"zh": {}, "en": {}}
    ui_labels_path = os.path.join(OUT_DIR, "data", "ui_labels.json")
    if os.path.exists(ui_labels_path):
        try:
            with open(ui_labels_path, "r", encoding="utf-8") as f:
                loaded_labels = json.load(f)
            if isinstance(loaded_labels, dict):
                ui_labels = {
                    "zh": loaded_labels.get("zh") if isinstance(loaded_labels.get("zh"), dict) else {},
                    "en": loaded_labels.get("en") if isinstance(loaded_labels.get("en"), dict) else {},
                }
        except Exception:
            ui_labels = {"zh": {}, "en": {}}

    # Pre-bundle JS for instant zero-CORS loading both online & via local file://
    bundle_payload = {
        "meta": {
            "version": DATASET_VERSION,
            "generated": GENERATED_DATE,
            "baseUrl": BASE_URL,
            "totalRecords": len(records),
            "uniqueMaterials": len(materials_index),
            "totalPapers": len(papers_list),
            "primaryRecords": sum(1 for r in records if not r["is_compilation"]),
            "experimentalRecords": sum(1 for r in records if r["method_type"] == "experimental"),
            "goniopolarCount": sum(1 for m in materials_index if m["is_goniopolar_candidate"]),
        },
        "records": records,
        "materials": materials_index,
        "papers": papers_list,
        "transversePresets": transverse_presets,
        "propUnitStats": prop_unit_stats,
        "unitsOntology": UNITS_ONTOLOGY,
        "hooks": hooks_meta,
        "pureBiArchive": pure_bi_archive,
        "uiLabels": ui_labels,
    }
    with open(os.path.join(OUT_DIR, "data", "te_station_bundle.js"), "w", encoding="utf-8") as f:
        f.write("// Auto-generated TE Station FAIR Data Bundle (supports offline file:// and HTTPS)\n")
        f.write("window.TE_STATION_DATA = ")
        json.dump(bundle_payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    # Sync all data/, schema/, and metadata/ artifacts identically to source/
    for rel in [
        os.path.join("data", "anisotropic_te_records.json"),
        os.path.join("data", "materials_index.json"),
        os.path.join("data", "anisotropic_te_clean.csv"),
        os.path.join("data", "anisotropic_te_full.csv"),
        os.path.join("data", "papers_bibliography.bib"),
        os.path.join("data", "te_station_bundle.js"),
        os.path.join("schema", "units_ontology.json"),
        os.path.join("schema", "anisotropic_te.schema.json"),
        os.path.join("metadata", "dataset-jsonld.json"),
    ]:
        sync_to_hexo(rel)
    if os.path.exists(ui_labels_path):
        sync_to_hexo(os.path.join("data", "ui_labels.json"))

    print(f"SUCCESS! Built & synced FAIR package (mode={source_mode}):")
    print("  Input records:", len(raw_records), "-> Retained:", len(records), f"(pruned={dict(pruned_counts)}, exact_dups={removed_dups})")
    print("  Materials:", len(materials_index))
    print("  Papers:", len(papers_list))
    print("  Transverse Lab Presets:", len(transverse_presets), [p["material_formula"] for p in transverse_presets])
    print("  Goniopolar candidates:", bundle_payload["meta"]["goniopolarCount"], [m["material_formula"] for m in materials_index if m["is_goniopolar_candidate"]])
    print("  Units ontology entries:", len(UNITS_ONTOLOGY))
    print("  JS bundle size (KB):", round(os.path.getsize(os.path.join(OUT_DIR, "data", "te_station_bundle.js")) / 1024, 1))


if __name__ == "__main__":
    main()
