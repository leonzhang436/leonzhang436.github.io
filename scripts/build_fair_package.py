#!/usr/bin/env python3
"""
TE Station — FAIR Data Package & Bundle Builder
Generates standardized FAIR data files (CSV, JSON, Frictionless Data Package,
JSON Schema Draft 2020-12, QUDT/UCUM Units Ontology, Schema.org JSON-LD, BibTeX,
and offline-capable JS bundle) from TraitTrawler v6.2 verified outputs.
"""
import ast
import csv
import datetime
import json
import os
import re
import shutil
from collections import Counter, defaultdict

DB_DIR = os.environ.get("ANISO_TE_DB_DIR", r"D:\Ai4S\Trait_Trawler\Anisotropic_TE_database")
OUT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_URL = "https://leonzhang436.github.io"
DATASET_VERSION = "1.0.0"
GENERATED_DATE = "2026-12-02"

for sub in ["data", "schema", "metadata", "scripts", "assets"]:
    os.makedirs(os.path.join(OUT_DIR, sub), exist_ok=True)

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
    # Remove stoichiometry variables like 1-x, +delta, -q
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
    s = str(v).strip().lower()
    if s in ("true", "1", "yes"):
        return True
    if s in ("false", "0", "no"):
        return False
    return None

# QUDT / UCUM Unit Ontology Mapping
UNITS_ONTOLOGY = {
    "uV/K": {"symbol_display": "μV·K⁻¹", "ucum": "uV.K-1", "qudt": "http://qudt.org/vocab/unit/MicroV-PER-K", "dimension": "thermopower", "si_factor": 1e-6, "si_unit": "V/K"},
    "mV/K": {"symbol_display": "mV·K⁻¹", "ucum": "mV.K-1", "qudt": "http://qudt.org/vocab/unit/MilliV-PER-K", "dimension": "thermopower", "si_factor": 1e-3, "si_unit": "V/K"},
    "nV/K": {"symbol_display": "nV·K⁻¹", "ucum": "nV.K-1", "qudt": "http://qudt.org/vocab/unit/NanoV-PER-K", "dimension": "thermopower", "si_factor": 1e-9, "si_unit": "V/K"},
    "uV/(K*T)": {"symbol_display": "μV·K⁻¹·T⁻¹", "ucum": "uV.K-1.T-1", "qudt": None, "dimension": "nernst_coefficient", "si_factor": 1e-6, "si_unit": "V/(K*T)"},
    "uV/K^2": {"symbol_display": "μV·K⁻²", "ucum": "uV.K-2", "qudt": None, "dimension": "temperature_normalized_thermopower", "si_factor": 1e-6, "si_unit": "V/K^2"},
    "nV/K^2": {"symbol_display": "nV·K⁻²", "ucum": "nV.K-2", "qudt": None, "dimension": "temperature_normalized_thermopower", "si_factor": 1e-9, "si_unit": "V/K^2"},
    "W/(m*K)": {"symbol_display": "W·m⁻¹·K⁻¹", "ucum": "W.m-1.K-1", "qudt": "http://qudt.org/vocab/unit/W-PER-M-K", "dimension": "thermal_conductivity", "si_factor": 1.0, "si_unit": "W/(m*K)"},
    "uOhm*cm": {"symbol_display": "μΩ·cm", "ucum": "uOhm.cm", "qudt": "http://qudt.org/vocab/unit/MicroOHM-CentiM", "dimension": "electrical_resistivity", "si_factor": 1e-8, "si_unit": "Ohm*m"},
    "mOhm*cm": {"symbol_display": "mΩ·cm", "ucum": "mOhm.cm", "qudt": "http://qudt.org/vocab/unit/MilliOHM-CentiM", "dimension": "electrical_resistivity", "si_factor": 1e-5, "si_unit": "Ohm*m"},
    "Ohm*cm": {"symbol_display": "Ω·cm", "ucum": "Ohm.cm", "qudt": "http://qudt.org/vocab/unit/OHM-CentiM", "dimension": "electrical_resistivity", "si_factor": 1e-2, "si_unit": "Ohm*m"},
    "S/cm": {"symbol_display": "S·cm⁻¹", "ucum": "S.cm-1", "qudt": "http://qudt.org/vocab/unit/S-PER-CentiM", "dimension": "electrical_conductivity", "si_factor": 100.0, "si_unit": "S/m"},
    "S/m": {"symbol_display": "S·m⁻¹", "ucum": "S.m-1", "qudt": "http://qudt.org/vocab/unit/S-PER-M", "dimension": "electrical_conductivity", "si_factor": 1.0, "si_unit": "S/m"},
    "A/(m*K)": {"symbol_display": "A·m⁻¹·K⁻¹", "ucum": "A.m-1.K-1", "qudt": None, "dimension": "thermoelectric_conductivity", "si_factor": 1.0, "si_unit": "A/(m*K)"},
    "uW/(m*K^2)": {"symbol_display": "μW·m⁻¹·K⁻²", "ucum": "uW.m-1.K-2", "qudt": None, "dimension": "power_factor", "si_factor": 1e-6, "si_unit": "W/(m*K^2)"},
    "mW/(m*K^2)": {"symbol_display": "mW·m⁻¹·K⁻²", "ucum": "mW.m-1.K-2", "qudt": None, "dimension": "power_factor", "si_factor": 1e-3, "si_unit": "W/(m*K^2)"},
    "W/(m*K^2)": {"symbol_display": "W·m⁻¹·K⁻²", "ucum": "W.m-1.K-2", "qudt": None, "dimension": "power_factor", "si_factor": 1.0, "si_unit": "W/(m*K^2)"},
    "uW/(cm*K^2)": {"symbol_display": "μW·cm⁻¹·K⁻²", "ucum": "uW.cm-1.K-2", "qudt": None, "dimension": "power_factor", "si_factor": 1e-4, "si_unit": "W/(m*K^2)"},
    "dimensionless": {"symbol_display": "— (dimensionless)", "ucum": "1", "qudt": "http://qudt.org/vocab/unit/UNITLESS", "dimension": "dimensionless", "si_factor": 1.0, "si_unit": "1"},
    "%": {"symbol_display": "%", "ucum": "%", "qudt": "http://qudt.org/vocab/unit/PERCENT", "dimension": "ratio_percent", "si_factor": 0.01, "si_unit": "1"},
    "mV": {"symbol_display": "mV", "ucum": "mV", "qudt": "http://qudt.org/vocab/unit/MilliV", "dimension": "voltage_or_peltier", "si_factor": 1e-3, "si_unit": "V"},
    "K": {"symbol_display": "K", "ucum": "K", "qudt": "http://qudt.org/vocab/unit/K", "dimension": "temperature", "si_factor": 1.0, "si_unit": "K"},
    "meV": {"symbol_display": "meV", "ucum": "meV", "qudt": "http://qudt.org/vocab/unit/MilliEV", "dimension": "energy", "si_factor": 1.602176634e-22, "si_unit": "J"},
    "eV": {"symbol_display": "eV", "ucum": "eV", "qudt": "http://qudt.org/vocab/unit/EV", "dimension": "energy", "si_factor": 1.602176634e-19, "si_unit": "J"},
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

def main():
    # Copy clean CSV directly
    shutil.copyfile(
        os.path.join(DB_DIR, "Anisotropic_TE_clean.csv"),
        os.path.join(OUT_DIR, "data", "anisotropic_te_clean.csv")
    )

    # Load candidates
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

    records = []
    papers_map = {}

    for idx, (c, r) in enumerate(zip(clean_rows, res_rows), start=1):
        doi = (c.get("doi") or r.get("doi") or "").strip()
        sha = (r.get("sha256") or "").strip()
        cand = cands_by_doi.get(doi.lower()) or cands_by_sha.get(sha.lower()) or {}

        unc_raw = r.get("uncertainty") or ""
        unc_obj = None
        if unc_raw:
            try:
                unc_obj = ast.literal_eval(unc_raw)
            except Exception:
                unc_obj = None

        formula = c["material_formula"].strip()
        els = extract_elements(formula)
        claim_id = (r.get("claim_id") or f"tt-aniso-{idx:04d}").strip()
        val = parse_float(c.get("value"))
        unit = (c.get("unit") or "").strip()
        uinfo = UNITS_ONTOLOGY.get(unit, {})
        si_val = round(val * uinfo["si_factor"], 12) if (val is not None and uinfo.get("si_factor") is not None) else None

        rec = {
            "id": idx,
            "claim_id": claim_id,
            "pid": f"urn:uuid:{claim_id}" if re.match(r"^[0-9a-fA-F-]{32,36}$", claim_id) else f"urn:te-station:{claim_id}",
            "ledger_id": (r.get("ledger_id") or "").strip() or None,
            "material_formula": formula,
            "elements": els,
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
            "value": val,
            "value_uncertainty": parse_float(c.get("value_uncertainty")),
            "unit": unit,
            "unit_ucum": uinfo.get("ucum"),
            "si_value": si_val,
            "si_unit": uinfo.get("si_unit"),
            "is_signed_polarity": (c.get("property_name") or "").strip() in SIGNED_POLARITY_PROPS,
            "temperature_k": parse_float(c.get("temperature_k")),
            "magnetic_field_t": parse_float(c.get("magnetic_field_t")),
            "is_symmetrized_in_b": parse_bool(c.get("is_symmetrized_in_b")),
            "strain_percent": parse_float(c.get("strain_percent")),
            "method_type": (c.get("method_type") or "").strip() or "other",
            "measurement_technique": (c.get("measurement_technique") or "").strip() or None,
            "is_compilation": bool(parse_bool(c.get("is_compilation"))),
            "first_author": (c.get("first_author") or "").strip() or None,
            "year": parse_int(c.get("year")),
            "doi": doi or None,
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
        records.append(rec)

        pkey = doi or sha or f"paper_{idx}"
        if pkey not in papers_map:
            papers_map[pkey] = {
                "paper_key": pkey,
                "doi": doi or None,
                "arxiv_id": cand.get("arxiv_id") or None,
                "title": cand.get("title") or None,
                "authors": cand.get("authors") or ([x.strip() for x in (r.get("pav_authoredBy") or "").split(",") if x.strip()]),
                "first_author": rec["first_author"],
                "year": rec["year"],
                "citation": rec["dcterms_source"],
                "sha256": sha or None,
                "record_count": 0,
                "materials": set(),
                "tracks": set(),
            }
        papers_map[pkey]["record_count"] += 1
        papers_map[pkey]["materials"].add(formula)
        if rec["research_track"]:
            papers_map[pkey]["tracks"].add(rec["research_track"])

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

            # Global raw percentile (for comparison with Excel 3-color scale)
            glo = sum(1 for x in all_vals if x < v)
            geq = sum(1 for x in all_vals if x == v)
            rec["global_pct"] = round((glo + 0.5 * (geq - 1)) / (len(all_vals) - 1), 4)
        else:
            rec["prop_pct"] = None
            rec["global_pct"] = None

    # Build Full FAIR CSV (deduplicated clean column names)
    full_cols = [
        "id", "claim_id", "pid", "ledger_id", "material_formula", "elements",
        "research_track", "material_class", "crystal_system", "space_group", "sample_form",
        "property_name", "effect_mechanism", "tensor_component", "axis_or_orientation",
        "tilt_angle_deg", "value", "value_uncertainty", "unit", "unit_ucum", "si_value", "si_unit",
        "temperature_k", "magnetic_field_t", "is_symmetrized_in_b", "strain_percent",
        "method_type", "measurement_technique", "is_compilation", "first_author", "year",
        "doi", "arxiv_id", "paper_title", "dcterms_source", "pav_authoredBy", "original_citation",
        "page", "verbatim_quote", "quote_preceding_10w", "quote_following_10w", "notes",
        "sha256", "notation_style", "source_modality", "source_type",
        "dwc_basisOfRecord", "dwc_identificationVerificationStatus", "dwc_recordedBy", "dcterms_created"
    ]
    with open(os.path.join(OUT_DIR, "data", "anisotropic_te_full.csv"), "w", encoding="utf-8", newline="") as f:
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
            w.append(row) if hasattr(w, "append") else w.writerow(row)

    # Build Materials Index (169 systems) + presets for Rotated-Crystal Transverse TE Lab
    mat_groups = defaultdict(list)
    for rec in records:
        mat_groups[rec["material_formula"]].append(rec)

    materials_index = []
    transverse_presets = []

    for fm in sorted(mat_groups.keys()):
        mrecs = mat_groups[fm]
        classes = [r["material_class"] for r in mrecs if r["material_class"] and r["material_class"] != "other"]
        csys = [r["crystal_system"] for r in mrecs if r["crystal_system"] and r["crystal_system"] != "unknown"]
        sgs = [r["space_group"] for r in mrecs if r["space_group"]]
        forms = sorted({r["sample_form"] for r in mrecs if r["sample_form"]})
        tracks = sorted({r["research_track"] for r in mrecs if r["research_track"]})
        props = sorted({r["property_name"] for r in mrecs if r["property_name"]})
        dois = sorted({r["doi"] for r in mrecs if r["doi"]})
        els = mrecs[0]["elements"]

        # Summary highlights
        seebeck_vals = [r["value"] for r in mrecs if r["property_name"] == "seebeck_coefficient" and r["unit"] == "uV/K" and r["value"] is not None]
        zt_vals = [r["value"] for r in mrecs if r["property_name"] in ("zt", "transverse_zt") and r["value"] is not None]
        ane_vals = [r["value"] for r in mrecs if r["property_name"] == "anomalous_nernst_thermopower" and r["unit"] == "uV/K" and r["value"] is not None]
        tseebeck_vals = [r["value"] for r in mrecs if r["property_name"] == "transverse_seebeck_coefficient" and r["unit"] == "uV/K" and r["value"] is not None]

        # Check if this material has opposite-sign or multi-axis Seebeck (great for goniopolar / rotated-crystal lab!)
        is_goniopolar_candidate = bool(seebeck_vals and min(seebeck_vals) < 0 and max(seebeck_vals) > 0)
        delta_s_max = round(max(seebeck_vals) - min(seebeck_vals), 3) if len(seebeck_vals) >= 2 else None

        mat_entry = {
            "material_formula": fm,
            "elements": els,
            "primary_class": Counter(classes).most_common(1)[0][0] if classes else mrecs[0]["material_class"],
            "crystal_system": Counter(csys).most_common(1)[0][0] if csys else "unknown",
            "space_group": Counter(sgs).most_common(1)[0][0] if sgs else None,
            "sample_forms": forms,
            "research_tracks": tracks,
            "properties": props,
            "record_count": len(mrecs),
            "paper_count": len(dois) if dois else 1,
            "dois": dois,
            "seebeck_min_uVK": min(seebeck_vals) if seebeck_vals else None,
            "seebeck_max_uVK": max(seebeck_vals) if seebeck_vals else None,
            "delta_seebeck_uVK": delta_s_max,
            "is_goniopolar_candidate": is_goniopolar_candidate,
            "max_zt": max(zt_vals) if zt_vals else None,
            "max_abs_ane_uVK": max((abs(x) for x in ane_vals), default=None),
            "max_abs_transverse_S_uVK": max((abs(x) for x in tseebeck_vals), default=None),
        }
        materials_index.append(mat_entry)

        if len(seebeck_vals) >= 2 and (max(seebeck_vals) - min(seebeck_vals)) >= 5.0:
            kap_vals = [r["value"] for r in mrecs if r["property_name"] == "thermal_conductivity" and r["unit"] == "W/(m*K)" and r["value"] and r["value"] > 0]
            rho_vals = [r["value"] for r in mrecs if r["property_name"] == "electrical_resistivity" and r["unit"] == "uOhm*cm" and r["value"] and r["value"] > 0]
            transverse_presets.append({
                "material_formula": fm,
                "crystal_system": mat_entry["crystal_system"],
                "space_group": mat_entry["space_group"],
                "S_axis1_uVK": max(seebeck_vals),
                "S_axis2_uVK": min(seebeck_vals),
                "kappa_axis1_WmK": kap_vals[0] if kap_vals else 3.0,
                "kappa_axis2_WmK": kap_vals[-1] if len(kap_vals) >= 2 else (kap_vals[0] if kap_vals else 3.0),
                "rho_axis1_uOhmcm": rho_vals[0] if rho_vals else 100.0,
                "rho_axis2_uOhmcm": rho_vals[-1] if len(rho_vals) >= 2 else (rho_vals[0] if rho_vals else 100.0),
                "has_measured_kappa": len(kap_vals) > 0,
                "has_measured_rho": len(rho_vals) > 0,
                "is_goniopolar": is_goniopolar_candidate,
                "doi": dois[0] if dois else None,
            })

    transverse_presets.sort(key=lambda x: abs(x["S_axis1_uVK"] - x["S_axis2_uVK"]), reverse=True)

    # Papers list + BibTeX
    papers_list = []
    bib_entries = []
    for i, (pk, p) in enumerate(sorted(papers_map.items(), key=lambda kv: (-(kv[1]["year"] or 0), kv[1]["first_author"] or "")), start=1):
        p_serial = {
            "paper_key": p["paper_key"],
            "doi": p["doi"],
            "arxiv_id": p["arxiv_id"],
            "title": p["title"] or (p["citation"] or "Source Article"),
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
        title_str = p["title"] or p["citation"] or "Anisotropic Thermoelectric Transport Study"
        bib = [
            f"@article{{{cite_key},",
            f"  author = {{{author_str}}},",
            f"  title = {{{title_str}}},",
            f"  year = {{{p['year'] or ''}}},",
        ]
        if p["doi"]:
            bib.append(f"  doi = {{{p['doi']}}},")
            bib.append(f"  url = {{https://doi.org/{p['doi']}}},")
        if p["arxiv_id"]:
            bib.append(f"  eprint = {{{p['arxiv_id']}}},")
            bib.append("  archivePrefix = {arXiv},")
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

    # Copy original TraitTrawler schema & build JSON Schema Draft 2020-12
    with open(os.path.join(DB_DIR, "state", "schema.json"), "r", encoding="utf-8") as f:
        raw_schema = json.load(f)

    json_schema = {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": f"{BASE_URL}/schema/anisotropic_te.schema.json",
        "title": "TE Station — Anisotropic Thermoelectric Record Schema",
        "description": "Formal JSON Schema (Draft 2020-12) for literature-grounded anisotropic & transverse thermoelectric transport records.",
        "type": "object",
        "required": ["id", "claim_id", "pid", "material_formula", "property_name", "tensor_component", "value", "unit", "verbatim_quote"],
        "properties": {}
    }
    type_map = {"string": "string", "float": ["number", "null"], "int": ["integer", "null"], "bool": ["boolean", "null"], "enum": "string", "json": ["object", "null"]}
    for col_name, spec in raw_schema.get("columns", {}).items():
        p = {"description": spec.get("description", "")}
        t = spec.get("type", "string")
        p["type"] = type_map.get(t, "string")
        if t == "enum" and "values" in spec:
            p["enum"] = spec["values"] + ([None, ""] if not spec.get("required") else [])
        json_schema["properties"][col_name] = p

    json_schema["properties"]["id"] = {"type": "integer", "description": "Sequential record integer ID (1..685)"}
    json_schema["properties"]["pid"] = {"type": "string", "description": "Globally unique persistent URN identifier (urn:uuid:<claim_id>)"}
    json_schema["properties"]["elements"] = {"type": "array", "items": {"type": "string"}, "description": "Parsed IUPAC element symbols"}
    json_schema["properties"]["unit_ucum"] = {"type": ["string", "null"], "description": "UCUM canonical unit code"}
    json_schema["properties"]["si_value"] = {"type": ["number", "null"], "description": "Value converted to base SI unit where applicable"}

    with open(os.path.join(OUT_DIR, "schema", "anisotropic_te.schema.json"), "w", encoding="utf-8") as f:
        json.dump(json_schema, f, ensure_ascii=False, indent=2)

    # Frictionless Data Package (datapackage.json)
    datapackage = {
        "profile": "tabular-data-package",
        "name": "te-station-anisotropic-thermoelectric-database",
        "id": f"{BASE_URL}/datapackage.json",
        "title": "TE Station: Grounded Anisotropic & Transverse Thermoelectric Materials Database",
        "description": "A 100% verbatim-quote grounded, FAIR-compliant database of 685 anisotropic and transverse thermoelectric transport records across 169 materials/systems extracted from 46 peer-reviewed publications via TraitTrawler v6.2 with 5 deterministic domain validation hooks.",
        "version": DATASET_VERSION,
        "created": GENERATED_DATE,
        "homepage": BASE_URL,
        "keywords": [
            "thermoelectrics", "anisotropic transport", "Seebeck anisotropy",
            "goniopolarity", "transverse thermoelectrics", "anomalous Nernst effect",
            "magneto-Seebeck effect", "FAIR data", "literature mining"
        ],
        "licenses": [
            {
                "name": "CC-BY-4.0",
                "title": "Creative Commons Attribution 4.0 International",
                "path": "https://creativecommons.org/licenses/by/4.0/"
            }
        ],
        "contributors": [
            {"title": "Leon Zhang (TE Station Curator)", "role": "maintainer", "path": "https://github.com/leonzhang436"},
            {"title": "TraitTrawler v6.2 Verification Pipeline", "role": "author"}
        ],
        "resources": [
            {
                "name": "anisotropic_te_full",
                "title": "Full FAIR Anisotropic Thermoelectric Dataset (50 columns with PROV-O/DwC/PAV provenance)",
                "path": "data/anisotropic_te_full.csv",
                "mediatype": "text/csv",
                "encoding": "utf-8"
            },
            {
                "name": "anisotropic_te_clean",
                "title": "Curated Clean Anisotropic Thermoelectric Dataset (27 columns)",
                "path": "data/anisotropic_te_clean.csv",
                "mediatype": "text/csv",
                "encoding": "utf-8"
            },
            {
                "name": "anisotropic_te_records",
                "title": "Structured JSON Records API Endpoint",
                "path": "data/anisotropic_te_records.json",
                "mediatype": "application/json",
                "encoding": "utf-8"
            },
            {
                "name": "materials_index",
                "title": "Aggregated Material Systems Dossier Index (169 systems)",
                "path": "data/materials_index.json",
                "mediatype": "application/json",
                "encoding": "utf-8"
            },
            {
                "name": "papers_bibliography",
                "title": "Source Corpus BibTeX Bibliography (46 quantitative papers)",
                "path": "data/papers_bibliography.bib",
                "mediatype": "application/x-bibtex",
                "encoding": "utf-8"
            }
        ]
    }
    with open(os.path.join(OUT_DIR, "datapackage.json"), "w", encoding="utf-8") as f:
        json.dump(datapackage, f, ensure_ascii=False, indent=2)

    # Schema.org + W3C PROV-O JSON-LD
    jsonld = {
        "@context": {
            "@vocab": "https://schema.org/",
            "prov": "http://www.w3.org/ns/prov#",
            "dcterms": "http://purl.org/dc/terms/",
            "dwc": "http://rs.tdwg.org/dwc/terms/",
            "pav": "http://purl.org/pav/"
        },
        "@type": "Dataset",
        "@id": f"{BASE_URL}/#dataset",
        "name": "TE Station: Anisotropic & Transverse Thermoelectric Materials Database",
        "alternateName": "Anisotropic TE Station Open Database",
        "description": "FAIR-compliant open scientific database of 685 verified anisotropic and transverse thermoelectric property measurements and first-principles predictions across 169 inorganic, topological, magnetic, layered, and carbon-allotrope material systems. Every record is anchored to a SHA-256 hashed PDF, page number, and deterministic verbatim quote.",
        "url": BASE_URL,
        "version": DATASET_VERSION,
        "dateCreated": "2026-11-30",
        "dateModified": GENERATED_DATE,
        "isAccessibleForFree": True,
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "creator": {
            "@type": "Person",
            "name": "Leon Zhang",
            "url": "https://github.com/leonzhang436"
        },
        "prov:wasGeneratedBy": "TraitTrawler v6.2 Automated Grounded Literature Extraction + 5 Domain Physics Validation Hooks",
        "keywords": datapackage["keywords"],
        "measurementTechnique": [
            "Longitudinal axial Seebeck/resistivity/thermal conductivity measurement",
            "Off-diagonal / rotated-crystal transverse Seebeck & Peltier characterization",
            "Anomalous Nernst & magneto-Seebeck transport",
            "First-principles DFT + Boltzmann transport (BoltzTraP / ShengBTE)"
        ],
        "variableMeasured": [
            {"@type": "PropertyValue", "name": "seebeck_coefficient", "unitText": "uV/K"},
            {"@type": "PropertyValue", "name": "transverse_seebeck_coefficient", "unitText": "uV/K"},
            {"@type": "PropertyValue", "name": "anomalous_nernst_thermopower", "unitText": "uV/K"},
            {"@type": "PropertyValue", "name": "thermal_conductivity", "unitText": "W/(m*K)"},
            {"@type": "PropertyValue", "name": "electrical_resistivity", "unitText": "uOhm*cm"},
            {"@type": "PropertyValue", "name": "power_factor", "unitText": "mW/(m*K^2)"},
            {"@type": "PropertyValue", "name": "zt", "unitText": "dimensionless"},
            {"@type": "PropertyValue", "name": "transverse_zt", "unitText": "dimensionless"}
        ],
        "distribution": [
            {"@type": "DataDownload", "name": "Full FAIR CSV", "encodingFormat": "text/csv", "contentUrl": f"{BASE_URL}/data/anisotropic_te_full.csv"},
            {"@type": "DataDownload", "name": "Clean Curated CSV", "encodingFormat": "text/csv", "contentUrl": f"{BASE_URL}/data/anisotropic_te_clean.csv"},
            {"@type": "DataDownload", "name": "JSON Records Endpoint", "encodingFormat": "application/json", "contentUrl": f"{BASE_URL}/data/anisotropic_te_records.json"},
            {"@type": "DataDownload", "name": "Materials Index JSON", "encodingFormat": "application/json", "contentUrl": f"{BASE_URL}/data/materials_index.json"},
            {"@type": "DataDownload", "name": "Frictionless Data Package", "encodingFormat": "application/json", "contentUrl": f"{BASE_URL}/datapackage.json"},
            {"@type": "DataDownload", "name": "BibTeX Corpus Citations", "encodingFormat": "application/x-bibtex", "contentUrl": f"{BASE_URL}/data/papers_bibliography.bib"}
        ]
    }
    with open(os.path.join(OUT_DIR, "metadata", "dataset-jsonld.json"), "w", encoding="utf-8") as f:
        json.dump(jsonld, f, ensure_ascii=False, indent=2)

    # Validation hooks documentation metadata
    hooks_meta = [
        {"id": "physical_bounds_and_temperature", "name": "Physical Bounds & Temperature Check", "desc": "Enforces T > 0 K and non-negativity of scalar transport properties (σ, ρ, κ, PF, ZT, z_T T)."},
        {"id": "sign_preservation_in_quote", "name": "Thermopower Polarity & Sign Preservation", "desc": "Verifies p-type (+) vs n-type (−) sign consistency between extracted signed value and verbatim quote."},
        {"id": "tensor_component_format", "name": "Crystallographic Tensor Component Specification", "desc": "Rejects generic labels without crystallographic axis, tensor indices (S_aa, S_xy, ZT_zz), or anisotropy ratio expressions."},
        {"id": "transverse_magnetic_vs_anisotropy_check", "name": "Off-Diagonal vs Magnetic-Field Consistency", "desc": "Separates zero-field crystal-anisotropy transverse effects (ADCP/goniopolarity) from B-field-driven Nernst/Umkehr effects."},
        {"id": "unit_property_consistency", "name": "Dimensional & Canonical Unit Consistency", "desc": "Validates dimensional compatibility between canonical property_name and unit (mapped to UCUM / QUDT)."}
    ]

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
    }
    with open(os.path.join(OUT_DIR, "data", "te_station_bundle.js"), "w", encoding="utf-8") as f:
        f.write("// Auto-generated TE Station FAIR Data Bundle (supports offline file:// and HTTPS)\n")
        f.write("window.TE_STATION_DATA = ")
        json.dump(bundle_payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    print("SUCCESS! Built FAIR package:")
    print("  Records:", len(records))
    print("  Materials:", len(materials_index))
    print("  Papers:", len(papers_list))
    print("  Transverse Lab Presets:", len(transverse_presets))
    print("  Goniopolar candidates:", bundle_payload["meta"]["goniopolarCount"])
    print("  JS bundle size (KB):", round(os.path.getsize(os.path.join(OUT_DIR, "data", "te_station_bundle.js")) / 1024, 1))

if __name__ == "__main__":
    main()
