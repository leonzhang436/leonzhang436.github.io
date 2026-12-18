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
    seebeck_coefficient: { en: "Seebeck Coefficient (Sᵢᵢ)", zh: "纵向泽贝克系数 (Sᵢᵢ)" },
    transverse_seebeck_coefficient: { en: "Transverse Seebeck (Sₓᵧ)", zh: "横向泽贝克系数 (Sₓᵧ)" },
    anomalous_nernst_thermopower: { en: "Anomalous Nernst (Sₓᵧᴬ)", zh: "反常能斯特热电势 (Sₓᵧᴬ)" },
    nernst_thermopower: { en: "Ordinary Nernst (Sₓᵧ)", zh: "普通能斯特热电势 (Sₓᵧ)" },
    thermal_conductivity: { en: "Thermal Conductivity (κ)", zh: "热导率 (κ)" },
    electrical_resistivity: { en: "Electrical Resistivity (ρ)", zh: "电阻率 (ρ)" },
    electrical_conductivity: { en: "Electrical Conductivity (σ)", zh: "电导率 (σ)" },
    power_factor: { en: "Power Factor (PF)", zh: "功率因子 (PF)" },
    zt: { en: "Figure of Merit (ZT)", zh: "热电优值 (ZT)" },
    transverse_zt: { en: "Transverse ZT (zₜT)", zh: "横向热电优值 (zₜT)" },
    anisotropy_ratio: { en: "Anisotropy Ratio", zh: "各向异性比" },
    seebeck_anisotropy_difference: { en: "Seebeck Difference (ΔS)", zh: "泽贝克各向异性差 (ΔS)" },
    seebeck_over_t: { en: "Normalized Thermopower (S/T)", zh: "温度归一化热电势 (S/T)" },
    peltier_coefficient: { en: "Peltier Coefficient (Π)", zh: "帕尔贴系数 (Π)" },
    anomalous_nernst_conductivity: { en: "Anomalous Nernst Cond. (αₓᵧᴬ)", zh: "反常能斯特电导 (αₓᵧᴬ)" },
    anomalous_hall_conductivity: { en: "Anomalous Hall Cond. (σₓᵧᴬ)", zh: "反常霍尔电导 (σₓᵧᴬ)" },
    alpha_over_sigma_ratio: { en: "αᴬ / σᴬ Ratio", zh: "αᴬ / σᴬ 比值" },
    other: { en: "Other Coupled Transport", zh: "其他耦合输运量" }
  };

  const PROP_LABELS_HTML = {
    seebeck_coefficient: {
      en: `Seebeck Coefficient (<span class="math-expr"><i>S</i><sub><i>ii</i></sub></span>)`,
      zh: `纵向泽贝克系数 (<span class="math-expr"><i>S</i><sub><i>ii</i></sub></span>)`
    },
    transverse_seebeck_coefficient: {
      en: `Transverse Seebeck (<span class="math-expr"><i>S</i><sub><i>xy</i></sub></span>)`,
      zh: `横向泽贝克系数 (<span class="math-expr"><i>S</i><sub><i>xy</i></sub></span>)`
    },
    anomalous_nernst_thermopower: {
      en: `Anomalous Nernst (<span class="math-expr"><i>S</i><sub><i>xy</i></sub><sup>A</sup></span>)`,
      zh: `反常能斯特热电势 (<span class="math-expr"><i>S</i><sub><i>xy</i></sub><sup>A</sup></span>)`
    },
    nernst_thermopower: {
      en: `Ordinary Nernst (<span class="math-expr"><i>S</i><sub><i>xy</i></sub></span>)`,
      zh: `普通能斯特热电势 (<span class="math-expr"><i>S</i><sub><i>xy</i></sub></span>)`
    },
    thermal_conductivity: {
      en: `Thermal Conductivity (<span class="math-expr"><i>κ</i></span>)`,
      zh: `热导率 (<span class="math-expr"><i>κ</i></span>)`
    },
    electrical_resistivity: {
      en: `Electrical Resistivity (<span class="math-expr"><i>ρ</i></span>)`,
      zh: `电阻率 (<span class="math-expr"><i>ρ</i></span>)`
    },
    electrical_conductivity: {
      en: `Electrical Conductivity (<span class="math-expr"><i>σ</i></span>)`,
      zh: `电导率 (<span class="math-expr"><i>σ</i></span>)`
    },
    power_factor: {
      en: `Power Factor (<span class="math-expr">PF</span>)`,
      zh: `功率因子 (<span class="math-expr">PF</span>)`
    },
    zt: {
      en: `Figure of Merit (<span class="math-expr"><i>ZT</i></span>)`,
      zh: `热电优值 (<span class="math-expr"><i>ZT</i></span>)`
    },
    transverse_zt: {
      en: `Transverse ZT (<span class="math-expr"><i>z</i><sub>T</sub><i>T</i></span>)`,
      zh: `横向热电优值 (<span class="math-expr"><i>z</i><sub>T</sub><i>T</i></span>)`
    },
    anisotropy_ratio: { en: "Anisotropy Ratio", zh: "各向异性比" },
    seebeck_anisotropy_difference: {
      en: `Seebeck Difference (<span class="math-expr">Δ<i>S</i></span>)`,
      zh: `泽贝克各向异性差 (<span class="math-expr">Δ<i>S</i></span>)`
    },
    seebeck_over_t: {
      en: `Normalized Thermopower (<span class="math-expr"><i>S</i>/<i>T</i></span>)`,
      zh: `温度归一化热电势 (<span class="math-expr"><i>S</i>/<i>T</i></span>)`
    },
    peltier_coefficient: {
      en: `Peltier Coefficient (<span class="math-expr">Π</span>)`,
      zh: `帕尔贴系数 (<span class="math-expr">Π</span>)`
    },
    anomalous_nernst_conductivity: {
      en: `Anomalous Nernst Cond. (<span class="math-expr"><i>α</i><sub><i>xy</i></sub><sup>A</sup></span>)`,
      zh: `反常能斯特电导 (<span class="math-expr"><i>α</i><sub><i>xy</i></sub><sup>A</sup></span>)`
    },
    anomalous_hall_conductivity: {
      en: `Anomalous Hall Cond. (<span class="math-expr"><i>σ</i><sub><i>xy</i></sub><sup>A</sup></span>)`,
      zh: `反常霍尔电导 (<span class="math-expr"><i>σ</i><sub><i>xy</i></sub><sup>A</sup></span>)`
    },
    alpha_over_sigma_ratio: {
      en: `<span class="math-expr"><i>α</i><sup>A</sup>/<i>σ</i><sup>A</sup></span> Ratio`,
      zh: `<span class="math-expr"><i>α</i><sup>A</sup>/<i>σ</i><sup>A</sup></span> 比值`
    },
    other: { en: "Other Coupled Transport", zh: "其他耦合输运量" }
  };

  const I18N = {
    zh: {
      subtitle: "各向异性与横向热电材料开放数据库 · 原文溯源 · 需人工核查 · 遵循 FAIR 科学数据原则",
      tab_explorer: "数据探索台",
      tab_materials: "材料体系档案",
      tab_bi: "纯 Bi 张量档案库",
      dd_materials_all: "全部材料体系档案",
      dd_materials_all_sub: "按晶系、形态与磁场分类浏览所有材料卡片与 3×3 张量",
      dd_specialized: "专项材料张量档案库",
      dd_bi_sub: "SCS 3×3 / CCS diag · 4 篇文献 · Fig. 2(a)–(c) 交互对比",
      sub_pill_bi: "纯 Bi",
      rw_btn_on: "✏️ 读写模式: 开",
      rw_btn_off: "🔒 只读模式",
      rw_badge: "临时可读写模式",
      rw_add: "新增记录",
      rw_label_mode_off: "编辑界面标签",
      rw_label_mode_on: "退出标签编辑",
      rw_label_mgr: "标签管理",
      rw_save_disk: "写回本地磁盘",
      rw_export_json: "导出 records.json",
      rw_export_bundle: "导出 bundle.js",
      rw_import_json: "导入 JSON",
      rw_undo: "撤销",
      rw_reset: "重置修改",
      th_rw_actions: "编辑",
      tab_fair: "文献库与 FAIR 中心",
      kpi_records: "当前筛选记录 / 总计",
      kpi_materials: "涉及材料体系",
      kpi_papers: "溯源文献 (原文摘录)",
      kpi_goniopolar: "Goniopolar (p×n) 候选",
      kpi_methods: "实验测量 / 理论计算",
      ptable_title: (n) => `元素周期表组合筛选器（高亮为数据库已收录的 ${n} 种化学元素）`,
      ptable_toggle_open: "收起周期表",
      ptable_toggle_closed: "展开周期表",
      ptable_clear: "清空",
      sidebar_title: "多维检索与量纲过滤",
      btn_reset: "重置 Reset",
      f_search: "关键词检索 (化学式 / 张量 / 作者 / DOI / 引文)",
      f_search_ph: "如 YbMnBi2, S_xy, P4/nmm, Behnia...",
      f_track: "研究赛道 (Research Track)",
      f_prop: "物理输运量 (Property)",
      f_class: "材料类别 (Material Class)",
      f_crystal: "晶系 (Crystal System)",
      f_form: "样品形态 (Sample Form)",
      f_method: "研究方法 (Method Type)",
      f_temp: `温度范围 <span class="math-expr"><i>T</i></span> (K)`,
      f_bfield: `外加磁场幅值 <span class="math-expr">|<i>B</i>|</span> (T)`,
      f_primary: "仅显示一手原始记录 (排除综述转引)",
      lbl_colormode: "Value 着色模式:",
      lbl_export: "导出当前筛选:",
      color_smart: "物理智能着色（极性 p/n + 同物理量分位数）",
      color_prop: "同物理量-同单位内部分位数色阶",
      color_excel: "Excel 原始全表三色刻度（跨单位混合对比）",
      th_id: "ID",
      th_material: "材料",
      th_track: "赛道",
      th_prop: "物理量 / 机制",
      th_tensor: "张量 / 晶向",
      th_value: "数值",
      th_unit: "单位",
      th_cond: "条件",
      th_method: "方法",
      th_source: "文献 (点击行)",
      lbl_page_size: "每页",
      btn_prev: "← 上一页",
      btn_next: "下一页 →",
      mat_only_b: `🧲 含 <span class="math-expr"><i>B</i> ≠ 0</span>`,
      mat_only_ext: `📐 含倾角/应变 (<span class="math-expr"><i>θ</i> / <i>ε</i></span>)`,
      mat_only_gonio: `⚡ Goniopolar (<span class="math-expr"><i>p</i> × <i>n</i></span>)`,
      mat_sort_rich: "按参数完整度排序",
      mat_sort_records: "按记录数降序",
      mat_sort_alpha: "按化学式 A–Z",
      mat_search_ph: "搜索材料、空间群或方向 (如 Bi, SnSe)...",
      fair_f: `<span class="fair-letter">F</span>Findable · 可查找`,
      fair_a: `<span class="fair-letter">A</span>Accessible · 可获取`,
      fair_i: `<span class="fair-letter">I</span>Interoperable · 可互操作`,
      fair_r: `<span class="fair-letter">R</span>Reusable · 可复用`,
      fair_prog: "程序化 FAIR 数据访问 (Python / R / cURL)",
      papers_title: (n) => `溯源文献语料库 Source Corpus (${n} 篇同行评审定量文献)`,
      papers_search_ph: "搜索论文标题 / 作者 / DOI / 材料...",
      btn_download_bib: "⬇️ 下载全部 BibTeX",
      th_paper_year: "年份",
      th_paper_title: "论文标题与作者",
      th_paper_mats: "提取材料",
      th_paper_recs: "记录数",
      th_paper_actions: "操作",
      drawer_kicker: "FAIR 原文溯源与引文核验抽屉",
      drawer_close: "✕ 关闭",
      drawer_back: "← 返回材料档案",
      hero_kicker: "TE Station · 各向异性与横向热电输运数据库 · FAIR v1.0",
      hero_title_sub: "Anisotropic TE Catalog",
      hero_desc: `面向各向异性与横向热电材料的开放式科学数据库，系统汇集晶轴主分量与非对角塞贝克张量（<span class="math-expr"><i>S</i><sub><i>ij</i></sub></span>）、电导/电阻率、热导率及 Goniopolar（<span class="math-expr"><i>p</i> × <i>n</i></span>）双极输运实测与第一性原理计算数据，每条记录均锚定原文 PDF 页码与逐字引文。`,
      hero_disclaimer: "原文溯源 · 需人工核查：部分条目由 AI 辅助从同行评审文献提取，用于科研引用前请务必对照原文 PDF 与 DOI 核验。",
      hero_btn_explorer: "浏览数据探索台",
      hero_btn_materials: "材料体系与 3×3 张量",
      hero_btn_bi: "纯 Bi 专项档案库",
      hero_btn_github: "GitHub 项目与数据"
    },
    en: {
      subtitle: "Open Anisotropic & Transverse Thermoelectric Materials Database · PDF Grounded · Needs Manual Review",
      tab_explorer: "Data Explorer",
      tab_materials: "Material Dossiers",
      tab_bi: "Pure Bi Tensor Archive",
      dd_materials_all: "All Material Dossiers",
      dd_materials_all_sub: "Browse all material cards & 3×3 tensors by symmetry, form, and field",
      dd_specialized: "Specialized Tensor Archives",
      dd_bi_sub: "SCS 3×3 / CCS diag · 4 Papers · Interactive Fig. 2(a)–(c)",
      sub_pill_bi: "Pure Bi",
      rw_btn_on: "✏️ Read-Write: ON",
      rw_btn_off: "🔒 Read-Only",
      rw_badge: "Temporary Read-Write Mode",
      rw_add: "Add Record",
      rw_label_mode_off: "Edit UI Labels",
      rw_label_mode_on: "Exit Label Edit",
      rw_label_mgr: "Manage Labels",
      rw_save_disk: "Save to Disk",
      rw_export_json: "Export records.json",
      rw_export_bundle: "Export bundle.js",
      rw_import_json: "Import JSON",
      rw_undo: "Undo",
      rw_reset: "Reset Edits",
      th_rw_actions: "Edit",
      tab_fair: "Papers & FAIR Hub",
      kpi_records: "Filtered / Total Records",
      kpi_materials: "Material Systems",
      kpi_papers: "Source Papers (PDF Grounded)",
      kpi_goniopolar: "Goniopolar (p×n) Systems",
      kpi_methods: "Experimental / Theory",
      ptable_title: (n) => `Periodic Table Composition Filter (${n} Illuminated Elements in Corpus)`,
      ptable_toggle_open: "Collapse Table",
      ptable_toggle_closed: "Expand Table",
      ptable_clear: "Clear",
      sidebar_title: "Multi-Facet & Dimensional Filters",
      btn_reset: "Reset",
      f_search: "Keyword Search (Formula / Tensor / Author / DOI / Quote)",
      f_search_ph: "e.g. YbMnBi2, S_xy, P4/nmm, Behnia...",
      f_track: "Research Track",
      f_prop: "Transport Property",
      f_class: "Material Class",
      f_crystal: "Crystal System",
      f_form: "Sample Form",
      f_method: "Method Type",
      f_temp: `Temperature Range <span class="math-expr"><i>T</i></span> (K)`,
      f_bfield: `Magnetic Field <span class="math-expr">|<i>B</i>|</span> (T)`,
      f_primary: "Primary measurements only (exclude review compilations)",
      lbl_colormode: "Value Coloring:",
      lbl_export: "Export Filtered:",
      color_smart: "Smart Physics Mode (p/n Polarity + Within-Property Percentile)",
      color_prop: "Within-(Property + Unit) 3-Color Percentile",
      color_excel: "Excel Raw Sheet 3-Color Scale (Mixed-Unit Comparison)",
      th_id: "ID",
      th_material: "Material",
      th_track: "Track",
      th_prop: "Property / Mechanism",
      th_tensor: "Tensor / Axis",
      th_value: "Value",
      th_unit: "Unit",
      th_cond: "Conditions",
      th_method: "Method",
      th_source: "Source (Click Row)",
      lbl_page_size: "Rows",
      btn_prev: "← Prev",
      btn_next: "Next →",
      mat_only_b: `🧲 Has <span class="math-expr"><i>B</i> ≠ 0</span>`,
      mat_only_ext: `📐 Tilt / Strain (<span class="math-expr"><i>θ</i> / <i>ε</i></span>)`,
      mat_only_gonio: `⚡ Goniopolar (<span class="math-expr"><i>p</i> × <i>n</i></span>)`,
      mat_sort_rich: "Sort by Completeness",
      mat_sort_records: "Sort by Record Count",
      mat_sort_alpha: "Sort Formula A–Z",
      mat_search_ph: "Search formula, space group, or axis (e.g. Bi, SnSe)...",
      fair_f: `<span class="fair-letter">F</span>Findable`,
      fair_a: `<span class="fair-letter">A</span>Accessible`,
      fair_i: `<span class="fair-letter">I</span>Interoperable`,
      fair_r: `<span class="fair-letter">R</span>Reusable`,
      fair_prog: "Programmatic FAIR Data Access (Python / R / cURL)",
      papers_title: (n) => `Source Literature Corpus (${n} Peer-Reviewed Quantitative Papers)`,
      papers_search_ph: "Search paper title / author / DOI / material...",
      btn_download_bib: "⬇️ Download All BibTeX",
      th_paper_year: "Year",
      th_paper_title: "Paper Title & Authors",
      th_paper_mats: "Extracted Materials",
      th_paper_recs: "Records",
      th_paper_actions: "Actions",
      drawer_kicker: "FAIR Provenance & Grounding Inspector",
      drawer_close: "✕ Close",
      drawer_back: "← Back to Material Dossier",
      hero_kicker: "TE Station · Anisotropic & Transverse Thermoelectrics · FAIR v1.0",
      hero_title_sub: "Anisotropic TE Catalog",
      hero_desc: `An open, FAIR-compliant scientific catalog gathering principal-axis and off-diagonal Seebeck tensors (<span class="math-expr"><i>S</i><sub><i>ij</i></sub></span>), directional electrical/thermal transport, and goniopolar (<span class="math-expr"><i>p</i> × <i>n</i></span>) materials from peer-reviewed literature—every record grounded to its source PDF page and verbatim quote.`,
      hero_disclaimer: "PDF-Grounded · Manual Verification Required: AI-assisted records may contain extraction errors. Verify against the original papers and DOIs before relying on them.",
      hero_btn_explorer: "Browse Data Explorer",
      hero_btn_materials: "Material Dossiers & 3×3 Tensors",
      hero_btn_bi: "Pure Bi Tensor Archive",
      hero_btn_github: "Project & Code on GitHub"
    }
  };

  const initialTheme = (() => {
    try {
      const saved = localStorage.getItem("te-station-theme");
      if (saved === "dark" || saved === "light") return saved;
    } catch (e) {}
    return "light";
  })();

  const initialLang = (() => {
    try {
      const saved = localStorage.getItem("te-station-lang");
      if (saved === "en" || saved === "zh") return saved;
    } catch (e) {}
    return "zh";
  })();

  const initialReadWriteMode = (() => {
    try {
      const saved = localStorage.getItem("te-station-rw-mode");
      if (saved === "false") return false;
      if (saved === "true") return true;
    } catch (e) {}
    return true; // Temporarily enabled by default for manual fine-tuning
  })();

  const state = {
    lang: initialLang,
    theme: initialTheme,
    readWriteMode: initialReadWriteMode,
    labelEditMode: false,
    rwServerAvailable: false,
    rwModifiedIds: new Set(),
    rwAddedIds: new Set(),
    rwDeletedCount: 0,
    rwUndoStack: [],
    uiLabels: { zh: {}, en: {} },
    uiLabelsDirty: false,
    uiLabelUndoStack: [],
    activeTab: "explorer",
    ptableOpen: true,
    elMatchMode: "AND",
    selectedElements: new Set(),
    exactMaterial: null,
    exactPaper: null,
    lastDossierFormula: null,
    dossierFormFilter: "all",
    dossierTensorGroup: null,
    dossierTensorField: "all",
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
    matCategory: "single_crystal",
    matFlags: { hasB: false, hasExt: false, goniopolar: false },
    matSort: "rich",
    matSearch: "",
    paperSearch: "",
    biTemp: 300,
    biProp: "rho",
    biScsMode: "nominal",
    biCcsSource: "Gallo1963",
    biFigView: "interactive",
    biEnabledSources: new Set(["Qin2026", "Gallo1963", "Yim1972", "Lenoir1996"]),
    biTableFrame: "all",
    biTableSource: "all",
    biTableFig: "all",
    dossierBiFrame: "ccs"
  };

  // Safe Clipboard Helper (works on HTTPS and offline file://)
  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text));
    }
    return fallbackCopyText(text);
  }

  function fallbackCopyText(text) {
    return new Promise((resolve) => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        ta.remove();
      } catch (e) {}
      resolve();
    });
  }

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
    let s = esc(fm);
    // Protect non-stoichiometric acronyms (e.g. T2SL = Type-II Superlattice) with digit-free token
    s = s.replace(/\bT2SL\b/g, "__TTWOSL__");
    // Greek prefixes in material names
    s = s.replace(/\bgamma-/gi, "γ-").replace(/\bbeta-/gi, "β-").replace(/\balpha-/gi, "α-");
    // Stoichiometry like Mg3+δ, Al1-x, Six
    s = s.replace(/([A-Z][a-z]?)(\d+(?:\.\d+)?[+\-−][δx])/g, (_, el, sub) =>
      `${el}<sub>${sub.replace(/-/g, "−").replace(/x/g, "<i>x</i>")}</sub>`
    );
    s = s.replace(/([A-Za-z\)\]])(\d+(?:\.\d+)?)/g, "$1<sub>$2</sub>");
    s = s.replace(/\b(Si|Se|Te|Ge|Bi|Sb|Sn|Mn|Fe|Co|Ni|Ga|Al)x\b/g, "$1<sub><i>x</i></sub>");
    s = s.replace(/__TTWOSL__/g, "T2SL");
    return s;
  }

  function formatSpaceGroupHTML(sg) {
    if (!sg) return "";
    let s = esc(String(sg).trim());
    // Overline notation: R-3m -> R<span class="sg-overline">3</span>m, P-3m1 -> P<span class="sg-overline">3</span>m1
    s = s.replace(/-(\d)/g, '<span class="sg-overline">$1</span>');
    // Screw-axis / underscore subscripts: P4_2/nmc -> P4<sub>2</sub>/nmc
    s = s.replace(/_(\d+)/g, "<sub>$1</sub>");
    return `<span class="math-expr">${s}</span>`;
  }

  // Render inline LaTeX-style math expressions (e.g. R^{-1}T_{ccs}R, T_{SCS} = R^{-1}T_{CCS}R, T_{aa}) to crisp HTML
  function formatMathExprFragment(expr) {
    let s = String(expr || "");
    // Handle base^{sup}_{sub}, base_{sub}^{sup}, base^{sup}, base_{sub}
    const fmtBase = (b) => (/^[A-Za-zκσραβγθτωηνμΠΣ]$/.test(b) ? `<i>${b}</i>` : b);
    const fmtSub = (sub) => {
      const clean = sub.replace(/-/g, "−");
      return /^[a-z]{1,2}$/.test(clean) ? `<i>${clean}</i>` : clean;
    };
    const fmtSup = (sup) => sup.replace(/-/g, "−");

    s = s.replace(/([A-Za-zκσραβγθτωηνμΠΣ])\^\{([^}]+)\}_\{([^}]+)\}/g, (_, b, sp, sb) =>
      `${fmtBase(b)}<sub>${fmtSub(sb)}</sub><sup>${fmtSup(sp)}</sup>`
    );
    s = s.replace(/([A-Za-zκσραβγθτωηνμΠΣ])_\{([^}]+)\}\^\{([^}]+)\}/g, (_, b, sb, sp) =>
      `${fmtBase(b)}<sub>${fmtSub(sb)}</sub><sup>${fmtSup(sp)}</sup>`
    );
    s = s.replace(/([A-Za-zκσραβγθτωηνμΠΣ])\^\{([^}]+)\}/g, (_, b, sp) =>
      `${fmtBase(b)}<sup>${fmtSup(sp)}</sup>`
    );
    s = s.replace(/([A-Za-zκσραβγθτωηνμΠΣ])_\{([^}]+)\}/g, (_, b, sb) =>
      `${fmtBase(b)}<sub>${fmtSub(sb)}</sub>`
    );
    s = s.replace(/([A-Za-zκσραβγθτωηνμΠΣ])\^(-?\d+|T)\b/g, (_, b, sp) =>
      `${fmtBase(b)}<sup>${fmtSup(sp)}</sup>`
    );
    s = s.replace(/([A-Za-zκσραβγθτωηνμΠΣ])_([A-Za-z0-9]{1,4})\b/g, (_, b, sb) =>
      `${fmtBase(b)}<sub>${fmtSub(sb)}</sub>`
    );
    // Italicize trailing single-letter matrix/tensor symbol immediately following </sup> or </sub>, e.g. R^{-1}T_{ccs}R
    s = s.replace(/(<\/(?:sub|sup)>)([A-Z])\b/g, "$1<i>$2</i>");
    return `<span class="math-expr">${s}</span>`;
  }

  function renderInlineMathHTML(raw) {
    if (raw === null || raw === undefined) return "";
    const str = String(raw);
    const escaped = esc(str);
    // 1. Explicit $...$ segments
    if (/\$[^$]+\$/.test(escaped)) {
      return escaped.replace(/\$([^$]+)\$/g, (_, inner) => formatMathExprFragment(inner));
    }
    // 2. Unwrapped LaTeX-style super/subscript runs such as R^{-1}T_{ccs}R or T_{SCS} = R^{-1}T_{CCS}R
    const texRunRe = /(?:[A-Za-zκσραβγθτωηνμΠΣ](?:\^\{[^}]+\}|_\{[^}]+\}|\^-?\d+|\^T|_[A-Za-z0-9]{1,4})+)(?:[A-Za-zκσραβγθτωηνμΠΣ](?:\^\{[^}]+\}|_\{[^}]+\}|\^-?\d+|\^T|_[A-Za-z0-9]{1,4})*|[A-Z])*/g;
    if (texRunRe.test(escaped)) {
      return escaped.replace(texRunRe, (m) => formatMathExprFragment(m));
    }
    return escaped;
  }

  function getPaperLink(obj) {
    if (!obj) return null;
    const arxivRaw = obj.arxiv_id || (obj.doi && /^arXiv:/i.test(obj.doi) ? obj.doi : null);
    if (arxivRaw) {
      const cleanId = String(arxivRaw).replace(/^arXiv:/i, "").trim();
      return {
        url: `https://arxiv.org/abs/${encodeURIComponent(cleanId)}`,
        label: "arXiv ↗",
        isArxiv: true,
        id: cleanId
      };
    }
    if (obj.doi && !/^arXiv:/i.test(obj.doi)) {
      return {
        url: `https://doi.org/${encodeURIComponent(obj.doi)}`,
        label: "DOI ↗",
        isArxiv: false,
        id: obj.doi
      };
    }
    return null;
  }

  function renderReviewBadgeHTML(status) {
    const st = status || "needs_manual_review";
    if (st === "verified") {
      return `<span class="badge-verified" title="${state.lang === "zh" ? "已经人工核查确认" : "Manually verified"}">✓ ${state.lang === "zh" ? "已核查" : "Verified"}</span>`;
    }
    return `<span class="badge-review" title="${state.lang === "zh" ? "数据来源于原文提取，晶体归属与数值仍需人工核查" : "Extracted from source PDFs; crystal attribution & values require manual review"}">⚠️ ${state.lang === "zh" ? "需人工核查" : "Needs Manual Review"}</span>`;
  }

  function renderReviewBannerHTML(status) {
    const st = status || "needs_manual_review";
    if (st === "verified") return "";
    return `<div class="review-notice-banner">⚠️ ${state.lang === "zh"
      ? "<strong>需人工核查：</strong>数据来源于原文 PDF 提取，晶体归属与数值仍需人工复核确认。"
      : "<strong>Needs Manual Review:</strong> Extracted from source PDFs; crystal attribution &amp; values require manual verification."}</div>`;
  }

  function getSampleFormMeta(sf) {
    switch (sf) {
      case "single_crystal":
        return { cls: "badge-sf-single_crystal", en: "Single Crystal", zh: "单晶", group: "single_crystal" };
      case "polycrystal":
        return { cls: "badge-sf-polycrystal", en: "Polycrystal", zh: "多晶", group: "polycrystal" };
      case "textured_polycrystal":
        return { cls: "badge-sf-polycrystal", en: "Textured Poly", zh: "织构多晶", group: "polycrystal" };
      case "eutectic_composite":
        return { cls: "badge-sf-polycrystal", en: "Composite", zh: "共晶复合", group: "polycrystal" };
      case "thin_film":
        return { cls: "badge-sf-thin_film", en: "Thin Film", zh: "薄膜", group: "thin_film" };
      case "tilted_multilayer":
        return { cls: "badge-sf-thin_film", en: "Multilayer", zh: "多层膜", group: "thin_film" };
      case "theoretical_model":
        return { cls: "badge-sf-theoretical_model", en: "Theoretical", zh: "理论计算", group: "theoretical_model" };
      default:
        return { cls: "badge-sf-other", en: sf || "Other", zh: sf || "其他", group: "other" };
    }
  }

  // Scientific Mathematical Symbol Renderer (converts ASCII/LaTeX-style tensor strings to clean HTML)
  function formatSubText(rawSub) {
    let s = rawSub
      .replace(/_/g, ",")
      .replace(/\bparallel\b/g, "∥")
      .replace(/\bperp\b/g, "⊥")
      .replace(/\balpha\b/g, "α")
      .replace(/\bbeta\b/g, "β")
      .replace(/\bgamma\b/g, "γ")
      .replace(/\btheta\b/g, "θ")
      .replace(/\bkappa\b/g, "κ")
      .replace(/\bsigma\b/g, "σ")
      .replace(/\brho\b/g, "ρ")
      .replace(/\bomega\b/g, "ω")
      .replace(/\bDelta\b/g, "Δ")
      .replace(/\bdelta\b/g, "δ")
      .replace(/\btau\b/g, "τ")
      .replace(/\bmu\b/g, "μ")
      .replace(/in,plane/g, "in-plane")
      .replace(/cross,plane/g, "cross-plane")
      .replace(/out,of,plane/g, "out-of-plane")
      .replace(/amorphous,limit/g, "amorphous")
      .replace(/single,crystal/g, "sc")
      .replace(/avg,zigzag,armchair/g, "avg")
      .replace(/2w/g, "2ω");
    // Italicize pure spatial/tensor indices (x, y, z, xx, yy, zz, xy, yx, zy, yz, zx, xz, ii, ij, a, b, c, aa, bb, cc, ab, cb, l)
    if (/^(?:[xyzabc]{1,2}|ii|ij|ji|l|n|p|e|H)(?:,(?:[xyzabc]{1,2}|α|β))*$/.test(s)) {
      return `<i>${s}</i>`;
    }
    if (/^(?:L|ph|tot|e|mag),([xyzabc]{1,2})$/.test(s)) {
      return s.replace(/,([xyzabc]{1,2})$/, ",<i>$1</i>");
    }
    return s;
  }

  function formatMathToken(tok) {
    // Normalize common composite products like z_xy*T, z_T*T, Z_ANE*T, z_xyT, Z_perp*T
    const ztMatch = tok.match(/^([zZ])_([A-Za-z0-9,]+)\*?T$/);
    if (ztMatch) {
      return `<i>${ztMatch[1]}</i><sub>${formatSubText(ztMatch[2])}</sub><i>T</i>`;
    }
    if (tok === "grad_T^2") return `(∇<i>T</i>)<sup>2</sup>`;
    if (tok === "grad_T") return `∇<i>T</i>`;

    // Replace Greek letter names as leading base or standalone
    let t = tok
      .replace(/\bDelta_/g, "Δ")
      .replace(/\bDelta(?=T|\b)/g, "Δ")
      .replace(/\bkappa\b|(?<=^|[^A-Za-z])kappa(?=_|\^|$)/g, "κ")
      .replace(/\bsigma\b|(?<=^|[^A-Za-z])sigma(?=_|\^|$)/g, "σ")
      .replace(/\brho\b|(?<=^|[^A-Za-z])rho(?=_|\^|$)/g, "ρ")
      .replace(/\balpha\b|(?<=^|[^A-Za-z])alpha(?=_|\^|$)/g, "α")
      .replace(/\bbeta\b|(?<=^|[^A-Za-z])beta(?=_|\^|$)/g, "β")
      .replace(/\bgamma\b|(?<=^|[^A-Za-z])gamma(?=_|\^|$)/g, "γ")
      .replace(/\btheta\b|(?<=^|[^A-Za-z])theta(?=_|\^|$)/g, "θ")
      .replace(/\btau\b|(?<=^|[^A-Za-z])tau(?=_|\^|$)/g, "τ")
      .replace(/\bomega\b|(?<=^|[^A-Za-z])omega(?=_|\^|$)/g, "ω")
      .replace(/\beta\b|(?<=^|[^A-Za-z])eta(?=_|\^|$)/g, "η")
      .replace(/\bnu\b|(?<=^|[^A-Za-z])nu(?=_|\^|$)/g, "ν")
      .replace(/\bmu\b|(?<=^|[^A-Za-z])mu(?=_|\^|$)/g, "μ")
      .replace(/\bPi\b|(?<=^|[^A-Za-z])Pi(?=_|\^|$)/g, "Π")
      .replace(/\bSigma\b|(?<=^|[^A-Za-z])Sigma(?=_|\^|$)/g, "Σ");

    // Standalone trailing subscript after ')' or '|', e.g. (σ/τ)_xx or |S|_max
    let leadSub = t.match(/^_([A-Za-z0-9,_\-∥⊥αβγθκσρωΔδτμ]+)$/);
    if (leadSub) {
      return `<sub>${formatSubText(leadSub[1])}</sub>`;
    }

    // Pattern: base^sup_sub or base_sub^sup or base_sub or base^sup
    let m = t.match(/^([Δ]?[A-Za-zκσραβγθτωηνμΠΣ]+)\^([A-Za-z0-9+\-]+)_([A-Za-z0-9,_\-∥⊥αβγθκσρωΔδτμ]+)$/);
    if (m) {
      const base = /^[A-ZκσραβγθτωηνμΠΣ]$|^ZT$|^Δ[A-Za-zκσραβγθτωηνμΠΣ]$/.test(m[1]) ? `<i>${m[1]}</i>` : m[1];
      return `${base.replace("<i>Δ", "Δ<i>")}<sub>${formatSubText(m[3])}</sub><sup>${m[2]}</sup>`;
    }
    m = t.match(/^([Δ]?[A-Za-zκσραβγθτωηνμΠΣ]+)_([A-Za-z0-9,_\-∥⊥αβγθκσρωΔδτμ]+)\^([A-Za-z0-9+\-]+)$/);
    if (m) {
      const base = /^[A-ZκσραβγθτωηνμΠΣ]$|^ZT$|^Δ[A-Za-zκσραβγθτωηνμΠΣ]$/.test(m[1]) ? `<i>${m[1]}</i>` : m[1];
      return `${base.replace("<i>Δ", "Δ<i>")}<sub>${formatSubText(m[2])}</sub><sup>${m[3]}</sup>`;
    }
    m = t.match(/^([Δ]?[A-Za-zκσραβγθτωηνμΠΣ]+)_([A-Za-z0-9,_\-∥⊥αβγθκσρωΔδτμ]+)$/);
    if (m) {
      const b = m[1];
      let baseHtml = b;
      if (/^(?:[A-Za-zκσραβγθτωηνμ]|ZT)$/.test(b)) baseHtml = `<i>${b}</i>`;
      else if (/^Δ[A-Za-zκσραβγθτωηνμ]$/.test(b)) baseHtml = `Δ<i>${b.slice(1)}</i>`;
      return `${baseHtml}<sub>${formatSubText(m[2])}</sub>`;
    }
    m = t.match(/^([Δ]?[A-Za-zκσραβγθτωηνμΠΣ]+)\^([A-Za-z0-9+\-]+)$/);
    if (m) {
      const b = m[1];
      const baseHtml = /^(?:[A-Za-zκσραβγθτωηνμ]|ZT)$/.test(b) ? `<i>${b}</i>` : b;
      return `${baseHtml}<sup>${m[2]}</sup>`;
    }
    if (/^(?:[SRTBQPVUNGEIH]|ZT|κ|σ|ρ|α|β|γ|θ|τ|ω|η|ν|μ)$/.test(t)) {
      return `<i>${t}</i>`;
    }
    if (/^Δ[A-Za-zκσραβγθτωηνμ]$/.test(t)) {
      return `Δ<i>${t.slice(1)}</i>`;
    }
    return t;
  }

  function formatTensorHTML(raw) {
    if (!raw) return "—";
    let s = esc(raw).trim();
    // Normalize known composite strings before tokenizing
    s = s.replace(/\bz_xy\s+T\b/g, "z_xy*T")
         .replace(/\bz_T\s+T\b/g, "z_T*T")
         .replace(/\btan_theta_H\b/g, "tan θ_H")
         .replace(/\bgrad_T\^2\b/g, "grad_T^2")
         .replace(/\bgrad_T\b/g, "grad_T");

    // Tokenize preserving delimiters: spaces, /, (, ), =, +, -, *, |, <, >
    const parts = s.split(/(\s+|\/|\(|\)|=|\+|\||&lt;|&gt;|(?<=[A-Za-z0-9\)\]])-(?=[A-Za-z0-9\(\[]))/);
    const out = parts.map((p) => {
      if (!p) return "";
      if (p === "-") return " − ";
      if (p === "=") return " = ";
      if (p === "+") return " + ";
      if (p === "&lt;") return " < ";
      if (p === "&gt;") return " > ";
      if (/^[\s/()|]+$/.test(p)) return p;
      // Handle inner '*' unless it's z_...*T
      if (p.includes("*") && !/^[zZ]_[A-Za-z0-9,]+\*T$/.test(p)) {
        return p.split("*").map((sub) => formatMathToken(sub)).join("·");
      }
      return formatMathToken(p);
    }).join("");
    return `<span class="math-expr">${out}</span>`;
  }

  function formatAxisHTML(axis) {
    if (!axis) return "";
    let s = esc(axis);
    s = s.replace(/\bgrad_T_AEE\b/g, "∇<i>T</i><sub>AEE</sub>")
         .replace(/\bgrad_T\b/g, "∇<i>T</i>")
         .replace(/\bmu_0\*H\b/g, "<i>μ</i><sub>0</sub><i>H</i>")
         .replace(/\bmu_0\b/g, "<i>μ</i><sub>0</sub>")
         .replace(/\|\|/g, "∥")
         .replace(/\bperp\b/g, "⊥")
         .replace(/\bGamma\b/g, "Γ")
         .replace(/\bDelta\b/g, "Δ")
         .replace(/\btheta\b/g, "<i>θ</i>")
         .replace(/\bV_T\b/g, "<i>V</i><sub>T</sub>")
         .replace(/\bV_H\b/g, "<i>V</i><sub>H</sub>")
         .replace(/\bE_M\b/g, "<i>E</i><sub>M</sub>")
         .replace(/\bE_y\b/g, "<i>E</i><sub><i>y</i></sub>")
         .replace(/\bJ_c\b/g, "<i>J</i><sub>c</sub>")
         .replace(/\bn_H\b/g, "<i>n</i><sub>H</sub>")
         .replace(/\bB\s*=\s*0\b/g, "<i>B</i> = 0")
         .replace(/\bB\s*=\s*(-?\d+(?:\.\d+)?)\s*T\b/g, "<i>B</i> = $1 T");
    return s;
  }

  function formatPropName(p) {
    const item = PROP_LABELS[p];
    if (!item) return p || "—";
    return item[state.lang] || item.en;
  }

  function formatPropNameHTML(p) {
    const item = PROP_LABELS_HTML[p];
    if (!item) return esc(p || "—");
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

  // Mutable derived indices (recomputed via rebuildDerivedData on init & after Read-Write edits)
  const ORIGINAL_RECORDS_SNAPSHOT = JSON.stringify(DATA.records || []);
  const ORIGINAL_PAPERS_BY_KEY = new Map();
  (DATA.papers || []).forEach((p) => {
    const k = p.doi || (p.arxiv_id ? `arXiv:${p.arxiv_id}` : null) || p.sha256 || p.paper_key;
    if (k) ORIGINAL_PAPERS_BY_KEY.set(k, p);
  });

  const VALID_ELEMENTS_SET = new Set(PTABLE_ELEMENTS.map((x) => x[1]).concat(["Fr", "Ra", "Am"]));
  const SPACE_GROUP_TO_PG = {
    "C2": "2", "P2_1/m": "2/m", "C2/m": "2/m", "Cmcm": "mmm", "Pmmm": "mmm", "Pnma": "mmm",
    "Pbca": "mmm", "Immm": "mmm", "Pmn2_1": "mm2", "Cmc2_1": "mm2", "I4/mmm": "4/mmm",
    "P4/nmm": "4/mmm", "P4_2/nmc": "4/mmm", "P4/mmm": "4/mmm", "P-3m1": "-3m", "R-3m": "-3m",
    "P6/mmm": "6/mmm", "P6_3/mmc": "6/mmm", "Fm-3m": "m-3m", "Pm-3m": "m-3m", "Im-3m": "m-3m",
    "Fd-3m": "m-3m", "F-43m": "-43m"
  };
  const SIGNED_POLARITY_PROPS_SET = new Set([
    "seebeck_coefficient", "transverse_seebeck_coefficient", "anomalous_nernst_thermopower",
    "nernst_thermopower", "seebeck_over_t", "peltier_coefficient", "anomalous_nernst_conductivity",
    "anomalous_hall_conductivity"
  ]);

  let elementRecordCounts = {};
  let elementMaterialCounts = {};
  let RECORDS_BY_MATERIAL = {};
  let MATERIAL_PROFILES = {};

  function extractElementsClient(formula) {
    if (!formula) return [];
    const fm = String(formula).trim();
    if (/graphene|graphyne|graphdiyne|graphenylene|c-bpn|cbn/i.test(fm)) {
      const res = ["C"];
      if (/H2S/i.test(fm)) { res.push("H", "S"); }
      else if (/^hTPDH/i.test(fm)) { res.push("H"); }
      return res;
    }
    if (/germanene/i.test(fm)) return /hydrogen/i.test(fm) ? ["Ge", "H"] : ["Ge"];
    if (/Permalloy/i.test(fm)) return /Pt/i.test(fm) ? ["Ni", "Fe", "Pt"] : ["Ni", "Fe"];
    const matches = fm.match(/[A-Z][a-z]?/g) || [];
    const seen = new Set();
    const out = [];
    matches.forEach((m) => {
      if (VALID_ELEMENTS_SET.has(m) && !seen.has(m)) {
        seen.add(m);
        out.push(m);
      }
    });
    return out;
  }

  function enrichRecordDerivedFields(r) {
    r.material_formula = String(r.material_formula || "").trim();
    if (!Array.isArray(r.elements) || r.elements.length === 0) {
      r.elements = extractElementsClient(r.material_formula);
    } else {
      const computed = extractElementsClient(r.material_formula);
      if (computed.length > 0) r.elements = computed;
    }
    if (r.space_group) {
      r.space_group = String(r.space_group).trim();
      if (!r.point_group && SPACE_GROUP_TO_PG[r.space_group]) {
        r.point_group = SPACE_GROUP_TO_PG[r.space_group];
      }
    }
    r.is_signed_polarity = SIGNED_POLARITY_PROPS_SET.has(r.property_name || "");
    const uInfo = DATA.unitsOntology && r.unit ? DATA.unitsOntology[r.unit] : null;
    if (uInfo) {
      r.unit_ucum = uInfo.ucum || r.unit_ucum || null;
      r.si_unit = uInfo.si_unit || r.si_unit || null;
      if (typeof r.value === "number" && !Number.isNaN(r.value) && typeof uInfo.si_factor === "number") {
        r.si_value = r.value * uInfo.si_factor;
      }
    }
    const vStat = r.verification_status === "verified" ? "verified" : "needs_manual_review";
    r.verification_status = vStat;
    r.dwc_identificationVerificationStatus = vStat === "verified"
      ? "Verified (已人工核查)"
      : "Needs Manual Verification (需人工核查)";
  }

  function rebuildDerivedData() {
    // 1. Enrich each record & recompute percentiles
    const byPropUnit = new Map();
    const allVals = [];
    DATA.records.forEach((r) => {
      enrichRecordDerivedFields(r);
      if (typeof r.value === "number" && !Number.isNaN(r.value)) {
        const k = `${r.property_name || ""}||${r.unit || ""}`;
        if (!byPropUnit.has(k)) byPropUnit.set(k, []);
        byPropUnit.get(k).push(r.value);
        allVals.push(r.value);
      }
    });
    allVals.sort((a, b) => a - b);
    byPropUnit.forEach((arr) => arr.sort((a, b) => a - b));

    DATA.records.forEach((r) => {
      if (typeof r.value === "number" && !Number.isNaN(r.value)) {
        const svals = byPropUnit.get(`${r.property_name || ""}||${r.unit || ""}`) || [];
        if (svals.length <= 1) {
          r.prop_pct = 0.5;
        } else {
          let lo = 0, eq = 0;
          for (let i = 0; i < svals.length; i++) {
            if (svals[i] < r.value) lo++;
            else if (svals[i] === r.value) eq++;
          }
          r.prop_pct = Math.round(((lo + 0.5 * (eq - 1)) / (svals.length - 1)) * 10000) / 10000;
        }
        if (allVals.length <= 1) {
          r.global_pct = 0.5;
        } else {
          let glo = 0, geq = 0;
          for (let i = 0; i < allVals.length; i++) {
            if (allVals[i] < r.value) glo++;
            else if (allVals[i] === r.value) geq++;
          }
          r.global_pct = Math.round(((glo + 0.5 * (geq - 1)) / (allVals.length - 1)) * 10000) / 10000;
        }
      } else {
        r.prop_pct = null;
        r.global_pct = null;
      }
    });

    // 2. Rebuild RECORDS_BY_MATERIAL
    RECORDS_BY_MATERIAL = {};
    DATA.records.forEach((r) => {
      const fm = r.material_formula || "Unknown";
      if (!RECORDS_BY_MATERIAL[fm]) RECORDS_BY_MATERIAL[fm] = [];
      RECORDS_BY_MATERIAL[fm].push(r);
    });

    // 3. Rebuild DATA.materials index
    const existingMatMap = new Map();
    (DATA.materials || []).forEach((m) => existingMatMap.set(m.material_formula, m));

    const TRUE_CSYS = new Set(["triclinic", "monoclinic", "orthorhombic", "tetragonal", "rhombohedral", "trigonal", "hexagonal", "cubic"]);
    const mostCommon = (arr, fallback) => {
      if (!arr || arr.length === 0) return fallback;
      const cnt = {};
      arr.forEach((v) => { cnt[v] = (cnt[v] || 0) + 1; });
      return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    };

    DATA.materials = Object.keys(RECORDS_BY_MATERIAL).sort().map((fm) => {
      const mrecs = RECORDS_BY_MATERIAL[fm];
      const prev = existingMatMap.get(fm);
      const classes = mrecs.map((r) => r.material_class).filter((x) => x && x !== "other");
      const trueCsys = mrecs.map((r) => r.crystal_system).filter((x) => TRUE_CSYS.has(x));
      const otherCsys = mrecs.map((r) => r.crystal_system).filter((x) => x && x !== "unknown");
      const primaryCsys = mostCommon(trueCsys, mostCommon(otherCsys, "unknown"));
      const sgs = mrecs.map((r) => r.space_group).filter(Boolean);
      const distinctSgs = [...new Set(sgs)].sort();
      const primarySg = mostCommon(sgs, null);
      const pgs = mrecs.map((r) => r.point_group).filter(Boolean);
      const primaryPg = (primarySg && SPACE_GROUP_TO_PG[primarySg]) || mostCommon(pgs, null);
      const forms = [...new Set(mrecs.map((r) => r.sample_form).filter(Boolean))].sort();
      const tracks = [...new Set(mrecs.map((r) => r.research_track).filter(Boolean))].sort();
      const props = [...new Set(mrecs.map((r) => r.property_name).filter(Boolean))].sort();
      const dois = [...new Set(mrecs.map((r) => r.doi).filter(Boolean))].sort();
      const arxivIds = [...new Set(mrecs.map((r) => r.arxiv_id).filter(Boolean))].sort();
      const paperIds = new Set(mrecs.map((r) => r.doi || (r.arxiv_id ? `arXiv:${r.arxiv_id}` : null) || r.sha256).filter(Boolean));
      const els = (mrecs[0] && mrecs[0].elements && mrecs[0].elements.length > 0) ? mrecs[0].elements : extractElementsClient(fm);
      const sVals = mrecs.filter((r) => r.property_name === "seebeck_coefficient" && r.unit === "uV/K" && typeof r.value === "number").map((r) => r.value);
      const ztVals = mrecs.filter((r) => (r.property_name === "zt" || r.property_name === "transverse_zt") && typeof r.value === "number").map((r) => r.value);
      const allVerified = mrecs.length > 0 && mrecs.every((r) => r.verification_status === "verified");

      // Preserve precomputed goniopolar flag when unchanged or infer from B=0 Seebeck signs
      const b0S = mrecs.filter((r) => r.magnetic_field_t === 0 && r.property_name === "seebeck_coefficient" && r.unit === "uV/K" && typeof r.value === "number").map((r) => r.value);
      const isGonio = (prev && typeof prev.is_goniopolar_candidate === "boolean" && b0S.length === 0)
        ? prev.is_goniopolar_candidate
        : (b0S.length >= 2 && Math.min(...b0S) < 0 && Math.max(...b0S) > 0);

      return {
        material_formula: fm,
        elements: els,
        primary_class: mostCommon(classes, (mrecs[0] && mrecs[0].material_class) || "other"),
        crystal_system: primaryCsys,
        space_group: primarySg,
        space_groups: distinctSgs,
        point_group: primaryPg,
        sample_forms: forms,
        research_tracks: tracks,
        properties: props,
        record_count: mrecs.length,
        paper_count: paperIds.size || 1,
        dois,
        arxiv_ids: arxivIds,
        seebeck_min_uVK: sVals.length ? Math.min(...sVals) : null,
        seebeck_max_uVK: sVals.length ? Math.max(...sVals) : null,
        delta_seebeck_uVK: sVals.length >= 2 ? Math.round((Math.max(...sVals) - Math.min(...sVals)) * 1000) / 1000 : null,
        is_goniopolar_candidate: isGonio,
        max_zt: ztVals.length ? Math.max(...ztVals) : null,
        verification_status: allVerified ? "verified" : "needs_manual_review"
      };
    });

    // 4. Rebuild MATERIAL_PROFILES
    MATERIAL_PROFILES = {};
    DATA.materials.forEach((m) => {
      const mrecs = RECORDS_BY_MATERIAL[m.material_formula] || [];
      const buckets = { b_zero: [], b_nonzero: [], b_unspec: [], ext: [] };
      const coreGroups = new Set();
      const b0Seebeck = [];
      mrecs.forEach((r) => {
        const bk = getRecordConditionBucket(r);
        buckets[bk].push(r);
        const pg = getParamGroup(r);
        if (pg !== "other") coreGroups.add(pg);
        if (bk === "b_zero" && r.property_name === "seebeck_coefficient" && r.unit === "uV/K" && r.value !== null) {
          b0Seebeck.push(r.value);
        }
      });
      const isZeroFieldGoniopolar = typeof m.is_goniopolar_candidate === "boolean"
        ? m.is_goniopolar_candidate
        : (b0Seebeck.length >= 2 && Math.min(...b0Seebeck) < 0 && Math.max(...b0Seebeck) > 0);
      const regimeCount =
        (buckets.b_zero.length > 0 ? 1 : 0) +
        (buckets.b_nonzero.length > 0 ? 1 : 0) +
        (buckets.b_unspec.length > 0 ? 1 : 0) +
        (buckets.ext.length > 0 ? 1 : 0);
      const richnessScore = coreGroups.size * 26 + (regimeCount >= 2 ? 22 : 0) + (isZeroFieldGoniopolar ? 10 : 0) + Math.min(mrecs.length, 25);

      MATERIAL_PROFILES[m.material_formula] = {
        categories: getMaterialCategories(m),
        buckets,
        hasB: buckets.b_nonzero.length > 0,
        hasExt: buckets.ext.length > 0,
        isZeroFieldGoniopolar,
        coreGroupCount: coreGroups.size,
        richnessScore
      };
    });

    // 5. Rebuild element counts
    elementRecordCounts = {};
    elementMaterialCounts = {};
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

    // 6. Rebuild DATA.papers counts
    const pMap = new Map();
    DATA.records.forEach((r, idx) => {
      const k = r.doi || (r.arxiv_id ? `arXiv:${r.arxiv_id}` : null) || r.sha256 || `${r.first_author || "Manual"}_${r.year || ""}_${idx}`;
      if (!pMap.has(k)) {
        const orig = ORIGINAL_PAPERS_BY_KEY.get(k);
        pMap.set(k, {
          paper_key: k,
          doi: r.doi || null,
          arxiv_id: r.arxiv_id || null,
          title: (orig && orig.title) || r.paper_title || r.dcterms_source || "Source Article",
          authors: (orig && orig.authors) || (r.pav_authoredBy ? String(r.pav_authoredBy).split(",").map((s) => s.trim()).filter(Boolean) : (r.first_author ? [r.first_author] : [])),
          first_author: r.first_author || (orig && orig.first_author) || null,
          year: r.year || (orig && orig.year) || null,
          citation: r.dcterms_source || (orig && orig.citation) || null,
          sha256: r.sha256 || (orig && orig.sha256) || null,
          record_count: 0,
          materials: new Set(),
          tracks: new Set()
        });
      }
      const entry = pMap.get(k);
      entry.record_count += 1;
      if (r.material_formula) entry.materials.add(r.material_formula);
      if (r.research_track) entry.tracks.add(r.research_track);
    });
    DATA.papers = Array.from(pMap.values()).map((p) => ({
      ...p,
      materials: [...p.materials].sort(),
      tracks: [...p.tracks].sort()
    })).sort((a, b) => ((b.year || 0) - (a.year || 0)) || String(a.first_author || "").localeCompare(String(b.first_author || "")));

    // 7. Update DATA.meta
    DATA.meta.totalRecords = DATA.records.length;
    DATA.meta.uniqueMaterials = DATA.materials.length;
    DATA.meta.totalPapers = DATA.papers.length;
    DATA.meta.primaryRecords = DATA.records.filter((r) => !r.is_compilation).length;
    DATA.meta.experimentalRecords = DATA.records.filter((r) => r.method_type === "experimental").length;
    DATA.meta.goniopolarCount = Object.values(MATERIAL_PROFILES).filter((p) => p.isZeroFieldGoniopolar).length;
  }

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
        const tier = !avail ? 0 : (matCnt >= 8 ? 4 : (matCnt >= 4 ? 3 : (matCnt >= 2 ? 2 : 1)));
        const title = avail
          ? `${item.sym} (Z=${item.z}): ${matCnt} materials, ${recCnt} records`
          : `${item.sym} (Z=${item.z}): 0 records`;
        html += `<div class="el-cell ${avail ? "available" : ""} ${sel ? "selected" : ""}" data-el="${item.sym}" data-avail="${avail ? "1" : "0"}" data-tier="${tier}" title="${esc(title)}">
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

  function renderActiveFilterChips() {
    const bar = document.getElementById("active-filter-chips");
    if (!bar) return;
    const chips = [];
    if (state.exactMaterial) {
      chips.push(`<span class="active-filter-chip">
        <span>${state.lang === "zh" ? "精确材料" : "Exact Material"}: <strong>${formatFormulaHTML(state.exactMaterial)}</strong></span>
        <button class="active-filter-chip-close" type="button" data-clear-chip="material" title="Remove filter">✕</button>
      </span>`);
    }
    if (state.exactPaper) {
      chips.push(`<span class="active-filter-chip">
        <span>${state.lang === "zh" ? "精确文献" : "Exact Paper"}: <strong>${esc(state.exactPaper.label)}</strong></span>
        <button class="active-filter-chip-close" type="button" data-clear-chip="paper" title="Remove filter">✕</button>
      </span>`);
    }
    if (chips.length === 0) {
      bar.style.display = "none";
      bar.innerHTML = "";
    } else {
      bar.style.display = "flex";
      bar.innerHTML = chips.join("");
      bar.querySelectorAll("[data-clear-chip]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const which = btn.getAttribute("data-clear-chip");
          if (which === "material") state.exactMaterial = null;
          if (which === "paper") state.exactPaper = null;
          state.page = 1;
          applyFilters();
        });
      });
    }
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
      if (state.exactMaterial && r.material_formula !== state.exactMaterial) return false;
      if (state.exactPaper) {
        const ep = state.exactPaper;
        if (ep.doi) {
          if (r.doi !== ep.doi) return false;
        } else if (ep.arxiv_id) {
          const rArx = r.arxiv_id || (r.doi && /^arXiv:/i.test(r.doi) ? r.doi.replace(/^arXiv:/i, "") : null);
          if (rArx !== ep.arxiv_id) return false;
        } else if (ep.sha256) {
          if (r.sha256 !== ep.sha256) return false;
        } else if (ep.first_author) {
          if (r.first_author !== ep.first_author || (ep.year && r.year !== ep.year)) return false;
        }
      }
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
          r.space_group, r.point_group, r.first_author, r.doi, r.arxiv_id,
          r.effect_mechanism, r.verbatim_quote, r.notes, r.claim_id
        ].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Sort
    const key = state.sortKey;
    const dir = state.sortDir === "asc" ? 1 : -1;
    res.sort((a, b) => {
      if (key === "value") {
        if (
          a.property_name === b.property_name &&
          a.si_unit && a.si_unit === b.si_unit &&
          a.si_value !== null && a.si_value !== undefined &&
          b.si_value !== null && b.si_value !== undefined
        ) {
          return (a.si_value - b.si_value) * dir;
        }
      }
      const va = a[key];
      const vb = b[key];
      if (va === null || va === undefined || va === "") return 1;
      if (vb === null || vb === undefined || vb === "") return -1;
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb)) * dir;
    });

    state.filteredRecords = res;
    renderActiveFilterChips();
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
    const zeroFieldGonioCount = Object.values(MATERIAL_PROFILES).filter((p) => p.isZeroFieldGoniopolar).length;
    document.getElementById("kpi-val-goniopolar").textContent = zeroFieldGonioCount;
    document.getElementById("kpi-val-methods").innerHTML = `${expCnt} <span style="font-size:13px;color:var(--text-muted)">Exp</span> · ${dftCnt} <span style="font-size:13px;color:var(--text-muted)">DFT</span>`;

    document.getElementById("tab-cnt-explorer").textContent = recs.length;
    document.getElementById("tab-cnt-materials").textContent = DATA.materials.length;
    const matDdCnt = document.getElementById("tab-cnt-materials-dd");
    if (matDdCnt) matDdCnt.textContent = DATA.materials.length;
    const biCntEl = document.getElementById("tab-cnt-bi");
    if (biCntEl) {
      const biRecs = DATA.records.filter((r) => r.doi === "10.1088/0256-307X/43/2/020802");
      biCntEl.textContent = biRecs.length || ((DATA.pureBiArchive && DATA.pureBiArchive.counts)
        ? DATA.pureBiArchive.counts.total_records
        : (RECORDS_BY_MATERIAL["Bi"] || []).length);
    }
    document.getElementById("tab-cnt-papers").textContent = DATA.papers.length;
  }

  function renderColorLegend() {
    const bar = document.getElementById("color-legend-bar");
    if (!bar) return;
    if (state.colorMode === "smart") {
      bar.innerHTML = `<div class="legend-items">
        <strong>${state.lang === "zh" ? "Value 物理智能着色图例：" : "Smart Physics Value Coloring:"}</strong>
        <span class="legend-swatch"><span class="dot" style="background:var(--ptype-bar)"></span> ${state.lang === "zh" ? `<span class="math-expr"><i>p</i></span> 型正热电势 (<span class="math-expr">+<i>S</i></span> / +Nernst)` : `<span class="math-expr"><i>p</i></span>-type (<span class="math-expr">+<i>S</i></span> / +Nernst)`}</span>
        <span class="legend-swatch"><span class="dot" style="background:var(--ntype-bar)"></span> ${state.lang === "zh" ? `<span class="math-expr"><i>n</i></span> 型负热电势 (<span class="math-expr">−<i>S</i></span> / −Nernst)` : `<span class="math-expr"><i>n</i></span>-type (<span class="math-expr">−<i>S</i></span> / −Nernst)`}</span>
        <span class="legend-swatch"><span class="dot" style="background:var(--accent-emerald)"></span> ${state.lang === "zh" ? "标量输运量：仅在【同一物理量 + 同一单位】内部计算分位数进度条" : "Scalars: Percentile bar strictly within same (Property + Unit)"}</span>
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
        const barColor = isP ? "var(--ptype-bar)" : "var(--ntype-bar)";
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
      tbody.innerHTML = `<tr><td colspan="11" style="text-align:center;padding:36px;color:var(--text-muted)">
        ${state.lang === "zh" ? "没有匹配的记录，请尝试放宽筛选条件或重置筛选器。" : "No matching records found. Try relaxing or resetting filters."}
      </td></tr>`;
    } else {
      tbody.innerHTML = slice.map((r) => {
        const condParts = [];
        if (r.temperature_k !== null) condParts.push(`<span class="math-expr"><i>T</i></span>=${formatNum(r.temperature_k)} K`);
        if (r.magnetic_field_t !== null) condParts.push(`<span class="math-expr"><i>B</i></span>=${r.magnetic_field_t > 0 ? "+" : ""}${formatNum(r.magnetic_field_t)} T`);
        if (r.tilt_angle_deg !== null) condParts.push(`<span class="math-expr"><i>θ</i></span>=${formatNum(r.tilt_angle_deg)}°`);
        if (r.strain_percent !== null) condParts.push(`<span class="math-expr"><i>ε</i></span>=${formatNum(r.strain_percent)}%`);
        const isAdded = state.rwAddedIds.has(r.id);
        const isMod = state.rwModifiedIds.has(r.id);
        const isVer = r.verification_status === "verified";
        const modTag = isAdded
          ? `<span class="rw-mod-tag">${state.lang === "zh" ? "新增" : "NEW"}</span>`
          : (isMod ? `<span class="rw-mod-tag">${state.lang === "zh" ? "已改" : "EDITED"}</span>` : "");

        return `<tr data-rec-id="${r.id}" class="${isAdded || isMod ? "rw-modified" : ""}">
          <td class="mono" style="color:var(--text-muted);font-size:11.5px;white-space:nowrap">#${r.id}${modTag}</td>
          <td class="formula-cell">${formatFormulaHTML(r.material_formula)}
            ${r.space_group ? `<div style="font-size:10.5px;font-weight:400;color:var(--text-muted)">${esc(r.crystal_system)} · ${formatSpaceGroupHTML(r.space_group)}</div>` : `<div style="font-size:10.5px;font-weight:400;color:var(--text-muted)">${esc(r.crystal_system)}</div>`}
          </td>
          <td><span class="badge">${esc(r.research_track)}</span></td>
          <td>
            <div style="font-weight:600">${formatPropNameHTML(r.property_name)}</div>
            <div style="font-size:11px;color:var(--text-muted)">${esc(r.effect_mechanism)}</div>
          </td>
          <td>
            <span class="tensor-sym">${formatTensorHTML(r.tensor_component)}</span>
            ${r.axis_or_orientation ? `<div style="font-size:10.5px;color:var(--text-muted);max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(r.axis_or_orientation)}">${formatAxisHTML(r.axis_or_orientation)}</div>` : ""}
          </td>
          <td>${renderValueCell(r)}</td>
          <td class="mono" style="font-size:12px">${esc(formatUnitDisplay(r.unit))}</td>
          <td class="mono" style="font-size:11.5px">${condParts.length ? condParts.join(" · ") : "—"}</td>
          <td>
            <span class="badge">${esc(r.method_type)}</span>
            ${r.is_compilation ? `<span class="badge" title="Compiled from review/table citing primary ref">Comp.</span>` : ""}
          </td>
          <td style="font-size:12px;white-space:nowrap">
            <div>${esc(r.first_author || "—")} (${r.year || "—"})</div>
            <div style="display:flex;align-items:center;gap:4px;margin-top:2px">
              <span style="font-size:10.5px;color:var(--accent-emerald)">p.${r.page || "?"} Quote</span>
              ${renderReviewBadgeHTML(r.verification_status)}
            </div>
          </td>
          <td class="rw-col-only">
            <div class="rw-row-actions">
              <button class="rw-icon-btn" type="button" data-rw-edit="${r.id}" title="${state.lang === "zh" ? "编辑此记录" : "Edit record"}">✏️</button>
              <button class="rw-icon-btn ${isVer ? "is-verified" : ""}" type="button" data-rw-verify="${r.id}" title="${isVer ? (state.lang === "zh" ? "取消已核查" : "Mark unverified") : (state.lang === "zh" ? "标为已核查" : "Mark verified")}">${isVer ? "✓" : "○"}</button>
              <button class="rw-icon-btn is-delete" type="button" data-rw-delete="${r.id}" title="${state.lang === "zh" ? "删除记录" : "Delete record"}">🗑️</button>
            </div>
          </td>
        </tr>`;
      }).join("");

      tbody.querySelectorAll("tr[data-rec-id]").forEach((tr) => {
        tr.addEventListener("click", (ev) => {
          if (ev.target.closest(".rw-row-actions")) return;
          const id = parseInt(tr.getAttribute("data-rec-id"), 10);
          const rec = DATA.records.find((x) => x.id === id);
          if (rec) openProvenanceDrawer(rec);
        });
      });

      tbody.querySelectorAll("[data-rw-edit]").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const rec = DATA.records.find((x) => x.id === parseInt(btn.getAttribute("data-rw-edit"), 10));
          if (rec) openRecordEditor(rec, { returnTo: "close" });
        });
      });
      tbody.querySelectorAll("[data-rw-verify]").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          toggleRecordVerified(parseInt(btn.getAttribute("data-rw-verify"), 10));
        });
      });
      tbody.querySelectorAll("[data-rw-delete]").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          deleteRecordById(parseInt(btn.getAttribute("data-rw-delete"), 10));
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
    const jumpIn = document.getElementById("page-jump-input");
    if (jumpIn) {
      jumpIn.max = String(totalPages);
      jumpIn.placeholder = `1–${totalPages}`;
    }
  }

  // Provenance & Verbatim Grounding Drawer
  function openProvenanceDrawer(r, fromDossierFormula) {
    const drawer = document.getElementById("provenance-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    const body = document.getElementById("drawer-body");
    const title = document.getElementById("drawer-title");
    if (!drawer || !body) return;

    state.lastDossierFormula = fromDossierFormula || null;
    const backBtn = document.getElementById("btn-drawer-back");
    if (backBtn) {
      backBtn.style.display = state.lastDossierFormula ? "inline-flex" : "none";
      backBtn.textContent = I18N[state.lang].drawer_back;
    }

    window.history.replaceState(null, "", `#record=${encodeURIComponent(r.claim_id)}`);
    title.innerHTML = `<span style="color:var(--accent-primary)">${formatFormulaHTML(r.material_formula)}</span> · <span class="tensor-sym">${formatTensorHTML(r.tensor_component)}</span> ${renderReviewBadgeHTML(r.verification_status)}`;

    const mpUrl = `https://next-gen.materialsproject.org/materials?formula=${encodeURIComponent(r.material_formula)}`;
    const scholarUrl = `https://scholar.google.com/scholar?q=${encodeURIComponent((r.material_formula || "") + " " + (r.doi || r.arxiv_id || r.first_author || "thermoelectric"))}`;
    const paperLink = getPaperLink(r);
    const shareUrl = `${window.location.origin}${window.location.pathname}#record=${encodeURIComponent(r.claim_id)}`;

    const sfMeta = getSampleFormMeta(r.sample_form);
    const bFieldStr = (r.magnetic_field_t !== null && r.magnetic_field_t !== undefined)
      ? `${r.magnetic_field_t > 0 ? "+" : ""}${formatNum(r.magnetic_field_t)} T`
      : "—";

    const unc = r.uncertainty || {};
    const hooksHtml = DATA.hooks.map((h) => `<div style="display:flex;align-items:flex-start;gap:7px;font-size:12px;margin-bottom:5px">
      <span style="color:var(--accent-emerald);font-weight:700">✓</span>
      <div><strong>${esc(h.name)}</strong>: <span style="color:var(--text-secondary)">${esc(h.desc)}</span></div>
    </div>`).join("");

    const rwActionBarHtml = state.readWriteMode
      ? `<div style="display:flex;gap:7px;flex-wrap:wrap;padding:10px 12px;border-radius:8px;background:var(--accent-amber-dim);border:1px solid color-mix(in srgb, var(--accent-amber) 38%, transparent)">
          <button class="btn btn-sm btn-primary" id="btn-drawer-edit-rec" type="button">✏️ ${state.lang === "zh" ? "编辑此记录" : "Edit Record"}</button>
          <button class="btn btn-sm" id="btn-drawer-toggle-ver" type="button">${r.verification_status === "verified" ? (state.lang === "zh" ? "⚠️ 标为待核查" : "⚠️ Mark Needs Review") : (state.lang === "zh" ? "✓ 标为已核查" : "✓ Mark Verified")}</button>
          <button class="btn btn-sm" id="btn-drawer-dup-rec" type="button">📄 ${state.lang === "zh" ? "复制为新记录" : "Duplicate"}</button>
          <button class="btn btn-sm btn-rw-danger" id="btn-drawer-del-rec" type="button">🗑️ ${state.lang === "zh" ? "删除记录" : "Delete"}</button>
        </div>`
      : "";

    body.innerHTML = `
      ${rwActionBarHtml}
      ${renderReviewBannerHTML(r.verification_status)}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm btn-primary" id="btn-copy-pid">🔗 ${state.lang === "zh" ? "复制持久引用链接 (PID)" : "Copy Persistent Link"}</button>
        <button class="btn btn-sm" id="btn-copy-rec-json">{ } ${state.lang === "zh" ? "复制 JSON-LD 记录" : "Copy Record JSON-LD"}</button>
        ${paperLink ? `<a class="btn btn-sm" href="${paperLink.url}" target="_blank" rel="noopener">📄 ${paperLink.isArxiv ? "arXiv ↗" : (state.lang === "zh" ? "DOI 原文 ↗" : "DOI ↗")}</a>` : ""}
        <a class="btn btn-sm" href="${mpUrl}" target="_blank" rel="noopener">🧊 Materials Project ↗</a>
        <a class="btn btn-sm" href="${scholarUrl}" target="_blank" rel="noopener">🎓 Scholar ↗</a>
      </div>

      <div class="kv-grid">
        <div class="kv-item">
          <div class="kv-k">Property & Tensor</div>
          <div class="kv-v">${formatPropNameHTML(r.property_name)} · <span class="tensor-sym">${formatTensorHTML(r.tensor_component)}</span></div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Extracted Value (Canonical / SI)</div>
          <div class="kv-v mono">${formatNum(r.value)}${r.value_uncertainty !== null ? " ± " + formatNum(r.value_uncertainty) : ""} ${esc(formatUnitDisplay(r.unit))}
            ${r.si_value !== null && r.si_unit ? `<div style="font-size:11px;color:var(--text-muted)">SI: ${r.si_value.toExponential(3)} ${esc(r.si_unit)} (UCUM: ${esc(r.unit_ucum || "—")})</div>` : ""}
          </div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Crystallography & Sample</div>
          <div class="kv-v">${esc(r.crystal_system)} ${r.space_group ? `(${formatSpaceGroupHTML(r.space_group)})` : ""}${r.point_group ? ` · PG ${formatSpaceGroupHTML(r.point_group)}` : ""} <span class="badge-sf ${sfMeta.cls}">${esc(sfMeta[state.lang])}</span></div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Physical Conditions</div>
          <div class="kv-v mono"><span class="math-expr"><i>T</i></span> = ${r.temperature_k ?? "—"} K | <span class="math-expr"><i>B</i></span> = ${bFieldStr} ${r.tilt_angle_deg !== null ? `| <span class="math-expr"><i>θ</i></span> = ${r.tilt_angle_deg}°` : ""}${r.strain_percent !== null ? ` | <span class="math-expr"><i>ε</i></span> = ${r.strain_percent}%` : ""}</div>
        </div>
        <div class="kv-item" style="grid-column: span 2">
          <div class="kv-k">Orientation & Mechanism</div>
          <div class="kv-v">${r.axis_or_orientation ? formatAxisHTML(r.axis_or_orientation) : "Principal / standard orientation"} · <span class="badge">${esc(r.effect_mechanism)}</span></div>
        </div>
      </div>

      <div>
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--accent-emerald);margin-bottom:6px">
          📜 Verbatim PDF Grounding Evidence (Page ${r.page || "?"})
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
      copyText(shareUrl);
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
        "prov:wasDerivedFrom": paperLink ? paperLink.url : r.sha256,
        "verbatimQuote": r.verbatim_quote,
        "page": r.page
      };
      copyText(JSON.stringify(ld, null, 2));
      showToast(state.lang === "zh" ? "已复制 JSON-LD 元数据！" : "JSON-LD copied to clipboard!");
    });

    const editRecBtn = document.getElementById("btn-drawer-edit-rec");
    if (editRecBtn) {
      editRecBtn.addEventListener("click", () => {
        openRecordEditor(r, { returnTo: "provenance", fromDossierFormula: state.lastDossierFormula });
      });
    }
    const toggleVerBtn = document.getElementById("btn-drawer-toggle-ver");
    if (toggleVerBtn) {
      toggleVerBtn.addEventListener("click", () => {
        toggleRecordVerified(r.id);
        const updated = DATA.records.find((x) => x.id === r.id);
        if (updated) openProvenanceDrawer(updated, state.lastDossierFormula);
      });
    }
    const dupRecBtn = document.getElementById("btn-drawer-dup-rec");
    if (dupRecBtn) {
      dupRecBtn.addEventListener("click", () => duplicateRecord(r, state.lastDossierFormula));
    }
    const delRecBtn = document.getElementById("btn-drawer-del-rec");
    if (delRecBtn) {
      delRecBtn.addEventListener("click", () => {
        if (deleteRecordById(r.id)) closeDrawer();
      });
    }

    drawer.classList.add("open");
    backdrop.classList.add("open");
  }

  function closeDrawer() {
    document.getElementById("provenance-drawer").classList.remove("open");
    document.getElementById("drawer-backdrop").classList.remove("open");
    state.lastDossierFormula = null;
    const backBtn = document.getElementById("btn-drawer-back");
    if (backBtn) backBtn.style.display = "none";
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  // ========================================================================
  // TEMPORARY READ-WRITE ENGINE (LocalStorage Drafts + Disk Server Sync)
  // ========================================================================
  const RW_DRAFT_KEY = "te-station-rw-records-v1";
  const UI_LABELS_DRAFT_KEY = "te-station-ui-labels-v1";
  let rwBaseSnapshot = ORIGINAL_RECORDS_SNAPSHOT;
  let uiLabelsBaseSnapshot = JSON.stringify({
    zh: (DATA.uiLabels && DATA.uiLabels.zh) ? DATA.uiLabels.zh : {},
    en: (DATA.uiLabels && DATA.uiLabels.en) ? DATA.uiLabels.en : {}
  });

  function uiLabelTotalCount(obj) {
    const src = obj || state.uiLabels || { zh: {}, en: {} };
    return Object.keys(src.zh || {}).length + Object.keys(src.en || {}).length;
  }

  function rwHasRecordChanges() {
    return state.rwModifiedIds.size > 0 || state.rwAddedIds.size > 0 || state.rwDeletedCount > 0;
  }

  function rwHasChanges() {
    return rwHasRecordChanges() || !!state.uiLabelsDirty;
  }

  function rwPushUndo() {
    try {
      state.rwUndoStack.push({
        type: "records",
        recordsJson: JSON.stringify(DATA.records),
        modified: Array.from(state.rwModifiedIds),
        added: Array.from(state.rwAddedIds),
        deletedCount: state.rwDeletedCount
      });
      if (state.rwUndoStack.length > 30) state.rwUndoStack.shift();
    } catch (e) {}
  }

  function uiLabelsPushUndo() {
    try {
      state.rwUndoStack.push({
        type: "labels",
        labelsJson: JSON.stringify(state.uiLabels),
        dirty: state.uiLabelsDirty
      });
      if (state.rwUndoStack.length > 30) state.rwUndoStack.shift();
    } catch (e) {}
  }

  function uiLabelsPersistDraft() {
    DATA.uiLabels = state.uiLabels;
    try {
      const curStr = JSON.stringify(state.uiLabels);
      state.uiLabelsDirty = curStr !== uiLabelsBaseSnapshot;
      if (!state.uiLabelsDirty) {
        localStorage.removeItem(UI_LABELS_DRAFT_KEY);
      } else {
        localStorage.setItem(UI_LABELS_DRAFT_KEY, curStr);
      }
    } catch (e) {}
  }

  function uiLabelsLoadDraft() {
    const base = JSON.parse(uiLabelsBaseSnapshot);
    state.uiLabels = { zh: { ...(base.zh || {}) }, en: { ...(base.en || {}) } };
    DATA.uiLabels = state.uiLabels;
    try {
      const raw = localStorage.getItem(UI_LABELS_DRAFT_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return false;
      state.uiLabels = {
        zh: (parsed.zh && typeof parsed.zh === "object") ? parsed.zh : {},
        en: (parsed.en && typeof parsed.en === "object") ? parsed.en : {}
      };
      DATA.uiLabels = state.uiLabels;
      state.uiLabelsDirty = JSON.stringify(state.uiLabels) !== uiLabelsBaseSnapshot;
      return state.uiLabelsDirty;
    } catch (e) {
      return false;
    }
  }

  // ---- Universal UI Label Inline Editor & Auto-Reapply Engine ----
  let labelApplying = false;
  let labelHoverEl = null;
  let labelPopoverTarget = null;
  let labelPopoverKey = null;
  let labelBypassClickOnce = false;

  function hashLabelText(s) {
    let h = 2166136261;
    const str = String(s || "").replace(/\s+/g, " ").trim();
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function htmlToEditableText(el) {
    if (!el) return "";
    const clone = el.cloneNode(true);
    clone.querySelectorAll("sup").forEach((sup) => {
      const txt = sup.textContent.replace(/−/g, "-");
      sup.replaceWith(document.createTextNode(`^{${txt}}`));
    });
    clone.querySelectorAll("sub").forEach((sub) => {
      sub.replaceWith(document.createTextNode(`_{${sub.textContent}}`));
    });
    return clone.textContent.replace(/\s+/g, " ").trim();
  }

  function renderLabelOverrideHTML(raw) {
    if (raw === null || raw === undefined) return "";
    return renderInlineMathHTML(String(raw)).replace(/\n/g, "<br>");
  }

  function isExcludedFromLabelEdit(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.closest("#rw-workbench-bar, #label-edit-banner, #label-inline-popover, #scroll-fab-group, #toast, .rw-editor-form, .rw-batch-card, .rw-row-actions, .label-mgr-wrap")) {
      return true;
    }
    if (el.id && ["btn-rw-mode", "btn-lang", "btn-theme", "btn-materials-dropdown-toggle"].includes(el.id)) {
      return true;
    }
    const tag = el.tagName.toLowerCase();
    if (["input", "textarea", "select", "option", "svg", "path", "circle", "rect", "line", "polygon", "img", "script", "style", "pre", "code"].includes(tag)) {
      return true;
    }
    if (el.classList.contains("tab-count") || el.classList.contains("kpi-value") || el.classList.contains("tensor-cell-val") || el.classList.contains("el-cell") || el.closest(".el-cell")) {
      return true;
    }
    if (el.closest("tbody") && !el.closest(".bi-export-group") && !el.closest(".fair-pillar")) {
      return true;
    }
    return false;
  }

  const EDITABLE_LABEL_SELECTOR = [
    "[data-label-key]",
    "[id^='lbl-']",
    "[id^='kpi-lbl-']",
    "[id^='th-']",
    "#brand-subtitle",
    "#ptable-title",
    "#selected-el-summary",
    "#btn-reset-filters",
    "#btn-clear-els",
    "#btn-el-mode",
    "#btn-prev-page",
    "#btn-next-page",
    "#btn-download-bib",
    "#btn-close-drawer",
    "#btn-drawer-back",
    "#btn-cite-dataset",
    "#btn-mat-only-b",
    "#btn-mat-only-ext",
    "#btn-mat-only-gonio",
    ".brand-title > a",
    ".fair-pill",
    ".kpi-label",
    ".kpi-sub",
    ".filter-label",
    ".mat-cat-pill",
    ".mat-cond-head",
    ".dossier-cond-title > span:first-child",
    ".kv-k",
    ".tensor-cell-idx",
    ".tensor-cell-meta",
    ".tensor-axis-note",
    ".dossier-tensor-head > strong",
    ".bi-hero-sub",
    ".bi-meta-chip",
    ".bi-section-title",
    ".bi-frame-badge",
    ".bi-frame-title",
    ".bi-fig-head > strong",
    ".bi-fig-note",
    ".bi-export-group-title",
    ".bi-export-item-name",
    ".bi-export-item-desc",
    ".bi-legend-row > span",
    ".bi-controls-label",
    ".fair-pillar h3",
    ".fair-pillar li",
    ".panel-title",
    ".site-footer span",
    "th",
    "label",
    "h1", "h2", "h3", "h4",
    ".header-actions > a.btn",
    ".nav-tab",
    ".nav-dropdown-item",
    ".filter-pill"
  ].join(", ");

  function redirectToInnerLabel(el) {
    if (!el || el.nodeType !== 1) return el;
    // Prefer dedicated inner label span inside buttons/tabs/headers so counters & icons stay intact
    const inner = el.querySelector(":scope > [data-label-key], :scope > [id^='lbl-'], :scope > [id^='th-'], :scope > .nav-dropdown-body > .nav-dropdown-title > [id^='lbl-']");
    if (inner && !isExcludedFromLabelEdit(inner)) return inner;
    // If clicking a checkbox label with a text span, prefer the text span
    if (el.tagName === "LABEL" && el.querySelector("input[type='checkbox']")) {
      const sp = el.querySelector("span");
      if (sp && !isExcludedFromLabelEdit(sp)) return sp;
    }
    return el;
  }

  function resolveEditableLabelTarget(startNode) {
    let cur = startNode && startNode.nodeType === 3 ? startNode.parentElement : startNode;
    if (!cur || isExcludedFromLabelEdit(cur)) return null;
    const matched = cur.closest(EDITABLE_LABEL_SELECTOR);
    if (!matched || isExcludedFromLabelEdit(matched)) return null;
    const refined = redirectToInnerLabel(matched);
    if (!refined || isExcludedFromLabelEdit(refined)) return null;
    // Avoid editing giant containers with many structural blocks
    if (refined.querySelector("table, form, .materials-grid, .bi-fig-grid-3col, .tensor-matrix-grid, .ptable-grid")) {
      return null;
    }
    // Avoid editing empty elements unless they already have a key
    const txt = (refined.textContent || "").trim();
    if (!txt && !refined.getAttribute("data-label-key") && !refined.id) return null;
    return refined;
  }

  function getEditableLabelKey(el) {
    if (!el) return null;
    if (el.dataset.teLabelKey) return el.dataset.teLabelKey;
    const dk = el.getAttribute("data-label-key");
    if (dk) {
      el.dataset.teLabelKey = `k:${dk}`;
      return el.dataset.teLabelKey;
    }
    if (el.id) {
      el.dataset.teLabelKey = `id:${el.id}`;
      return el.dataset.teLabelKey;
    }
    if (el.dataset.origLabelText === undefined) {
      el.dataset.origLabelHtml = el.innerHTML;
      el.dataset.origLabelText = htmlToEditableText(el);
    }
    const scopeEl = el.closest("[data-tab], [id^='panel-'], header, footer, aside");
    const scope = (scopeEl && (scopeEl.id || scopeEl.getAttribute("data-tab") || scopeEl.tagName.toLowerCase())) || "page";
    const tag = el.tagName.toLowerCase();
    const cls = (typeof el.className === "string" ? el.className.split(/\s+/).filter((c) => c && !c.startsWith("te-") && c !== "active")[0] : "") || "el";
    const h = hashLabelText(el.dataset.origLabelText);
    const key = `auto:${scope}:${tag}.${cls}:${h}`;
    el.dataset.teLabelKey = key;
    return key;
  }

  function applyCustomLabels(rootEl) {
    if (labelApplying) return;
    labelApplying = true;
    try {
      const root = rootEl || document;
      const langMap = (state.uiLabels && state.uiLabels[state.lang]) || {};
      const hasAny = Object.keys(langMap).length > 0;
      const nodes = root.querySelectorAll(EDITABLE_LABEL_SELECTOR);
      nodes.forEach((rawEl) => {
        const el = redirectToInnerLabel(rawEl);
        if (!el || isExcludedFromLabelEdit(el)) return;
        if (el.querySelector("table, form, .materials-grid, .bi-fig-grid-3col, .tensor-matrix-grid, .ptable-grid")) return;
        if (el.dataset.origLabelHtml === undefined) {
          el.dataset.origLabelHtml = el.innerHTML;
          el.dataset.origLabelText = htmlToEditableText(el);
        }
        const key = getEditableLabelKey(el);
        if (!key) return;
        if (hasAny && Object.prototype.hasOwnProperty.call(langMap, key)) {
          const rendered = renderLabelOverrideHTML(langMap[key]);
          if (el.innerHTML !== rendered) el.innerHTML = rendered;
          el.classList.add("te-label-customized");
        } else if (el.classList.contains("te-label-customized")) {
          if (el.dataset.origLabelHtml !== undefined) el.innerHTML = el.dataset.origLabelHtml;
          el.classList.remove("te-label-customized");
        }
      });

      // Also apply custom labels to <select> <option> entries (key format: opt:<selectId>:<optionValue>)
      ["f-colormode", "mat-sort-select"].forEach((selId) => {
        const sel = document.getElementById(selId);
        if (!sel) return;
        Array.from(sel.options).forEach((opt) => {
          if (opt.dataset.origOptText === undefined) opt.dataset.origOptText = opt.text;
          const ok = `opt:${selId}:${opt.value}`;
          if (hasAny && Object.prototype.hasOwnProperty.call(langMap, ok)) {
            opt.text = langMap[ok];
          } else {
            opt.text = opt.dataset.origOptText;
          }
        });
      });
    } finally {
      labelApplying = false;
    }
  }

  function closeInlineLabelEditor() {
    const pop = document.getElementById("label-inline-popover");
    if (pop) pop.style.display = "none";
    labelPopoverTarget = null;
    labelPopoverKey = null;
  }

  function updateLabelPopoverPreview() {
    const inp = document.getElementById("label-pop-input");
    const prev = document.getElementById("label-pop-preview");
    if (!inp || !prev) return;
    const val = inp.value;
    if (/[\^_\$]/.test(val)) {
      prev.innerHTML = `<span style="font-size:10.5px;color:var(--text-muted);margin-right:6px">${state.lang === "zh" ? "公式预览:" : "Preview:"}</span>${renderLabelOverrideHTML(val)}`;
      prev.style.display = "block";
    } else {
      prev.style.display = "none";
    }
  }

  function openInlineLabelEditor(targetEl) {
    const pop = document.getElementById("label-inline-popover");
    const inp = document.getElementById("label-pop-input");
    const keyBadge = document.getElementById("label-pop-key");
    const titleEl = document.getElementById("label-pop-title");
    const hintEl = document.getElementById("label-pop-hint");
    const saveBtn = document.getElementById("btn-label-pop-save");
    const resetBtn = document.getElementById("btn-label-pop-reset");
    const cancelBtn = document.getElementById("btn-label-pop-cancel");
    const trigBtn = document.getElementById("btn-label-pop-trigger");
    if (!pop || !inp || !targetEl) return;

    if (targetEl.dataset.origLabelHtml === undefined) {
      targetEl.dataset.origLabelHtml = targetEl.innerHTML;
      targetEl.dataset.origLabelText = htmlToEditableText(targetEl);
    }
    const key = getEditableLabelKey(targetEl);
    labelPopoverTarget = targetEl;
    labelPopoverKey = key;

    const langMap = (state.uiLabels && state.uiLabels[state.lang]) || {};
    const hasCustom = Object.prototype.hasOwnProperty.call(langMap, key);
    const curVal = hasCustom ? langMap[key] : (targetEl.dataset.origLabelText || htmlToEditableText(targetEl));

    const zh = state.lang === "zh";
    if (titleEl) titleEl.textContent = zh ? `✏️ 编辑标签文字 (${state.lang.toUpperCase()})` : `✏️ Edit UI Label (${state.lang.toUpperCase()})`;
    if (keyBadge) {
      keyBadge.textContent = key.replace(/^(?:k:|id:)/, "");
      keyBadge.title = key;
    }
    if (hintEl) {
      hintEl.innerHTML = zh
        ? `支持上下标数学公式，如 <code>R^{-1}T_{ccs}R</code>、<code>T_{aa}</code>（Enter 保存 · Shift+Enter 换行 · Esc 取消）`
        : `Supports math super/subscripts like <code>R^{-1}T_{ccs}R</code>, <code>T_{aa}</code> (Enter to save · Esc to cancel)`;
    }
    if (saveBtn) saveBtn.textContent = zh ? "✓ 保存" : "✓ Save";
    if (resetBtn) {
      resetBtn.textContent = zh ? "↩ 恢复默认" : "↩ Reset";
      resetBtn.disabled = !hasCustom;
    }
    if (cancelBtn) cancelBtn.textContent = zh ? "✕ 取消" : "✕ Cancel";

    const interactiveAncestor = targetEl.closest("button, a, th[data-sort], [data-tab]");
    if (trigBtn) {
      if (interactiveAncestor) {
        trigBtn.style.display = "inline-flex";
        trigBtn.textContent = zh ? "↪ 切换/触发原按钮" : "↪ Trigger Control";
      } else {
        trigBtn.style.display = "none";
      }
    }

    inp.value = curVal;
    inp.rows = curVal.length > 55 || curVal.includes("\n") ? 3 : 2;
    updateLabelPopoverPreview();

    pop.style.display = "flex";
    // Smart viewport positioning
    const rect = targetEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    let top = rect.bottom + 8;
    if (top + popRect.height > window.innerHeight - 12) {
      top = Math.max(12, rect.top - popRect.height - 8);
    }
    let left = rect.left;
    if (left + popRect.width > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popRect.width - 12);
    }
    pop.style.top = `${Math.round(top)}px`;
    pop.style.left = `${Math.round(left)}px`;

    inp.focus();
    inp.select();
  }

  function saveInlineLabelEdit() {
    if (!labelPopoverTarget || !labelPopoverKey) return;
    const inp = document.getElementById("label-pop-input");
    if (!inp) return;
    const newVal = inp.value.trim();
    const langMap = state.uiLabels[state.lang] || (state.uiLabels[state.lang] = {});
    const origText = (labelPopoverTarget.dataset.origLabelText || "").trim();

    uiLabelsPushUndo();
    if (newVal === "" || newVal === origText) {
      delete langMap[labelPopoverKey];
      if (labelPopoverTarget.dataset.origLabelHtml !== undefined) {
        labelPopoverTarget.innerHTML = labelPopoverTarget.dataset.origLabelHtml;
      }
      labelPopoverTarget.classList.remove("te-label-customized");
    } else {
      langMap[labelPopoverKey] = newVal;
    }
    uiLabelsPersistDraft();
    applyCustomLabels(document);
    syncReadWriteUI();
    closeInlineLabelEditor();
    showToast(state.lang === "zh" ? "✅ 已更新界面标签文字" : "✅ Updated UI label");
  }

  function resetInlineLabelEdit() {
    if (!labelPopoverTarget || !labelPopoverKey) return;
    const langMap = state.uiLabels[state.lang] || {};
    if (!Object.prototype.hasOwnProperty.call(langMap, labelPopoverKey)) {
      closeInlineLabelEditor();
      return;
    }
    uiLabelsPushUndo();
    delete langMap[labelPopoverKey];
    if (labelPopoverTarget.dataset.origLabelHtml !== undefined) {
      labelPopoverTarget.innerHTML = labelPopoverTarget.dataset.origLabelHtml;
    }
    labelPopoverTarget.classList.remove("te-label-customized");
    uiLabelsPersistDraft();
    applyCustomLabels(document);
    syncReadWriteUI();
    closeInlineLabelEditor();
    showToast(state.lang === "zh" ? "↩ 已恢复该标签默认文字" : "↩ Restored default label");
  }

  function setLabelEditMode(enabled) {
    state.labelEditMode = !!enabled && !!state.readWriteMode;
    document.body.classList.toggle("label-edit-mode", state.labelEditMode);
    if (!state.labelEditMode) {
      closeInlineLabelEditor();
      if (labelHoverEl) {
        labelHoverEl.classList.remove("te-editable-hover");
        labelHoverEl = null;
      }
    }
    syncReadWriteUI();
  }

  function collectVisiblePageLabels() {
    const out = [];
    const seen = new Set();
    const langMap = (state.uiLabels && state.uiLabels[state.lang]) || {};
    document.querySelectorAll(EDITABLE_LABEL_SELECTOR).forEach((rawEl) => {
      const el = redirectToInnerLabel(rawEl);
      if (!el || isExcludedFromLabelEdit(el)) return;
      if (el.querySelector("table, form, .materials-grid, .bi-fig-grid-3col, .tensor-matrix-grid, .ptable-grid")) return;
      if (el.dataset.origLabelHtml === undefined) {
        el.dataset.origLabelHtml = el.innerHTML;
        el.dataset.origLabelText = htmlToEditableText(el);
      }
      const key = getEditableLabelKey(el);
      if (!key || seen.has(key)) return;
      seen.add(key);
      const orig = el.dataset.origLabelText || htmlToEditableText(el);
      if (!orig) return;
      const custom = Object.prototype.hasOwnProperty.call(langMap, key) ? langMap[key] : null;
      out.push({ key, orig, current: custom !== null ? custom : orig, isCustom: custom !== null });
    });
    // Include select options
    ["f-colormode", "mat-sort-select"].forEach((selId) => {
      const sel = document.getElementById(selId);
      if (!sel) return;
      Array.from(sel.options).forEach((opt) => {
        if (opt.dataset.origOptText === undefined) opt.dataset.origOptText = opt.text;
        const key = `opt:${selId}:${opt.value}`;
        if (seen.has(key)) return;
        seen.add(key);
        const orig = opt.dataset.origOptText;
        const custom = Object.prototype.hasOwnProperty.call(langMap, key) ? langMap[key] : null;
        out.push({ key, orig, current: custom !== null ? custom : orig, isCustom: custom !== null });
      });
    });
    // Include any customized keys that might be on currently inactive tabs
    Object.keys(langMap).forEach((key) => {
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ key, orig: "", current: langMap[key], isCustom: true });
      }
    });
    out.sort((a, b) => (b.isCustom - a.isCustom) || a.key.localeCompare(b.key));
    return out;
  }

  function openLabelManagerDrawer(filterQuery) {
    const drawer = document.getElementById("provenance-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    const body = document.getElementById("drawer-body");
    const title = document.getElementById("drawer-title");
    if (!drawer || !body) return;

    const backBtn = document.getElementById("btn-drawer-back");
    if (backBtn) backBtn.style.display = "none";

    const zh = state.lang === "zh";
    const items = collectVisiblePageLabels();
    const q = (filterQuery || "").trim().toLowerCase();
    const filtered = q
      ? items.filter((it) => `${it.key} ${it.orig} ${it.current}`.toLowerCase().includes(q))
      : items;
    const customCount = items.filter((x) => x.isCustom).length;

    title.innerHTML = zh
      ? `🏷️ 界面标签管理器 <span class="badge mono">${state.lang.toUpperCase()} · 已自定义 ${customCount} 项</span>`
      : `🏷️ UI Label Manager <span class="badge mono">${state.lang.toUpperCase()} · ${customCount} customized</span>`;

    body.innerHTML = `
      <div class="label-mgr-wrap" style="display:flex;flex-direction:column;gap:12px">
        <div class="panel-card" style="padding:12px 14px;display:flex;flex-direction:column;gap:10px">
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.55">
            ${zh
              ? `可在此集中检索并编辑当前语言（<strong>${state.lang.toUpperCase()}</strong>）下的所有界面标签、导航名称、下拉选项、图注与表头文字；也可开启“<strong>🏷️ 编辑界面标签</strong>”直接在页面上点击文字就地修改。支持 <code>R^{-1}T_{ccs}R</code> 等上下标公式。`
              : `Search and edit any UI label, heading, dropdown option, or caption for <strong>${state.lang.toUpperCase()}</strong> here, or toggle <strong>Edit UI Labels</strong> to click-to-edit directly on the page. Supports <code>R^{-1}T_{ccs}R</code> math syntax.`}
          </div>
          <div class="label-mgr-toolbar">
            <input class="input" id="label-mgr-search" type="search" value="${esc(filterQuery || "")}" placeholder="${zh ? "搜索标签文字或键名..." : "Search label text or key..."}" style="flex:1;min-width:180px" />
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${state.rwServerAvailable ? `<button class="btn btn-sm btn-rw-save" id="btn-lmgr-save-disk" type="button">💾 ${zh ? "写回本地磁盘" : "Save to Disk"}</button>` : ""}
              <button class="btn btn-sm" id="btn-lmgr-export" type="button">⬇️ ${zh ? "导出标签 JSON" : "Export JSON"}</button>
              <button class="btn btn-sm" id="btn-lmgr-import" type="button">📂 ${zh ? "导入标签 JSON" : "Import JSON"}</button>
              <button class="btn btn-sm btn-rw-danger" id="btn-lmgr-reset-all" type="button" ${customCount === 0 ? "disabled" : ""}>🗑️ ${zh ? "全部恢复默认" : "Reset All"}</button>
            </div>
          </div>
        </div>

        <div class="label-mgr-list" id="label-mgr-list">
          ${filtered.slice(0, 150).map((it, idx) => `
            <div class="label-mgr-row ${it.isCustom ? "is-custom" : ""}" data-lmgr-key="${esc(it.key)}">
              <div class="label-mgr-row-head">
                <span class="mono">${esc(it.key.replace(/^(?:k:|id:)/, ""))}</span>
                <span>${it.isCustom ? (zh ? "已修改" : "Customized") : (zh ? "默认" : "Default")}</span>
              </div>
              <div class="label-mgr-row-edit">
                <input class="input lmgr-input" data-lmgr-idx="${idx}" value="${esc(it.current)}" />
                <button class="btn btn-sm btn-primary lmgr-apply-btn" data-lmgr-idx="${idx}" type="button">✓</button>
                ${it.isCustom ? `<button class="btn btn-sm lmgr-reset-btn" data-lmgr-idx="${idx}" type="button" title="${zh ? "恢复默认" : "Reset"}">↩</button>` : ""}
              </div>
            </div>
          `).join("")}
          ${filtered.length > 150 ? `<div style="font-size:11.5px;color:var(--text-muted);text-align:center">${zh ? `共 ${filtered.length} 项，请输入关键词缩小范围。` : `Showing 150 of ${filtered.length} labels; type to filter.`}</div>` : ""}
        </div>
      </div>
    `;

    const searchIn = document.getElementById("label-mgr-search");
    if (searchIn) {
      searchIn.addEventListener("input", () => openLabelManagerDrawer(searchIn.value));
      if (filterQuery) {
        searchIn.focus();
        searchIn.setSelectionRange(searchIn.value.length, searchIn.value.length);
      }
    }

    const applyRow = (idx) => {
      const it = filtered[idx];
      const inp = body.querySelector(`.lmgr-input[data-lmgr-idx="${idx}"]`);
      if (!it || !inp) return;
      const val = inp.value.trim();
      const langMap = state.uiLabels[state.lang] || (state.uiLabels[state.lang] = {});
      uiLabelsPushUndo();
      if (val === "" || (it.orig && val === it.orig)) {
        delete langMap[it.key];
      } else {
        langMap[it.key] = val;
      }
      uiLabelsPersistDraft();
      applyCustomLabels(document);
      syncReadWriteUI();
      openLabelManagerDrawer(searchIn ? searchIn.value : "");
      showToast(zh ? "✅ 已保存标签修改" : "✅ Label updated");
    };

    body.querySelectorAll(".lmgr-apply-btn").forEach((b) => {
      b.addEventListener("click", () => applyRow(parseInt(b.getAttribute("data-lmgr-idx"), 10)));
    });
    body.querySelectorAll(".lmgr-input").forEach((inp) => {
      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          applyRow(parseInt(inp.getAttribute("data-lmgr-idx"), 10));
        }
      });
    });
    body.querySelectorAll(".lmgr-reset-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const idx = parseInt(b.getAttribute("data-lmgr-idx"), 10);
        const it = filtered[idx];
        if (!it) return;
        uiLabelsPushUndo();
        delete state.uiLabels[state.lang][it.key];
        uiLabelsPersistDraft();
        applyCustomLabels(document);
        syncReadWriteUI();
        openLabelManagerDrawer(searchIn ? searchIn.value : "");
        showToast(zh ? "↩ 已恢复默认文字" : "↩ Restored default");
      });
    });

    const saveDiskBtn = document.getElementById("btn-lmgr-save-disk");
    if (saveDiskBtn) saveDiskBtn.addEventListener("click", rwSaveToDisk);

    const expBtn = document.getElementById("btn-lmgr-export");
    if (expBtn) {
      expBtn.addEventListener("click", () => {
        downloadBlob("ui_labels.json", JSON.stringify(state.uiLabels, null, 2), "application/json;charset=utf-8");
        showToast(zh ? "已导出 ui_labels.json！" : "Exported ui_labels.json!");
      });
    }
    const impBtn = document.getElementById("btn-lmgr-import");
    const impFile = document.getElementById("rw-import-labels-file");
    if (impBtn && impFile) impBtn.addEventListener("click", () => impFile.click());

    const resetAllBtn = document.getElementById("btn-lmgr-reset-all");
    if (resetAllBtn) {
      resetAllBtn.addEventListener("click", () => {
        if (!window.confirm(zh ? `确定清空当前语言 (${state.lang.toUpperCase()}) 的全部自定义标签吗？` : `Reset all custom ${state.lang.toUpperCase()} labels?`)) return;
        uiLabelsPushUndo();
        state.uiLabels[state.lang] = {};
        uiLabelsPersistDraft();
        applyLanguage();
        syncReadWriteUI();
        openLabelManagerDrawer("");
        showToast(zh ? "已恢复全部默认标签" : "Restored all default labels");
      });
    }

    drawer.classList.add("open");
    backdrop.classList.add("open");
  }

  function rwPersistDraft() {
    try {
      if (!rwHasRecordChanges()) {
        localStorage.removeItem(RW_DRAFT_KEY);
      } else {
        const payload = {
          version: DATA.meta.version || "1.2.0",
          savedAt: new Date().toISOString(),
          records: DATA.records,
          modifiedIds: Array.from(state.rwModifiedIds),
          addedIds: Array.from(state.rwAddedIds),
          deletedCount: state.rwDeletedCount
        };
        localStorage.setItem(RW_DRAFT_KEY, JSON.stringify(payload));
      }
    } catch (e) {}
  }

  function rwLoadDraft() {
    try {
      const raw = localStorage.getItem(RW_DRAFT_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.records)) return false;
      DATA.records = parsed.records;
      state.rwModifiedIds = new Set(parsed.modifiedIds || []);
      state.rwAddedIds = new Set(parsed.addedIds || []);
      state.rwDeletedCount = parsed.deletedCount || 0;
      return true;
    } catch (e) {
      return false;
    }
  }

  function syncReadWriteUI() {
    document.body.classList.toggle("rw-mode", !!state.readWriteMode);
    if (!state.readWriteMode && state.labelEditMode) {
      state.labelEditMode = false;
      document.body.classList.remove("label-edit-mode");
      closeInlineLabelEditor();
    }
    const t = I18N[state.lang];
    const btn = document.getElementById("btn-rw-mode");
    if (btn) {
      btn.classList.toggle("is-active", !!state.readWriteMode);
      btn.textContent = state.readWriteMode ? t.rw_btn_on : t.rw_btn_off;
    }
    const lblModeBtn = document.getElementById("btn-rw-label-mode");
    const lblModeSpan = document.getElementById("lbl-rw-label-mode");
    if (lblModeBtn) lblModeBtn.classList.toggle("is-active", !!state.labelEditMode);
    if (lblModeSpan) lblModeSpan.textContent = state.labelEditMode ? t.rw_label_mode_on : t.rw_label_mode_off;

    const bannerTxt = document.getElementById("lbl-edit-banner-text");
    if (bannerTxt) {
      bannerTxt.innerHTML = state.lang === "zh"
        ? `🏷️ <strong>界面标签编辑模式已开启：</strong>直接点击页面任意标题、导航、按钮、表头、徽章、图注或说明文字即可修改（支持 <code>R^{-1}T_{ccs}R</code> 等上下标公式；按住 <code>Alt</code> 点击可正常触发按钮/切换选项卡）。`
        : `🏷️ <strong>UI Label Edit Mode Active:</strong> Click any heading, tab, button, table header, badge, or note to edit in place (supports <code>R^{-1}T_{ccs}R</code> math; <code>Alt+Click</code> triggers normal button actions).`;
    }
    const bMgr = document.getElementById("btn-label-banner-mgr");
    if (bMgr) bMgr.textContent = state.lang === "zh" ? "📋 标签清单" : "📋 All Labels";
    const bExit = document.getElementById("btn-label-banner-exit");
    if (bExit) bExit.textContent = state.lang === "zh" ? "✓ 完成标签编辑" : "✓ Done Editing";

    const connEl = document.getElementById("rw-conn-status");
    const saveDiskBtn = document.getElementById("btn-rw-save-disk");
    if (connEl) {
      connEl.classList.toggle("is-live", !!state.rwServerAvailable);
      connEl.textContent = state.rwServerAvailable
        ? (state.lang === "zh" ? "🟢 本地直写服务已连接" : "🟢 Local Disk Server Connected")
        : (state.lang === "zh" ? "🟡 浏览器本地暂存 (可导出/或启动 edit_server.py 直写)" : "🟡 Browser Draft (Export JSON or run edit_server.py)");
    }
    if (saveDiskBtn) {
      saveDiskBtn.style.display = state.rwServerAvailable ? "inline-flex" : "none";
    }
    const chEl = document.getElementById("rw-changes-summary");
    if (chEl) {
      const has = rwHasChanges();
      chEl.classList.toggle("has-changes", has);
      if (!has) {
        chEl.textContent = state.lang === "zh" ? "未改动" : "No pending edits";
      } else {
        const parts = [];
        if (state.rwModifiedIds.size) parts.push(state.lang === "zh" ? `修改 ${state.rwModifiedIds.size}` : `${state.rwModifiedIds.size} edited`);
        if (state.rwAddedIds.size) parts.push(state.lang === "zh" ? `新增 ${state.rwAddedIds.size}` : `${state.rwAddedIds.size} added`);
        if (state.rwDeletedCount) parts.push(state.lang === "zh" ? `删除 ${state.rwDeletedCount}` : `${state.rwDeletedCount} deleted`);
        if (state.uiLabelsDirty) {
          const lc = uiLabelTotalCount();
          parts.push(state.lang === "zh" ? `标签 ${lc}` : `${lc} labels`);
        }
        chEl.textContent = parts.join(" · ");
      }
    }
    const undoBtn = document.getElementById("btn-rw-undo");
    if (undoBtn) undoBtn.disabled = state.rwUndoStack.length === 0;
    const resetBtn = document.getElementById("btn-rw-reset");
    if (resetBtn) resetBtn.disabled = !rwHasChanges();
  }

  function rwRefreshAllViews() {
    rebuildDerivedData();
    rwPersistDraft();
    populateSelects();
    renderPeriodicTable();
    applyFilters();
    renderMaterialsTab();
    renderBiArchiveTab();
    renderPapersAndFair();
    applyCustomLabels(document);
    syncReadWriteUI();
  }

  async function detectLocalEditServer() {
    if (!/^https?:$/i.test(window.location.protocol)) return;
    try {
      const resp = await fetch("/api/status", { cache: "no-store" });
      if (resp.ok) {
        const info = await resp.json();
        if (info && info.editable) {
          state.rwServerAvailable = true;
          syncReadWriteUI();
        }
      }
    } catch (e) {}
  }

  async function rwSaveToDisk() {
    if (!state.rwServerAvailable) {
      showToast(state.lang === "zh" ? "未检测到本地直写服务，请改用导出 bundle.js / JSON 或运行 tools/edit_server.py" : "Local edit server not detected; use Export bundle.js / JSON instead.");
      return;
    }
    const btn = document.getElementById("btn-rw-save-disk");
    if (btn) btn.disabled = true;
    try {
      const onlyLabels = !rwHasRecordChanges() && state.uiLabelsDirty;
      const url = onlyLabels ? "/api/save-ui-labels" : "/api/save-records";
      const bodyPayload = onlyLabels
        ? { ui_labels: state.uiLabels }
        : { records: DATA.records, ui_labels: state.uiLabels };
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload)
      });
      const res = await resp.json();
      if (!resp.ok || !res.ok) throw new Error(res.error || "Save failed");
      if (!onlyLabels) {
        rwBaseSnapshot = JSON.stringify(DATA.records);
        state.rwModifiedIds.clear();
        state.rwAddedIds.clear();
        state.rwDeletedCount = 0;
        rwPersistDraft();
      }
      uiLabelsBaseSnapshot = JSON.stringify(state.uiLabels);
      state.uiLabelsDirty = false;
      uiLabelsPersistDraft();
      state.rwUndoStack = [];
      syncReadWriteUI();
      renderExplorerTable();
      showToast(state.lang === "zh"
        ? (onlyLabels ? `✅ 已将 ${res.label_count} 项自定义界面标签写回本地磁盘并同步全站` : `✅ 已写回本地磁盘并同步数据与标签 (${res.record_count} 条记录)`)
        : (onlyLabels ? `✅ Saved ${res.label_count} custom UI labels to disk & rebuilt bundle!` : `✅ Saved ${res.record_count} records & UI labels to disk!`));
    } catch (err) {
      showToast((state.lang === "zh" ? "写回失败: " : "Save failed: ") + String(err.message || err));
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function rwUndo() {
    if (state.rwUndoStack.length === 0) return;
    const prev = state.rwUndoStack.pop();
    if (prev.type === "labels") {
      state.uiLabels = JSON.parse(prev.labelsJson);
      uiLabelsPersistDraft();
      applyLanguage();
      syncReadWriteUI();
      showToast(state.lang === "zh" ? "已撤销上一步标签修改" : "Undid last label edit");
      return;
    }
    DATA.records = JSON.parse(prev.recordsJson);
    state.rwModifiedIds = new Set(prev.modified);
    state.rwAddedIds = new Set(prev.added);
    state.rwDeletedCount = prev.deletedCount;
    rwRefreshAllViews();
    showToast(state.lang === "zh" ? "已撤销上一步修改" : "Undid last edit");
  }

  function rwResetAll() {
    const msg = state.lang === "zh"
      ? "确定清空所有未写回磁盘的本地手动修改（含记录与界面标签），恢复为初始状态吗？"
      : "Discard all unsaved browser edits (records and UI labels) and revert to base?";
    if (!window.confirm(msg)) return;
    DATA.records = JSON.parse(rwBaseSnapshot);
    state.rwModifiedIds.clear();
    state.rwAddedIds.clear();
    state.rwDeletedCount = 0;
    state.uiLabels = JSON.parse(uiLabelsBaseSnapshot);
    state.uiLabelsDirty = false;
    uiLabelsPersistDraft();
    state.rwUndoStack = [];
    applyLanguage();
    rwRefreshAllViews();
    closeDrawer();
    showToast(state.lang === "zh" ? "已重置为初始数据与标签" : "Reverted all local edits");
  }

  function toggleRecordVerified(recId) {
    const rec = DATA.records.find((x) => x.id === recId);
    if (!rec) return;
    rwPushUndo();
    rec.verification_status = rec.verification_status === "verified" ? "needs_manual_review" : "verified";
    if (!state.rwAddedIds.has(rec.id)) state.rwModifiedIds.add(rec.id);
    rwRefreshAllViews();
    showToast(rec.verification_status === "verified"
      ? (state.lang === "zh" ? `记录 #${rec.id} 已标为已核查 ✓` : `Record #${rec.id} marked Verified ✓`)
      : (state.lang === "zh" ? `记录 #${rec.id} 已标为待核查` : `Record #${rec.id} marked Needs Review`));
  }

  function deleteRecordById(recId) {
    const idx = DATA.records.findIndex((x) => x.id === recId);
    if (idx < 0) return false;
    const rec = DATA.records[idx];
    const msg = state.lang === "zh"
      ? `确定删除记录 #${rec.id} (${rec.material_formula} · ${rec.tensor_component} = ${rec.value} ${rec.unit}) 吗？（可通过“撤销”恢复）`
      : `Delete record #${rec.id} (${rec.material_formula} · ${rec.tensor_component})? You can Undo anytime.`;
    if (!window.confirm(msg)) return false;
    rwPushUndo();
    DATA.records.splice(idx, 1);
    if (state.rwAddedIds.has(recId)) state.rwAddedIds.delete(recId);
    else state.rwDeletedCount += 1;
    state.rwModifiedIds.delete(recId);
    rwRefreshAllViews();
    showToast(state.lang === "zh" ? `已删除记录 #${recId}（可撤销）` : `Deleted record #${recId} (Undo available)`);
    return true;
  }

  function generateNewUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function getNextRecordId() {
    return DATA.records.reduce((mx, r) => Math.max(mx, Number(r.id) || 0), 0) + 1;
  }

  function duplicateRecord(srcRec, fromDossierFormula) {
    const copy = JSON.parse(JSON.stringify(srcRec));
    const uuid = generateNewUuid();
    copy.id = getNextRecordId();
    copy.claim_id = uuid;
    copy.pid = `urn:uuid:${uuid}`;
    copy.dcterms_created = new Date().toISOString();
    openRecordEditor(null, {
      prefill: copy,
      returnTo: fromDossierFormula ? "dossier" : "provenance",
      fromDossierFormula
    });
  }

  function batchUpdateMaterial(oldFormula, updates) {
    const mrecs = DATA.records.filter((r) => r.material_formula === oldFormula);
    if (mrecs.length === 0) return;
    rwPushUndo();
    const newFormula = (updates.material_formula || "").trim() || oldFormula;
    mrecs.forEach((r) => {
      r.material_formula = newFormula;
      if (updates.crystal_system) r.crystal_system = updates.crystal_system;
      if (updates.space_group !== undefined) r.space_group = updates.space_group.trim() || null;
      if (updates.point_group !== undefined) {
        r.point_group = updates.point_group.trim() || (r.space_group && SPACE_GROUP_TO_PG[r.space_group]) || null;
      }
      if (updates.material_class) r.material_class = updates.material_class;
      if (updates.verification_status) r.verification_status = updates.verification_status;
      if (!state.rwAddedIds.has(r.id)) state.rwModifiedIds.add(r.id);
    });
    rwRefreshAllViews();
    openMaterialDossier(newFormula, state.dossierFormFilter);
    showToast(state.lang === "zh"
      ? `已批量更新 ${newFormula} 的 ${mrecs.length} 条记录！`
      : `Batch-updated ${mrecs.length} records for ${newFormula}!`);
  }

  function openRecordEditor(existingRec, opts) {
    const options = opts || {};
    const isNew = !existingRec;
    const base = existingRec || options.prefill || {
      material_formula: "",
      research_track: "Longitudinal Anisotropy",
      material_class: "semiconductor",
      crystal_system: "orthorhombic",
      space_group: "",
      point_group: "",
      sample_form: "single_crystal",
      property_name: "seebeck_coefficient",
      effect_mechanism: "longitudinal_anisotropy",
      tensor_component: "S_xx",
      axis_or_orientation: "",
      value: "",
      value_uncertainty: "",
      unit: "uV/K",
      temperature_k: 300,
      magnetic_field_t: 0,
      tilt_angle_deg: "",
      strain_percent: "",
      method_type: "experimental",
      is_compilation: false,
      verification_status: "verified",
      first_author: "",
      year: 2026,
      doi: "",
      arxiv_id: "",
      page: "",
      paper_title: "",
      original_citation: "",
      verbatim_quote: "",
      notes: ""
    };

    const drawer = document.getElementById("provenance-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    const body = document.getElementById("drawer-body");
    const title = document.getElementById("drawer-title");
    if (!drawer || !body) return;

    const zh = state.lang === "zh";
    title.innerHTML = isNew
      ? `➕ ${zh ? "新增热电输运记录" : "Add New Transport Record"}`
      : `✏️ ${zh ? "编辑记录" : "Edit Record"} <span class="mono" style="color:var(--accent-primary)">#${existingRec.id}</span>`;

    const backBtn = document.getElementById("btn-drawer-back");
    if (backBtn) backBtn.style.display = "none";

    const propOptions = Object.keys(PROP_LABELS).map((k) =>
      `<option value="${esc(k)}" ${base.property_name === k ? "selected" : ""}>${esc(PROP_LABELS[k][state.lang] || k)} (${esc(k)})</option>`
    ).join("");
    const csysList = ["triclinic", "monoclinic", "orthorhombic", "tetragonal", "rhombohedral", "trigonal", "hexagonal", "cubic"];
    const formList = ["single_crystal", "polycrystal", "textured_polycrystal", "eutectic_composite", "thin_film", "tilted_multilayer", "theoretical_model"];
    const methodList = ["experimental", "dft_boltzmann", "analytical_theory", "literature_compilation"];
    const trackList = [...new Set(DATA.records.map((r) => r.research_track).filter(Boolean).concat(["Longitudinal Anisotropy", "Transverse Anisotropy", "Anomalous Nernst / Magnetic", "Tilted Multilayer / Artificial"]))];
    const classList = [...new Set(DATA.records.map((r) => r.material_class).filter(Boolean).concat(["semiconductor", "semimetal", "metal", "topological_magnet", "ferromagnet", "antiferromagnet", "layered_oxide", "multilayer", "composite_eutectic", "other"]))];
    const unitList = Object.keys(DATA.unitsOntology || {});
    const vOrEmpty = (v) => (v === null || v === undefined ? "" : String(v));

    body.innerHTML = `
      <form class="rw-editor-form" id="rw-record-form">
        <div class="rw-form-section">
          <h4 class="rw-form-section-title">1. ${zh ? "材料与晶体学信息" : "Material & Crystallography"}</h4>
          <div class="rw-form-grid">
            <div class="rw-field">
              <label for="ed-formula">${zh ? "材料化学式 *" : "Material Formula *"}</label>
              <input class="input" id="ed-formula" required value="${esc(vOrEmpty(base.material_formula))}" placeholder="e.g. Bi, SnSe, Re4Si7" />
            </div>
            <div class="rw-field">
              <label for="ed-track">${zh ? "研究赛道 (Research Track)" : "Research Track"}</label>
              <input class="input" id="ed-track" list="dl-rw-tracks" value="${esc(vOrEmpty(base.research_track))}" />
              <datalist id="dl-rw-tracks">${trackList.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>
            </div>
            <div class="rw-field">
              <label for="ed-csys">${zh ? "晶系 (Crystal System)" : "Crystal System"}</label>
              <select class="select" id="ed-csys">
                ${csysList.map((c) => `<option value="${c}" ${base.crystal_system === c ? "selected" : ""}>${c}</option>`).join("")}
              </select>
            </div>
            <div class="rw-field">
              <label for="ed-sform">${zh ? "样品形态 (Sample Form)" : "Sample Form"}</label>
              <select class="select" id="ed-sform">
                ${formList.map((f) => `<option value="${f}" ${base.sample_form === f ? "selected" : ""}>${esc(getSampleFormMeta(f)[state.lang])} (${f})</option>`).join("")}
              </select>
            </div>
            <div class="rw-field">
              <label for="ed-sg">${zh ? "空间群 (Space Group)" : "Space Group"}</label>
              <input class="input mono" id="ed-sg" value="${esc(vOrEmpty(base.space_group))}" placeholder="e.g. R-3m, Pnma, P4/nmm" />
            </div>
            <div class="rw-field">
              <label for="ed-pg">${zh ? "点群 (Point Group，留空自动推导)" : "Point Group (auto if blank)"}</label>
              <input class="input mono" id="ed-pg" value="${esc(vOrEmpty(base.point_group))}" placeholder="e.g. -3m, mmm, 4/mmm" />
            </div>
            <div class="rw-field span-2">
              <label for="ed-class">${zh ? "材料类别 (Material Class)" : "Material Class"}</label>
              <input class="input" id="ed-class" list="dl-rw-classes" value="${esc(vOrEmpty(base.material_class))}" />
              <datalist id="dl-rw-classes">${classList.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>
            </div>
          </div>
        </div>

        <div class="rw-form-section">
          <h4 class="rw-form-section-title">2. ${zh ? "输运张量与数值" : "Transport Property & Value"}</h4>
          <div class="rw-form-grid">
            <div class="rw-field">
              <label for="ed-prop">${zh ? "物理输运量 *" : "Property *"}</label>
              <select class="select" id="ed-prop">${propOptions}</select>
            </div>
            <div class="rw-field">
              <label for="ed-mech">${zh ? "物理机制 (Mechanism)" : "Effect Mechanism"}</label>
              <input class="input" id="ed-mech" value="${esc(vOrEmpty(base.effect_mechanism))}" placeholder="e.g. longitudinal_anisotropy" />
            </div>
            <div class="rw-field">
              <label for="ed-tensor">${zh ? "张量分量 *" : "Tensor Component *"}</label>
              <input class="input mono" id="ed-tensor" required value="${esc(vOrEmpty(base.tensor_component))}" placeholder="e.g. S_xx, rho_zz, kappa_ab" />
            </div>
            <div class="rw-field">
              <label for="ed-unit">${zh ? "单位 *" : "Unit *"}</label>
              <input class="input mono" id="ed-unit" list="dl-rw-units" required value="${esc(vOrEmpty(base.unit))}" placeholder="e.g. uV/K, W/(m*K), uOhm*cm" />
              <datalist id="dl-rw-units">${unitList.map((u) => `<option value="${esc(u)}">`).join("")}</datalist>
            </div>
            <div class="rw-field">
              <label for="ed-val">${zh ? "数值 (Value) *" : "Value *"}</label>
              <input class="input mono" id="ed-val" type="number" step="any" required value="${esc(vOrEmpty(base.value))}" />
            </div>
            <div class="rw-field">
              <label for="ed-unc">${zh ? "不确定度 (±，可选)" : "Uncertainty (±, optional)"}</label>
              <input class="input mono" id="ed-unc" type="number" step="any" value="${esc(vOrEmpty(base.value_uncertainty))}" />
            </div>
            <div class="rw-field span-2">
              <label for="ed-axis">${zh ? "晶向 / 测量取向 (Axis / Orientation)" : "Axis / Orientation"}</label>
              <input class="input" id="ed-axis" value="${esc(vOrEmpty(base.axis_or_orientation))}" placeholder="e.g. grad_T || trigonal (z, 3-fold axis)" />
            </div>
          </div>
        </div>

        <div class="rw-form-section">
          <h4 class="rw-form-section-title">3. ${zh ? "物理条件与核查状态" : "Physical Conditions & Verification"}</h4>
          <div class="rw-form-grid">
            <div class="rw-field">
              <label for="ed-temp">${zh ? "温度 T (K)" : "Temperature T (K)"}</label>
              <input class="input mono" id="ed-temp" type="number" step="any" value="${esc(vOrEmpty(base.temperature_k))}" />
            </div>
            <div class="rw-field">
              <label for="ed-bfield">${zh ? "磁场 B (T，留空=未指定)" : "Magnetic Field B (T)"}</label>
              <input class="input mono" id="ed-bfield" type="number" step="any" value="${esc(vOrEmpty(base.magnetic_field_t))}" />
            </div>
            <div class="rw-field">
              <label for="ed-tilt">${zh ? "倾角 θ (°)" : "Tilt Angle θ (°)"}</label>
              <input class="input mono" id="ed-tilt" type="number" step="any" value="${esc(vOrEmpty(base.tilt_angle_deg))}" />
            </div>
            <div class="rw-field">
              <label for="ed-strain">${zh ? "应变 ε (%)" : "Strain ε (%)"}</label>
              <input class="input mono" id="ed-strain" type="number" step="any" value="${esc(vOrEmpty(base.strain_percent))}" />
            </div>
            <div class="rw-field">
              <label for="ed-method">${zh ? "研究方法 (Method)" : "Method Type"}</label>
              <select class="select" id="ed-method">
                ${methodList.map((m) => `<option value="${m}" ${base.method_type === m ? "selected" : ""}>${m}</option>`).join("")}
              </select>
            </div>
            <div class="rw-field">
              <label for="ed-ver">${zh ? "人工核查状态" : "Verification Status"}</label>
              <select class="select" id="ed-ver">
                <option value="verified" ${base.verification_status === "verified" ? "selected" : ""}>✓ ${zh ? "已人工核查 (verified)" : "Verified"}</option>
                <option value="needs_manual_review" ${base.verification_status !== "verified" ? "selected" : ""}>⚠️ ${zh ? "需人工核查 (needs_manual_review)" : "Needs Manual Review"}</option>
              </select>
            </div>
            <div class="rw-field span-2">
              <label style="display:flex;align-items:center;gap:7px;cursor:pointer">
                <input type="checkbox" id="ed-comp" ${base.is_compilation ? "checked" : ""} />
                <span>${zh ? "属于综述/二手转引记录 (is_compilation)" : "Secondary compilation / review citation (is_compilation)"}</span>
              </label>
            </div>
          </div>
        </div>

        <div class="rw-form-section">
          <h4 class="rw-form-section-title">4. ${zh ? "文献溯源与备注" : "Provenance & Notes"}</h4>
          <div class="rw-form-grid">
            <div class="rw-field">
              <label for="ed-author">${zh ? "第一作者" : "First Author"}</label>
              <input class="input" id="ed-author" value="${esc(vOrEmpty(base.first_author))}" />
            </div>
            <div class="rw-field">
              <label for="ed-year">${zh ? "发表年份" : "Year"}</label>
              <input class="input mono" id="ed-year" type="number" value="${esc(vOrEmpty(base.year))}" />
            </div>
            <div class="rw-field">
              <label for="ed-doi">DOI</label>
              <input class="input mono" id="ed-doi" value="${esc(vOrEmpty(base.doi))}" placeholder="10.xxxx/..." />
            </div>
            <div class="rw-field">
              <label for="ed-arxiv">arXiv ID</label>
              <input class="input mono" id="ed-arxiv" value="${esc(vOrEmpty(base.arxiv_id))}" placeholder="e.g. 2408.14006v1" />
            </div>
            <div class="rw-field">
              <label for="ed-page">${zh ? "原文页码" : "Page"}</label>
              <input class="input mono" id="ed-page" value="${esc(vOrEmpty(base.page))}" />
            </div>
            <div class="rw-field">
              <label for="ed-origcit">${zh ? "原始引用 (转引时)" : "Original Citation"}</label>
              <input class="input" id="ed-origcit" value="${esc(vOrEmpty(base.original_citation))}" />
            </div>
            <div class="rw-field span-2">
              <label for="ed-title">${zh ? "论文标题" : "Paper Title"}</label>
              <input class="input" id="ed-title" value="${esc(vOrEmpty(base.paper_title))}" />
            </div>
            <div class="rw-field span-2">
              <label for="ed-quote">${zh ? "原文逐字引文 (Verbatim Quote)" : "Verbatim Quote"}</label>
              <textarea class="input" id="ed-quote">${esc(vOrEmpty(base.verbatim_quote))}</textarea>
            </div>
            <div class="rw-field span-2">
              <label for="ed-notes">${zh ? "人工注释 / 备注 (Notes)" : "Curator / Extraction Notes"}</label>
              <textarea class="input" id="ed-notes">${esc(vOrEmpty(base.notes))}</textarea>
            </div>
          </div>
        </div>

        <div class="rw-form-footer">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary" type="submit">💾 ${zh ? (isNew ? "添加记录" : "保存修改") : (isNew ? "Add Record" : "Save Changes")}</button>
            <button class="btn" id="btn-ed-cancel" type="button">${zh ? "取消" : "Cancel"}</button>
          </div>
          ${!isNew ? `<button class="btn btn-rw-danger" id="btn-ed-delete" type="button">🗑️ ${zh ? "删除此记录" : "Delete"}</button>` : ""}
        </div>
      </form>
    `;

    const parseOptNum = (id) => {
      const s = document.getElementById(id).value.trim();
      if (s === "") return null;
      const n = Number(s);
      return Number.isNaN(n) ? null : n;
    };
    const parseOptStr = (id) => {
      const s = document.getElementById(id).value.trim();
      return s === "" ? null : s;
    };

    document.getElementById("rw-record-form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const valNum = parseOptNum("ed-val");
      const fm = document.getElementById("ed-formula").value.trim();
      const tc = document.getElementById("ed-tensor").value.trim();
      const un = document.getElementById("ed-unit").value.trim();
      if (!fm || !tc || !un || valNum === null) {
        showToast(zh ? "请填写必填项：材料化学式、张量分量、数值和单位。" : "Please fill required fields: formula, tensor, value, unit.");
        return;
      }

      rwPushUndo();
      let target = existingRec;
      if (isNew) {
        const uuid = base.claim_id || generateNewUuid();
        target = {
          ...(options.prefill || {}),
          id: getNextRecordId(),
          claim_id: uuid,
          pid: `urn:uuid:${uuid}`,
          ledger_id: (options.prefill && options.prefill.ledger_id) || "manual_ui_edit",
          dwc_basisOfRecord: (options.prefill && options.prefill.dwc_basisOfRecord) || "HumanObservation",
          dwc_recordedBy: "TE Station Manual Editor",
          dcterms_created: new Date().toISOString(),
          uncertainty: (options.prefill && options.prefill.uncertainty) || { value_clarity: 1.0, pdf_quality: 1.0 }
        };
        DATA.records.push(target);
        state.rwAddedIds.add(target.id);
      } else {
        if (!state.rwAddedIds.has(target.id)) state.rwModifiedIds.add(target.id);
      }

      target.material_formula = fm;
      target.research_track = parseOptStr("ed-track") || "Longitudinal Anisotropy";
      target.crystal_system = document.getElementById("ed-csys").value;
      target.sample_form = document.getElementById("ed-sform").value;
      target.space_group = parseOptStr("ed-sg");
      target.point_group = parseOptStr("ed-pg");
      target.material_class = parseOptStr("ed-class") || "other";
      target.property_name = document.getElementById("ed-prop").value;
      target.effect_mechanism = parseOptStr("ed-mech") || "longitudinal_anisotropy";
      target.tensor_component = tc;
      target.unit = un;
      target.value = valNum;
      target.value_uncertainty = parseOptNum("ed-unc");
      target.axis_or_orientation = parseOptStr("ed-axis");
      target.temperature_k = parseOptNum("ed-temp");
      target.magnetic_field_t = parseOptNum("ed-bfield");
      target.tilt_angle_deg = parseOptNum("ed-tilt");
      target.strain_percent = parseOptNum("ed-strain");
      target.method_type = document.getElementById("ed-method").value;
      target.verification_status = document.getElementById("ed-ver").value;
      target.is_compilation = document.getElementById("ed-comp").checked;
      target.first_author = parseOptStr("ed-author");
      const yr = parseOptNum("ed-year");
      target.year = yr !== null ? Math.round(yr) : null;
      target.doi = parseOptStr("ed-doi");
      target.arxiv_id = parseOptStr("ed-arxiv");
      const pgRaw = document.getElementById("ed-page").value.trim();
      target.page = pgRaw === "" ? null : (/^\d+$/.test(pgRaw) ? parseInt(pgRaw, 10) : pgRaw);
      target.original_citation = parseOptStr("ed-origcit");
      target.paper_title = parseOptStr("ed-title");
      target.verbatim_quote = parseOptStr("ed-quote") || "";
      target.notes = parseOptStr("ed-notes");
      target.manual_override = true;

      rwRefreshAllViews();
      showToast(zh
        ? (isNew ? `✅ 已新增记录 #${target.id}` : `✅ 已保存记录 #${target.id} 的修改`)
        : (isNew ? `✅ Added record #${target.id}` : `✅ Saved changes to record #${target.id}`));

      if (options.returnTo === "provenance") {
        openProvenanceDrawer(target, options.fromDossierFormula);
      } else if (options.returnTo === "dossier" && (options.fromDossierFormula || target.material_formula)) {
        openMaterialDossier(options.fromDossierFormula || target.material_formula, state.dossierFormFilter);
      } else {
        closeDrawer();
      }
    });

    document.getElementById("btn-ed-cancel").addEventListener("click", () => {
      if (options.returnTo === "provenance" && existingRec) {
        openProvenanceDrawer(existingRec, options.fromDossierFormula);
      } else if (options.returnTo === "dossier" && options.fromDossierFormula) {
        openMaterialDossier(options.fromDossierFormula, state.dossierFormFilter);
      } else {
        closeDrawer();
      }
    });

    const edDelBtn = document.getElementById("btn-ed-delete");
    if (edDelBtn && existingRec) {
      edDelBtn.addEventListener("click", () => {
        if (deleteRecordById(existingRec.id)) closeDrawer();
      });
    }

    drawer.classList.add("open");
    backdrop.classList.add("open");
  }

  // ========================================================================
  // TAB 2: Material Dossiers — Classified by Material Type & Condition Tensors
  // ========================================================================

  const MATERIAL_CATEGORIES = [
    { id: "single_crystal", zh: "单晶", en: "Single Crystal" },
    { id: "2d_layered", zh: "二维 / 层状", en: "2D & Layered" },
    { id: "thin_film", zh: "薄膜", en: "Thin Film" },
    { id: "multilayer", zh: "多层膜 / 异质结", en: "Multilayer / ATML" },
    { id: "polycrystal_composite", zh: "多晶 / 复合", en: "Polycrystal / Composite" },
    { id: "magnetic_topo", zh: "磁性 / 拓扑", en: "Magnetic / Topological" },
    { id: "semiconductor_bulk", zh: "半导体", en: "Semiconductor" },
    { id: "all", zh: "全部材料", en: "All Materials" }
  ];

  const LAYERED_2D_FORMULAS = new Set([
    "MoS2","MoSe2","WS2","WSe2","ZrS2","ZrSe2","HfS2","HfSe2",
    "GeS","GeSe","GeS2","GeSe2","SnS","SnSe","β-PdS2","β-PdSe2","β-PdTe2",
    "CrPS4","CoNb3S6","EuCd2As2","NaSn2As2","YbMnBi2"
  ]);

  function getMaterialCategories(m) {
    const fm = m.material_formula || "";
    const forms = new Set(m.sample_forms || []);
    const cls = m.primary_class || "";
    const cats = new Set();
    if (forms.has("single_crystal")) cats.add("single_crystal");
    if (forms.has("tilted_multilayer") || cls === "multilayer") cats.add("multilayer");
    if (forms.has("thin_film") && cls !== "multilayer") cats.add("thin_film");
    if (forms.has("polycrystal") || forms.has("textured_polycrystal") || forms.has("eutectic_composite") || cls === "composite_eutectic") {
      cats.add("polycrystal_composite");
    }
    const is2D =
      cls === "layered_oxide" ||
      /(graphene|graphyne|graphdiyne|graphenylene|germanene|janus|pentagonal|c-bpn|cbn)/i.test(fm) ||
      LAYERED_2D_FORMULAS.has(fm);
    if (is2D) cats.add("2d_layered");
    if (["ferromagnet", "antiferromagnet", "topological_magnet"].includes(cls)) cats.add("magnetic_topo");
    if (cls === "semiconductor") cats.add("semiconductor_bulk");
    return cats;
  }

  function getRecordConditionBucket(r) {
    const b = r.magnetic_field_t;
    const th = r.tilt_angle_deg;
    const st = r.strain_percent;
    const mech = r.effect_mechanism || "";
    if (b !== null && b !== undefined && b !== 0) return "b_nonzero";
    if (st !== null && st !== undefined && st !== 0) return "ext";
    if (th !== null && th !== undefined && th !== 0) return "ext";
    if (mech === "tunneling_magneto_seebeck" || mech === "spin_valve_magneto_seebeck") return "ext";
    if (b === null || b === undefined) return "b_unspec";
    return "b_zero";
  }

  function getParamGroup(r) {
    const p = r.property_name || "";
    if (["seebeck_coefficient", "transverse_seebeck_coefficient", "anomalous_nernst_thermopower", "nernst_thermopower", "seebeck_anisotropy_difference", "seebeck_over_t"].includes(p)) {
      return "S";
    }
    if (p === "thermal_conductivity") return "kappa";
    if (p === "electrical_resistivity" || p === "electrical_conductivity") return "rho_sigma";
    if (p === "zt" || p === "transverse_zt") return "ZT";
    return "other";
  }

  const PARAM_GROUP_META = [
    { key: "S", sym: "<i>S</i>" },
    { key: "kappa", sym: "<i>κ</i>" },
    { key: "rho_sigma", sym: "<i>ρ</i>/<i>σ</i>" },
    { key: "ZT", sym: "<i>ZT</i>" },
    { key: "other", sym: "···" }
  ];

  function extractShortAxisTag(r) {
    const axis = (r.axis_or_orientation || "").toLowerCase();
    const comp = (r.tensor_component || "").toLowerCase();
    if (!axis) return "";
    if (axis.includes("trigonal")) return "Trigonal";
    if (axis.includes("binary")) return "Binary";
    if (axis.includes("bisectrix")) return "Bisectrix";
    if (axis.includes("cross-plane") || axis.includes("out-of-plane")) return "Out-of-Plane";
    if (axis.includes("in-plane")) return "In-Plane";
    if (axis.includes("zigzag")) return "Zigzag";
    if (axis.includes("armchair")) return "Armchair";
    if ((axis.includes("polycrystal") || axis.includes("isotropic")) && !comp.includes("iso") && !comp.includes("poly")) return "Poly";
    if (/\b(?:a-axis|along a|parallel to a|\|\|\s*a|\[100\])\b/.test(axis) && !/(?:^|_)a(?:a)?$/.test(comp)) return "a-axis";
    if (/\b(?:b-axis|along b|parallel to b|\|\|\s*b|\[010\])\b/.test(axis) && !/(?:^|_)b(?:b)?$/.test(comp)) return "b-axis";
    if (/\b(?:c-axis|along c|parallel to c|\|\|\s*c|\[001\])\b/.test(axis) && !/(?:^|_)c(?:c)?$/.test(comp)) return "c-axis";
    return "";
  }

  function formatCompactUnit(u) {
    if (!u || u === "dimensionless") return "";
    return formatUnitDisplay(u);
  }

  // MATERIAL_PROFILES is populated dynamically by rebuildDerivedData()

  function pickRepresentativeRecords(recs, maxItems) {
    // Deduplicate by (tensor_component, shortAxis, field/angle/strain) preferring T ~ 300 K
    const byKey = new Map();
    recs.forEach((r) => {
      if (r.value === null || r.value === undefined) return;
      const ax = extractShortAxisTag(r);
      const condSig = `${r.magnetic_field_t ?? ""}|${r.tilt_angle_deg ?? ""}|${r.strain_percent ?? ""}`;
      const key = `${r.tensor_component}||${ax}||${condSig}`;
      const prev = byKey.get(key);
      const score = (rec) => {
        let base = 500;
        if (rec.temperature_k === 300) base = 0;
        else if (rec.temperature_k !== null) base = Math.abs(rec.temperature_k - 300);
        // For Pure Bi 300 K zero-field S_zz on Material Card, prefer Yim & Amith (1972) (-105.78 uV/K)
        if (
          rec.material_formula === "Bi" &&
          rec.tensor_component === "S_zz" &&
          rec.magnetic_field_t === 0 &&
          rec.temperature_k === 300 &&
          String(rec.notes || "").includes("BI-YIM1972-FIG2C-S-ZZ-300K")
        ) {
          return base - 0.5;
        }
        return base;
      };
      if (!prev || score(r) < score(prev)) {
        byKey.set(key, r);
      }
    });
    const list = Array.from(byKey.values());
    list.sort((a, b) => {
      const ta = a.temperature_k === 300 ? 0 : 1;
      const tb = b.temperature_k === 300 ? 0 : 1;
      if (ta !== tb) return ta - tb;
      return Math.abs(b.value) - Math.abs(a.value);
    });
    return {
      items: list.slice(0, maxItems),
      overflow: Math.max(0, list.length - maxItems)
    };
  }

  function renderConditionRowsHTML(recs, condMode, maxGroups) {
    const grouped = { S: [], kappa: [], rho_sigma: [], ZT: [], other: [] };
    recs.forEach((r) => {
      grouped[getParamGroup(r)].push(r);
    });

    const rows = [];
    for (const meta of PARAM_GROUP_META) {
      const gRecs = grouped[meta.key];
      if (!gRecs || gRecs.length === 0) continue;
      if (meta.key === "other" && rows.length >= 3) continue;
      if (rows.length >= maxGroups) break;

      const { items: picked, overflow } = pickRepresentativeRecords(gRecs, 4);
      if (picked.length === 0) continue;

      const itemsHtml = picked.map((r) => {
        const axTag = extractShortAxisTag(r);
        const unitTxt = formatCompactUnit(r.unit);
        const signPrefix = (r.is_signed_polarity && r.value > 0) ? "+" : "";
        const valColor = r.is_signed_polarity && r.value !== 0
          ? (r.value > 0 ? "color:var(--ptype-fg)" : "color:var(--ntype-fg)")
          : "";
        let condTag = "";
        if (condMode === "b_nonzero" && r.magnetic_field_t !== null) {
          condTag = `${r.magnetic_field_t > 0 ? "+" : ""}${formatNum(r.magnetic_field_t)} T`;
        } else if (condMode === "ext") {
          if (r.tilt_angle_deg !== null && r.tilt_angle_deg !== 0) condTag = `θ=${formatNum(r.tilt_angle_deg)}°`;
          else if (r.strain_percent !== null && r.strain_percent !== 0) condTag = `ε=${formatNum(r.strain_percent)}%`;
          else if (r.effect_mechanism && r.effect_mechanism.includes("magneto_seebeck")) condTag = "P/AP";
        } else if (axTag) {
          condTag = axTag;
        }
        const srcTip = r.original_citation
          ? ` · ${r.original_citation.split(",")[0]}`
          : (r.first_author ? ` · ${r.first_author} (${r.year || ""})` : "");
        return `<span class="mat-datum" title="${esc((r.axis_or_orientation || r.tensor_component) + (r.temperature_k !== null ? ` @ ${r.temperature_k} K` : "") + srcTip)}">
          <span class="tensor-sym" style="font-size:12px">${formatTensorHTML(r.tensor_component)}</span>
          <span class="mat-datum-val" style="${valColor}">${signPrefix}${formatNum(r.value)}</span>
          ${unitTxt ? `<span class="mat-datum-unit">${esc(unitTxt)}</span>` : ""}
          ${condTag ? `<span class="mat-axis-tag">${esc(condTag)}</span>` : ""}
        </span>`;
      }).join("") + (overflow > 0 ? `<span class="mat-more-badge" title="${overflow} more">+${overflow}</span>` : "");

      rows.push(`<div class="mat-param-row">
        <span class="mat-param-key">${meta.sym}</span>
        <div class="mat-param-items">${itemsHtml}</div>
      </div>`);
    }
    return rows.join("");
  }

  function renderMaterialCategoryTabs() {
    const bar = document.getElementById("mat-cat-bar");
    if (!bar) return;
    bar.innerHTML = MATERIAL_CATEGORIES.map((cat) => {
      const cnt = cat.id === "all"
        ? DATA.materials.length
        : DATA.materials.filter((m) => MATERIAL_PROFILES[m.material_formula].categories.has(cat.id)).length;
      const label = state.lang === "zh" ? `${cat.en} · ${cat.zh}` : cat.en;
      const active = state.matCategory === cat.id ? "active" : "";
      return `<button class="mat-cat-tab ${active}" role="tab" aria-selected="${active ? "true" : "false"}" data-mat-cat="${cat.id}">
        <span>${esc(label)}</span>
        <span class="mat-cat-cnt">${cnt}</span>
      </button>`;
    }).join("");

    bar.querySelectorAll(".mat-cat-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.matCategory = btn.getAttribute("data-mat-cat");
        renderMaterialCategoryTabs();
        renderMaterialsTab();
      });
    });
  }

  function renderMaterialsTab() {
    renderMaterialCategoryTabs();
    const grid = document.getElementById("materials-grid");
    if (!grid) return;
    const q = state.matSearch.trim().toLowerCase();
    const cat = state.matCategory;

    let list = DATA.materials.filter((m) => {
      const prof = MATERIAL_PROFILES[m.material_formula];
      if (cat !== "all" && !prof.categories.has(cat)) return false;
      if (state.matFlags.hasB && !prof.hasB) return false;
      if (state.matFlags.hasExt && !prof.hasExt) return false;
      if (state.matFlags.goniopolar && !prof.isZeroFieldGoniopolar) return false;
      if (q) {
        const mrecs = RECORDS_BY_MATERIAL[m.material_formula] || [];
        const axes = mrecs.map((r) => `${r.tensor_component || ""} ${r.axis_or_orientation || ""}`).join(" ");
        const hay = `${m.material_formula} ${m.primary_class} ${m.crystal_system} ${m.space_group || ""} ${m.elements.join(" ")} ${axes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = list.slice().sort((a, b) => {
      if (state.matSort === "alpha") return a.material_formula.localeCompare(b.material_formula);
      if (state.matSort === "records") return b.record_count - a.record_count || a.material_formula.localeCompare(b.material_formula);
      const pa = MATERIAL_PROFILES[a.material_formula];
      const pb = MATERIAL_PROFILES[b.material_formula];
      return pb.richnessScore - pa.richnessScore || b.record_count - a.record_count || a.material_formula.localeCompare(b.material_formula);
    });

    document.getElementById("mat-shown-count").textContent = `${list.length} / ${DATA.materials.length}`;

    if (list.length === 0) {
      grid.innerHTML = `<div class="panel-card" style="grid-column:1/-1;text-align:center;padding:36px;color:var(--text-muted)">
        ${state.lang === "zh" ? "当前分类与筛选条件下暂无材料，请切换分类选项卡或放宽筛选。" : "No materials match the active category and filters."}
      </div>`;
      return;
    }

    grid.innerHTML = list.map((m) => {
      const prof = MATERIAL_PROFILES[m.material_formula];
      const b0 = prof.buckets.b_zero;
      const bnz = prof.buckets.b_nonzero;
      const bun = prof.buckets.b_unspec;
      const ext = prof.buckets.ext;

      const tempsOf = (arr) => {
        const ts = [...new Set(arr.map((r) => r.temperature_k).filter((t) => t !== null))].sort((x, y) => x - y);
        if (ts.length === 0) return "";
        if (ts.length === 1) return `${formatNum(ts[0])} K`;
        return `${formatNum(ts[0])}–${formatNum(ts[ts.length - 1])} K`;
      };

      let condHtml = "";
      if (b0.length > 0) {
        const rows = renderConditionRowsHTML(b0, "b_zero", 4);
        const tStr = tempsOf(b0);
        if (rows) {
          condHtml += `<div class="mat-cond-block">
            <div class="mat-cond-head">
              <span><span class="math-expr"><i>B</i> = 0</span> ${state.lang === "zh" ? "本征热电张量" : "Intrinsic Tensor"}</span>
              ${tStr ? `<span class="mono" style="font-size:10.5px;color:var(--text-muted)">${esc(tStr)}</span>` : ""}
            </div>
            <div class="mat-param-list">${rows}</div>
          </div>`;
        }
      }

      if (bnz.length > 0) {
        const rows = renderConditionRowsHTML(bnz, "b_nonzero", 2);
        const tStr = tempsOf(bnz);
        if (rows) {
          condHtml += `<div class="mat-cond-block cond-bnonzero">
            <div class="mat-cond-head">
              <span><span class="math-expr"><i>B</i> ≠ 0</span> ${state.lang === "zh" ? "磁场调控张量" : "Finite-Field Tensor"}</span>
              ${tStr ? `<span class="mono" style="font-size:10.5px;color:var(--text-muted)">${esc(tStr)}</span>` : ""}
            </div>
            <div class="mat-param-list">${rows}</div>
          </div>`;
        }
      }

      if (ext.length > 0) {
        const rows = renderConditionRowsHTML(ext, "ext", 2);
        const hasTilt = ext.some((r) => r.tilt_angle_deg !== null && r.tilt_angle_deg !== 0);
        const hasStrain = ext.some((r) => r.strain_percent !== null && r.strain_percent !== 0);
        const extTitle = hasTilt && hasStrain
          ? (state.lang === "zh" ? `倾角 / 应变 (<span class="math-expr"><i>θ</i>, <i>ε</i></span>)` : `Tilt / Strain (<span class="math-expr"><i>θ</i>, <i>ε</i></span>)`)
          : hasTilt
            ? (state.lang === "zh" ? `晶体倾角 (<span class="math-expr"><i>θ</i> ≠ 0</span>)` : `Tilted Cut (<span class="math-expr"><i>θ</i> ≠ 0</span>)`)
            : hasStrain
              ? (state.lang === "zh" ? `应变调控 (<span class="math-expr"><i>ε</i> ≠ 0</span>)` : `Strained (<span class="math-expr"><i>ε</i> ≠ 0</span>)`)
              : (state.lang === "zh" ? "磁化构型 / 其他条件 (P·AP)" : "Magnetic Config / Other");
        if (rows) {
          condHtml += `<div class="mat-cond-block cond-ext">
            <div class="mat-cond-head">
              <span>${extTitle}</span>
              <span class="mono" style="font-size:10.5px;color:var(--text-muted)">${ext.length}</span>
            </div>
            <div class="mat-param-list">${rows}</div>
          </div>`;
        }
      }

      const csys = m.crystal_system && m.crystal_system !== "unknown" ? esc(m.crystal_system) : "";
      const sgList = Array.isArray(m.space_groups) && m.space_groups.length > 0
        ? m.space_groups.map(formatSpaceGroupHTML).join(", ")
        : (m.space_group ? formatSpaceGroupHTML(m.space_group) : "");
      const pgHtml = m.point_group ? `PG ${formatSpaceGroupHTML(m.point_group)}` : "";
      const formLabels = (m.sample_forms || []).map((sf) => esc(getSampleFormMeta(sf)[state.lang])).join(" / ");
      const metaBits = [csys, sgList, pgHtml, m.primary_class ? esc(m.primary_class) : "", formLabels].filter(Boolean);

      return `<div class="mat-card" data-formula="${esc(m.material_formula)}">
        <div class="mat-card-top">
          <div class="mat-title-wrap">
            <div class="mat-title">${formatFormulaHTML(m.material_formula)}</div>
            <span class="mat-meta-line">${metaBits.join(" · ")}</span>
          </div>
          <div class="mat-top-badges">
            ${renderReviewBadgeHTML(m.verification_status)}
            ${prof.isZeroFieldGoniopolar ? `<span class="badge badge-goniopolar" title="Zero-field opposite-polarity principal axes"><i>p</i>×<i>n</i></span>` : ""}
            <span class="badge mono">${m.record_count}</span>
          </div>
        </div>
        <div class="mat-cond-stack">${condHtml}</div>
        <div class="mat-card-foot">
          <span>${m.paper_count} ${state.lang === "zh" ? "篇溯源文献" : (m.paper_count > 1 ? "source papers" : "source paper")}</span>
          <span style="color:var(--accent-primary);font-weight:500">${state.lang === "zh" ? "完整张量档案 →" : "Full Tensor Dossier →"}</span>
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

  const TENSOR_PROP_GROUPS = [
    {
      key: "S",
      symHtml: `<span class="math-expr"><b><i>S</i></b></span>`,
      zh: "塞贝克 / 能斯特张量 𝐒",
      en: "Seebeck / Nernst Tensor S",
      props: new Set(["seebeck_coefficient", "transverse_seebeck_coefficient", "anomalous_nernst_thermopower", "nernst_thermopower"])
    },
    {
      key: "kappa",
      symHtml: `<span class="math-expr"><b><i>κ</i></b></span>`,
      zh: "热导率张量 𝜿",
      en: "Thermal Conductivity κ",
      props: new Set(["thermal_conductivity"])
    },
    {
      key: "rho",
      symHtml: `<span class="math-expr"><b><i>ρ</i></b></span>`,
      zh: "电阻率张量 𝝆",
      en: "Electrical Resistivity ρ",
      props: new Set(["electrical_resistivity"])
    },
    {
      key: "sigma",
      symHtml: `<span class="math-expr"><b><i>σ</i></b></span>`,
      zh: "电导率张量 𝝈",
      en: "Electrical Conductivity σ",
      props: new Set(["electrical_conductivity"])
    },
    {
      key: "ZT",
      symHtml: `<span class="math-expr"><b><i>ZT</i></b></span>`,
      zh: "热电优值 𝐙𝐓",
      en: "Figure of Merit ZT",
      props: new Set(["zt", "transverse_zt"])
    }
  ];

  const TENSOR_IDX_LABELS = [
    ["xx", "xy", "xz"],
    ["yx", "yy", "yz"],
    ["zx", "zy", "zz"]
  ];

  function mapRecordToTensorCells(r) {
    const comp = (r.tensor_component || "").toLowerCase();
    const axis = (r.axis_or_orientation || "").toLowerCase();
    const prop = r.property_name || "";
    const isTransverse =
      prop === "transverse_seebeck_coefficient" ||
      prop === "anomalous_nernst_thermopower" ||
      prop === "nernst_thermopower" ||
      prop === "transverse_zt";

    // 1. Explicit off-diagonal components
    if (/(?:^|_)yx(?:$|_|t|\/)/.test(comp) || /(?:^|_)ba(?:$|_|\/)/.test(comp)) return { cell: [1, 0], inPlane: false };
    if (/(?:^|_)xz(?:$|_|\/)/.test(comp) || /(?:^|_)ac(?:$|_|\/)/.test(comp)) return { cell: [0, 2], inPlane: false };
    if (/(?:^|_)zx(?:$|_|\/)/.test(comp) || /(?:^|_)ca(?:$|_|\/)/.test(comp)) return { cell: [2, 0], inPlane: false };
    if (/(?:^|_)yz(?:$|_|\/)/.test(comp) || /(?:^|_)bc(?:$|_|\/)/.test(comp)) return { cell: [1, 2], inPlane: false };
    if (/(?:^|_)zy(?:$|_|\/)/.test(comp) || /(?:^|_)cb(?:$|_|\/)/.test(comp)) return { cell: [2, 1], inPlane: false };
    if (/(?:^|_)xy(?:$|_|t|\/)/.test(comp) || isTransverse) return { cell: [0, 1], inPlane: false };

    // 2. Explicit principal diagonal axes (z/c/trigonal/out-of-plane -> (2,2))
    if (
      axis.includes("trigonal") ||
      axis.includes("out-of-plane") || axis.includes("cross-plane") ||
      comp.includes("out_of_plane") || comp.includes("cross_plane") || comp.includes("perp") ||
      /(?:^|_)(?:zz|cc|c|z)(?:$|_)/.test(comp) ||
      /\b(?:c-axis|along c|parallel to c|\|\|\s*c|\[001\])\b/.test(axis)
    ) {
      return { cell: [2, 2], inPlane: false };
    }

    // (y/b/bisectrix/armchair -> (1,1))
    if (
      axis.includes("bisectrix") || axis.includes("armchair") || comp.includes("armchair") ||
      /(?:^|_)(?:yy|bb|b|y)(?:$|_)/.test(comp) ||
      /\b(?:b-axis|along b|parallel to b|\|\|\s*b|\[010\])\b/.test(axis)
    ) {
      return { cell: [1, 1], inPlane: false };
    }

    // (in-plane / ab-plane -> (0,0) and uniaxial-equivalent (1,1))
    if (
      axis.includes("in-plane") || comp.includes("in_plane") || comp.includes("in-plane") ||
      /(?:^|_)ab(?:$|_)/.test(comp) || comp.includes("parallel") || axis.includes("basal")
    ) {
      return { cell: [0, 0], inPlane: true };
    }

    // (x/a/binary/zigzag -> (0,0))
    if (
      axis.includes("binary") || axis.includes("zigzag") || comp.includes("zigzag") ||
      /(?:^|_)(?:xx|aa|a|x)(?:$|_)/.test(comp) ||
      /\b(?:a-axis|along a|parallel to a|\|\|\s*a|\[100\])\b/.test(axis)
    ) {
      return { cell: [0, 0], inPlane: false };
    }

    // Fallback (isotropic / polycrystal / unspecified diagonal -> (0,0))
    return { cell: [0, 0], inPlane: false };
  }

  function renderDossierTensorMatrix(m, formula, filteredRecs, selectedGroupKey, fieldMode) {
    const card = document.getElementById("dossier-tensor-card");
    if (!card) return;

    const hasBNonZero = filteredRecs.some((r) => r.magnetic_field_t !== null && r.magnetic_field_t !== 0);
    const hasBZero = filteredRecs.some((r) => r.magnetic_field_t === 0);
    let activeField = fieldMode || state.dossierTensorField || "all";
    if (activeField === "b_nonzero" && !hasBNonZero) activeField = "all";
    if (activeField === "b_zero" && !hasBZero) activeField = "all";
    state.dossierTensorField = activeField;

    const fieldRecs = filteredRecs.filter((r) => {
      if (activeField === "b_zero") return r.magnetic_field_t === 0;
      if (activeField === "b_nonzero") return r.magnetic_field_t !== null && r.magnetic_field_t !== 0;
      return true;
    });

    const availGroups = TENSOR_PROP_GROUPS.map((g) => ({
      ...g,
      recs: fieldRecs.filter((r) => g.props.has(r.property_name) && r.value !== null && r.value !== undefined)
    })).filter((g) => g.recs.length > 0);

    if (availGroups.length === 0) {
      card.style.display = "none";
      card.innerHTML = "";
      return;
    }

    const activeGroup = availGroups.find((g) => g.key === selectedGroupKey) || availGroups[0];
    state.dossierTensorGroup = activeGroup.key;

    // Build 3x3 cell buckets
    const grid = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => []));
    const inPlaneFlag = { has00: false };

    activeGroup.recs.forEach((r) => {
      const mapped = mapRecordToTensorCells(r);
      const [ri, ci] = mapped.cell;
      grid[ri][ci].push(r);
      if (ri === 0 && ci === 0 && mapped.inPlane) inPlaneFlag.has00 = true;
    });

    // Pick best representative per cell (respect activeField preference, then T closest to 300K, then largest |value|)
    const pickBest = (arr) => {
      if (!arr || arr.length === 0) return null;
      const sorted = arr.slice().sort((a, b) => {
        if (activeField === "b_nonzero") {
          const ma = Math.abs(Number(a.magnetic_field_t) || 0);
          const mb = Math.abs(Number(b.magnetic_field_t) || 0);
          if (ma !== mb) return mb - ma;
        } else {
          const ba = a.magnetic_field_t === 0 ? 0 : (a.magnetic_field_t === null ? 1 : 2);
          const bb = b.magnetic_field_t === 0 ? 0 : (b.magnetic_field_t === null ? 1 : 2);
          if (ba !== bb) return ba - bb;
        }
        const ta = a.temperature_k !== null ? Math.abs(a.temperature_k - 300) : 500;
        const tb = b.temperature_k !== null ? Math.abs(b.temperature_k - 300) : 500;
        if (ta !== tb) return ta - tb;
        return Math.abs(b.value) - Math.abs(a.value);
      });
      return { rec: sorted[0], count: sorted.length };
    };

    const csys = (m.crystal_system || "").toLowerCase();
    const isUniaxial = ["rhombohedral", "trigonal", "tetragonal", "hexagonal"].includes(csys);
    const isHighSymDiag = ["rhombohedral", "trigonal", "tetragonal", "hexagonal", "orthorhombic", "cubic"].includes(csys);
    const applyZeroFieldSym = activeField !== "b_nonzero";

    const cells = Array.from({ length: 3 }, (_, r) =>
      Array.from({ length: 3 }, (_, c) => {
        const picked = pickBest(grid[r][c]);
        return picked ? { ...picked, isSym: false, symNote: "" } : null;
      })
    );

    // Uniaxial crystal symmetry: S_xx = S_yy (in-plane)
    if (applyZeroFieldSym && (isUniaxial || inPlaneFlag.has00)) {
      if (cells[0][0] && !cells[1][1]) {
        cells[1][1] = { rec: cells[0][0].rec, count: 1, isSym: true, symNote: "= xx" };
      } else if (cells[1][1] && !cells[0][0]) {
        cells[0][0] = { rec: cells[1][1].rec, count: 1, isSym: true, symNote: "= yy" };
      }
    }

    const tabsHtml = availGroups.map((g) => `
      <button class="tensor-prop-tab ${g.key === activeGroup.key ? "active" : ""}" type="button" data-tensor-group="${g.key}">
        ${g.symHtml} <span style="opacity:0.7;font-size:10.5px">(${g.recs.length})</span>
      </button>
    `).join("");

    const fieldPillsHtml = hasBNonZero ? `
      <div class="tensor-field-pills">
        <button class="filter-pill ${activeField === "all" ? "active" : ""}" type="button" data-tensor-field="all">${state.lang === "zh" ? "全部磁场" : "All B"}</button>
        ${hasBZero ? `<button class="filter-pill ${activeField === "b_zero" ? "active" : ""}" type="button" data-tensor-field="b_zero"><span class="math-expr"><i>B</i> = 0</span></button>` : ""}
        <button class="filter-pill ${activeField === "b_nonzero" ? "active" : ""}" type="button" data-tensor-field="b_nonzero"><span class="math-expr"><i>B</i> ≠ 0</span></button>
      </div>
    ` : "";

    let cellsHtml = "";
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const isDiag = r === c;
        const idxLbl = TENSOR_IDX_LABELS[r][c];
        const cell = cells[r][c];
        if (cell) {
          const rec = cell.rec;
          const unitTxt = formatCompactUnit(rec.unit);
          const signPrefix = (rec.is_signed_polarity && rec.value > 0) ? "+" : "";
          const polCls = rec.is_signed_polarity && rec.value !== 0
            ? (rec.value > 0 ? "is-ptype" : "is-ntype")
            : "";
          const metaBits = [];
          if (cell.isSym && cell.symNote) metaBits.push(cell.symNote);
          if (rec.temperature_k !== null) metaBits.push(`${formatNum(rec.temperature_k)} K`);
          if (rec.magnetic_field_t !== null && rec.magnetic_field_t !== 0) {
            metaBits.push(`B=${rec.magnetic_field_t > 0 ? "+" : ""}${formatNum(rec.magnetic_field_t)}T`);
          } else if (rec.magnetic_field_t === 0 && !isDiag) {
            metaBits.push("B=0");
          }
          if (!cell.isSym && cell.count > 1) metaBits.push(`+${cell.count - 1}`);
          const titleTip = `${rec.tensor_component}${rec.axis_or_orientation ? " · " + rec.axis_or_orientation : ""} (${rec.first_author || ""} ${rec.year || ""})`;
          cellsHtml += `<div class="tensor-cell has-val ${isDiag ? "is-diag" : ""} ${cell.isSym ? "is-sym" : ""} ${polCls}" data-tensor-rec="${rec.id}" title="${esc(titleTip)}">
            <span class="tensor-cell-idx">${idxLbl}</span>
            <div class="tensor-cell-val">${signPrefix}${formatNum(rec.value)}${unitTxt ? ` <span class="tensor-cell-unit">${esc(unitTxt)}</span>` : ""}</div>
            <div class="tensor-cell-meta">${esc(metaBits.join(" · "))}</div>
          </div>`;
        } else {
          const symZero = applyZeroFieldSym && !isDiag && isHighSymDiag;
          cellsHtml += `<div class="tensor-cell ${isDiag ? "is-diag" : ""} is-empty ${symZero ? "is-sym" : ""}" title="${symZero ? "Zero by B=0 crystal point-group symmetry" : "No measurement recorded"}">
            <span class="tensor-cell-idx">${idxLbl}</span>
            <div class="tensor-cell-val">${symZero ? "0" : "—"}</div>
            <div class="tensor-cell-meta">${symZero ? (state.lang === "zh" ? "B=0 对称禁戒" : "B=0 sym.") : ""}</div>
          </div>`;
        }
      }
    }

    // Build crystallographic axis legend footer
    const sgListHtml = Array.isArray(m.space_groups) && m.space_groups.length > 0
      ? m.space_groups.map(formatSpaceGroupHTML).join(", ")
      : (m.space_group ? formatSpaceGroupHTML(m.space_group) : "");
    const pgHtml = m.point_group ? formatSpaceGroupHTML(m.point_group) : "";
    let axisNoteHtml = "";
    if (activeField === "b_nonzero") {
      const symInfo = [csys !== "unknown" ? csys : "", sgListHtml, pgHtml ? `PG ${pgHtml}` : ""].filter(Boolean).join(" · ");
      axisNoteHtml = state.lang === "zh"
        ? `<strong>外加磁场张量 (<span class="math-expr"><i>B</i> ≠ 0</span>)</strong>${symInfo ? ` (${symInfo})` : ""}: 磁场破缺时间反演对称性，允许非对角能斯特 / 磁热电分量（点击单元格核验原文）`
        : `<strong>Finite-Field Tensor (<span class="math-expr"><i>B</i> ≠ 0</span>)</strong>${symInfo ? ` (${symInfo})` : ""}: Finite magnetic field breaks time-reversal symmetry, permitting off-diagonal Nernst / magneto-Seebeck components.`;
    } else if (isUniaxial) {
      const symInfo = [csys, sgListHtml, pgHtml ? `PG ${pgHtml}` : ""].filter(Boolean).join(" · ");
      axisNoteHtml = state.lang === "zh"
        ? `<strong>晶轴约定</strong> (${symInfo}): <span class="math-expr"><i>x</i>, <i>y</i></span> = 面内 (<span class="math-expr"><i>a</i>, <i>b</i></span>, 单轴对称 <span class="math-expr"><i>xx</i> = <i>yy</i></span>) · <span class="math-expr"><i>z</i></span> = <span class="math-expr"><i>c</i></span> 轴 (面外 / 唯一高次轴)`
        : `<strong>Crystal Axes</strong> (${symInfo}): <span class="math-expr"><i>x</i>, <i>y</i></span> = in-plane (<span class="math-expr"><i>a</i>, <i>b</i></span>, uniaxial <span class="math-expr"><i>xx</i> = <i>yy</i></span>) · <span class="math-expr"><i>z</i></span> = <span class="math-expr"><i>c</i></span>-axis (out-of-plane / unique axis)`;
    } else {
      const symInfo = [csys !== "unknown" ? csys : "", sgListHtml, pgHtml ? `PG ${pgHtml}` : ""].filter(Boolean).join(" · ");
      axisNoteHtml = state.lang === "zh"
        ? `<strong>晶轴约定</strong>${symInfo ? ` (${symInfo})` : ""}: <span class="math-expr"><i>x</i></span> = <span class="math-expr"><i>a</i></span> / 面内 · <span class="math-expr"><i>y</i></span> = <span class="math-expr"><i>b</i></span> · <span class="math-expr"><i>z</i></span> = <span class="math-expr"><i>c</i></span> / 面外（点击任意数值单元格核验原文）`
        : `<strong>Crystal Axes</strong>${symInfo ? ` (${symInfo})` : ""}: <span class="math-expr"><i>x</i></span> = <span class="math-expr"><i>a</i></span> / in-plane · <span class="math-expr"><i>y</i></span> = <span class="math-expr"><i>b</i></span> · <span class="math-expr"><i>z</i></span> = <span class="math-expr"><i>c</i></span> / out-of-plane (click any populated cell for verbatim PDF quote)`;
    }

    card.style.display = "block";
    card.innerHTML = `
      <div class="dossier-tensor-head">
        <strong style="font-size:12.5px">📐 ${state.lang === "zh" ? "3×3 二阶热电张量矩阵" : "3×3 Rank-2 Thermoelectric Tensor"} · ${esc(activeGroup[state.lang])}</strong>
        <div class="tensor-prop-tabs">${tabsHtml}</div>
      </div>
      ${fieldPillsHtml ? `<div style="margin-bottom:8px">${fieldPillsHtml}</div>` : ""}
      <div class="tensor-matrix-wrap">
        <div class="tensor-matrix-grid">${cellsHtml}</div>
      </div>
      <div class="tensor-axis-note">${axisNoteHtml}</div>
    `;

    card.querySelectorAll(".tensor-prop-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        renderDossierTensorMatrix(m, formula, filteredRecs, btn.getAttribute("data-tensor-group"), activeField);
      });
    });

    card.querySelectorAll("[data-tensor-field]").forEach((btn) => {
      btn.addEventListener("click", () => {
        renderDossierTensorMatrix(m, formula, filteredRecs, activeGroup.key, btn.getAttribute("data-tensor-field"));
      });
    });

    card.querySelectorAll(".tensor-cell.has-val[data-tensor-rec]").forEach((el) => {
      el.addEventListener("click", () => {
        const rec = DATA.records.find((x) => x.id === parseInt(el.getAttribute("data-tensor-rec"), 10));
        if (rec) openProvenanceDrawer(rec, formula);
      });
    });
  }

  function openMaterialDossier(formula, formFilter) {
    const m = DATA.materials.find((x) => x.material_formula === formula);
    if (!m) return;
    const allMrecs = RECORDS_BY_MATERIAL[formula] || [];
    const prof = MATERIAL_PROFILES[formula];

    state.dossierFormFilter = formFilter || "all";
    state.lastDossierFormula = null;
    const backBtn = document.getElementById("btn-drawer-back");
    if (backBtn) backBtn.style.display = "none";

    const drawer = document.getElementById("provenance-drawer");
    const backdrop = document.getElementById("drawer-backdrop");
    const body = document.getElementById("drawer-body");
    const title = document.getElementById("drawer-title");

    window.history.replaceState(null, "", `#material=${encodeURIComponent(formula)}`);
    title.innerHTML = `🧊 Material Dossier: <span style="color:var(--accent-primary)">${formatFormulaHTML(formula)}</span> ${renderReviewBadgeHTML(m.verification_status)}`;

    // Distinct sample forms for quick filter pills
    const formCounts = {};
    allMrecs.forEach((r) => {
      const g = getSampleFormMeta(r.sample_form).group;
      formCounts[g] = (formCounts[g] || 0) + 1;
    });
    const formGroupsPresent = Object.keys(formCounts);

    const activeRecs = state.dossierFormFilter === "all"
      ? allMrecs
      : allMrecs.filter((r) => getSampleFormMeta(r.sample_form).group === state.dossierFormFilter);

    const activeBuckets = { b_zero: [], b_nonzero: [], b_unspec: [], ext: [] };
    activeRecs.forEach((r) => activeBuckets[getRecordConditionBucket(r)].push(r));

    const buildCondSection = (recs, headerHtml, clsName, showField, extraRightHtml) => {
      if (!recs || recs.length === 0) return "";
      const order = { S: 0, kappa: 1, rho_sigma: 2, ZT: 3, other: 4 };
      const sorted = recs.slice().sort((a, b) =>
        (order[getParamGroup(a)] - order[getParamGroup(b)]) ||
        String(a.tensor_component).localeCompare(String(b.tensor_component))
      );
      return `<div class="dossier-cond-section">
        <div class="dossier-cond-title ${clsName || ""}">
          <span>${headerHtml}</span>
          <span style="display:inline-flex;align-items:center;gap:6px">
            ${extraRightHtml || ""}
            <span class="badge mono">${sorted.length}</span>
          </span>
        </div>
        <div class="table-scroll">
          <table class="data-table" style="font-size:12px">
            <thead>
              <tr>
                <th>Tensor</th>
                <th>${state.lang === "zh" ? "形态" : "Form"}</th>
                <th>Direction / Axis</th>
                <th>Value</th>
                <th>${showField ? "T / Cond." : "T (K)"}</th>
                <th>Ref</th>
                <th class="rw-col-only">${state.lang === "zh" ? "编辑" : "Edit"}</th>
              </tr>
            </thead>
            <tbody>
              ${sorted.map((r) => {
                const sfMeta = getSampleFormMeta(r.sample_form);
                const condBits = [];
                if (r.temperature_k !== null) condBits.push(`${formatNum(r.temperature_k)} K`);
                if (r.magnetic_field_t !== null && r.magnetic_field_t !== 0) condBits.push(`B=${r.magnetic_field_t > 0 ? "+" : ""}${formatNum(r.magnetic_field_t)} T`);
                if (r.tilt_angle_deg !== null && r.tilt_angle_deg !== 0) condBits.push(`θ=${formatNum(r.tilt_angle_deg)}°`);
                if (r.strain_percent !== null && r.strain_percent !== 0) condBits.push(`ε=${formatNum(r.strain_percent)}%`);
                const valColor = r.is_signed_polarity && r.value !== 0
                  ? (r.value > 0 ? "color:var(--ptype-fg)" : "color:var(--ntype-fg)")
                  : "";
                const isVer = r.verification_status === "verified";
                const isMod = state.rwModifiedIds.has(r.id) || state.rwAddedIds.has(r.id);
                return `<tr data-sub-rec="${r.id}" class="${isMod ? "rw-modified" : ""}">
                  <td>
                    <span class="tensor-sym">${formatTensorHTML(r.tensor_component)}</span>
                    <div style="font-size:10.5px;color:var(--text-muted)">${formatPropNameHTML(r.property_name)}</div>
                  </td>
                  <td style="white-space:nowrap"><span class="badge-sf ${sfMeta.cls}">${esc(sfMeta[state.lang])}</span></td>
                  <td class="dossier-axis-cell" title="${esc(r.axis_or_orientation || "")}"><div class="dossier-axis-clamp">${r.axis_or_orientation ? formatAxisHTML(r.axis_or_orientation) : "—"}</div></td>
                  <td class="mono" style="white-space:nowrap">
                    <strong style="${valColor}">${r.is_signed_polarity && r.value > 0 ? "+" : ""}${formatNum(r.value)}</strong>
                    <span style="font-size:11px;color:var(--text-secondary)">${esc(formatCompactUnit(r.unit))}</span>
                  </td>
                  <td class="mono" style="font-size:11px;white-space:nowrap">${condBits.length ? esc(condBits.join(" · ")) : "—"}</td>
                  <td style="white-space:nowrap">${esc(r.first_author || "")} (${r.year || ""})</td>
                  <td class="rw-col-only">
                    <div class="rw-row-actions">
                      <button class="rw-icon-btn" type="button" data-dossier-edit="${r.id}" title="${state.lang === "zh" ? "编辑此记录" : "Edit"}">✏️</button>
                      <button class="rw-icon-btn ${isVer ? "is-verified" : ""}" type="button" data-dossier-verify="${r.id}" title="${state.lang === "zh" ? "切换已核查" : "Toggle verified"}">${isVer ? "✓" : "○"}</button>
                    </div>
                  </td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
    };

    const addBBtnInline = state.readWriteMode
      ? `<button class="btn btn-sm" type="button" data-mat-add-b-trigger="1">➕ ${state.lang === "zh" ? "添加 B ≠ 0" : "Add B ≠ 0"}</button>`
      : "";

    const bNonZeroSectionHtml = activeBuckets.b_nonzero.length > 0
      ? buildCondSection(
          activeBuckets.b_nonzero,
          `<span class="math-expr"><i>B</i> ≠ 0</span> ${state.lang === "zh" ? "外加磁场热电张量" : "Finite Magnetic-Field Tensor"}`,
          "cond-bnonzero",
          true,
          addBBtnInline
        )
      : (state.readWriteMode
          ? `<div class="dossier-empty-b">
              <span>🧲 <span class="math-expr"><i>B</i> ≠ 0</span> ${state.lang === "zh" ? "外加磁场热电张量：当前暂无记录，可点击右侧按钮直接添加。" : "Finite Magnetic-Field Tensor: No records yet — click to add one."}</span>
              <button class="btn btn-sm btn-primary" type="button" data-mat-add-b-trigger="1">➕ ${state.lang === "zh" ? "添加 B ≠ 0 记录" : "Add B ≠ 0 Record"}</button>
            </div>`
          : "");

    const bZeroSectionHtml = buildCondSection(
      activeBuckets.b_zero,
      `<span class="math-expr"><i>B</i> = 0</span> ${state.lang === "zh" ? "本征热电张量 (κ, S, ρ/σ, ZT 等)" : "Intrinsic Zero-Field Tensor (κ, S, ρ/σ, ZT)"}`,
      "",
      false
    );
    const bUnspecSectionHtml = buildCondSection(
      activeBuckets.b_unspec,
      `<span class="math-expr"><i>B</i> = —</span> ${state.lang === "zh" ? "未指定磁场记录 (如 ANE/Nernst/综述汇总)" : "Unspecified Magnetic Field"}`,
      "cond-bunspec",
      true
    );
    const extSectionHtml = buildCondSection(
      activeBuckets.ext,
      state.lang === "zh" ? `其他外部条件 (<span class="math-expr"><i>θ</i></span> 倾角 / <span class="math-expr"><i>ε</i></span> 应变 / 磁化构型)` : `Other External Conditions (Tilt θ / Strain ε / Magnetic Config)`,
      "cond-ext",
      true
    );

    // For Bi, place B != 0 prominently above the long B = 0 table (since full B = 0 tensors live in the Pure Bi Archive)
    const sectionsHtml = formula === "Bi"
      ? (bNonZeroSectionHtml + bZeroSectionHtml + bUnspecSectionHtml + extSectionHtml)
      : (bZeroSectionHtml + bNonZeroSectionHtml + bUnspecSectionHtml + extSectionHtml);

    const sgListHtml = Array.isArray(m.space_groups) && m.space_groups.length > 0
      ? m.space_groups.map(formatSpaceGroupHTML).join(", ")
      : (m.space_group ? formatSpaceGroupHTML(m.space_group) : "");
    const pgHtml = m.point_group ? ` · PG ${formatSpaceGroupHTML(m.point_group)}` : "";

    const formPillsHtml = formGroupsPresent.length > 1
      ? `<div class="dossier-filter-bar">
          <div class="pill-group">
            <button class="filter-pill ${state.dossierFormFilter === "all" ? "active" : ""}" data-dossier-form="all">
              ${state.lang === "zh" ? "全部形态" : "All Forms"} (${allMrecs.length})
            </button>
            ${formGroupsPresent.map((grp) => {
              const meta = getSampleFormMeta(grp);
              return `<button class="filter-pill ${state.dossierFormFilter === grp ? "active" : ""}" data-dossier-form="${esc(grp)}">
                ${esc(meta[state.lang])} (${formCounts[grp]})
              </button>`;
            }).join("")}
          </div>
        </div>`
      : "";

    const biCtaHtml = (formula === "Bi" && DATA.pureBiArchive)
      ? `<div class="bi-dossier-cta">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div>
              <strong style="font-size:13px" data-label-key="bi.dossier.cta.title">⚛️ ${state.lang === "zh" ? "纯 Bi 完整 SCS / CCS 张量档案库（4 篇文献 · 278 条图件数据）" : "Pure Bi SCS / CCS Tensor Archive (4 Papers · 278 Figure-Grounded Records)"}</strong>
              <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px" data-label-key="bi.dossier.cta.sub">
                ${state.lang === "zh"
                  ? `完整 3×3 SCS / CCS 张量矩阵与 Fig. 2(a)–(c) 四文献交互对比均已收录于「纯 Bi 张量档案库」，点击右侧按钮直达查看。`
                  : `Full 3×3 SCS / CCS tensor matrices and interactive Fig. 2(a)–(c) comparisons are available in the dedicated Pure Bi Tensor Archive.`}
              </div>
            </div>
            <button class="btn btn-sm btn-primary" id="btn-open-bi-archive-tab" data-label-key="bi.dossier.cta.btn" type="button">
              🔭 ${state.lang === "zh" ? "进入纯 Bi 张量档案库 →" : "Open Pure Bi Tensor Archive →"}
            </button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <a class="btn btn-sm" href="data/pure_bi/bi_scs_effective_tensors.csv" download>⬇️ SCS 3×3 CSV</a>
            <a class="btn btn-sm" href="data/pure_bi/bi_ccs_intrinsic_tensors.csv" download>⬇️ CCS diag CSV</a>
            <a class="btn btn-sm" href="data/pure_bi/bi_all_4papers_master.csv" download>⬇️ 4 文献总表 CSV</a>
          </div>
        </div>`
      : "";

    const biRefsCardHtml = (formula === "Bi")
      ? (() => {
          const zh = state.lang === "zh";
          const benchmarkRefs = [
            {
              key: "gallo1963",
              tag: "Gallo et al. (1963) · Ref. 30",
              color: "#2b6cb0",
              title: "Transport Properties of Bismuth Single Crystals",
              citation: "C. F. Gallo, B. S. Chandrasekhar, and P. H. Sutter, J. Appl. Phys. 34, 144–152 (1963)",
              doi: "10.1063/1.1729056",
              note: zh ? "CCS 主轴（Binary / Trigonal 三重轴）ρ, κ, S 基准" : "CCS principal-axis (Binary / Trigonal) ρ, κ, S benchmark"
            },
            {
              key: "yim1972",
              tag: "Yim & Amith (1972) · Ref. 28",
              color: "#2f855a",
              title: "Bi–Sb alloys for magneto-thermoelectric and thermomagnetic cooling",
              citation: "W. M. Yim and A. Amith, Solid-State Electron. 15, 1141–1165 (1972)",
              doi: "10.1016/0038-1101(72)90173-6",
              note: zh ? "CCS 主轴（Binary / Trigonal 三重轴）ρ, κ, S 基准" : "CCS principal-axis (Binary / Trigonal) ρ, κ, S benchmark"
            },
            {
              key: "lenoir1996",
              tag: "Lenoir et al. (1996) · Ref. 29",
              color: "#dd6b20",
              title: "Transport properties of Bi-rich Bi–Sb alloys",
              citation: "B. Lenoir, M. Cassart, J.-P. Michenaud, H. Scherrer, and S. Scherrer, J. Phys. Chem. Solids 57, 89–99 (1996)",
              doi: "10.1016/0022-3697(95)00148-4",
              note: zh ? "CCS 主轴 ρ, S 及 Binary 轴 κ 基准（原文献未提及 Trigonal 轴 κ）" : "CCS principal-axis ρ, S & Binary κ benchmark (Trigonal κ not reported)"
            }
          ];
          const primaryRefs = [
            {
              key: "qin2026",
              tag: "Qin et al. (2026) · B = 0 SCS / Tensor Inversion",
              color: "#c82832",
              title: "Determination of Anisotropic Thermoelectric Properties of Bismuth Using a Tensor Inversion Method",
              citation: "X. Qin et al., Chin. Phys. Lett. 43, 020802 (2026)",
              doi: "10.1088/0256-307X/43/2/020802"
            },
            {
              key: "spathelf2022",
              tag: "Spathelf, Fauqué & Behnia (2022) · B ≠ 0 Magneto-Seebeck",
              color: "#7c3aed",
              title: "Magneto-Seebeck effect in bismuth",
              citation: "F. Spathelf, B. Fauqué, and K. Behnia, Phys. Rev. B 105, 235116 (2022)",
              doi: "10.1103/PhysRevB.105.235116"
            }
          ];
          const renderRefItem = (ref) => `
            <div class="bi-ref-item" style="border-left-color:${ref.color}">
              <div class="bi-ref-item-top">
                <strong style="font-size:12px;color:${ref.color}" data-label-key="bi.ref.${ref.key}.tag">${esc(ref.tag)}</strong>
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  <a class="btn btn-sm btn-primary" href="https://doi.org/${encodeURIComponent(ref.doi)}" target="_blank" rel="noopener">DOI ↗</a>
                  <button class="btn btn-sm" type="button" data-copy-doi="${esc(ref.doi)}">📋 ${zh ? "复制 DOI" : "Copy DOI"}</button>
                </div>
              </div>
              <div class="bi-ref-title" data-label-key="bi.ref.${ref.key}.title">${esc(ref.title)}</div>
              <div class="bi-ref-citation" data-label-key="bi.ref.${ref.key}.cit">${esc(ref.citation)}</div>
              <div class="bi-ref-doi-row">
                <span style="font-size:11px;color:var(--text-muted)">DOI:</span>
                <a class="bi-ref-doi-link" href="https://doi.org/${encodeURIComponent(ref.doi)}" target="_blank" rel="noopener">${esc(ref.doi)}</a>
                ${ref.note ? `<span style="font-size:11px;color:var(--text-muted)">· ${esc(ref.note)}</span>` : ""}
              </div>
            </div>`;
          return `<div class="bi-refs-card" id="bi-dossier-refs-card">
            <div class="bi-refs-head">
              <strong style="font-size:13px" data-label-key="bi.dossier.refs.title">📚 ${zh ? "纯 Bi 三篇经典基准文献与 DOI" : "Pure Bi Classic Benchmark Literature & DOIs (3 Papers)"}</strong>
              <span class="badge mono">DOI Verified</span>
            </div>
            <div class="bi-refs-list">
              ${benchmarkRefs.map(renderRefItem).join("")}
            </div>
            <div class="bi-refs-subdivider" data-label-key="bi.dossier.refs.primary">${zh ? "本库直接收录文献 (SCS 反演与外加磁场 B ≠ 0 磁热电)" : "Direct Corpus Source Papers (SCS Tensor Inversion & Finite-Field B ≠ 0)"}</div>
            <div class="bi-refs-list">
              ${primaryRefs.map(renderRefItem).join("")}
            </div>
          </div>`;
        })()
      : "";

    const rwMatToolsHtml = state.readWriteMode
      ? `<div style="display:flex;gap:7px;flex-wrap:wrap">
          <button class="btn btn-sm" id="btn-mat-batch-toggle" type="button">✏️ ${state.lang === "zh" ? "批量编辑材料属性" : "Batch Edit Material"}</button>
          <button class="btn btn-sm" id="btn-mat-verify-all" type="button">✓ ${state.lang === "zh" ? "全部标为已核查" : "Verify All Records"}</button>
          <button class="btn btn-sm btn-primary" id="btn-mat-add-rec" type="button">➕ ${state.lang === "zh" ? "新增该材料记录" : "Add Record"}</button>
          <button class="btn btn-sm" id="btn-mat-add-rec-b" type="button">🧲 ${state.lang === "zh" ? "添加 B ≠ 0 记录" : "Add B ≠ 0 Record"}</button>
        </div>
        <form class="rw-batch-card" id="mat-batch-form" style="display:none">
          <strong style="font-size:12.5px">✏️ ${state.lang === "zh" ? `批量修改 ${formula}（影响全部 ${allMrecs.length} 条记录）` : `Batch Update ${formula} (${allMrecs.length} records)`}</strong>
          <div class="rw-form-grid">
            <div class="rw-field">
              <label for="mb-formula">${state.lang === "zh" ? "化学式 (重命名)" : "Formula"}</label>
              <input class="input" id="mb-formula" value="${esc(m.material_formula)}" />
            </div>
            <div class="rw-field">
              <label for="mb-csys">${state.lang === "zh" ? "晶系" : "Crystal System"}</label>
              <select class="select" id="mb-csys">
                ${["triclinic", "monoclinic", "orthorhombic", "tetragonal", "rhombohedral", "trigonal", "hexagonal", "cubic"].map((c) => `<option value="${c}" ${m.crystal_system === c ? "selected" : ""}>${c}</option>`).join("")}
              </select>
            </div>
            <div class="rw-field">
              <label for="mb-sg">${state.lang === "zh" ? "空间群" : "Space Group"}</label>
              <input class="input mono" id="mb-sg" value="${esc(m.space_group || "")}" />
            </div>
            <div class="rw-field">
              <label for="mb-pg">${state.lang === "zh" ? "点群" : "Point Group"}</label>
              <input class="input mono" id="mb-pg" value="${esc(m.point_group || "")}" />
            </div>
            <div class="rw-field">
              <label for="mb-class">${state.lang === "zh" ? "材料类别" : "Material Class"}</label>
              <input class="input" id="mb-class" value="${esc(m.primary_class || "")}" />
            </div>
            <div class="rw-field">
              <label for="mb-ver">${state.lang === "zh" ? "核查状态" : "Verification Status"}</label>
              <select class="select" id="mb-ver">
                <option value="">${state.lang === "zh" ? "保持各条原状态" : "Keep per-record status"}</option>
                <option value="verified">✓ ${state.lang === "zh" ? "全部已核查" : "All Verified"}</option>
                <option value="needs_manual_review">⚠️ ${state.lang === "zh" ? "全部待核查" : "All Needs Review"}</option>
              </select>
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-sm btn-primary" type="submit">💾 ${state.lang === "zh" ? "应用到全部记录" : "Apply to All"}</button>
            <button class="btn btn-sm" id="btn-mat-batch-cancel" type="button">${state.lang === "zh" ? "收起" : "Close"}</button>
          </div>
        </form>`
      : "";

    body.innerHTML = `
      ${renderReviewBannerHTML(m.verification_status)}
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm btn-primary" id="btn-filter-this-mat">🔍 ${state.lang === "zh" ? "在探索台中精确筛选该材料" : "Exact Filter in Explorer"} (${allMrecs.length})</button>
        <a class="btn btn-sm" href="https://next-gen.materialsproject.org/materials?formula=${encodeURIComponent(formula)}" target="_blank" rel="noopener">Materials Project ↗</a>
      </div>
      ${rwMatToolsHtml}
      ${biCtaHtml}

      <div class="kv-grid">
        <div class="kv-item">
          <div class="kv-k">Crystal System, Space Group &amp; Point Group</div>
          <div class="kv-v">${esc(m.crystal_system)}${sgListHtml ? ` (${sgListHtml})` : ""}${pgHtml}</div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Material Class &amp; Elements</div>
          <div class="kv-v">${esc(m.primary_class)} · <code>${esc(m.elements.join("-"))}</code></div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Sample Forms</div>
          <div class="kv-v" style="display:flex;gap:5px;flex-wrap:wrap">${(m.sample_forms || []).map((sf) => {
            const sm = getSampleFormMeta(sf);
            return `<span class="badge-sf ${sm.cls}">${esc(sm[state.lang])}</span>`;
          }).join("")}</div>
        </div>
        <div class="kv-item">
          <div class="kv-k">Condition Coverage</div>
          <div class="kv-v mono" style="font-size:11.5px">
            <span class="math-expr"><i>B</i>=0</span> (${prof.buckets.b_zero.length}) ·
            <span class="math-expr"><i>B</i>≠0</span> (${prof.buckets.b_nonzero.length})${prof.buckets.ext.length > 0 ? ` · <span class="math-expr"><i>θ</i>/<i>ε</i></span> (${prof.buckets.ext.length})` : ""}
          </div>
        </div>
      </div>

      ${formPillsHtml}

      ${formula === "Bi"
        ? biRefsCardHtml
        : `<div class="dossier-tensor-card" id="dossier-tensor-card" style="display:none"></div>`}

      <div style="font-size:11.5px;color:var(--text-muted)">
        ${formula === "Bi"
          ? (state.lang === "zh" ? "点击下方任意参数行，即可核验原文 PDF 页码与逐字引文；完整 3×3 张量矩阵请点击上方进入「纯 Bi 张量档案库」。" : "Click any measurement row below for verbatim PDF quotes; open the Pure Bi Tensor Archive above for full 3×3 tensor matrices.")
          : (state.lang === "zh" ? "点击上方张量矩阵单元格或下方任意参数行，即可核验原文 PDF 页码与逐字引文。" : "Click any populated tensor cell above or measurement row below to inspect its verbatim PDF quote.")}
      </div>

      ${sectionsHtml}
    `;

    if (formula !== "Bi") {
      renderDossierTensorMatrix(m, formula, activeRecs, state.dossierTensorGroup, state.dossierTensorField);
    }

    body.querySelectorAll("[data-copy-doi]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const doi = btn.getAttribute("data-copy-doi");
        copyText(doi);
        showToast(state.lang === "zh" ? `已复制 DOI: ${doi}` : `Copied DOI: ${doi}`);
      });
    });

    body.querySelectorAll("[data-dossier-form]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openMaterialDossier(formula, btn.getAttribute("data-dossier-form"));
      });
    });

    const openBiTabBtn = document.getElementById("btn-open-bi-archive-tab");
    if (openBiTabBtn) {
      openBiTabBtn.addEventListener("click", () => {
        closeDrawer();
        switchTab("bi-archive");
        window.history.replaceState(null, "", "#tab=bi-archive");
      });
    }

    document.getElementById("btn-filter-this-mat").addEventListener("click", () => {
      closeDrawer();
      state.exactMaterial = formula;
      state.exactPaper = null;
      state.q = "";
      state.page = 1;
      const searchIn = document.getElementById("f-search");
      if (searchIn) searchIn.value = "";
      switchTab("explorer");
      applyFilters();
    });

    const batchToggleBtn = document.getElementById("btn-mat-batch-toggle");
    const batchForm = document.getElementById("mat-batch-form");
    if (batchToggleBtn && batchForm) {
      batchToggleBtn.addEventListener("click", () => {
        batchForm.style.display = batchForm.style.display === "none" ? "flex" : "none";
      });
      const cancelBatch = document.getElementById("btn-mat-batch-cancel");
      if (cancelBatch) cancelBatch.addEventListener("click", () => { batchForm.style.display = "none"; });
      batchForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        batchUpdateMaterial(formula, {
          material_formula: document.getElementById("mb-formula").value,
          crystal_system: document.getElementById("mb-csys").value,
          space_group: document.getElementById("mb-sg").value,
          point_group: document.getElementById("mb-pg").value,
          material_class: document.getElementById("mb-class").value,
          verification_status: document.getElementById("mb-ver").value || null
        });
      });
    }
    const verAllBtn = document.getElementById("btn-mat-verify-all");
    if (verAllBtn) {
      verAllBtn.addEventListener("click", () => {
        batchUpdateMaterial(formula, { verification_status: "verified" });
      });
    }
    const openAddMatRecord = (isFiniteField) => {
      openRecordEditor(null, {
        returnTo: "dossier",
        fromDossierFormula: formula,
        prefill: {
          material_formula: formula,
          crystal_system: m.crystal_system || "orthorhombic",
          space_group: m.space_group || "",
          point_group: m.point_group || "",
          material_class: m.primary_class || "semiconductor",
          sample_form: (m.sample_forms && m.sample_forms[0]) || "single_crystal",
          research_track: isFiniteField ? "Anomalous Nernst / Magnetic" : ((m.research_tracks && m.research_tracks[0]) || "Longitudinal Anisotropy"),
          property_name: "seebeck_coefficient",
          effect_mechanism: isFiniteField ? "magneto_seebeck" : "longitudinal_anisotropy",
          tensor_component: isFiniteField ? "S_xy" : "S_xx",
          unit: "uV/K",
          temperature_k: 300,
          magnetic_field_t: isFiniteField ? 1 : 0,
          method_type: "experimental",
          verification_status: "verified"
        }
      });
    };
    const addMatRecBtn = document.getElementById("btn-mat-add-rec");
    if (addMatRecBtn) addMatRecBtn.addEventListener("click", () => openAddMatRecord(false));
    const addMatRecBBtn = document.getElementById("btn-mat-add-rec-b");
    if (addMatRecBBtn) addMatRecBBtn.addEventListener("click", () => openAddMatRecord(true));
    body.querySelectorAll("[data-mat-add-b-trigger]").forEach((btn) => {
      btn.addEventListener("click", () => openAddMatRecord(true));
    });

    body.querySelectorAll("tr[data-sub-rec]").forEach((tr) => {
      tr.addEventListener("click", (ev) => {
        if (ev.target.closest(".rw-row-actions")) return;
        const rec = DATA.records.find((x) => x.id === parseInt(tr.getAttribute("data-sub-rec"), 10));
        if (rec) openProvenanceDrawer(rec, formula);
      });
    });

    body.querySelectorAll("[data-dossier-edit]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const rec = DATA.records.find((x) => x.id === parseInt(btn.getAttribute("data-dossier-edit"), 10));
        if (rec) openRecordEditor(rec, { returnTo: "dossier", fromDossierFormula: formula });
      });
    });
    body.querySelectorAll("[data-dossier-verify]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        toggleRecordVerified(parseInt(btn.getAttribute("data-dossier-verify"), 10));
        openMaterialDossier(formula, state.dossierFormFilter);
      });
    });

    drawer.classList.add("open");
    backdrop.classList.add("open");
  }

  // ========================================================================
  // TAB 3: Pure Bismuth (Bi) SCS / CCS Tensor Archive & Fig. 2(a)-(c)
  // ========================================================================
  function getBiRecordSourceKey(r) {
    const notes = String(r.notes || "");
    if (notes.startsWith("[BI-QIN2026")) return "Qin2026";
    if (notes.startsWith("[BI-GALLO1963")) return "Gallo1963";
    if (notes.startsWith("[BI-YIM1972")) return "Yim1972";
    if (notes.startsWith("[BI-LENOIR1996")) return "Lenoir1996";
    if (notes.startsWith("[BI-REFCOMPILATION")) return "RefCompilation";
    return "Other";
  }

  function getBiRecordFigKey(r) {
    const notes = String(r.notes || "");
    if (notes.includes("Figure: Fig. 2(a)")) return "fig2a";
    if (notes.includes("Figure: Fig. 2(b)")) return "fig2b";
    if (notes.includes("Figure: Fig. 2(c)")) return "fig2c";
    return "fig34";
  }

  function renderBiSvgChart(figCfg, enabledSources, lang) {
    const W = 430;
    const H = 290;
    const padL = 52;
    const padR = 16;
    const padT = 16;
    const padB = 38;
    const pw = W - padL - padR;
    const ph = H - padT - padB;

    const xMin = 85;
    const xMax = 315;
    const [yMin, yMax] = figCfg.yRange_canon;
    const isSeebeck = figCfg.propKey === "S";

    const sx = (t) => padL + ((t - xMin) / (xMax - xMin)) * pw;
    const sy = (v) => padT + ph - ((v - yMin) / (yMax - yMin)) * ph;

    // Gridlines
    const xTicks = [100, 150, 200, 250, 300];
    const yTickCount = 5;
    let gridSvg = "";
    xTicks.forEach((tk) => {
      const x = sx(tk).toFixed(1);
      gridSvg += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + ph}" stroke="var(--chart-grid)" stroke-width="1"/>`;
      gridSvg += `<text x="${x}" y="${padT + ph + 16}" text-anchor="middle" font-size="10.5" fill="var(--text-secondary)" font-family="var(--font-mono)">${tk}</text>`;
    });
    for (let i = 0; i <= yTickCount; i++) {
      const yv = yMin + (i / yTickCount) * (yMax - yMin);
      const y = sy(yv).toFixed(1);
      gridSvg += `<line x1="${padL}" y1="${y}" x2="${padL + pw}" y2="${y}" stroke="var(--chart-grid)" stroke-width="1"/>`;
      const yLbl = Number.isInteger(yv) ? String(yv) : yv.toFixed(1);
      gridSvg += `<text x="${padL - 7}" y="${(parseFloat(y) + 3.5).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--text-secondary)" font-family="var(--font-mono)">${yLbl}</text>`;
    }

    // Series plotting (Gallo -> Yim -> Lenoir -> Qin on top)
    const drawOrder = ["Gallo1963", "Yim1972", "Lenoir1996", "Qin2026"];
    const orderedSeries = figCfg.series.slice().sort((a, b) => drawOrder.indexOf(a.source) - drawOrder.indexOf(b.source));

    let seriesSvg = "";
    orderedSeries.forEach((s) => {
      if (!enabledSources.has(s.source)) return;
      const pts = s.points || [];
      if (pts.length === 0) return;

      const coords = pts.map((p) => {
        const yVal = isSeebeck ? Math.abs(p.val) : p.val;
        return { ...p, yPlot: yVal, px: sx(p.T), py: sy(yVal) };
      });

      if (s.lineStyle === "solid" || s.lineStyle === "dashed") {
        const d = coords.map((c, idx) => `${idx === 0 ? "M" : "L"}${c.px.toFixed(1)},${c.py.toFixed(1)}`).join(" ");
        const dash = s.lineStyle === "dashed" ? `stroke-dasharray="6,4"` : "";
        seriesSvg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.4" ${dash} stroke-linecap="round" stroke-linejoin="round"/>`;
      }

      coords.forEach((c) => {
        const x = c.px.toFixed(1);
        const y = c.py.toFixed(1);
        const tip = isSeebeck
          ? `${s.label} (${s.frame}) | T=${c.T} K | S=${c.val} μV/K (|S|=${c.raw} μV/K)`
          : `${s.label} (${s.frame}) | T=${c.T} K | ${c.val} ${figCfg.yLabel_canon.split(" ")[1] || ""} (raw: ${c.raw})`;
        if (s.lineStyle === "solid" || s.lineStyle === "dashed") {
          seriesSvg += `<circle cx="${x}" cy="${y}" r="3.1" fill="${s.lineStyle === "solid" ? s.color : "var(--bg-surface)"}" stroke="${s.color}" stroke-width="1.6"><title>${esc(tip)}</title></circle>`;
        } else if (s.marker === "circle") {
          seriesSvg += `<circle cx="${x}" cy="${y}" r="4.1" fill="none" stroke="${s.color}" stroke-width="1.6"><title>${esc(tip)}</title></circle>`;
        } else if (s.marker === "xcircle") {
          seriesSvg += `<g stroke="${s.color}" stroke-width="1.5" fill="none"><circle cx="${x}" cy="${y}" r="4.3"/><line x1="${(c.px - 2.9).toFixed(1)}" y1="${(c.py - 2.9).toFixed(1)}" x2="${(c.px + 2.9).toFixed(1)}" y2="${(c.py + 2.9).toFixed(1)}"/><line x1="${(c.px - 2.9).toFixed(1)}" y1="${(c.py + 2.9).toFixed(1)}" x2="${(c.px + 2.9).toFixed(1)}" y2="${(c.py - 2.9).toFixed(1)}"/><title>${esc(tip)}</title></g>`;
        } else if (s.marker === "square") {
          seriesSvg += `<rect x="${(c.px - 3.8).toFixed(1)}" y="${(c.py - 3.8).toFixed(1)}" width="7.6" height="7.6" fill="none" stroke="${s.color}" stroke-width="1.6"><title>${esc(tip)}</title></rect>`;
        } else if (s.marker === "xsquare") {
          seriesSvg += `<g stroke="${s.color}" stroke-width="1.5" fill="none"><rect x="${(c.px - 4).toFixed(1)}" y="${(c.py - 4).toFixed(1)}" width="8" height="8"/><line x1="${(c.px - 3.5).toFixed(1)}" y1="${(c.py - 3.5).toFixed(1)}" x2="${(c.px + 3.5).toFixed(1)}" y2="${(c.py + 3.5).toFixed(1)}"/><line x1="${(c.px - 3.5).toFixed(1)}" y1="${(c.py + 3.5).toFixed(1)}" x2="${(c.px + 3.5).toFixed(1)}" y2="${(c.py - 3.5).toFixed(1)}"/><title>${esc(tip)}</title></g>`;
        } else if (s.marker === "triangle") {
          const ptsTri = `${c.px.toFixed(1)},${(c.py - 4.8).toFixed(1)} ${(c.px - 4.4).toFixed(1)},${(c.py + 3.6).toFixed(1)} ${(c.px + 4.4).toFixed(1)},${(c.py + 3.6).toFixed(1)}`;
          seriesSvg += `<polygon points="${ptsTri}" fill="none" stroke="${s.color}" stroke-width="1.6"><title>${esc(tip)}</title></polygon>`;
        } else if (s.marker === "xtriangle") {
          const ptsTri = `${c.px.toFixed(1)},${(c.py - 5).toFixed(1)} ${(c.px - 4.6).toFixed(1)},${(c.py + 3.8).toFixed(1)} ${(c.px + 4.6).toFixed(1)},${(c.py + 3.8).toFixed(1)}`;
          seriesSvg += `<g stroke="${s.color}" stroke-width="1.5" fill="none"><polygon points="${ptsTri}"/><line x1="${(c.px - 3.4).toFixed(1)}" y1="${(c.py - 2.6).toFixed(1)}" x2="${(c.px + 3.4).toFixed(1)}" y2="${(c.py + 3.2).toFixed(1)}"/><line x1="${(c.px - 3.4).toFixed(1)}" y1="${(c.py + 3.2).toFixed(1)}" x2="${(c.px + 3.4).toFixed(1)}" y2="${(c.py - 2.6).toFixed(1)}"/><title>${esc(tip)}</title></g>`;
        }
      });
    });

    const xTitle = lang === "zh" ? "温度 Temperature (K)" : "Temperature (K)";
    return `<svg class="bi-svg-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(figCfg.title_en)}">
      <rect x="${padL}" y="${padT}" width="${pw}" height="${ph}" fill="none" stroke="var(--border-strong)" stroke-width="1.2"/>
      ${gridSvg}
      ${seriesSvg}
      <text x="${(padL + pw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-primary)">${esc(xTitle)}</text>
      <text x="14" y="${(padT + ph / 2).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-primary)" transform="rotate(-90 14 ${(padT + ph / 2).toFixed(1)})">${esc(figCfg.yLabel_canon)}</text>
    </svg>`;
  }

  function renderBiMatrix3x3HTML(mat3x3, unit, isSigned, cellLabels, metaHtmlFn, keyPrefix) {
    const unitTxt = formatCompactUnit(unit);
    const kp = keyPrefix ? String(keyPrefix) : "";
    let html = "";
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const isDiag = r === c;
        const val = mat3x3 ? mat3x3[r][c] : null;
        const idxLbl = cellLabels[r][c];
        const metaHtml = metaHtmlFn ? (metaHtmlFn(r, c, val) || "") : "";
        const idxAttr = kp ? ` data-label-key="${kp}.idx.${r}${c}"` : "";
        const metaAttr = (kp && metaHtml) ? ` data-label-key="${kp}.meta.${r}${c}"` : "";
        if (val === null || val === undefined) {
          html += `<div class="tensor-cell ${isDiag ? "is-diag" : ""} is-empty">
            <span class="tensor-cell-idx"${idxAttr}>${idxLbl}</span>
            <div class="tensor-cell-val">—</div>
            ${metaHtml ? `<div class="tensor-cell-meta"${metaAttr}>${metaHtml}</div>` : `<div class="tensor-cell-meta"></div>`}
          </div>`;
        } else {
          const isZero = Math.abs(val) < 1e-9;
          const signPrefix = (isSigned && val > 0) ? "+" : "";
          const polCls = (isSigned && !isZero) ? (val > 0 ? "is-ptype" : "is-ntype") : "";
          html += `<div class="tensor-cell ${isZero ? "is-empty is-sym" : "has-val"} ${isDiag ? "is-diag" : ""} ${polCls}">
            <span class="tensor-cell-idx"${idxAttr}>${idxLbl}</span>
            <div class="tensor-cell-val">${isZero ? "0" : `${signPrefix}${Number(val).toFixed(2)}`}${!isZero && unitTxt ? ` <span class="tensor-cell-unit">${esc(unitTxt)}</span>` : ""}</div>
            ${metaHtml ? `<div class="tensor-cell-meta"${metaAttr}>${metaHtml}</div>` : `<div class="tensor-cell-meta"></div>`}
          </div>`;
        }
      }
    }
    return `<div class="tensor-matrix-wrap"><div class="tensor-matrix-grid">${html}</div></div>`;
  }

  function renderBiArchiveTab() {
    const root = document.getElementById("bi-archive-root");
    if (!root) return;
    const arch = DATA.pureBiArchive;
    if (!arch) {
      root.innerHTML = `<div class="panel-card">Pure Bi archive data not bundled.</div>`;
      return;
    }

    const zh = state.lang === "zh";
    const propMeta = {
      rho: { sym: "ρ", name_zh: "电阻率 ρ", name_en: "Resistivity ρ", unit: "uOhm*cm", isSigned: false },
      kappa: { sym: "κ", name_zh: "热导率 κ", name_en: "Thermal Cond. κ", unit: "W/(m*K)", isSigned: false },
      S: { sym: "S", name_zh: "塞贝克系数 S", name_en: "Seebeck S", unit: "uV/K", isSigned: true },
    }[state.biProp] || { sym: "ρ", name_zh: "电阻率 ρ", name_en: "Resistivity ρ", unit: "uOhm*cm", isSigned: false };

    const tKey = String(state.biTemp);
    const scsEntry = (arch.scs[state.biProp] || {})[tKey] || null;
    const ccsSources = [
      { key: "Gallo1963", label: "Gallo (1963)" },
      { key: "Yim1972", label: "Yim (1972)" },
      { key: "Lenoir1996", label: "Lenoir (1996)" },
      { key: "Qin2026_TI", label: zh ? "Qin (2026) 张量反演" : "Qin (2026) Tensor Inv." },
    ];
    const ccsEntry = ((arch.ccs[state.biProp] || {})[state.biCcsSource] || {})[tKey] || null;

    // SCS matrix selection
    let scsMatHtml = "";
    let scsSummaryHtml = "";
    if (!scsEntry) {
      scsMatHtml = `<div class="panel-card" style="text-align:center;padding:24px 14px;color:var(--text-secondary)">
        ${zh
          ? `Qin et al. (2026) 实测温区为 <strong>120–300 K</strong>（100 K 无 SCS 实测点）。`
          : `Qin et al. (2026) SCS measurements span <strong>120–300 K</strong> (no point at 100 K).`}
        <div style="margin-top:10px"><button class="btn btn-sm btn-primary" id="btn-bi-jump-120k" type="button">${zh ? "切换至 120 K" : "Jump to 120 K"}</button></div>
      </div>`;
    } else {
      let mat = scsEntry.nominal_3x3;
      let scsIdxLabels = [["11 (In)", "12", "13"], ["21", "22 (In)", "23"], ["31", "32", "33 (Out)"]];
      let scsMetaFn = (r, c) => {
        if (r === 0 && c === 0) return zh ? "In-plane 实测" : "In-plane meas.";
        if (r === 1 && c === 1) return zh ? "= In-plane" : "= In-plane";
        if (r === 2 && c === 2) return zh ? "Out-of-plane 实测" : "Out-of-plane meas.";
        return zh ? "名义有效对角" : "Nominal diag.";
      };
      const isEbsdMode = state.biScsMode === "ebsd_out" || state.biScsMode === "ebsd_in";
      const mathTransformHtml = `<span class="math-expr"><i>R</i><sup>−1</sup><i>T</i><sub>CCS</sub><i>R</i></span>`;
      if (state.biScsMode === "ebsd_out") {
        mat = scsEntry.ebsd_out_of_plane_3x3;
        scsIdxLabels = [["11 (meas)", "12", "13"], ["21", "22", "23"], ["31", "32", "33"]];
        scsMetaFn = (r, c) => (r === 0 && c === 0)
          ? `Out-of-plane <span class="math-expr"><i>T</i><sub>11</sub></span>`
          : (r === c ? mathTransformHtml : "");
      } else if (state.biScsMode === "ebsd_in") {
        mat = scsEntry.ebsd_in_plane_3x3;
        scsIdxLabels = [["11 (meas)", "12", "13"], ["21", "22", "23"], ["31", "32", "33"]];
        scsMetaFn = (r, c) => (r === 0 && c === 0)
          ? `In-plane <span class="math-expr"><i>T</i><sub>11</sub></span>`
          : (r === c ? mathTransformHtml : "");
      }
      scsMatHtml = renderBiMatrix3x3HTML(mat, propMeta.unit, propMeta.isSigned, scsIdxLabels, scsMetaFn, `bi.scs.${state.biScsMode}`);
      scsSummaryHtml = `<div class="bi-matrix-summary">
        <div class="mono">
          <strong>In-plane:</strong> ${scsEntry.measured_in_plane} ${esc(formatCompactUnit(propMeta.unit))} ·
          <strong>Out-of-plane:</strong> ${scsEntry.measured_out_of_plane} ${esc(formatCompactUnit(propMeta.unit))} ·
          <strong>Out/In:</strong> ${scsEntry.anisotropy_out_over_in}
        </div>
        ${isEbsdMode ? `<div style="font-size:11.5px;color:var(--text-secondary)" data-label-key="bi.scs.transform.eq">${zh ? "坐标变换" : "Coordinate transformation"}: <span class="math-expr"><i>T</i><sub>SCS</sub> = <i>R</i><sup>−1</sup><i>T</i><sub>CCS</sub><i>R</i></span></div>` : ""}
        <div style="font-size:11px;color:var(--text-muted)">
          EBSD Euler: In (${arch.material.euler_in_plane_deg.join("°, ")}°) · Out (${arch.material.euler_out_of_plane_deg.join("°, ")}°)
        </div>
      </div>`;
    }

    // CCS matrix rendering
    const ccsIdxLabels = [["aa (Binary)", "ab", "ac"], ["ba", "aa (Bisectrix)", "bc"], ["ca", "cb", "cc (Trigonal)"]];
    const ccsMetaFn = (r, c, val) => {
      if (r === 0 && c === 0) return zh ? `Binary 二重轴 (<span class="math-expr"><i>T</i><sub><i>aa</i></sub></span>)` : `Binary axis (<span class="math-expr"><i>T</i><sub><i>aa</i></sub></span>)`;
      if (r === 1 && c === 1) return zh ? `= <span class="math-expr"><i>T</i><sub><i>aa</i></sub></span> (120° 对称)` : `= <span class="math-expr"><i>T</i><sub><i>aa</i></sub></span> (3-fold sym.)`;
      if (r === 2 && c === 2) {
        if ((val === null || val === undefined) && state.biProp === "kappa" && state.biCcsSource === "Lenoir1996") {
          return zh ? "原文献未提及" : "Not reported in paper";
        }
        return zh ? `Trigonal 三重轴 (<span class="math-expr"><i>T</i><sub><i>cc</i></sub></span>)` : `Trigonal axis (<span class="math-expr"><i>T</i><sub><i>cc</i></sub></span>)`;
      }
      return zh ? `${formatSpaceGroupHTML("R-3m")} 对称禁戒 = 0` : `${formatSpaceGroupHTML("R-3m")} sym. zero`;
    };
    let ccsMatHtml = "";
    let ccsSummaryHtml = "";
    if (!ccsEntry) {
      const missHint = state.biCcsSource === "Qin2026_TI"
        ? (zh ? "Qin (2026) 反演温区为 120–300 K。" : "Qin (2026) tensor inversion spans 120–300 K.")
        : (zh ? `该文献在 ${state.biTemp} K 处数据点在原文献中未提及或原图 Fig. 2 中被完全遮挡，按实留空。` : `Data point at ${state.biTemp} K is not reported in the original paper or occluded in Fig. 2 (left unfabricated).`);
      ccsMatHtml = `<div class="panel-card" style="text-align:center;padding:24px 14px;color:var(--text-secondary)">${missHint}</div>`;
    } else {
      ccsMatHtml = renderBiMatrix3x3HTML(ccsEntry.diag_3x3, propMeta.unit, propMeta.isSigned, ccsIdxLabels, ccsMetaFn, "bi.ccs");
      const srcMeta = state.biCcsSource === "Qin2026_TI" ? arch.papers.Qin2026 : arch.papers[state.biCcsSource];
      ccsSummaryHtml = `<div class="bi-matrix-summary">
        <div class="mono">
          <strong>T<sub>aa</sub> (Binary):</strong> ${ccsEntry.T_aa !== null ? ccsEntry.T_aa : "—"} ·
          <strong>T<sub>cc</sub> (Trigonal):</strong> ${ccsEntry.T_cc !== null ? ccsEntry.T_cc : "—"} ·
          <strong>T<sub>cc</sub>/T<sub>aa</sub>:</strong> ${ccsEntry.anisotropy_cc_over_aa !== null ? ccsEntry.anisotropy_cc_over_aa : "—"}
        </div>
        <div style="font-size:11px;color:var(--text-muted)">${esc(srcMeta ? srcMeta.citation : "")}</div>
      </div>`;
    }

    // Fig. 2(a)-(c) cards
    const figCardsHtml = ["fig2a", "fig2b", "fig2c"].map((fk) => {
      const fg = arch.figures[fk];
      let visualHtml = "";
      if (state.biFigView === "interactive") {
        visualHtml = `<div class="bi-svg-wrap">${renderBiSvgChart(fg, state.biEnabledSources, state.lang)}</div>`;
      } else if (state.biFigView === "original") {
        visualHtml = `<img class="bi-orig-img" src="${fg.origImg}" alt="${esc(fg.title_en)}" loading="lazy" />`;
      } else {
        visualHtml = `<img class="bi-orig-img" src="${fg.overlayImg}" alt="${esc(fg.title_en)} calibration overlay" loading="lazy" />`;
      }
      const noteTxt = zh ? (fg.note_zh || "") : (fg.note_en || "");
      return `<div class="bi-fig-card">
        <div class="bi-fig-head">
          <strong style="font-size:13px" data-label-key="bi.fig.${fk}.title">${esc(zh ? fg.title_zh : fg.title_en)}</strong>
          <a class="btn btn-sm" href="${fg.csvFile}" download>⬇️ CSV</a>
        </div>
        ${visualHtml}
        <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap">
          <span class="mono">R²=(${fg.calibration.x_r2}, ${fg.calibration.y_r2})</span>
          <span class="mono" title="Image SHA-256">SHA256: ${fg.imageSha256.slice(0, 10)}…</span>
        </div>
        ${noteTxt ? `<div class="bi-fig-note" data-label-key="bi.fig.${fk}.note" style="font-size:11px;color:var(--accent-amber)">${esc(noteTxt)}</div>` : ""}
      </div>`;
    }).join("");

    // Categorized Export Center (3 groups)
    const expGroups = [
      { key: "frame", icon: "📐", title: zh ? "按坐标系 / 张量矩阵分类导出" : "Export by Tensor Frame (SCS / CCS)" },
      { key: "source", icon: "📚", title: zh ? "按 4 篇文献来源一键导出" : "Export by Literature Source (4 Papers)" },
      { key: "figure", icon: "📊", title: zh ? "按 Fig. 2(a)–(c) 与全量总表导出" : "Export by Fig. 2(a)–(c) & Master CSV" },
    ];
    const exportGroupsHtml = expGroups.map((grp) => {
      const items = arch.exports.filter((e) => e.group === grp.key);
      return `<div class="bi-export-group">
        <div class="bi-export-group-title" data-label-key="bi.exp.grp.${grp.key}">${grp.icon} ${esc(grp.title)}</div>
        ${items.map((it) => `<div class="bi-export-item">
          <div class="bi-export-item-meta">
            <span class="bi-export-item-name" data-label-key="bi.exp.${it.id}.name">${esc(zh ? it.label_zh : it.label_en)}</span>
            <span class="bi-export-item-desc" data-label-key="bi.exp.${it.id}.desc">${esc(zh ? it.desc_zh : it.desc_en)}</span>
          </div>
          <a class="btn btn-sm btn-primary" href="${it.file}" download style="white-space:nowrap">⬇️ CSV (${it.rows})</a>
        </div>`).join("")}
      </div>`;
    }).join("");

    // Filtered Pure Bi table (from DATA.records for Qin DOI = 278 rows)
    const allBi278 = DATA.records.filter((r) => r.doi === "10.1088/0256-307X/43/2/020802");
    const filteredBi = allBi278.filter((r) => {
      const isScs = String(r.tensor_component || "").includes("SCS");
      if (state.biTableFrame === "SCS" && !isScs) return false;
      if (state.biTableFrame === "CCS" && isScs) return false;
      if (state.biTableSource !== "all" && getBiRecordSourceKey(r) !== state.biTableSource) return false;
      if (state.biTableFig !== "all" && getBiRecordFigKey(r) !== state.biTableFig) return false;
      return true;
    });

    const tableRowsHtml = filteredBi.slice(0, 120).map((r) => {
      const isScs = String(r.tensor_component || "").includes("SCS");
      const recId = (r.notes || "").split("]")[0].replace(/^\[/, "");
      const srcKey = getBiRecordSourceKey(r);
      const srcShort = arch.papers[srcKey] ? arch.papers[srcKey].short : (zh ? "三文献基准" : "3-Paper Ref.");
      const valCls = r.is_signed_polarity && r.value !== 0 ? (r.value > 0 ? "color:var(--ptype-fg)" : "color:var(--ntype-fg)") : "";
      const isVer = r.verification_status === "verified";
      const isMod = state.rwModifiedIds.has(r.id) || state.rwAddedIds.has(r.id);
      return `<tr data-bi-rec-id="${r.id}" class="${isMod ? "rw-modified" : ""}">
        <td class="mono" style="font-size:11px;white-space:nowrap">#${r.id} · ${esc(recId)}</td>
        <td><span class="bi-frame-badge ${isScs ? "scs" : "ccs"}">${isScs ? "SCS" : "CCS"}</span></td>
        <td style="white-space:nowrap;font-weight:600">${esc(srcShort)}</td>
        <td><span class="tensor-sym">${formatTensorHTML(r.tensor_component)}</span><div style="font-size:10.5px;color:var(--text-muted)">${formatPropNameHTML(r.property_name)}</div></td>
        <td class="mono" style="white-space:nowrap"><strong style="${valCls}">${formatNum(r.value)}</strong> <span style="font-size:11px;color:var(--text-secondary)">${esc(formatCompactUnit(r.unit))}</span></td>
        <td class="mono" style="white-space:nowrap">${r.temperature_k !== null ? `${formatNum(r.temperature_k)} K` : "—"}</td>
        <td style="font-size:11.5px;color:var(--text-secondary);max-width:260px">${esc(r.axis_or_orientation || "—")}</td>
        <td class="rw-col-only">
          <div class="rw-row-actions">
            <button class="rw-icon-btn" type="button" data-bi-rw-edit="${r.id}" title="${zh ? "编辑此记录" : "Edit"}">✏️</button>
            <button class="rw-icon-btn ${isVer ? "is-verified" : ""}" type="button" data-bi-rw-verify="${r.id}" title="${zh ? "切换已核查" : "Toggle verified"}">${isVer ? "✓" : "○"}</button>
            <button class="rw-icon-btn is-delete" type="button" data-bi-rw-del="${r.id}" title="${zh ? "删除" : "Delete"}">🗑️</button>
          </div>
        </td>
      </tr>`;
    }).join("");

    root.innerHTML = `
      <!-- Hero Banner -->
      <div class="bi-hero">
        <div class="bi-hero-top">
          <div>
            <h2 class="bi-hero-title">
              <span data-label-key="bi.hero.title">⚛️ ${zh ? "纯铋 (Pure Bi) SCS / CCS 二阶热电张量档案库" : "Pure Bismuth (Bi) SCS / CCS Rank-2 Thermoelectric Tensor Archive"}</span>
              <span class="badge mono" data-label-key="bi.hero.badge">Rhombohedral · ${formatSpaceGroupHTML("R-3m")} · PG ${formatSpaceGroupHTML("-3m")}</span>
            </h2>
            <p class="bi-hero-sub" data-label-key="bi.hero.sub">
              ${zh
                ? `基于 Qin et al. (Chin. Phys. Lett. 43, 020802, 2026) 及其引用的经典单晶主轴基准（Gallo 1963、Yim 1972、Lenoir 1996），系统构建样品坐标系（SCS，3×3 有效张量矩阵）与晶体坐标系（CCS，diag(<span class="math-expr"><i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>cc</i></sub></span>) 固有张量）双框架数据库，支持 Fig. 2(a)–(c) 四文献曲线交互对比与分类一键导出 CSV。`
                : `Dual-frame database pairing Sample Coordinate System (SCS, 3×3 effective tensors from Qin et al., Chin. Phys. Lett. 43, 020802, 2026) with Crystal Coordinate System (CCS, intrinsic diag(<span class="math-expr"><i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>cc</i></sub></span>) principal-axis benchmarks from Gallo 1963, Yim 1972, Lenoir 1996, and EBSD tensor inversion).`}
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm btn-primary" id="btn-bi-open-dossier" data-label-key="bi.hero.btn_dossier" type="button">🧊 ${zh ? "打开 Bi 材料抽屉" : "Open Bi Dossier"}</button>
            <a class="btn btn-sm" href="data/pure_bi/bi_all_4papers_master.csv" data-label-key="bi.hero.btn_download" download>⬇️ ${zh ? "一键下载全部 278 条 CSV" : "Download All 278 Rows CSV"}</a>
          </div>
        </div>
        <div class="bi-meta-chips">
          <span class="bi-meta-chip" data-label-key="bi.chip.scs"><strong>SCS:</strong> ${zh ? "Out-of-plane & In-plane 3×3 有效张量 (90 矩阵行)" : "Out/In-plane 3×3 Effective Tensors (90 rows)"}</span>
          <span class="bi-meta-chip" data-label-key="bi.chip.ccs"><strong>CCS:</strong> ${zh ? `Binary (<span class="math-expr"><i>T</i><sub><i>aa</i></sub></span>) & Trigonal 三重轴 (<span class="math-expr"><i>T</i><sub><i>cc</i></sub></span>) diag 固有张量 (127 行)` : `Binary & Trigonal (3-fold axis) diag(<span class="math-expr"><i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>cc</i></sub></span>) (127 rows)`}</span>
          <span class="bi-meta-chip" data-label-key="bi.chip.papers"><strong>4 ${zh ? "篇文献" : "Papers"}:</strong> Qin (2026) · Gallo (1963) · Yim (1972) · Lenoir (1996)</span>
          <span class="bi-meta-chip mono" data-label-key="bi.chip.ebsd">EBSD In:(118.4°,16.5°,3.0°) · Out:(151.0°,80.2°,47.5°)</span>
        </div>
      </div>

      <!-- Section 1: Dual 3x3 Tensor Matrix Database (SCS vs CCS) -->
      <div class="bi-section-card">
        <div class="bi-section-head">
          <h3 class="bi-section-title" data-label-key="bi.sec1.title">📐 ${zh ? `SCS 有效张量（3×3 矩阵）vs CCS 固有张量 diag(<span class="math-expr"><i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>cc</i></sub></span>)` : `SCS Effective Tensor (3×3) vs CCS Intrinsic Tensor diag(<span class="math-expr"><i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>cc</i></sub></span>)`}</h3>
          <div class="pill-group">
            ${["rho", "kappa", "S"].map((pk) => {
              const lbls = { rho: zh ? "ρ 电阻率" : "ρ Resistivity", kappa: zh ? "κ 热导率" : "κ Thermal Cond.", S: zh ? "S 塞贝克" : "S Seebeck" };
              return `<button class="filter-pill ${state.biProp === pk ? "active" : ""}" data-bi-prop="${pk}" data-label-key="bi.prop.${pk}" type="button">${lbls[pk]}</button>`;
            }).join("")}
          </div>
        </div>

        <div class="bi-controls-bar">
          <span class="bi-controls-label" data-label-key="bi.temp.label" style="font-size:12px;font-weight:600;color:var(--text-secondary)">🌡️ ${zh ? "选择温度 T (K):" : "Temperature T (K):"}</span>
          <div class="bi-temp-bar">
            ${arch.temperatures_k.map((tk) => `<button class="bi-temp-pill ${state.biTemp === tk ? "active" : ""}" data-bi-temp="${tk}" type="button">${tk} K</button>`).join("")}
          </div>
        </div>

        <div class="bi-tensor-grid-2col">
          <!-- Left: SCS 3x3 Effective Tensor -->
          <div class="bi-frame-card is-scs">
            <div class="bi-frame-head">
              <div>
                <span class="bi-frame-badge scs" data-label-key="bi.scs.badge">SCS · Sample Coordinate System</span>
                <div class="bi-frame-title" data-label-key="bi.scs.heading.${state.biProp}" style="font-size:13.5px;font-weight:700;margin-top:4px">${zh ? `样品系有效张量 3×3 矩阵 · ${propMeta.name_zh} (${state.biTemp} K)` : `SCS 3×3 Effective Tensor · ${propMeta.name_en} (${state.biTemp} K)`}</div>
              </div>
              <a class="btn btn-sm" href="data/pure_bi/bi_scs_effective_tensors.csv" download>⬇️ SCS CSV</a>
            </div>
            <div class="pill-group">
              <button class="filter-pill ${state.biScsMode === "nominal" ? "active" : ""}" data-bi-scs-mode="nominal" data-label-key="bi.scs.mode.nominal" type="button">${zh ? "实测有效 diag(In, In, Out)" : "Measured diag(In, In, Out)"}</button>
              <button class="filter-pill ${state.biScsMode === "ebsd_out" ? "active" : ""}" data-bi-scs-mode="ebsd_out" data-label-key="bi.scs.mode.ebsd_out" type="button">${zh ? "Out-of-plane EBSD 全 3×3" : "Out-of-plane EBSD 3×3"}</button>
              <button class="filter-pill ${state.biScsMode === "ebsd_in" ? "active" : ""}" data-bi-scs-mode="ebsd_in" data-label-key="bi.scs.mode.ebsd_in" type="button">${zh ? "In-plane EBSD 全 3×3" : "In-plane EBSD 3×3"}</button>
            </div>
            ${scsMatHtml}
            ${scsSummaryHtml}
          </div>

          <!-- Right: CCS Intrinsic Diagonal Tensor -->
          <div class="bi-frame-card is-ccs">
            <div class="bi-frame-head">
              <div>
                <span class="bi-frame-badge ccs" data-label-key="bi.ccs.badge">CCS · Crystal Coordinate System · diag(<span class="math-expr"><i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>aa</i></sub>, <i>T</i><sub><i>cc</i></sub></span>)</span>
                <div class="bi-frame-title" data-label-key="bi.ccs.heading.${state.biProp}" style="font-size:13.5px;font-weight:700;margin-top:4px">${zh ? `晶体主轴固有张量 · ${propMeta.name_zh} (${state.biTemp} K)` : `CCS Intrinsic Tensor · ${propMeta.name_en} (${state.biTemp} K)`}</div>
              </div>
              <a class="btn btn-sm" href="data/pure_bi/bi_ccs_intrinsic_tensors.csv" download>⬇️ CCS CSV</a>
            </div>
            <div class="pill-group">
              ${ccsSources.map((cs) => `<button class="filter-pill ${state.biCcsSource === cs.key ? "active" : ""}" data-bi-ccs-src="${cs.key}" data-label-key="bi.ccs.src.${cs.key}" type="button">${esc(cs.label)}</button>`).join("")}
            </div>
            ${ccsMatHtml}
            ${ccsSummaryHtml}
          </div>
        </div>
      </div>

      <!-- Section 2: Fig. 2(a)-(c) 4-Paper Interactive Comparison -->
      <div class="bi-section-card">
        <div class="bi-section-head">
          <h3 class="bi-section-title" data-label-key="bi.sec2.title">📈 ${zh ? "Fig. 2(a)–(c) 四篇文献数据对比（Qin / Gallo / Yim / Lenoir）" : "Fig. 2(a)–(c) Four-Paper Comparison (Qin / Gallo / Yim / Lenoir)"}</h3>
          <div class="pill-group">
            <button class="filter-pill ${state.biFigView === "interactive" ? "active" : ""}" data-bi-fig-view="interactive" data-label-key="bi.figview.interactive" type="button">📈 ${zh ? "交互曲线" : "Interactive SVG"}</button>
            <button class="filter-pill ${state.biFigView === "original" ? "active" : ""}" data-bi-fig-view="original" data-label-key="bi.figview.original" type="button">🖼️ ${zh ? "原文图件" : "Original Figures"}</button>
            <button class="filter-pill ${state.biFigView === "overlay" ? "active" : ""}" data-bi-fig-view="overlay" data-label-key="bi.figview.overlay" type="button">🎯 ${zh ? "数字化校准叠加图" : "Verified Overlays"}</button>
          </div>
        </div>

        <div class="bi-legend-row" style="margin-bottom:12px;align-items:center">
          <span style="font-weight:700;color:var(--text-primary)" data-label-key="bi.legend.toggle">${zh ? "显示文献图层：" : "Toggle Papers:"}</span>
          ${["Qin2026", "Gallo1963", "Yim1972", "Lenoir1996"].map((sk) => {
            const p = arch.papers[sk];
            const on = state.biEnabledSources.has(sk);
            return `<button class="bi-src-toggle ${on ? "active" : ""}" data-bi-toggle-src="${sk}" type="button">
              <span class="dot" style="width:9px;height:9px;border-radius:50%;background:${p.color};display:inline-block"></span>
              <span data-label-key="bi.paper.${sk}">${esc(p.short)}</span>
            </button>`;
          }).join("")}
          <span style="margin-left:auto;font-size:11px;color:var(--text-muted)" data-label-key="bi.legend.style">
            ${zh ? "线型：实线/带叉符号 = Out-of-plane / Trigonal (z)；虚线/空心符号 = In-plane / Binary (x)" : "Style: Solid/Crossed = Out-of-plane / Trigonal (z); Dashed/Hollow = In-plane / Binary (x)"}
          </span>
        </div>

        <div class="bi-fig-grid-3col">
          ${figCardsHtml}
        </div>
      </div>

      <!-- Section 3: One-Click Categorized CSV Export Center -->
      <div class="bi-section-card">
        <div class="bi-section-head">
          <h3 class="bi-section-title" data-label-key="bi.sec3.title">⬇️ ${zh ? "纯 Bi 数据分类一键导出中心 (CSV)" : "Pure Bi Categorized One-Click CSV Export Center"}</h3>
          <span style="font-size:12px;color:var(--text-secondary)" data-label-key="bi.sec3.sub">${zh ? "所有 CSV 均含 UTF-8 BOM，Excel / Python / Origin 直接打开无乱码" : "UTF-8 BOM CSVs ready for Excel, pandas, and Origin"}</span>
        </div>
        <div class="bi-export-grid">
          ${exportGroupsHtml}
        </div>
      </div>

      <!-- Section 4: Classified Interactive Bi Records Table -->
      <div class="bi-section-card">
        <div class="bi-section-head">
          <h3 class="bi-section-title"><span data-label-key="bi.sec4.title">🗂️ ${zh ? "纯 Bi 分类明细浏览器" : "Classified Pure Bi Records Explorer"}</span> <span class="badge mono">${filteredBi.length} / ${allBi278.length}</span></h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-sm rw-only" id="btn-bi-add-rec" data-label-key="bi.sec4.btn_add" type="button">➕ ${zh ? "新增纯 Bi 记录" : "Add Pure Bi Record"}</button>
            <button class="btn btn-sm btn-primary" id="btn-bi-export-current" type="button">⬇️ ${zh ? `导出当前筛选 CSV (${filteredBi.length})` : `Export Filtered CSV (${filteredBi.length})`}</button>
          </div>
        </div>

        <div class="bi-controls-bar" style="gap:10px">
          <div class="pill-group">
            <span style="font-size:11.5px;color:var(--text-muted);font-weight:600;margin-right:4px">${zh ? "坐标系:" : "Frame:"}</span>
            ${["all", "SCS", "CCS"].map((fr) => `<button class="filter-pill ${state.biTableFrame === fr ? "active" : ""}" data-bi-tbl-frame="${fr}" type="button">${fr === "all" ? (zh ? "全部" : "All") : fr}</button>`).join("")}
          </div>
          <div class="pill-group">
            <span style="font-size:11.5px;color:var(--text-muted);font-weight:600;margin-right:4px">${zh ? "文献:" : "Paper:"}</span>
            ${[
              ["all", zh ? "全部 4 篇" : "All 4"],
              ["Qin2026", "Qin 2026"],
              ["Gallo1963", "Gallo 1963"],
              ["Yim1972", "Yim 1972"],
              ["Lenoir1996", "Lenoir 1996"],
            ].map(([k, lbl]) => `<button class="filter-pill ${state.biTableSource === k ? "active" : ""}" data-bi-tbl-src="${k}" type="button">${lbl}</button>`).join("")}
          </div>
          <div class="pill-group">
            <span style="font-size:11.5px;color:var(--text-muted);font-weight:600;margin-right:4px">${zh ? "图件:" : "Figure:"}</span>
            ${[
              ["all", zh ? "全部" : "All"],
              ["fig2a", "Fig. 2(a) ρ"],
              ["fig2b", "Fig. 2(b) κ"],
              ["fig2c", "Fig. 2(c) S"],
              ["fig34", "Figs. 3–4 zT/Ratio"],
            ].map(([k, lbl]) => `<button class="filter-pill ${state.biTableFig === k ? "active" : ""}" data-bi-tbl-fig="${k}" type="button">${lbl}</button>`).join("")}
          </div>
        </div>

        <div class="table-scroll">
          <table class="data-table" style="font-size:12px">
            <thead>
              <tr>
                <th>ID</th>
                <th>Frame</th>
                <th>${zh ? "文献来源" : "Source"}</th>
                <th>${zh ? "张量分量 / 物理量" : "Tensor / Property"}</th>
                <th>${zh ? "数值" : "Value"}</th>
                <th>T (K)</th>
                <th>${zh ? "取向 / 欧拉角" : "Orientation / Euler"}</th>
                <th class="rw-col-only">${zh ? "编辑" : "Edit"}</th>
              </tr>
            </thead>
            <tbody>${tableRowsHtml}</tbody>
          </table>
        </div>
        ${filteredBi.length > 120 ? `<div style="padding:8px 4px 0;font-size:11.5px;color:var(--text-muted)">${zh ? `界面预览前 120 条（当前筛选共 ${filteredBi.length} 条），点击上方按钮可一键导出全部 ${filteredBi.length} 条 CSV。` : `Showing first 120 of ${filteredBi.length} matching records; click Export Filtered CSV above for all ${filteredBi.length} rows.`}</div>` : ""}
      </div>
    `;

    // Wire interactive events
    const openDossierBtn = document.getElementById("btn-bi-open-dossier");
    if (openDossierBtn) openDossierBtn.addEventListener("click", () => openMaterialDossier("Bi"));

    const jump120Btn = document.getElementById("btn-bi-jump-120k");
    if (jump120Btn) jump120Btn.addEventListener("click", () => { state.biTemp = 120; renderBiArchiveTab(); });

    root.querySelectorAll("[data-bi-prop]").forEach((b) => {
      b.addEventListener("click", () => { state.biProp = b.getAttribute("data-bi-prop"); renderBiArchiveTab(); });
    });
    root.querySelectorAll("[data-bi-temp]").forEach((b) => {
      b.addEventListener("click", () => { state.biTemp = parseInt(b.getAttribute("data-bi-temp"), 10); renderBiArchiveTab(); });
    });
    root.querySelectorAll("[data-bi-scs-mode]").forEach((b) => {
      b.addEventListener("click", () => { state.biScsMode = b.getAttribute("data-bi-scs-mode"); renderBiArchiveTab(); });
    });
    root.querySelectorAll("[data-bi-ccs-src]").forEach((b) => {
      b.addEventListener("click", () => { state.biCcsSource = b.getAttribute("data-bi-ccs-src"); renderBiArchiveTab(); });
    });
    root.querySelectorAll("[data-bi-fig-view]").forEach((b) => {
      b.addEventListener("click", () => { state.biFigView = b.getAttribute("data-bi-fig-view"); renderBiArchiveTab(); });
    });
    root.querySelectorAll("[data-bi-toggle-src]").forEach((b) => {
      b.addEventListener("click", () => {
        const sk = b.getAttribute("data-bi-toggle-src");
        if (state.biEnabledSources.has(sk)) {
          if (state.biEnabledSources.size > 1) state.biEnabledSources.delete(sk);
        } else {
          state.biEnabledSources.add(sk);
        }
        renderBiArchiveTab();
      });
    });
    root.querySelectorAll("[data-bi-tbl-frame]").forEach((b) => {
      b.addEventListener("click", () => { state.biTableFrame = b.getAttribute("data-bi-tbl-frame"); renderBiArchiveTab(); });
    });
    root.querySelectorAll("[data-bi-tbl-src]").forEach((b) => {
      b.addEventListener("click", () => { state.biTableSource = b.getAttribute("data-bi-tbl-src"); renderBiArchiveTab(); });
    });
    root.querySelectorAll("[data-bi-tbl-fig]").forEach((b) => {
      b.addEventListener("click", () => { state.biTableFig = b.getAttribute("data-bi-tbl-fig"); renderBiArchiveTab(); });
    });

    const expCurBtn = document.getElementById("btn-bi-export-current");
    if (expCurBtn) {
      expCurBtn.addEventListener("click", () => {
        const cols = [
          "id", "claim_id", "material_formula", "crystal_system", "space_group", "property_name",
          "tensor_component", "axis_or_orientation", "temperature_k", "value", "unit", "si_value", "si_unit",
          "method_type", "is_compilation", "first_author", "year", "doi", "original_citation", "notes"
        ];
        const csvLines = [cols.join(",")];
        filteredBi.forEach((r) => {
          csvLines.push(cols.map((k) => {
            const v = r[k] === null || r[k] === undefined ? "" : String(r[k]);
            return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
          }).join(","));
        });
        const fname = `pure_bi_${state.biTableFrame}_${state.biTableSource}_${state.biTableFig}_${filteredBi.length}rows.csv`.toLowerCase();
        downloadBlob(fname, "\uFEFF" + csvLines.join("\n"), "text/csv;charset=utf-8");
        showToast(zh ? `已导出 ${filteredBi.length} 条纯 Bi 筛选数据！` : `Exported ${filteredBi.length} Pure Bi records as CSV`);
      });
    }

    const biAddBtn = document.getElementById("btn-bi-add-rec");
    if (biAddBtn) {
      biAddBtn.addEventListener("click", () => {
        openRecordEditor(null, {
          returnTo: "close",
          prefill: {
            material_formula: "Bi",
            crystal_system: "rhombohedral",
            space_group: "R-3m",
            point_group: "-3m",
            material_class: "semimetal",
            sample_form: "single_crystal",
            research_track: "Longitudinal Anisotropy",
            property_name: "seebeck_coefficient",
            effect_mechanism: "longitudinal_anisotropy",
            tensor_component: "S_zz",
            unit: "uV/K",
            temperature_k: 300,
            magnetic_field_t: 0,
            method_type: "experimental",
            verification_status: "verified",
            first_author: "Qin",
            year: 2026,
            doi: "10.1088/0256-307X/43/2/020802",
            notes: "[BI-QIN2026-MANUAL] Manually added Pure Bi tensor record."
          }
        });
      });
    }

    root.querySelectorAll("tr[data-bi-rec-id]").forEach((tr) => {
      tr.addEventListener("click", (ev) => {
        if (ev.target.closest(".rw-row-actions")) return;
        const rec = DATA.records.find((x) => x.id === parseInt(tr.getAttribute("data-bi-rec-id"), 10));
        if (rec) openProvenanceDrawer(rec, "Bi");
      });
    });

    root.querySelectorAll("[data-bi-rw-edit]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const rec = DATA.records.find((x) => x.id === parseInt(btn.getAttribute("data-bi-rw-edit"), 10));
        if (rec) openRecordEditor(rec, { returnTo: "close" });
      });
    });
    root.querySelectorAll("[data-bi-rw-verify]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        toggleRecordVerified(parseInt(btn.getAttribute("data-bi-rw-verify"), 10));
      });
    });
    root.querySelectorAll("[data-bi-rw-del]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        deleteRecordById(parseInt(btn.getAttribute("data-bi-rw-del"), 10));
      });
    });

    applyCustomLabels(root);
  }

  // ========================================================================
  // TAB 4: Papers Corpus & FAIR Hub
  // ========================================================================
  function renderPapersAndFair() {
    const tbody = document.getElementById("papers-tbody");
    if (!tbody) return;
    const q = state.paperSearch.trim().toLowerCase();
    const list = DATA.papers.filter((p) => {
      if (!q) return true;
      const hay = `${p.title || ""} ${p.first_author || ""} ${p.year || ""} ${p.doi || ""} ${p.arxiv_id || ""} ${p.materials.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });

    tbody.innerHTML = list.map((p, idx) => {
      const link = getPaperLink(p);
      return `<tr>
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
        ${link ? `<a class="btn btn-sm" href="${link.url}" target="_blank" rel="noopener">${link.label}</a>` : ""}
        <button class="btn btn-sm btn-paper-filter" data-paper-idx="${idx}">${state.lang === "zh" ? "精确筛选" : "Filter"}</button>
      </td>
    </tr>`;
    }).join("");

    tbody.querySelectorAll(".btn-paper-filter").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = list[parseInt(btn.getAttribute("data-paper-idx"), 10)];
        if (!p) return;
        const link = getPaperLink(p);
        state.exactPaper = {
          doi: (p.doi && !/^arXiv:/i.test(p.doi)) ? p.doi : null,
          arxiv_id: link && link.isArxiv ? link.id : (p.arxiv_id || null),
          sha256: p.sha256 || null,
          first_author: p.first_author || null,
          year: p.year || null,
          label: `${p.first_author || "Paper"} (${p.year || "—"})`
        };
        state.exactMaterial = null;
        state.q = "";
        state.page = 1;
        const searchIn = document.getElementById("f-search");
        if (searchIn) searchIn.value = "";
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
        "license": "https://opensource.org/licenses/MIT",
        "hasPart": recs.map((r) => {
          const pl = getPaperLink(r);
          return {
            "@type": "Observation",
            "identifier": r.pid,
            "about": r.material_formula,
            "measuredProperty": r.property_name,
            "tensorComponent": r.tensor_component,
            "value": r.value,
            "unitText": r.unit,
            "prov:wasDerivedFrom": pl ? pl.url : r.sha256
          };
        })
      };
      downloadBlob(`te_station_filtered_${recs.length}.jsonld`, JSON.stringify(doc, null, 2), "application/ld+json;charset=utf-8");
      showToast(`Exported ${recs.length} records as JSON-LD`);
    } else if (fmt === "bib") {
      const recKeys = new Set();
      recs.forEach((r) => {
        if (r.doi) recKeys.add(`doi:${r.doi}`);
        if (r.arxiv_id) recKeys.add(`arxiv:${r.arxiv_id}`);
        if (r.sha256) recKeys.add(`sha:${r.sha256}`);
      });
      const matched = DATA.papers.filter((p) =>
        (p.doi && recKeys.has(`doi:${p.doi}`)) ||
        (p.arxiv_id && recKeys.has(`arxiv:${p.arxiv_id}`)) ||
        (p.sha256 && recKeys.has(`sha:${p.sha256}`))
      );
      const bib = matched.map((p, i) => {
        const key = (p.first_author || "Ref").replace(/\W+/g, "") + (p.year || "") + "_" + (i + 1);
        const link = getPaperLink(p);
        const idLines = link
          ? (link.isArxiv
              ? `  eprint = {${link.id}},\n  archivePrefix = {arXiv},\n  url = {${link.url}}`
              : `  doi = {${link.id}}`)
          : "";
        return `@article{${key},\n  author = {${(p.authors || [p.first_author]).join(" and ")}},\n  title = {${p.title || ""}},\n  year = {${p.year || ""}}${idLines ? ",\n" + idLines : ""}\n}`;
      }).join("\n\n");
      downloadBlob(`te_station_citations_${matched.length}.bib`, bib, "application/x-bibtex;charset=utf-8");
      showToast(`Exported ${matched.length} BibTeX citations`);
    }
  }

  // ========================================================================
  // Navigation, I18N, Theme & Deep-Link Routing
  // ========================================================================
  function closeMaterialsDropdown() {
    const dd = document.getElementById("nav-materials-dropdown");
    const caret = document.getElementById("btn-materials-dropdown-toggle");
    if (dd) dd.classList.remove("open");
    if (caret) caret.setAttribute("aria-expanded", "false");
  }

  function syncNavTabsUI(tabId) {
    const isMatGroup = tabId === "materials" || tabId === "bi-archive";
    document.querySelectorAll(".nav-tab").forEach((b) => {
      const dt = b.getAttribute("data-tab");
      b.classList.toggle("active", dt === tabId || (dt === "materials" && isMatGroup));
    });
    const ddTrigger = document.querySelector(".nav-tab-dropdown-trigger");
    if (ddTrigger) ddTrigger.classList.toggle("active", isMatGroup);

    document.querySelectorAll(".nav-dropdown-item").forEach((item) => {
      item.classList.toggle("active", item.getAttribute("data-tab") === tabId);
    });

    const subPill = document.getElementById("nav-materials-sub-pill");
    if (subPill) {
      if (tabId === "bi-archive") {
        subPill.textContent = I18N[state.lang].sub_pill_bi;
        subPill.style.display = "inline-flex";
      } else {
        subPill.style.display = "none";
      }
    }
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    syncNavTabsUI(tabId);
    closeMaterialsDropdown();
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `panel-${tabId}`);
    });
    if (tabId === "materials") renderMaterialsTab();
    if (tabId === "bi-archive") renderBiArchiveTab();
    if (tabId === "fair") renderPapersAndFair();
  }

  function syncPtableToggleUI() {
    const t = I18N[state.lang];
    const body = document.getElementById("ptable-body");
    const btn = document.getElementById("btn-ptable-toggle");
    const lbl = document.getElementById("lbl-ptable-toggle");
    if (body) body.classList.toggle("collapsed", !state.ptableOpen);
    if (btn) {
      btn.classList.toggle("collapsed", !state.ptableOpen);
      btn.setAttribute("aria-expanded", state.ptableOpen ? "true" : "false");
    }
    if (lbl) lbl.textContent = state.ptableOpen ? t.ptable_toggle_open : t.ptable_toggle_closed;
  }

  function applyLanguage() {
    // Clear cached language-specific baseline snapshots before rewriting localized text
    document.querySelectorAll("[data-orig-label-html], .te-label-customized").forEach((el) => {
      delete el.dataset.origLabelHtml;
      delete el.dataset.origLabelText;
      if (el.dataset.teLabelKey && el.dataset.teLabelKey.startsWith("auto:")) {
        delete el.dataset.teLabelKey;
      }
      el.classList.remove("te-label-customized");
    });
    ["f-colormode", "mat-sort-select"].forEach((selId) => {
      const sel = document.getElementById(selId);
      if (sel) Array.from(sel.options).forEach((opt) => { delete opt.dataset.origOptText; });
    });

    const t = I18N[state.lang];
    const elCount = Object.keys(elementMaterialCounts).length;
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const setHtml = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };
    const setPh = (id, val) => { const el = document.getElementById(id); if (el) el.placeholder = val; };

    const langBtn = document.getElementById("btn-lang");
    if (langBtn) langBtn.textContent = state.lang === "zh" ? "EN" : "中文";

    setText("brand-subtitle", t.subtitle);
    setText("lbl-tab-explorer", t.tab_explorer);
    setText("lbl-tab-materials", t.tab_materials);
    setText("lbl-tab-bi", t.tab_bi);
    setText("lbl-dd-materials-all", t.dd_materials_all);
    setText("lbl-dd-materials-all-sub", t.dd_materials_all_sub);
    setText("lbl-dd-specialized", t.dd_specialized);
    setText("lbl-dd-bi-sub", t.dd_bi_sub);
    setText("lbl-tab-fair", t.tab_fair);
    setText("lbl-rw-badge", t.rw_badge);
    setText("lbl-rw-add", t.rw_add);
    setText("lbl-rw-label-mgr", t.rw_label_mgr);
    setText("lbl-explorer-add", t.rw_add);
    setText("lbl-rw-save-disk", t.rw_save_disk);
    setText("lbl-rw-export-json", t.rw_export_json);
    setText("lbl-rw-export-bundle", t.rw_export_bundle);
    setText("lbl-rw-import-json", t.rw_import_json);
    setText("lbl-rw-undo", t.rw_undo);
    setText("lbl-rw-reset", t.rw_reset);
    setText("th-rw-actions", t.th_rw_actions);
    syncNavTabsUI(state.activeTab);
    syncReadWriteUI();

    setText("kpi-lbl-records", t.kpi_records);
    setText("kpi-lbl-materials", t.kpi_materials);
    setText("kpi-lbl-papers", t.kpi_papers);
    setText("kpi-lbl-goniopolar", t.kpi_goniopolar);
    setText("kpi-lbl-methods", t.kpi_methods);

    setText("ptable-title", t.ptable_title(elCount));
    setText("btn-clear-els", t.ptable_clear);
    syncPtableToggleUI();

    // Sidebar & Explorer
    setText("lbl-sidebar-title", t.sidebar_title);
    setText("btn-reset-filters", t.btn_reset);
    setText("lbl-f-search", t.f_search);
    setPh("f-search", t.f_search_ph);
    setText("lbl-f-track", t.f_track);
    setText("lbl-f-prop", t.f_prop);
    setText("lbl-f-class", t.f_class);
    setText("lbl-f-crystal", t.f_crystal);
    setText("lbl-f-form", t.f_form);
    setText("lbl-f-method", t.f_method);
    setHtml("lbl-f-temp", t.f_temp);
    setHtml("lbl-f-bfield", t.f_bfield);
    setText("lbl-f-primary", t.f_primary);

    setText("lbl-colormode", t.lbl_colormode);
    setText("lbl-export", t.lbl_export);
    const cm = document.getElementById("f-colormode");
    if (cm) {
      cm.options[0].text = t.color_smart;
      cm.options[1].text = t.color_prop;
      cm.options[2].text = t.color_excel;
    }

    setText("th-id", t.th_id);
    setText("th-material", t.th_material);
    setText("th-track", t.th_track);
    setText("th-prop", t.th_prop);
    setText("th-tensor", t.th_tensor);
    setText("th-value", t.th_value);
    setText("th-unit", t.th_unit);
    setText("th-cond", t.th_cond);
    setText("th-method", t.th_method);
    setText("th-source", t.th_source);
    setText("lbl-page-size", t.lbl_page_size);
    setText("btn-prev-page", t.btn_prev);
    setText("btn-next-page", t.btn_next);

    // Materials toolbar
    setHtml("btn-mat-only-b", t.mat_only_b);
    setHtml("btn-mat-only-ext", t.mat_only_ext);
    setHtml("btn-mat-only-gonio", t.mat_only_gonio);
    const ms = document.getElementById("mat-sort-select");
    if (ms) {
      ms.options[0].text = t.mat_sort_rich;
      ms.options[1].text = t.mat_sort_records;
      ms.options[2].text = t.mat_sort_alpha;
    }
    setPh("mat-search-input", t.mat_search_ph);

    // FAIR & Papers
    setHtml("lbl-fair-f", t.fair_f);
    setHtml("lbl-fair-a", t.fair_a);
    setHtml("lbl-fair-i", t.fair_i);
    setHtml("lbl-fair-r", t.fair_r);
    setText("fair-el-count", String(elCount));
    setText("lbl-fair-prog", t.fair_prog);
    setText("lbl-papers-title", t.papers_title(DATA.papers.length));
    setPh("paper-search-input", t.papers_search_ph);
    setText("btn-download-bib", t.btn_download_bib);
    setText("th-paper-year", t.th_paper_year);
    setText("th-paper-title", t.th_paper_title);
    setText("th-paper-mats", t.th_paper_mats);
    setText("th-paper-recs", t.th_paper_recs);
    setText("th-paper-actions", t.th_paper_actions);

    // Drawer chrome
    setText("lbl-drawer-kicker", t.drawer_kicker);
    setText("btn-close-drawer", t.drawer_close);
    setText("btn-drawer-back", t.drawer_back);

    // Hero cover bilingual copy
    setText("hero-kicker", t.hero_kicker);
    setText("hero-title-sub", t.hero_title_sub);
    setHtml("hero-desc", t.hero_desc);
    setText("hero-disclaimer", t.hero_disclaimer);
    setText("btn-hero-explorer", t.hero_btn_explorer);
    setText("btn-hero-materials", t.hero_btn_materials);
    setText("btn-hero-bi", t.hero_btn_bi);
    setText("btn-hero-github", t.hero_btn_github);

    populateSelects();
    renderPeriodicTable();
    applyFilters();
    renderMaterialsTab();
    renderBiArchiveTab();
    renderPapersAndFair();
    applyCustomLabels(document);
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
    } else if (h === "#bi-archive") {
      switchTab("bi-archive");
    } else if (h.startsWith("#tab=")) {
      const tb = decodeURIComponent(h.slice("#tab=".length));
      if (["explorer", "materials", "bi-archive", "fair"].includes(tb)) switchTab(tb);
    }
  }

  function syncThemeUI() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const btn = document.getElementById("btn-theme");
    if (btn) {
      btn.innerHTML = state.theme === "dark"
        ? '<svg class="ui-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1.8v1.5M8 12.7v1.5M1.8 8h1.5M12.7 8h1.5M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1"/></svg><span>Light</span>'
        : '<svg class="ui-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M13 9.7A5.4 5.4 0 0 1 6.3 3a5.5 5.5 0 1 0 6.7 6.7Z"/></svg><span>Dark</span>';
    }
  }

  function initScrollFabs() {
    const fabGroup = document.getElementById("scroll-fab-group");
    const btnTop = document.getElementById("btn-scroll-top");
    const btnBot = document.getElementById("btn-scroll-bottom");
    if (!fabGroup) return;
    const update = () => {
      const docH = document.documentElement.scrollHeight;
      const winH = window.innerHeight;
      const y = window.scrollY || window.pageYOffset || 0;
      const scrollable = docH - winH > 260;
      fabGroup.classList.toggle("visible", scrollable);
      if (btnTop) btnTop.classList.toggle("is-hidden", y < 220);
      if (btnBot) btnBot.classList.toggle("is-hidden", y + winH >= docH - 120);
    };
    if (btnTop) btnTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    if (btnBot) btnBot.addEventListener("click", () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" }));
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  function init() {
    const restoredDraft = rwLoadDraft();
    const restoredLabels = uiLabelsLoadDraft();
    rebuildDerivedData();
    syncThemeUI();
    syncReadWriteUI();
    applyLanguage();
    initScrollFabs();
    detectLocalEditServer();

    if ((restoredDraft || restoredLabels) && rwHasChanges()) {
      showToast(state.lang === "zh"
        ? "已恢复浏览器中暂存的本地手动修改"
        : "Restored unsaved local edits from browser draft");
    }

    // Wire Universal UI Label Inline Editing Mode & Popover
    const lblModeBtn = document.getElementById("btn-rw-label-mode");
    if (lblModeBtn) lblModeBtn.addEventListener("click", () => setLabelEditMode(!state.labelEditMode));
    const lblMgrBtn = document.getElementById("btn-rw-label-mgr");
    if (lblMgrBtn) lblMgrBtn.addEventListener("click", () => openLabelManagerDrawer(""));
    const lblBannerMgr = document.getElementById("btn-label-banner-mgr");
    if (lblBannerMgr) lblBannerMgr.addEventListener("click", () => openLabelManagerDrawer(""));
    const lblBannerExit = document.getElementById("btn-label-banner-exit");
    if (lblBannerExit) lblBannerExit.addEventListener("click", () => setLabelEditMode(false));

    const popInput = document.getElementById("label-pop-input");
    if (popInput) {
      popInput.addEventListener("input", updateLabelPopoverPreview);
      popInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && !ev.shiftKey) {
          ev.preventDefault();
          saveInlineLabelEdit();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          closeInlineLabelEditor();
        }
      });
    }
    const popSave = document.getElementById("btn-label-pop-save");
    if (popSave) popSave.addEventListener("click", saveInlineLabelEdit);
    const popReset = document.getElementById("btn-label-pop-reset");
    if (popReset) popReset.addEventListener("click", resetInlineLabelEdit);
    const popCancel = document.getElementById("btn-label-pop-cancel");
    if (popCancel) popCancel.addEventListener("click", closeInlineLabelEditor);
    const popTrigger = document.getElementById("btn-label-pop-trigger");
    if (popTrigger) {
      popTrigger.addEventListener("click", () => {
        const tgt = labelPopoverTarget;
        closeInlineLabelEditor();
        if (!tgt) return;
        const clickable = tgt.closest("button, a, th[data-sort], [data-tab]") || tgt;
        labelBypassClickOnce = true;
        try { clickable.click(); } finally { labelBypassClickOnce = false; }
      });
    }

    const impLabelsInput = document.getElementById("rw-import-labels-file");
    if (impLabelsInput) {
      impLabelsInput.addEventListener("change", () => {
        const file = impLabelsInput.files && impLabelsInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""));
            if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON object");
            uiLabelsPushUndo();
            if (parsed.zh || parsed.en) {
              state.uiLabels = {
                zh: (parsed.zh && typeof parsed.zh === "object") ? parsed.zh : {},
                en: (parsed.en && typeof parsed.en === "object") ? parsed.en : {}
              };
            } else {
              state.uiLabels[state.lang] = parsed;
            }
            uiLabelsPersistDraft();
            applyLanguage();
            syncReadWriteUI();
            openLabelManagerDrawer("");
            showToast(state.lang === "zh" ? "✅ 已导入自定义界面标签！" : "✅ Imported custom UI labels!");
          } catch (err) {
            showToast((state.lang === "zh" ? "导入标签失败: " : "Import failed: ") + String(err.message || err));
          } finally {
            impLabelsInput.value = "";
          }
        };
        reader.readAsText(file, "utf-8");
      });
    }

    // Hover highlight & capture-phase click interception in Label Edit Mode
    document.addEventListener("mouseover", (ev) => {
      if (!state.labelEditMode || !state.readWriteMode) return;
      const target = resolveEditableLabelTarget(ev.target);
      if (labelHoverEl && labelHoverEl !== target) {
        labelHoverEl.classList.remove("te-editable-hover");
      }
      labelHoverEl = target;
      if (labelHoverEl) labelHoverEl.classList.add("te-editable-hover");
    });

    document.addEventListener("click", (ev) => {
      const pop = document.getElementById("label-inline-popover");
      if (pop && pop.style.display !== "none" && !pop.contains(ev.target)) {
        if (!state.labelEditMode) closeInlineLabelEditor();
      }
      if (!state.labelEditMode || !state.readWriteMode || labelBypassClickOnce || ev.altKey) return;
      if (pop && pop.contains(ev.target)) return;
      const target = resolveEditableLabelTarget(ev.target);
      if (!target) {
        closeInlineLabelEditor();
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      ev.stopImmediatePropagation();
      openInlineLabelEditor(target);
    }, true);

    // Lightweight MutationObserver to auto-reapply custom labels on dynamic renders (drawer, tabs, cards)
    let labelMutRaf = 0;
    const labelObserver = new MutationObserver(() => {
      if (labelApplying || uiLabelTotalCount() === 0) return;
      if (labelMutRaf) return;
      labelMutRaf = window.requestAnimationFrame(() => {
        labelMutRaf = 0;
        applyCustomLabels(document);
      });
    });
    labelObserver.observe(document.body, { childList: true, subtree: true });

    // Tab clicks & Material Archives Dropdown
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
    });
    document.querySelectorAll(".nav-dropdown-item").forEach((item) => {
      item.addEventListener("click", (ev) => {
        ev.stopPropagation();
        switchTab(item.getAttribute("data-tab"));
      });
    });
    const matDropdown = document.getElementById("nav-materials-dropdown");
    const matCaretBtn = document.getElementById("btn-materials-dropdown-toggle");
    if (matDropdown && matCaretBtn) {
      matCaretBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const isOpen = matDropdown.classList.toggle("open");
        matCaretBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
      document.addEventListener("click", (ev) => {
        if (!matDropdown.contains(ev.target)) closeMaterialsDropdown();
      });
    }

    // Read-Write Mode Toggle & Workbench Actions
    const rwToggleBtn = document.getElementById("btn-rw-mode");
    if (rwToggleBtn) {
      rwToggleBtn.addEventListener("click", () => {
        state.readWriteMode = !state.readWriteMode;
        try { localStorage.setItem("te-station-rw-mode", String(state.readWriteMode)); } catch (e) {}
        syncReadWriteUI();
        renderExplorerTable();
        renderBiArchiveTab();
        showToast(state.readWriteMode
          ? (state.lang === "zh" ? "已切换为临时可读写模式 ✏️" : "Switched to Read-Write Mode ✏️")
          : (state.lang === "zh" ? "已切换为只读模式 🔒" : "Switched to Read-Only Mode 🔒"));
      });
    }

    const openAddRecord = () => openRecordEditor(null, { returnTo: "close" });
    const rwAddBtn = document.getElementById("btn-rw-add-record");
    if (rwAddBtn) rwAddBtn.addEventListener("click", openAddRecord);
    const expAddBtn = document.getElementById("btn-explorer-add-rec");
    if (expAddBtn) expAddBtn.addEventListener("click", openAddRecord);

    const rwSaveDiskBtn = document.getElementById("btn-rw-save-disk");
    if (rwSaveDiskBtn) rwSaveDiskBtn.addEventListener("click", rwSaveToDisk);

    const rwExportJsonBtn = document.getElementById("btn-rw-export-json");
    if (rwExportJsonBtn) {
      rwExportJsonBtn.addEventListener("click", () => {
        downloadBlob("anisotropic_te_records.json", JSON.stringify(DATA.records, null, 2), "application/json;charset=utf-8");
        showToast(state.lang === "zh"
          ? `已导出 anisotropic_te_records.json (${DATA.records.length} 条)，覆盖 data/ 后运行 build_fair_package.py 即可同步全站！`
          : `Exported anisotropic_te_records.json (${DATA.records.length} records).`);
      });
    }

    const rwExportBundleBtn = document.getElementById("btn-rw-export-bundle");
    if (rwExportBundleBtn) {
      rwExportBundleBtn.addEventListener("click", () => {
        const js = "// Auto-generated TE Station FAIR Data Bundle (exported from UI Read-Write Mode)\nwindow.TE_STATION_DATA = " + JSON.stringify(DATA) + ";\n";
        downloadBlob("te_station_bundle.js", js, "application/javascript;charset=utf-8");
        showToast(state.lang === "zh"
          ? "已导出 te_station_bundle.js，覆盖 data/ 与 source/data/ 即可直接离线生效！"
          : "Exported updated te_station_bundle.js!");
      });
    }

    const rwImportBtn = document.getElementById("btn-rw-import-json");
    const rwImportInput = document.getElementById("rw-import-file");
    if (rwImportBtn && rwImportInput) {
      rwImportBtn.addEventListener("click", () => rwImportInput.click());
      rwImportInput.addEventListener("change", () => {
        const file = rwImportInput.files && rwImportInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""));
            const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.records) ? parsed.records : null);
            if (!arr) throw new Error("JSON must be an array of records or { records: [...] }");
            rwPushUndo();
            DATA.records = arr;
            state.rwModifiedIds = new Set(arr.map((x) => x.id));
            rwRefreshAllViews();
            showToast(state.lang === "zh"
              ? `✅ 已导入 ${arr.length} 条记录！`
              : `✅ Imported ${arr.length} records!`);
          } catch (err) {
            showToast((state.lang === "zh" ? "导入失败: " : "Import failed: ") + String(err.message || err));
          } finally {
            rwImportInput.value = "";
          }
        };
        reader.readAsText(file, "utf-8");
      });
    }

    const rwUndoBtn = document.getElementById("btn-rw-undo");
    if (rwUndoBtn) rwUndoBtn.addEventListener("click", rwUndo);
    const rwResetBtn = document.getElementById("btn-rw-reset");
    if (rwResetBtn) rwResetBtn.addEventListener("click", rwResetAll);

    // Periodic table toggle & AND/OR
    const togglePtable = () => {
      state.ptableOpen = !state.ptableOpen;
      syncPtableToggleUI();
    };
    document.getElementById("ptable-header").addEventListener("click", (ev) => {
      if (ev.target.closest("button")) return;
      togglePtable();
    });
    const ptableToggleBtn = document.getElementById("btn-ptable-toggle");
    if (ptableToggleBtn) ptableToggleBtn.addEventListener("click", togglePtable);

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
      state.exactMaterial = null;
      state.exactPaper = null;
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

    // Pagination (Prev, Next, Page Size, Quick Jump)
    document.getElementById("btn-prev-page").addEventListener("click", () => {
      if (state.page > 1) { state.page--; renderExplorerTable(); }
    });
    document.getElementById("btn-next-page").addEventListener("click", () => {
      state.page++; renderExplorerTable();
    });
    const pageSizeSel = document.getElementById("page-size-select");
    if (pageSizeSel) {
      pageSizeSel.addEventListener("change", () => {
        state.pageSize = parseInt(pageSizeSel.value, 10) || 25;
        state.page = 1;
        renderExplorerTable();
      });
    }
    const doPageJump = () => {
      const inp = document.getElementById("page-jump-input");
      if (!inp) return;
      const target = parseInt(inp.value, 10);
      const totalPages = Math.max(1, Math.ceil(state.filteredRecords.length / state.pageSize));
      if (!Number.isNaN(target) && target >= 1) {
        state.page = Math.min(totalPages, Math.max(1, target));
        inp.value = "";
        renderExplorerTable();
      }
    };
    const jumpBtn = document.getElementById("btn-page-jump");
    if (jumpBtn) jumpBtn.addEventListener("click", doPageJump);
    const jumpInp = document.getElementById("page-jump-input");
    if (jumpInp) {
      jumpInp.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") { ev.preventDefault(); doPageJump(); }
      });
    }

    // Export buttons
    document.querySelectorAll("[data-export]").forEach((btn) => {
      btn.addEventListener("click", () => exportFiltered(btn.getAttribute("data-export")));
    });

    // Materials condition flags, sort & search
    document.querySelectorAll(".filter-pill[data-mat-flag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const flag = btn.getAttribute("data-mat-flag");
        state.matFlags[flag] = !state.matFlags[flag];
        btn.classList.toggle("active", state.matFlags[flag]);
        renderMaterialsTab();
      });
    });
    const matSortSel = document.getElementById("mat-sort-select");
    if (matSortSel) {
      matSortSel.addEventListener("change", () => {
        state.matSort = matSortSel.value;
        renderMaterialsTab();
      });
    }
    document.getElementById("mat-search-input").addEventListener("input", (ev) => {
      state.matSearch = ev.target.value;
      renderMaterialsTab();
    });

    // Papers search
    document.getElementById("paper-search-input").addEventListener("input", (ev) => {
      state.paperSearch = ev.target.value;
      renderPapersAndFair();
    });

    // Theme & Language & Cite
    document.getElementById("btn-theme").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("te-station-theme", state.theme); } catch (e) {}
      syncThemeUI();
    });
    document.getElementById("btn-lang").addEventListener("click", () => {
      state.lang = state.lang === "zh" ? "en" : "zh";
      try { localStorage.setItem("te-station-lang", state.lang); } catch (e) {}
      applyLanguage();
    });
    document.getElementById("btn-cite-dataset").addEventListener("click", () => {
      const bib = `@misc{TEStation2026,\n  author       = {LeonZhang},\n  title        = {TE Station: Anisotropic Thermoelectric Transport Database},\n  year         = {2026},\n  publisher    = {GitHub},\n  journal      = {GitHub repository},\n  howpublished = {\\url{https://github.com/leonzhang436/leonzhang436.github.io}},\n  url          = {https://leonzhang436.github.io}\n}`;
      copyText(bib);
      showToast(state.lang === "zh" ? "已复制数据库 BibTeX 引用至剪贴板！" : "Dataset BibTeX copied to clipboard!");
    });
    const copyFairCodeBtn = document.getElementById("btn-copy-fair-code");
    if (copyFairCodeBtn) {
      copyFairCodeBtn.addEventListener("click", () => {
        const pre = document.getElementById("fair-code-snippet");
        if (pre) {
          copyText(pre.textContent || "");
          showToast(state.lang === "zh" ? "已复制 Python 示例代码！" : "Python snippet copied!");
        }
      });
    }

    // Hero cover CTA actions
    const scrollToWorkspace = () => {
      const el = document.getElementById("workspace-anchor");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const heroExpBtn = document.getElementById("btn-hero-explorer");
    if (heroExpBtn) heroExpBtn.addEventListener("click", () => { switchTab("explorer"); scrollToWorkspace(); });
    const heroMatBtn = document.getElementById("btn-hero-materials");
    if (heroMatBtn) heroMatBtn.addEventListener("click", () => { switchTab("materials"); scrollToWorkspace(); });
    const heroBiBtn = document.getElementById("btn-hero-bi");
    if (heroBiBtn) heroBiBtn.addEventListener("click", () => { switchTab("bi-archive"); scrollToWorkspace(); });

    // Drawer close & back
    const backBtn = document.getElementById("btn-drawer-back");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        if (state.lastDossierFormula) openMaterialDossier(state.lastDossierFormula, state.dossierFormFilter);
      });
    }
    document.getElementById("btn-close-drawer").addEventListener("click", closeDrawer);
    document.getElementById("drawer-backdrop").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        const pop = document.getElementById("label-inline-popover");
        if (pop && pop.style.display !== "none") {
          closeInlineLabelEditor();
          return;
        }
        closeDrawer();
        closeMaterialsDropdown();
      }
    });

    handleHashRouting();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
