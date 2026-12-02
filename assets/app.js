/* ==========================================================================
   TE Station — Interactive FAIR Anisotropic Thermoelectric Database Engine
   Supports offline file:// via window.TE_STATION_DATA and HTTPS GitHub Pages
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.TE_STATION_DATA || {
    meta: {}, records: [], materials: [], papers: [], transversePresets: [], propUnitStats: {}, unitsOntology: {}, hooks: []
  };

  // Standard 18-column Periodic Table Layout: [Z, Symbol, Row(1..9), Col(1..18)]
  const PTABLE_ELEMENTS = [
    [1,"H",1,1],[2,"He",1,18],
    [3,"Li",2,1],[4,"Be",2,2],[5,"B",2,13],[6,"C",2,14],[7,"N",2,15],[8,"O",2,16],[9,"F",2,17],[10,"Ne",2,18],
    [11,"Na",3,1],[12,"Mg",3,2],[13,"Al",3,13],[14,"Si",3,14],[15,"P",3,15],[16,"S",3,16],[17,"Cl",3,17],[18,"Ar",3,18],
    [19,"K",4,1],[20,"Ca",4,2],[21,"Sc",4,3],[22,"Ti",4,4],[23,"V",4,5],[24,"Cr",4,6],[25,"Mn",4,7],[26,"Fe",4,8],[27,"Co",4,9],[28,"Ni",4,10],[29,"Cu",4,11],[30,"Zn",4,12],[31,"Ga",4,13],[32,"Ge",4,14],[33,"As",4,15],[34,"Se",4,16],[35,"Br",4,17],[36,"Kr",4,18],
    [37,"Rb",5,1],[38,"Sr",5,2],[39,"Y",5,3],[40,"Zr",5,4],[41,"Nb",5,5],[42,"Mo",5,6],[43,"Tc",5,7],[44,"Ru",5,8],[45,"Rh",5,9],[46,"Pd",5,10],[47,"Ag",5,11],[48,"Cd",5,12],[49,"In",5,13],[50,"Sn",5,14],[51,"Sb",5,15],[52,"Te",5,16],[53,"I",5,17],[54,"Xe",5,18],
    [55,"Cs",6,1],[56,"Ba",6,2],[72,"Hf",6,4],[73,"Ta",6,5],[74,"W",6,6],[75,"Re",6,7],[76,"Os",6,8],[77,"Ir",6,9],[78,"Pt",6,10],[79,"Au",6,11],[80,"Hg",6,12],[81,"Tl",6,13],[82,"Pb",6,14],[83,"Bi",6,15],[84,"Po",6,16],[85,"At",6,17],[86,"Rn",6,18],
    [57,"La",8,3],[58,"Ce",8,4],[59,"Pr",8,5],[60,"Nd",8,6],[61,"Pm",8,7],[62,"Sm",8,8],[63,"Eu",8,9],[64,"Gd",8,10],[65,"Tb",8,11],[66,"Dy",8,12],[67,"Ho",8,13],[68,"Er",8,14],[69,"Tm",8,15],[70,"Yb",8,16],[71,"Lu",8,17],
    [89,"Ac",9,3],[90,"Th",9,4],[91,"Pa",9,5],[92,"U",9,6],[93,"Np",9,7],[94,"Pu",9,8]
  ];

  const PROP_LABELS = {
    seebeck_coefficient: { en: "Seebeck Coefficient (S_ii)", zh: "纵向泽贝克系数 (S_ii)" },
    transverse_seebeck_coefficient: { en: "Transverse Seebeck (S_xy)", zh: "横向泽贝克系数 (S_xy)" },
    anomalous_nernst_thermopower: { en: "Anomalous Nernst (S_xy^A)", zh: "反常能斯特热电势 (S_xy^A)" },
    nernst_thermopower: { en: "Ordinary Nernst (S_xy)", zh: "普通能斯特热电势 (S_xy)" },
    thermal_conductivity: { en: "Thermal Conductivity (κ)", zh: "热导率 (κ)" },
    electrical_resistivity: { en: "Electrical Resistivity (ρ)", zh: "电阻率 (ρ)" },
    electrical_conductivity: { en: "Electrical Conductivity (σ)", zh: "电导率 (σ)" },
    power_factor: { en: "Power Factor (PF)", zh: "功率因子 (PF)" },
    zt: { en: "Figure of Merit (ZT)", zh: "热电优值 (ZT)" },
    transverse_zt: { en: "Transverse ZT (z_T T)", zh: "横向热电优值 (z_T T)" },
    anisotropy_ratio: { en: "Anisotropy Ratio", zh: "各向异性比" },
    seebeck_anisotropy_difference: { en: "Seebeck Difference (ΔS)", zh: "泽贝克各向异性差 (ΔS)" },
    seebeck_over_t: { en: "Normalized Thermopower (S/T)", zh: "温度归一化热电势 (S/T)" },
    peltier_coefficient: { en: "Peltier Coefficient (Π)", zh: "帕尔贴系数 (Π)" },
    anomalous_nernst_conductivity: { en: "Anomalous Nernst Cond. (α_xy^A)", zh: "反常能斯特电导 (α_xy^A)" },
    anomalous_hall_conductivity: { en: "Anomalous Hall Cond. (σ_xy^A)", zh: "反常霍尔电导 (σ_xy^A)" },
    alpha_over_sigma_ratio: { en: "α^A / σ^A Ratio", zh: "α^A / σ^A 比值" },
    other: { en: "Other Coupled Transport", zh: "其他耦合输运量" }
  };

  const I18N = {
    zh: {
      subtitle: "各向异性与横向热电材料开放数据库 · 100% 原文引文核验 · 遵循 FAIR 科学数据原则",
      tab_explorer: "数据探索台",
      tab_materials: "材料体系档案",
      tab_analytics: "交互图表分析",
      tab_lab: "倾角横热电计算器",
      tab_fair: "文献库与 FAIR 中心",
      kpi_records: "当前筛选记录 / 总计",
      kpi_materials: "涉及材料体系",
      kpi_papers: "溯源文献 (100% 核验)",
      kpi_goniopolar: "Goniopolar (p×n) 候选",
      kpi_methods: "实验测量 / 理论计算",
      ptable_title: "元素周期表组合筛选器（高亮为数据库已收录的 51 种化学元素）",
      ptable_toggle: "展开 / 收起周期表",
      color_smart: "物理智能着色（极性 p/n + 同物理量分位数）",
      color_prop: "同物理量-同单位内部分位数色阶",
      color_excel: "Excel 原始全表三色刻度（跨单位混合对比）"
    },
    en: {
      subtitle: "Open Anisotropic & Transverse Thermoelectric Materials Database · 100% Verbatim Grounded · FAIR Compliant",
      tab_explorer: "Data Explorer",
      tab_materials: "Material Dossiers",
      tab_analytics: "Visual Analytics",
      tab_lab: "Rotated-Crystal TE Lab",
      tab_fair: "Papers & FAIR Hub",
      kpi_records: "Filtered / Total Records",
      kpi_materials: "Material Systems",
      kpi_papers: "Grounded Papers",
      kpi_goniopolar: "Goniopolar (p×n) Systems",
      kpi_methods: "Experimental / Theory",
      ptable_title: "Periodic Table Composition Filter (51 Illuminated Elements in Corpus)",
      ptable_toggle: "Toggle Periodic Table",
      color_smart: "Smart Physics Mode (p/n Polarity + Within-Property Percentile)",
      color_prop: "Within-(Property + Unit) 3-Color Percentile",
      color_excel: "Excel Raw Sheet 3-Color Scale (Mixed-Unit Comparison)"
    }
  };

  const state = {
    lang: "zh",
    theme: "dark",
    activeTab: "explorer",
    ptableOpen: true,
    elMatchMode: "AND",
    selectedElements: new Set(),
    q: "",
    track: "",
    prop: "",
    matClass: "",
    crystal: "",
    form: "",
    method: "",
    primaryOnly: false,
    tMin: "",
    tMax: "",
    bMin: "",
    bMax: "",
    colorMode: "smart",
    sortKey: "id",
    sortDir: "asc",
    page: 1,
    pageSize: 25,
    filteredRecords: [],
    matFilterPill: "all",
    matSearch: "",
    paperSearch: ""
  };

  // Helpers
  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatFormulaHTML(fm) {
    if (!fm) return "";
    // Format stoichiometric numbers after element symbols as subscripts cleanly
    return esc(fm).replace(/([A-Za-z\)\]])(\d+(?:\.\d+)?)/g, "$1<sub>$2</sub>");
  }

  function formatPropName(p) {
    const item = PROP_LABELS[p];
    if (!item) return p || "—";
    return item[state.lang] || item.en;
  }

  function formatUnitDisplay(u) {
    if (!u) return "—";
    const info = DATA.unitsOntology[u];
    return info ? info.symbol_display : u;
  }

  function formatNum(v) {
    if (v === null || v === undefined || Number.isNaN(v)) return "—";
    const abs = Math.abs(v);
    if (abs !== 0 && (abs >= 1e5 || abs < 1e-3)) return v.toExponential(2);
    if (Number.isInteger(v)) return String(v);
    return Number(v.toPrecision(4)).toString();
  }

  function excelThreeColor(pct) {
    // Exact reproduction of Excel's #F8696B (0.0) -> #FFEB84 (0.5) -> #63BE7B (1.0)
    const p = Math.max(0, Math.min(1, pct ?? 0.5));
    let r, g, b;
    if (p <= 0.5) {
      const t = p / 0.5;
      r = Math.round(248 + (255 - 248) * t);
      g = Math.round(105 + (235 - 105) * t);
      b = Math.round(107 + (132 - 107) * t);
    } else {
      const t = (p - 0.5) / 0.5;
      r = Math.round(255 + (99 - 255) * t);
      g = Math.round(235 + (190 - 235) * t);
      b = Math.round(132 + (123 - 132) * t);
    }
    return `rgb(${r},${g},${b})`;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // Element counts across records
  const elementRecordCounts = {};
  const elementMaterialCounts = {};
  DATA.records.forEach((r) => {
    (r.elements || []).forEach((e) => {
      elementRecordCounts[e] = (elementRecordCounts[e] || 0) + 1;
    });
  });
  DATA.materials.forEach((m) => {
    (m.elements || []).forEach((e) => {
      elementMaterialCounts[e] = (elementMaterialCounts[e] || 0) + 1;
    });
  });

  // Build Periodic Table
  function renderPeriodicTable() {
    const grid = document.getElementById("ptable-grid");
    if (!grid) return;
    const cellMap = {};
    PTABLE_ELEMENTS.forEach(([z, sym, row, col]) => {
      cellMap[`${row}-${col}`] = { z, sym };
    });
    let html = "";
    for (let r = 1; r <= 9; r++) {
      if (r === 7) continue; // Compact 8-row visual with lanthanides/actinides separated
      for (let c = 1; c <= 18; c++) {
        if (r === 8 && c === 2) {
          html += `<div class="ptable-spacer" style="display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--text-muted)">La–Lu</div>`;
          continue;
        }
        if (r === 9 && c === 2) {
          html += `<div class="ptable-spacer" style="display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--text-muted)">Ac–Pu</div>`;
          continue;
        }
        const item = cellMap[`${r}-${c}`];
        if (!item) {
          html += `<div class="ptable-spacer"></div>`;
          continue;
        }
        const matCnt = elementMaterialCounts[item.sym] || 0;
        const recCnt = elementRecordCounts[item.sym] || 0;
        const avail = matCnt > 0;
        const sel = state.selectedElements.has(item.sym);
        const title = avail
          ? `${item.sym} (Z=${item.z}): ${matCnt} materials, ${recCnt} records`
          : `${item.sym} (Z=${item.z}): 0 records`;
        html += `<div class="el-cell ${avail ? "available" : ""} ${sel ? "selected" : ""}" data-el="${item.sym}" data-avail="${avail ? "1" : "0"}" title="${esc(title)}">
          <span class="el-num">${item.z}</span>
          <span class="el-sym">${item.sym}</span>
          <span class="el-cnt">${avail ? matCnt : ""}</span>
        </div>`;
      }
    }
    grid.innerHTML = html;

    grid.querySelectorAll(".el-cell.available").forEach((el) => {
      el.addEventListener("click", () => {
        const sym = el.getAttribute("data-el");
        if (state.selectedElements.has(sym)) state.selectedElements.delete(sym);
        else state.selectedElements.add(sym);
        state.page = 1;
        renderPeriodicTable();
        applyFilters();
      });
    });

    const badge = document.getElementById("selected-el-summary");
    if (badge) {
      if (state.selectedElements.size === 0) {
        badge.textContent = state.lang === "zh" ? "未选元素（点击元素格子即可筛选）" : "No elements selected (click tiles to filter)";
      } else {
        const joiner = state.elMatchMode === "AND" ? " + " : " | ";
        badge.innerHTML = `<strong>${Array.from(state.selectedElements).join(joiner)}</strong>`;
      }
    }
  }

  // Populate select dropdowns dynamically
  function populateSelects() {
    const fillSelect = (id, values, formatter) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const counts = {};
      DATA.records.forEach((r) => {
        const k = r[values] || "";
        if (k) counts[k] = (counts[k] || 0) + 1;
      });
      const sorted = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
      const current = sel.value;
      const allText = state.lang === "zh" ? "全部" : "All";
      sel.innerHTML = `<option value="">${allText} (${sorted.length})</option>` +
        sorted.map((k) => `<option value="${esc(k)}">${esc(formatter ? formatter(k) : k)} (${counts[k]})</option>`).join("");
      sel.value = current;
    };

    fillSelect("f-track", "research_track");
    fillSelect("f-prop", "property_name", formatPropName);
    fillSelect("f-class", "material_class");
    fillSelect("f-crystal", "crystal_system");
    fillSelect("f-form", "sample_form");
    fillSelect("f-method", "method_type");
  }

  // Apply Explorer filters & sorting
  function applyFilters() {
    const q = state.q.trim().toLowerCase();
    const tMin = state.tMin !== "" ? parseFloat(state.tMin) : null;
    const tMax = state.tMax !== "" ? parseFloat(state.tMax) : null;
    const bMin = state.bMin !== "" ? parseFloat(state.bMin) : null;
    const bMax = state.bMax !== "" ? parseFloat(state.bMax) : null;
    const selEls = Array.from(state.selectedElements);

    const res = DATA.records.filter((r) => {
      if (selEls.length > 0) {
        const rEls = r.elements || [];
        if (state.elMatchMode === "AND") {
          if (!selEls.every((e) => rEls.includes(e))) return false;
        } else {
          if (!selEls.some((e) => rEls.includes(e))) return false;
        }
      }
      if (state.track && r.research_track !== state.track) return false;
      if (state.prop && r.property_name !== state.prop) return false;
      if (state.matClass && r.material_class !== state.matClass) return false;
      if (state.crystal && r.crystal_system !== state.crystal) return false;
      if (state.form && r.sample_form !== state.form) return false;
      if (state.method && r.method_type !== state.method) return false;
      if (state.primaryOnly && r.is_compilation) return false;

      if (tMin !== null && (r.temperature_k === null || r.temperature_k < tMin)) return false;
      if (tMax !== null && (r.temperature_k === null || r.temperature_k > tMax)) return false;
      if (bMin !== null && (r.magnetic_field_t === null || Math.abs(r.magnetic_field_t) < bMin)) return false;
      if (bMax !== null && (r.magnetic_field_t === null || Math.abs(r.magnetic_field_t) > bMax)) return false;

      if (q) {
        const hay = [
          r.material_formula, r.tensor_component, r.axis_or_orientation,
          r.space_group, r.first_author, r.doi, r.effect_mechanism,
          r.verbatim_quote, r.notes, r.claim_id
        ].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Sort
    const key = state.sortKey;
    const dir = state.sortDir === "asc" ? 1 : -1;
    res.sort((a, b) => {
      const va = a[key];
      const vb = b[key];
      if (va === null || va === undefined || va === "") return 1;
      if (vb === null || vb === undefined || vb === "") return -1;
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });

    state.filteredRecords = res;
    updateKPIs();
    renderColorLegend();
    renderExplorerTable();
  }

  function updateKPIs() {
    const recs = state.filteredRecords;
    const uniqMats = new Set(recs.map((r) => r.material_formula)).size;
    const uniqPapers = new Set(recs.map((r) => r.doi || r.sha256)).size;
    const expCnt = recs.filter((r) => r.method_type === "experimental").length;
    const dftCnt = recs.filter((r) => r.method_type === "dft_boltzmann").length;

    document.getElementById("kpi-val-records").innerHTML = `${recs.length} <span style="font-size:13px;color:var(--text-muted)">/ ${DATA.meta.totalRecords}</span>`;
    document.getElementById("kpi-val-materials").innerHTML = `${uniqMats} <span style="font-size:13px;color:var(--text-muted)">/ ${DATA.meta.uniqueMaterials}</span>`;
    document.getElementById("kpi-val-papers").innerHTML = `${uniqPapers} <span style="font-size:13px;color:var(--text-muted)">/ ${DATA.meta.totalPapers}</span>`;
    document.getElementById("kpi-val-goniopolar").textContent = DATA.meta.goniopolarCount;
    document.getElementById("kpi-val-methods").innerHTML = `${expCnt} <span style="font-size:13px;color:var(--text-muted)">Exp</span> · ${dftCnt} <span style="font-size:13px;color:var(--text-muted)">DFT</span>`;

    document.getElementById("tab-cnt-explorer").textContent = recs.length;
    document.getElementById("tab-cnt-materials").textContent = DATA.materials.length;
    document.getElementById("tab-cnt-papers").textContent = DATA.papers.length;
  }

  function renderColorLegend() {
    const bar = document.getElementById("color-legend-bar");
    if (!bar) return;
    if (state.colorMode === "smart") {
      bar.innerHTML = `<div class="legend-items">
        <strong>${state.lang === "zh" ? "Value 物理智能着色图例：" : "Smart Physics Value Coloring:"}</strong>
        <span class="legend-swatch"><span class="dot" style="background:#fb7185"></span> ${state.lang === "zh" ? "p 型正热电势 (+S / +Nernst)" : "p-type (+S / +Nernst)"}</span>
        <span class="legend-swatch"><span class="dot" style="background:#38bdf8"></span> ${state.lang === "zh" ? "n 型负热电势 (−S / −Nernst)" : "n-type (−S / −Nernst)"}</span>
        <span class="legend-swatch"><span class="dot" style="background:#34d399"></span> ${state.lang === "zh" ? "标量输运量：仅在【同一物理量 + 同一单位】内部计算分位数进度条" : "Scalars: Percentile bar strictly within same (Property + Unit)"}</span>
      </div>`;
    } else if (state.colorMode === "prop") {
      bar.innerHTML = `<div class="legend-items">
        <strong>${state.lang === "zh" ? "同物理量-同单位三色刻度：" : "Within-(Property + Unit) 3-Color Scale:"}</strong>
        <span class="legend-swatch"><span class="dot" style="background:#F8696B"></span> Min (0%)</span>
        <span class="legend-swatch"><span class="dot" style="background:#FFEB84"></span> Median (P50)</span>
        <span class="legend-swatch"><span class="dot" style="background:#63BE7B"></span> Max (100%)</span>
        <span style="color:var(--text-muted)">${state.lang === "zh" ? "（消除了不同量纲混合导致的伪高低对比）" : "(Eliminates cross-unit distortion)"}</span>
      </div>`;
    } else {
      bar.innerHTML = `<div class="legend-items">
        <strong>${state.lang === "zh" ? "Excel 原始三色刻度复现：" : "Excel Raw Sheet 3-Color Scale:"}</strong>
        <span class="legend-swatch"><span class="dot" style="background:#F8696B"></span> Min (−3000)</span>
        <span class="legend-swatch"><span class="dot" style="background:#FFEB84"></span> P50 (~3)</span>
        <span class="legend-swatch"><span class="dot" style="background:#63BE7B"></span> Max (1.6×10⁷)</span>
        <span style="color:var(--accent-amber)">${state.lang === "zh" ? "⚠️ 注意：原始 Excel 模式混合了不同物理量与单位，建议使用物理智能着色" : "⚠️ Mixes heterogeneous units; Smart Physics Mode is recommended"}</span>
      </div>`;
    }
  }

  function renderValueCell(r) {
    const valStr = formatNum(r.value) + (r.value_uncertainty !== null ? ` ± ${formatNum(r.value_uncertainty)}` : "");
    if (state.colorMode === "smart") {
      if (r.is_signed_polarity && r.value !== null && r.value !== 0) {
        const isP = r.value > 0;
        const pct = Math.round((r.prop_pct ?? 0.5) * 100);
        const barColor = isP ? "#fb7185" : "#38bdf8";
        return `<div class="val-box">
          <div class="val-num-row">
            <span style="color:${isP ? "var(--ptype-fg)" : "var(--ntype-fg)"}">${r.value > 0 ? "+" : ""}${esc(valStr)}</span>
            <span class="badge ${isP ? "badge-ptype" : "badge-ntype"}">${isP ? "p+" : "n−"}</span>
          </div>
          <div class="val-heatbar-track" title="Within-(${esc(r.property_name)}, ${esc(r.unit)}) percentile: ${pct}%">
            <div class="val-heatbar-fill" style="width:${Math.max(6, pct)}%;background:${barColor}"></div>
          </div>
        </div>`;
      }
      const pct = Math.round((r.prop_pct ?? 0.5) * 100);
      return `<div class="val-box">
        <div class="val-num-row">
          <span>${esc(valStr)}</span>
          <span style="font-size:10px;color:var(--text-muted)">P${pct}</span>
        </div>
        <div class="val-heatbar-track" title="Within-(${esc(r.property_name)}, ${esc(r.unit)}) percentile: ${pct}%">
          <div class="val-heatbar-fill" style="width:${Math.max(6, pct)}%;background:var(--accent-emerald)"></div>
        </div>
      </div>`;
    }

    const pct = state.colorMode === "prop" ? (r.prop_pct ?? 0.5) : (r.global_pct ?? 0.5);
    const bg = excelThreeColor(pct);
    return `<div style="background:${bg};color:#0f172a;padding:4px 8px;border-radius:5px;font-family:var(--font-mono);font-weight:700;display:inline-block;min-width:96px;text-align:right" title="Percentile: ${Math.round(pct * 100)}%">
      ${esc(valStr)}
    </div>`;
  }

  function renderExplorerTable() {
    const tbody = document.getElementById("explorer-tbody");
    const pageInfo = document.getElementById("page-info");
    if (!tbody) return;

    const total = state.filteredRecords.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;

    const start = (state.page - 1) * state.pageSize;
    const slice = state.filteredRecords.slice(start, start + state.pageSize);

    if (slice.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:36px;color:var(--text-muted)">
        ${state.lang === "zh" ? "没有匹配的记录，请尝试放宽筛选条件或重置筛选器。" : "No matching records found. Try relaxing or resetting filters."}
      </td></tr>`;
    } else {
      tbody.innerHTML = slice.map((r) => {
        const condParts = [];
        if (r.temperature_k !== null) condParts.push(`${formatNum(r.temperature_k)} K`);
        if (r.magnetic_field_t !== null) condParts.push(`${r.magnetic_field_t > 0 ? "+" : ""}${formatNum(r.magnetic_field_t)} T`);
        if (r.tilt_angle_deg !== null) condParts.push(`θ=${formatNum(r.tilt_angle_deg)}°`);
        if (r.strain_percent !== null) condParts.push(`ε=${formatNum(r.strain_percent)}%`);

        return `<tr data-rec-id="${r.id}">
          <td class="mono" style="color:var(--text-muted);font-size:11.5px">#${r.id}</td>
          <td class="formula-cell">${formatFormulaHTML(r.material_formula)}
            ${r.space_group ? `<div style="font-size:10.5px;font-weight:400;color:var(--text-muted)">${esc(r.crystal_system)} · ${esc(r.space_group)}</div>` : `<div style="font-size:10.5px;font-weight:400;color:var(--text-muted)">${esc(r.crystal_system)}</div>`}
          </td>
          <td><span class="badge">${esc(r.research_track)}</span></td>
          <td>
            <div style="font-weight:600">${esc(formatPropName(r.property_name))}</div>
            <div style="font-size:11px;color:var(--text-muted)">${esc(r.effect_mechanism)}</div>
          </td>
          <td class="mono" style="font-size:12px">
            <span style="color:var(--accent-amber);font-weight:600">${esc(r.tensor_component)}</span>
            ${r.axis_or_orientation ? `<div style="font-size:10.5px;color:var(--text-muted);max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(r.axis_or_orientation)}">${esc(r.axis_or_orientation)}</div>` : ""}
          </td>
          <td>${renderValueCell(r)}</td>
          <td class="mono" style="font-size:12px">${esc(formatUnitDisplay(r.unit))}</td>
          <td class="mono" style="font-size:11.5px">${condParts.length ? esc(condParts.join(" · ")) : "—"}</td>
          <td>
            <span class="badge">${esc(r.method_type)}</span>
            ${r.is_compilation ? `<span class="badge" title="Compiled from review/table citing primary ref">Comp.</span>` : ""}
          </td>
          <td style="font-size:12px;white-space:nowrap">
            <div>${esc(r.first_author || "—")} (${r.year || "—"})</div>
            <div style="font-size:10.5px;color:var(--accent-emerald)">p.${r.page || "?"} ✓ Quote</div>
          </td>
        </tr>`;
      }).join("");

      tbody.querySelectorAll("tr[data-rec-id]").forEach((tr) => {
        tr.addEventListener("click", () => {
          const id = parseInt(tr.getAttribute("data-rec-id"), 10);
          const rec = DATA.records.find((x) => x.id === id);
          if (rec) openProvenanceDrawer(rec);
        });
      });
    }

    if (pageInfo) {
      pageInfo.textContent = total === 0
        ? "0 / 0"
        : `${start + 1}–${Math.min(total, start + state.pageSize)} / ${total} (${state.lang === "zh" ? "第" : "Page"} ${state.page}/${totalPages})`;
    }
    document.getElementById("btn-prev-page").disabled = state.page <= 1;
    document.getElementById("btn-next-page").disabled = state.page >= totalPages;
  }

  // Provenance & Verbatim Grounding Drawer
  function openProvenanceDrawer(r) {
    const drawer = document.getElementById("provenance-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    const body = document.getElementById("drawer-body");
    const title = document.getElementById("drawer-title");
    if (!drawer || !body) return;

    window.history.replaceState(null, "", `#record=${encodeURIComponent(r.claim_id)}`);
    title.innerHTML = `<span class="mono" style="color:var(--accent-primary)">${formatFormulaHTML(r.material_formula)}</span> · <span class="mono">${esc(r.tensor_component)}</span>`;

    const mpUrl = `https://next-gen.materialsproject.org/materials?formula=${encodeURIComponent(r.material_formula)}`;
    const scholarUrl = `https://scholar.google.com/scholar?q=${encodeURIComponent((r.material_formula || "") + " " + (r.doi || r.first_author || "thermoelectric"))}`;
    const doiUrl = r.doi ? `https://doi.org/${encodeURIComponent(r.doi)}` : null;
    const shareUrl = `${window.location.origin}${window.location.pathname}#record=${encodeURIComponent(r.claim_id)}`;

    const unc = r.uncertainty || {};
    const hooksHtml = DATA.hooks.map((h) => `<div style="display:flex;align-items:flex-start;gap:7px;font-size:12px;margin-bottom:5px">
      <span style="color:var(--accent-emerald);font-weight:700">✓</span>
      <div><strong>${esc(h.name)}</strong>: <span style="color:var(--text-secondary)">${esc(h.desc)}</span></div>
    </div>`).join("");

    body.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm btn-primary" id="btn-copy-pid">🔗 ${state.lang === "zh" ? "复制持久引用链接 (PID)" : "Copy Persistent Link"}</button>
        <button class="btn btn-sm" id="btn-copy-rec-json">{ } ${state.lang === "zh" ? "复制 JSON-LD 记录" : "Copy Record JSON-LD"}</button>
        ${doiUrl ? `<a class="btn btn-sm" href="${doiUrl}" target="_blank" rel="noopener">📄 DOI 原文 ↗</a>` : ""}
        <a class="btn btn-sm" href="${mpUrl}" target="_blank" rel="noopener">🧊 Materials Project ↗</a>
        <a class="btn btn-sm" href="${scholarUrl}" target="_blank" rel="noopener">🎓 Scholar ↗</a>
      </div>

      <div class="kv-grid">
        <div class="kv-item">
          <div class="kv-k">Property & Tensor</div>
          <div class="kv-v">${esc(formatPropName(r.property_name))} · <code style="color:var(--accent-amber)">${esc(r.tensor_component)}</code></div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Verified Value (Canonical / SI)</div>
          <div class="kv-v mono">${formatNum(r.value)}${r.value_uncertainty !== null ? " ± " + formatNum(r.value_uncertainty) : ""} ${esc(formatUnitDisplay(r.unit))}
            ${r.si_value !== null && r.si_unit ? `<div style="font-size:11px;color:var(--text-muted)">SI: ${r.si_value.toExponential(3)} ${esc(r.si_unit)} (UCUM: ${esc(r.unit_ucum || "—")})</div>` : ""}
          </div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Crystallography & Sample</div>
          <div class="kv-v">${esc(r.crystal_system)} ${r.space_group ? `(${esc(r.space_group)})` : ""} · ${esc(r.sample_form)}</div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Physical Conditions</div>
          <div class="kv-v mono">T = ${r.temperature_k ?? "—"} K | B = ${r.magnetic_field_t ?? "0 / unspec."} T ${r.tilt_angle_deg !== null ? `| θ = ${r.tilt_angle_deg}°` : ""}</div>
        </div>
        <div class="kv-item" style="grid-column: span 2">
          <div class="kv-k">Orientation & Mechanism</div>
          <div class="kv-v">${esc(r.axis_or_orientation || "Principal / standard orientation")} · <span class="badge">${esc(r.effect_mechanism)}</span></div>
        </div>
      </div>

      <div>
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--accent-emerald);margin-bottom:6px">
          📜 100% Verbatim PDF Grounding Evidence (Page ${r.page || "?"})
        </div>
        <div class="quote-box">
          ${r.quote_preceding_10w ? `<span style="color:var(--text-muted)">…${esc(r.quote_preceding_10w)} </span>` : ""}
          <span class="quote-highlight">${esc(r.verbatim_quote)}</span>
          ${r.quote_following_10w ? `<span style="color:var(--text-muted)"> ${esc(r.quote_following_10w)}…</span>` : ""}
        </div>
        ${r.notes ? `<div style="margin-top:8px;font-size:12.5px;color:var(--text-secondary);background:var(--bg-elevated);padding:10px 12px;border-radius:6px"><strong>Curator / Extraction Note:</strong> ${esc(r.notes)}</div>` : ""}
      </div>

      <div class="kv-grid">
        <div class="kv-item" style="grid-column: span 2">
          <div class="kv-k">Bibliographic Provenance (dcterms:source / DOI)</div>
          <div class="kv-v" style="font-weight:500;font-size:12.5px">
            ${esc(r.paper_title || r.dcterms_source || "—")}
            ${r.dcterms_source ? `<div style="color:var(--text-secondary);margin-top:3px">${esc(r.dcterms_source)}</div>` : ""}
            ${r.is_compilation && r.original_citation ? `<div style="color:var(--accent-amber);margin-top:4px;font-size:12px">↳ Primary Citation: ${esc(r.original_citation)}</div>` : ""}
          </div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Persistent Claim PID (F1)</div>
          <div class="kv-v mono" style="font-size:11.5px">${esc(r.pid)}</div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Source PDF SHA-256 Checksum</div>
          <div class="kv-v mono" style="font-size:11px">${esc(r.sha256 ? r.sha256.slice(0, 24) + "…" : "—")}</div>
        </div>
        <div class="kv-item">
          <div class="kv-k">W3C PROV-O / DwC Status</div>
          <div class="kv-v" style="font-size:11.5px">${esc(r.dwc_basisOfRecord)} · ${esc(r.source_modality || "text")} (${esc(r.notation_style || "prose")})</div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Extraction Confidence</div>
          <div class="kv-v mono" style="font-size:11.5px">Clarity: ${unc.value_clarity ?? "—"} | PDF: ${unc.pdf_quality ?? "—"}</div>
        </div>
      </div>

      <div style="background:var(--bg-elevated);padding:12px 14px;border-radius:8px;border:1px solid var(--border-subtle)">
        <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--text-secondary);margin-bottom:8px">
          Deterministic Domain Validation Hooks Passed (5/5)
        </div>
        ${hooksHtml}
      </div>
    `;

    document.getElementById("btn-copy-pid").addEventListener("click", () => {
      navigator.clipboard.writeText(shareUrl);
      showToast(state.lang === "zh" ? "已复制持久引用链接！" : "Persistent record URL copied!");
    });

    document.getElementById("btn-copy-rec-json").addEventListener("click", () => {
      const ld = {
        "@context": { "@vocab": "https://schema.org/", "prov": "http://www.w3.org/ns/prov#", "qudt": "http://qudt.org/schema/qudt/" },
        "@type": "Observation",
        "@id": shareUrl,
        "identifier": r.pid,
        "about": { "@type": "ChemicalSubstance", "name": r.material_formula },
        "measuredProperty": r.property_name,
        "tensorComponent": r.tensor_component,
        "value": r.value,
        "unitText": r.unit,
        "unitCode": r.unit_ucum,
        "prov:wasDerivedFrom": r.doi ? `https://doi.org/${r.doi}` : r.sha256,
        "verbatimQuote": r.verbatim_quote,
        "page": r.page
      };
      navigator.clipboard.writeText(JSON.stringify(ld, null, 2));
      showToast(state.lang === "zh" ? "已复制 JSON-LD 元数据！" : "JSON-LD copied to clipboard!");
    });

    drawer.classList.add("open");
    backdrop.classList.add("open");
  }

  function closeDrawer() {
    document.getElementById("provenance-drawer").classList.remove("open");
    document.getElementById("drawer-backdrop").classList.remove("open");
  }

  // ========================================================================
  // TAB 2: Material Dossiers (169 Systems)
  // ========================================================================
  function renderMaterialsTab() {
    const grid = document.getElementById("materials-grid");
    if (!grid) return;
    const q = state.matSearch.trim().toLowerCase();
    const pill = state.matFilterPill;

    const list = DATA.materials.filter((m) => {
      if (pill === "goniopolar" && !m.is_goniopolar_candidate) return false;
      if (pill === "single_crystal" && !m.sample_forms.includes("single_crystal")) return false;
      if (pill === "magnetic" && !["ferromagnet", "antiferromagnet", "topological_magnet"].includes(m.primary_class)) return false;
      if (pill === "2d_layered" && !["layered_oxide", "semiconductor", "semimetal"].includes(m.primary_class) && !/graphene|PdS|PdSe|PdTe|MoS|WS|ZrS|HfS|CrPS/i.test(m.material_formula)) return false;
      if (q) {
        const hay = `${m.material_formula} ${m.primary_class} ${m.crystal_system} ${m.space_group || ""} ${m.elements.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById("mat-shown-count").textContent = `${list.length} / ${DATA.materials.length}`;

    grid.innerHTML = list.map((m) => {
      const sSpan = (m.seebeck_min_uVK !== null && m.seebeck_max_uVK !== null)
        ? `${formatNum(m.seebeck_min_uVK)} → ${formatNum(m.seebeck_max_uVK)} μV/K`
        : "—";
      return `<div class="mat-card" data-formula="${esc(m.material_formula)}">
        <div class="mat-card-top">
          <div>
            <div class="mat-title">${formatFormulaHTML(m.material_formula)}</div>
            <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px">
              ${esc(m.crystal_system)}${m.space_group ? ` · <code>${esc(m.space_group)}</code>` : ""} · ${esc(m.primary_class)}
            </div>
          </div>
          <span class="badge">${m.record_count} recs</span>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${m.is_goniopolar_candidate ? `<span class="badge badge-goniopolar">⚡ Goniopolar (p×n)</span>` : ""}
          ${m.research_tracks.slice(0, 2).map((t) => `<span class="badge">${esc(t)}</span>`).join("")}
        </div>
        <div class="mat-metrics">
          <div>
            <div style="color:var(--text-muted);font-size:10.5px">Axial Seebeck Range</div>
            <div class="mono" style="font-weight:600;margin-top:2px">${esc(sSpan)}</div>
          </div>
          <div>
            <div style="color:var(--text-muted);font-size:10.5px">Peak ZT / |S_ANE|</div>
            <div class="mono" style="font-weight:600;margin-top:2px">
              ${m.max_zt !== null ? `ZT=${formatNum(m.max_zt)}` : (m.max_abs_ane_uVK !== null ? `|S_A|=${formatNum(m.max_abs_ane_uVK)} μV/K` : `${m.properties.length} props`)}
            </div>
          </div>
        </div>
      </div>`;
    }).join("");

    grid.querySelectorAll(".mat-card").forEach((card) => {
      card.addEventListener("click", () => {
        const fm = card.getAttribute("data-formula");
        openMaterialDossier(fm);
      });
    });
  }

  function openMaterialDossier(formula) {
    const m = DATA.materials.find((x) => x.material_formula === formula);
    if (!m) return;
    const mrecs = DATA.records.filter((r) => r.material_formula === formula);

    const drawer = document.getElementById("provenance-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    const body = document.getElementById("drawer-body");
    const title = document.getElementById("drawer-title");

    window.history.replaceState(null, "", `#material=${encodeURIComponent(formula)}`);
    title.innerHTML = `🧊 Material Dossier: <span class="mono" style="color:var(--accent-primary)">${formatFormulaHTML(formula)}</span>`;

    const preset = DATA.transversePresets.find((p) => p.material_formula === formula);

    body.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm btn-primary" id="btn-filter-this-mat">🔍 ${state.lang === "zh" ? "在探索台中筛选该材料" : "Filter in Explorer"} (${mrecs.length})</button>
        ${preset ? `<button class="btn btn-sm" id="btn-send-to-lab">📐 ${state.lang === "zh" ? "载入倾角横热电计算器" : "Simulate in Rotated-Crystal Lab"}</button>` : ""}
        <a class="btn btn-sm" href="https://next-gen.materialsproject.org/materials?formula=${encodeURIComponent(formula)}" target="_blank" rel="noopener">Materials Project ↗</a>
      </div>

      <div class="kv-grid">
        <div class="kv-item">
          <div class="kv-k">Crystal System & Space Group</div>
          <div class="kv-v">${esc(m.crystal_system)} ${m.space_group ? `(${esc(m.space_group)})` : ""}</div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Material Class & Elements</div>
          <div class="kv-v">${esc(m.primary_class)} · <code>${esc(m.elements.join("-"))}</code></div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Seebeck Anisotropy ΔS</div>
          <div class="kv-v mono">${m.delta_seebeck_uVK !== null ? `${formatNum(m.delta_seebeck_uVK)} μV/K` : "Single/other axis"} ${m.is_goniopolar_candidate ? `<span class="badge badge-goniopolar">p×n</span>` : ""}</div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Sample Forms</div>
          <div class="kv-v">${esc(m.sample_forms.join(", "))}</div>
        </div>
      </div>

      <div>
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--text-secondary);margin-bottom:8px">
          All Verified Tensor Measurements (${mrecs.length}) — Click any row for PDF quote
        </div>
        <div class="table-scroll" style="border:1px solid var(--border-subtle);border-radius:6px">
          <table class="data-table" style="font-size:12px">
            <thead>
              <tr><th>Property</th><th>Tensor</th><th>Value</th><th>T (K)</th><th>Ref</th></tr>
            </thead>
            <tbody>
              ${mrecs.map((r) => `<tr data-sub-rec="${r.id}">
                <td>${esc(formatPropName(r.property_name))}</td>
                <td class="mono" style="color:var(--accent-amber)">${esc(r.tensor_component)}</td>
                <td class="mono"><strong>${formatNum(r.value)}</strong> ${esc(formatUnitDisplay(r.unit))}</td>
                <td class="mono">${r.temperature_k ?? "—"}</td>
                <td>${esc(r.first_author || "")} (${r.year || ""})</td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("btn-filter-this-mat").addEventListener("click", () => {
      closeDrawer();
      state.q = formula;
      document.getElementById("f-search").value = formula;
      switchTab("explorer");
      applyFilters();
    });

    if (preset) {
      document.getElementById("btn-send-to-lab").addEventListener("click", () => {
        closeDrawer();
        switchTab("lab");
        const sel = document.getElementById("lab-preset");
        sel.value = formula;
        loadLabPreset(formula);
      });
    }

    body.querySelectorAll("tr[data-sub-rec]").forEach((tr) => {
      tr.addEventListener("click", () => {
        const rec = DATA.records.find((x) => x.id === parseInt(tr.getAttribute("data-sub-rec"), 10));
        if (rec) openProvenanceDrawer(rec);
      });
    });

    drawer.classList.add("open");
    backdrop.classList.add("open");
  }

  // ========================================================================
  // TAB 3: Interactive SVG Visual Analytics & Ashby Scatter Plot
  // ========================================================================
  const TRACK_COLORS = {
    "Longitudinal Anisotropy": "#38bdf8",
    "Nonmagnetic Transverse (ADCP/ATML)": "#c084fc",
    "Magnetic Transverse (ANE/ONE)": "#fb7185",
    "Magneto-Seebeck & TMS": "#fbbf24",
    "Other / Coupled Transport": "#34d399"
  };

  function renderAnalytics() {
    renderScatterPlot();
    renderDistributionBars();
  }

  function renderScatterPlot() {
    const wrap = document.getElementById("scatter-svg-wrap");
    if (!wrap) return;
    const xKey = document.getElementById("plot-x").value;
    const yProp = document.getElementById("plot-y-prop").value;
    const useAbsY = document.getElementById("plot-abs-y").checked;
    const useLogY = document.getElementById("plot-log-y").checked;

    // Pick canonical dominant unit for chosen Y property so all plotted points are strictly commensurate!
    const unitCounts = {};
    DATA.records.forEach((r) => {
      if (r.property_name === yProp && r.value !== null) {
        unitCounts[r.unit] = (unitCounts[r.unit] || 0) + 1;
      }
    });
    const domUnit = Object.keys(unitCounts).sort((a, b) => unitCounts[b] - unitCounts[a])[0] || "";

    const pts = [];
    DATA.records.forEach((r) => {
      if (r.property_name !== yProp || r.unit !== domUnit || r.value === null) return;
      let xv = r[xKey];
      if (xv === null || xv === undefined) return;
      let yv = useAbsY ? Math.abs(r.value) : r.value;
      if (useLogY) {
        if (yv <= 0) return;
        yv = Math.log10(yv);
      }
      pts.push({ r, x: xv, y: yv, rawY: r.value });
    });

    const W = 820, H = 410, padL = 68, padR = 26, padT = 26, padB = 50;
    if (pts.length < 2) {
      wrap.innerHTML = `<div style="padding:60px;text-align:center;color:var(--text-muted)">Not enough commensurate data points for (${esc(yProp)}, X=${esc(xKey)}). Try Temperature (K) or Year.</div>`;
      return;
    }

    let xMin = Math.min(...pts.map((p) => p.x));
    let xMax = Math.max(...pts.map((p) => p.x));
    let yMin = Math.min(...pts.map((p) => p.y));
    let yMax = Math.max(...pts.map((p) => p.y));
    if (xMin === xMax) { xMin -= 1; xMax += 1; }
    if (yMin === yMax) { yMin -= 1; yMax += 1; }
    const xSpan = xMax - xMin, ySpan = yMax - yMin;
    xMin -= xSpan * 0.05; xMax += xSpan * 0.05;
    yMin -= ySpan * 0.08; yMax += ySpan * 0.08;

    const sx = (v) => padL + ((v - xMin) / (xMax - xMin)) * (W - padL - padR);
    const sy = (v) => H - padB - ((v - yMin) / (yMax - yMin)) * (H - padT - padB);

    let gridSvg = "";
    for (let i = 0; i <= 5; i++) {
      const gx = padL + (i / 5) * (W - padL - padR);
      const xv = xMin + (i / 5) * (xMax - xMin);
      gridSvg += `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${H - padB}" stroke="rgba(148,163,184,0.14)" />`;
      gridSvg += `<text x="${gx}" y="${H - padB + 18}" fill="var(--text-secondary)" font-size="11" text-anchor="middle" font-family="monospace">${formatNum(xv)}</text>`;

      const gy = H - padB - (i / 5) * (H - padT - padB);
      const yv = yMin + (i / 5) * (yMax - yMin);
      const yLabel = useLogY ? `10^${yv.toFixed(1)}` : formatNum(yv);
      gridSvg += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="rgba(148,163,184,0.14)" />`;
      gridSvg += `<text x="${padL - 8}" y="${gy + 4}" fill="var(--text-secondary)" font-size="11" text-anchor="end" font-family="monospace">${yLabel}</text>`;
    }

    if (!useLogY && yMin < 0 && yMax > 0) {
      const y0 = sy(0);
      gridSvg += `<line x1="${padL}" y1="${y0}" x2="${W - padR}" y2="${y0}" stroke="var(--accent-amber)" stroke-dasharray="4,4" opacity="0.65" />`;
    }

    const circles = pts.map((p, idx) => {
      const cx = sx(p.x).toFixed(1);
      const cy = sy(p.y).toFixed(1);
      const col = TRACK_COLORS[p.r.research_track] || "#38bdf8";
      return `<circle class="plot-pt" data-pt-idx="${idx}" cx="${cx}" cy="${cy}" r="5.5" fill="${col}" fill-opacity="0.82" stroke="#fff" stroke-opacity="0.5" stroke-width="1" style="cursor:pointer" />`;
    }).join("");

    const yAxisLabel = `${useAbsY ? "|" : ""}${formatPropName(yProp)}${useAbsY ? "|" : ""} [${formatUnitDisplay(domUnit)}]${useLogY ? " (log10)" : ""}`;
    wrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 8px;font-size:12px;color:var(--text-secondary);flex-wrap:wrap;gap:8px">
        <span>Plotted <strong>${pts.length}</strong> unit-commensurate points in <code>${esc(formatUnitDisplay(domUnit))}</code> (click any point to inspect PDF quote)</span>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          ${Object.entries(TRACK_COLORS).map(([k, c]) => `<span style="display:inline-flex;align-items:center;gap:4px;font-size:11px"><span class="dot" style="background:${c}"></span>${esc(k.split(" ")[0])}</span>`).join("")}
        </div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
        ${gridSvg}
        <text x="${(padL + W - padR) / 2}" y="${H - 8}" fill="var(--text-primary)" font-size="12" font-weight="600" text-anchor="middle">${esc(xKey)}</text>
        <text x="16" y="${(padT + H - padB) / 2}" fill="var(--text-primary)" font-size="12" font-weight="600" text-anchor="middle" transform="rotate(-90 16 ${(padT + H - padB) / 2})">${esc(yAxisLabel)}</text>
        ${circles}
      </svg>
    `;

    const tooltip = document.getElementById("chart-tooltip");
    wrap.querySelectorAll(".plot-pt").forEach((el) => {
      const p = pts[parseInt(el.getAttribute("data-pt-idx"), 10)];
      el.addEventListener("mouseenter", (ev) => {
        el.setAttribute("r", "8");
        tooltip.innerHTML = `
          <div style="font-weight:700;color:var(--accent-primary)">${formatFormulaHTML(p.r.material_formula)} · <code>${esc(p.r.tensor_component)}</code></div>
          <div class="mono" style="margin-top:2px">${formatNum(p.rawY)} ${esc(formatUnitDisplay(p.r.unit))}</div>
          <div style="color:var(--text-secondary);font-size:11px;margin-top:2px">T=${p.r.temperature_k ?? "—"} K | B=${p.r.magnetic_field_t ?? 0} T | ${esc(p.r.first_author || "")} (${p.r.year || ""})</div>
        `;
        tooltip.style.display = "block";
        tooltip.style.left = `${ev.clientX + 14}px`;
        tooltip.style.top = `${ev.clientY + 14}px`;
      });
      el.addEventListener("mousemove", (ev) => {
        tooltip.style.left = `${ev.clientX + 14}px`;
        tooltip.style.top = `${ev.clientY + 14}px`;
      });
      el.addEventListener("mouseleave", () => {
        el.setAttribute("r", "5.5");
        tooltip.style.display = "none";
      });
      el.addEventListener("click", () => {
        tooltip.style.display = "none";
        openProvenanceDrawer(p.r);
      });
    });
  }

  function renderDistributionBars() {
    const container = document.getElementById("dist-charts");
    if (!container) return;

    const buildBars = (title, field) => {
      const counts = {};
      DATA.records.forEach((r) => {
        const k = r[field] || "unknown";
        counts[k] = (counts[k] || 0) + 1;
      });
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
      const maxC = top[0] ? top[0][1] : 1;
      return `<div class="panel-card">
        <h3 class="panel-title">${esc(title)}</h3>
        ${top.map(([k, c]) => `<div class="bar-row">
          <span class="bar-label" title="${esc(k)}">${esc(k)}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${((c / maxC) * 100).toFixed(1)}%"></div></div>
          <span class="mono" style="text-align:right;font-size:11.5px">${c}</span>
        </div>`).join("")}
      </div>`;
    };

    container.innerHTML =
      buildBars("Records by Research Track", "research_track") +
      buildBars("Records by Crystal System", "crystal_system") +
      buildBars("Records by Physical Mechanism", "effect_mechanism");
  }

  // ========================================================================
  // TAB 4: Rotated-Crystal Transverse Thermoelectric Lab
  // ========================================================================
  function initTransverseLab() {
    const sel = document.getElementById("lab-preset");
    if (!sel) return;
    sel.innerHTML = `<option value="">— Custom Parameters —</option>` +
      DATA.transversePresets.map((p) => `<option value="${esc(p.material_formula)}">${esc(p.material_formula)} (${p.is_goniopolar ? "Goniopolar p×n, " : ""}ΔS = ${formatNum(p.S_axis1_uVK - p.S_axis2_uVK)} μV/K)</option>`).join("");

    if (DATA.transversePresets.length > 0) {
      sel.value = DATA.transversePresets[0].material_formula;
      loadLabPreset(DATA.transversePresets[0].material_formula);
    } else {
      computeTransverseLab();
    }

    sel.addEventListener("change", () => {
      if (sel.value) loadLabPreset(sel.value);
    });

    ["lab-s1", "lab-s2", "lab-k1", "lab-k2", "lab-r1", "lab-r2", "lab-temp", "lab-theta"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", computeTransverseLab);
    });
  }

  function loadLabPreset(fm) {
    const p = DATA.transversePresets.find((x) => x.material_formula === fm);
    if (!p) return;
    document.getElementById("lab-s1").value = p.S_axis1_uVK;
    document.getElementById("lab-s2").value = p.S_axis2_uVK;
    document.getElementById("lab-k1").value = p.kappa_axis1_WmK;
    document.getElementById("lab-k2").value = p.kappa_axis2_WmK;
    document.getElementById("lab-r1").value = p.rho_axis1_uOhmcm;
    document.getElementById("lab-r2").value = p.rho_axis2_uOhmcm;
    document.getElementById("lab-temp").value = 300;
    const note = document.getElementById("lab-preset-note");
    if (note) {
      note.innerHTML = `Loaded <strong>${formatFormulaHTML(fm)}</strong> (${esc(p.crystal_system)}) — Principal Seebeck values grounded in corpus${!p.has_measured_kappa || !p.has_measured_rho ? " (κ/ρ use adjustable reference defaults where unmeasured in source paper)" : ""}.`;
    }
    computeTransverseLab();
  }

  function computeTransverseLab() {
    const S1 = parseFloat(document.getElementById("lab-s1").value) || 0; // uV/K
    const S2 = parseFloat(document.getElementById("lab-s2").value) || 0; // uV/K
    const k1 = Math.max(0.01, parseFloat(document.getElementById("lab-k1").value) || 1); // W/(m*K)
    const k2 = Math.max(0.01, parseFloat(document.getElementById("lab-k2").value) || 1);
    const r1 = Math.max(0.001, parseFloat(document.getElementById("lab-r1").value) || 10); // uOhm*cm = 1e-8 Ohm*m
    const r2 = Math.max(0.001, parseFloat(document.getElementById("lab-r2").value) || 10);
    const T = Math.max(1, parseFloat(document.getElementById("lab-temp").value) || 300);
    const thetaDeg = parseFloat(document.getElementById("lab-theta").value) || 45;
    document.getElementById("lab-theta-val").textContent = `${thetaDeg}°`;

    const curve = [];
    let bestTheta = 45, maxZTT = 0, maxSyx = 0;

    for (let deg = 0; deg <= 90; deg += 1) {
      const rad = (deg * Math.PI) / 180;
      const c = Math.cos(rad), s = Math.sin(rad);
      const Syx = (S1 - S2) * s * c; // uV/K
      const kxx = k1 * c * c + k2 * s * s; // W/(m*K)
      const ryy_si = (r1 * s * s + r2 * c * c) * 1e-8; // Ohm*m
      const zTT = ((Syx * 1e-6) ** 2 * T) / (kxx * ryy_si);
      curve.push({ deg, Syx, kxx, zTT });
      if (zTT > maxZTT) { maxZTT = zTT; bestTheta = deg; }
      if (Math.abs(Syx) > Math.abs(maxSyx)) maxSyx = Syx;
    }

    const cur = curve[Math.min(90, Math.max(0, Math.round(thetaDeg)))];
    document.getElementById("lab-out-syx").textContent = `${cur.Syx >= 0 ? "+" : ""}${cur.Syx.toFixed(2)} μV/K`;
    document.getElementById("lab-out-ztt").textContent = cur.zTT.toExponential(3);
    document.getElementById("lab-out-opt").textContent = `${bestTheta}° (z_yx T_max = ${maxZTT.toExponential(3)})`;

    // Render SVG dual curve + crystal cut schematic
    const W = 780, H = 340, padL = 62, padR = 62, padT = 24, padB = 44;
    const sPeak = Math.max(1, Math.max(...curve.map((p) => Math.abs(p.Syx))));
    const zPeak = Math.max(1e-9, maxZTT * 1.1);

    const sx = (d) => padL + (d / 90) * (W - padL - padR);
    const syS = (v) => H - padB - ((Math.abs(v)) / (sPeak * 1.1)) * (H - padT - padB);
    const syZ = (v) => H - padB - (v / zPeak) * (H - padT - padB);

    const pathS = curve.map((p, i) => `${i === 0 ? "M" : "L"}${sx(p.deg).toFixed(1)},${syS(p.Syx).toFixed(1)}`).join(" ");
    const pathZ = curve.map((p, i) => `${i === 0 ? "M" : "L"}${sx(p.deg).toFixed(1)},${syZ(p.zTT).toFixed(1)}`).join(" ");

    const curX = sx(thetaDeg);
    const optX = sx(bestTheta);

    document.getElementById("lab-svg-wrap").innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
        ${[0, 15, 30, 45, 60, 75, 90].map((d) => `
          <line x1="${sx(d)}" y1="${padT}" x2="${sx(d)}" y2="${H - padB}" stroke="rgba(148,163,184,0.14)" />
          <text x="${sx(d)}" y="${H - padB + 18}" fill="var(--text-secondary)" font-size="11" text-anchor="middle" font-family="monospace">${d}°</text>
        `).join("")}
        <line x1="${optX}" y1="${padT}" x2="${optX}" y2="${H - padB}" stroke="var(--accent-emerald)" stroke-dasharray="5,4" />
        <text x="${optX + 5}" y="${padT + 14}" fill="var(--accent-emerald)" font-size="11" font-family="monospace">θ_opt=${bestTheta}°</text>
        <line x1="${curX}" y1="${padT}" x2="${curX}" y2="${H - padB}" stroke="var(--accent-amber)" stroke-width="1.5" />

        <path d="${pathS}" fill="none" stroke="#38bdf8" stroke-width="2.6" />
        <path d="${pathZ}" fill="none" stroke="#c084fc" stroke-width="2.6" />

        <circle cx="${curX}" cy="${syS(cur.Syx)}" r="5" fill="#38bdf8" stroke="#fff" />
        <circle cx="${curX}" cy="${syZ(cur.zTT)}" r="5" fill="#c084fc" stroke="#fff" />

        <text x="${(padL + W - padR) / 2}" y="${H - 6}" fill="var(--text-primary)" font-size="12" font-weight="600" text-anchor="middle">Crystal Cut / Rotation Angle θ (deg)</text>
        <text x="16" y="${H / 2}" fill="#38bdf8" font-size="12" font-weight="600" text-anchor="middle" transform="rotate(-90 16 ${H / 2})">|S_yx(θ)| (μV/K)</text>
        <text x="${W - 12}" y="${H / 2}" fill="#c084fc" font-size="12" font-weight="600" text-anchor="middle" transform="rotate(90 ${W - 12} ${H / 2})">Transverse z_yx T(θ)</text>
      </svg>
    `;
  }

  // ========================================================================
  // TAB 5: Papers Corpus & FAIR Hub
  // ========================================================================
  function renderPapersAndFair() {
    const tbody = document.getElementById("papers-tbody");
    if (!tbody) return;
    const q = state.paperSearch.trim().toLowerCase();
    const list = DATA.papers.filter((p) => {
      if (!q) return true;
      const hay = `${p.title || ""} ${p.first_author || ""} ${p.year || ""} ${p.doi || ""} ${p.materials.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });

    tbody.innerHTML = list.map((p) => `<tr>
      <td class="mono">${p.year || "—"}</td>
      <td>
        <div style="font-weight:600">${esc(p.title)}</div>
        <div style="font-size:11.5px;color:var(--text-secondary)">${esc((p.authors || []).slice(0, 5).join(", "))}${(p.authors || []).length > 5 ? " et al." : ""}</div>
      </td>
      <td style="max-width:240px">
        <div style="display:flex;gap:4px;flex-wrap:wrap">
          ${p.materials.slice(0, 5).map((m) => `<span class="badge mono">${formatFormulaHTML(m)}</span>`).join("")}
          ${p.materials.length > 5 ? `<span class="badge">+${p.materials.length - 5}</span>` : ""}
        </div>
      </td>
      <td class="mono">${p.record_count}</td>
      <td style="white-space:nowrap">
        ${p.doi ? `<a class="btn btn-sm" href="https://doi.org/${encodeURIComponent(p.doi)}" target="_blank" rel="noopener">DOI ↗</a>` : ""}
        <button class="btn btn-sm btn-paper-filter" data-doi="${esc(p.doi || p.first_author || "")}">Filter</button>
      </td>
    </tr>`).join("");

    tbody.querySelectorAll(".btn-paper-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = btn.getAttribute("data-doi");
        state.q = d;
        document.getElementById("f-search").value = d;
        switchTab("explorer");
        applyFilters();
      });
    });
  }

  // ========================================================================
  // Export Filtered Subset (CSV, JSON, JSON-LD, BibTeX)
  // ========================================================================
  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportFiltered(fmt) {
    const recs = state.filteredRecords;
    if (fmt === "json") {
      downloadBlob(`te_station_filtered_${recs.length}.json`, JSON.stringify(recs, null, 2), "application/json;charset=utf-8");
      showToast(`Exported ${recs.length} records as JSON`);
    } else if (fmt === "csv") {
      const cols = ["id","claim_id","pid","material_formula","research_track","material_class","crystal_system","space_group","sample_form","property_name","effect_mechanism","tensor_component","axis_or_orientation","tilt_angle_deg","value","value_uncertainty","unit","unit_ucum","si_value","si_unit","temperature_k","magnetic_field_t","method_type","is_compilation","first_author","year","doi","page","verbatim_quote"];
      const escCsv = (v) => {
        if (v === null || v === undefined) return "";
        const s = String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const lines = [cols.join(",")].concat(recs.map((r) => cols.map((c) => escCsv(r[c])).join(",")));
      downloadBlob(`te_station_filtered_${recs.length}.csv`, "\uFEFF" + lines.join("\n"), "text/csv;charset=utf-8");
      showToast(`Exported ${recs.length} records as CSV`);
    } else if (fmt === "jsonld") {
      const doc = {
        "@context": { "@vocab": "https://schema.org/", "prov": "http://www.w3.org/ns/prov#" },
        "@type": "Dataset",
        "name": "TE Station Filtered Subset",
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "hasPart": recs.map((r) => ({
          "@type": "Observation",
          "identifier": r.pid,
          "about": r.material_formula,
          "measuredProperty": r.property_name,
          "tensorComponent": r.tensor_component,
          "value": r.value,
          "unitText": r.unit,
          "prov:wasDerivedFrom": r.doi ? `https://doi.org/${r.doi}` : r.sha256
        }))
      };
      downloadBlob(`te_station_filtered_${recs.length}.jsonld`, JSON.stringify(doc, null, 2), "application/ld+json;charset=utf-8");
      showToast(`Exported ${recs.length} records as JSON-LD`);
    } else if (fmt === "bib") {
      const dois = new Set(recs.map((r) => r.doi).filter(Boolean));
      const matched = DATA.papers.filter((p) => p.doi && dois.has(p.doi));
      const bib = matched.map((p, i) => {
        const key = (p.first_author || "Ref").replace(/\W+/g, "") + (p.year || "") + "_" + (i + 1);
        return `@article{${key},\n  author = {${(p.authors || [p.first_author]).join(" and ")}},\n  title = {${p.title || ""}},\n  year = {${p.year || ""}},\n  doi = {${p.doi || ""}}\n}`;
      }).join("\n\n");
      downloadBlob(`te_station_citations_${matched.length}.bib`, bib, "application/x-bibtex;charset=utf-8");
      showToast(`Exported ${matched.length} BibTeX citations`);
    }
  }

  // ========================================================================
  // Navigation, I18N, Theme & Deep-Link Routing
  // ========================================================================
  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll(".nav-tab").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-tab") === tabId);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `panel-${tabId}`);
    });
    if (tabId === "materials") renderMaterialsTab();
    if (tabId === "analytics") renderAnalytics();
    if (tabId === "lab") computeTransverseLab();
    if (tabId === "fair") renderPapersAndFair();
  }

  function applyLanguage() {
    const t = I18N[state.lang];
    document.getElementById("brand-subtitle").textContent = t.subtitle;
    document.getElementById("lbl-tab-explorer").textContent = t.tab_explorer;
    document.getElementById("lbl-tab-materials").textContent = t.tab_materials;
    document.getElementById("lbl-tab-analytics").textContent = t.tab_analytics;
    document.getElementById("lbl-tab-lab").textContent = t.tab_lab;
    document.getElementById("lbl-tab-fair").textContent = t.tab_fair;

    document.getElementById("kpi-lbl-records").textContent = t.kpi_records;
    document.getElementById("kpi-lbl-materials").textContent = t.kpi_materials;
    document.getElementById("kpi-lbl-papers").textContent = t.kpi_papers;
    document.getElementById("kpi-lbl-goniopolar").textContent = t.kpi_goniopolar;
    document.getElementById("kpi-lbl-methods").textContent = t.kpi_methods;

    document.getElementById("ptable-title").textContent = t.ptable_title;
    const cm = document.getElementById("f-colormode");
    if (cm) {
      cm.options[0].text = t.color_smart;
      cm.options[1].text = t.color_prop;
      cm.options[2].text = t.color_excel;
    }
    populateSelects();
    renderPeriodicTable();
    applyFilters();
  }

  function handleHashRouting() {
    const h = window.location.hash || "";
    if (h.startsWith("#record=")) {
      const cid = decodeURIComponent(h.slice("#record=".length));
      const rec = DATA.records.find((r) => r.claim_id === cid || String(r.id) === cid);
      if (rec) openProvenanceDrawer(rec);
    } else if (h.startsWith("#material=")) {
      const fm = decodeURIComponent(h.slice("#material=".length));
      openMaterialDossier(fm);
    } else if (h.startsWith("#tab=")) {
      const tb = decodeURIComponent(h.slice("#tab=".length));
      if (["explorer", "materials", "analytics", "lab", "fair"].includes(tb)) switchTab(tb);
    }
  }

  function init() {
    populateSelects();
    renderPeriodicTable();
    applyFilters();
    initTransverseLab();
    renderPapersAndFair();

    // Tab clicks
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
    });

    // Periodic table toggle & AND/OR
    document.getElementById("ptable-header").addEventListener("click", (ev) => {
      if (ev.target.closest("button")) return;
      state.ptableOpen = !state.ptableOpen;
      document.getElementById("ptable-body").classList.toggle("collapsed", !state.ptableOpen);
    });
    document.getElementById("btn-el-mode").addEventListener("click", () => {
      state.elMatchMode = state.elMatchMode === "AND" ? "OR" : "AND";
      document.getElementById("btn-el-mode").textContent = `Match: ${state.elMatchMode}`;
      state.page = 1;
      renderPeriodicTable();
      applyFilters();
    });
    document.getElementById("btn-clear-els").addEventListener("click", () => {
      state.selectedElements.clear();
      state.page = 1;
      renderPeriodicTable();
      applyFilters();
    });

    // Sidebar filter listeners
    const bindInput = (id, key, isCheckbox) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(isCheckbox ? "change" : "input", () => {
        state[key] = isCheckbox ? el.checked : el.value;
        state.page = 1;
        applyFilters();
      });
    };
    bindInput("f-search", "q");
    bindInput("f-track", "track");
    bindInput("f-prop", "prop");
    bindInput("f-class", "matClass");
    bindInput("f-crystal", "crystal");
    bindInput("f-form", "form");
    bindInput("f-method", "method");
    bindInput("f-primary", "primaryOnly", true);
    bindInput("f-tmin", "tMin");
    bindInput("f-tmax", "tMax");
    bindInput("f-bmin", "bMin");
    bindInput("f-bmax", "bMax");
    bindInput("f-colormode", "colorMode");

    document.getElementById("btn-reset-filters").addEventListener("click", () => {
      state.selectedElements.clear();
      state.q = ""; state.track = ""; state.prop = ""; state.matClass = "";
      state.crystal = ""; state.form = ""; state.method = "";
      state.primaryOnly = false; state.tMin = ""; state.tMax = ""; state.bMin = ""; state.bMax = "";
      state.page = 1;
      ["f-search","f-track","f-prop","f-class","f-crystal","f-form","f-method","f-tmin","f-tmax","f-bmin","f-bmax"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = "";
      });
      document.getElementById("f-primary").checked = false;
      renderPeriodicTable();
      applyFilters();
    });

    // Table column sorting
    document.querySelectorAll("th[data-sort]").forEach((th) => {
      th.addEventListener("click", () => {
        const k = th.getAttribute("data-sort");
        if (state.sortKey === k) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        else { state.sortKey = k; state.sortDir = k === "value" ? "desc" : "asc"; }
        applyFilters();
      });
    });

    // Pagination
    document.getElementById("btn-prev-page").addEventListener("click", () => {
      if (state.page > 1) { state.page--; renderExplorerTable(); }
    });
    document.getElementById("btn-next-page").addEventListener("click", () => {
      state.page++; renderExplorerTable();
    });

    // Export buttons
    document.querySelectorAll("[data-export]").forEach((btn) => {
      btn.addEventListener("click", () => exportFiltered(btn.getAttribute("data-export")));
    });

    // Materials filter pills & search
    document.querySelectorAll(".filter-pill[data-mat-pill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.matFilterPill = btn.getAttribute("data-mat-pill");
        document.querySelectorAll(".filter-pill[data-mat-pill]").forEach((b) => b.classList.toggle("active", b === btn));
        renderMaterialsTab();
      });
    });
    document.getElementById("mat-search-input").addEventListener("input", (ev) => {
      state.matSearch = ev.target.value;
      renderMaterialsTab();
    });

    // Analytics controls
    ["plot-x", "plot-y-prop", "plot-abs-y", "plot-log-y"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", renderScatterPlot);
    });

    // Papers search
    document.getElementById("paper-search-input").addEventListener("input", (ev) => {
      state.paperSearch = ev.target.value;
      renderPapersAndFair();
    });

    // Theme & Language & Cite
    document.getElementById("btn-theme").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", state.theme);
      document.getElementById("btn-theme").textContent = state.theme === "dark" ? "☀️ Light" : "🌙 Dark";
    });
    document.getElementById("btn-lang").addEventListener("click", () => {
      state.lang = state.lang === "zh" ? "en" : "zh";
      document.getElementById("btn-lang").textContent = state.lang === "zh" ? "EN" : "中文";
      applyLanguage();
    });
    document.getElementById("btn-cite-dataset").addEventListener("click", () => {
      const bib = `@misc{TEStation2026,\n  author       = {LeonZhang},\n  title        = {TE Station: Anisotropic Thermoelectric Transport Database},\n  year         = {2026},\n  publisher    = {GitHub},\n  journal      = {GitHub repository},\n  howpublished = {\\url{https://github.com/leonzhang436/leonzhang436.github.io}},\n  url          = {https://leonzhang436.github.io}\n}`;
      navigator.clipboard.writeText(bib);
      showToast(state.lang === "zh" ? "已复制数据库 BibTeX 引用至剪贴板！" : "Dataset BibTeX copied to clipboard!");
    });

    // Drawer close
    document.getElementById("btn-close-drawer").addEventListener("click", closeDrawer);
    document.getElementById("drawer-backdrop").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") closeDrawer();
    });

    handleHashRouting();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
