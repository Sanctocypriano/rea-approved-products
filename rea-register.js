/*!
 * REA Approved Products Register — embeddable web component
 * <rea-product-register> · no dependencies · Shadow-DOM isolated (won't clash with host CSS)
 *
 * Attributes
 *   data-src          JSON or CSV URL with the clean register (default: data/products.json)
 *   data-live-src     optional live source tried first: published Google-Sheet CSV URL,
 *                     or "gsheet:<SHEET_ID>:<GID>" for a clean register tab (Google gviz API)
 *   data-refresh      seconds between automatic re-fetches of the live source (default 300, 0 = off)
 *   data-category     initial category key (smg, shs, battery, pv, meter, streetlight, transformer)
 *   data-compact      "true" hides the stats header (for narrow sidebars)
 *   data-accent       brand colour override, e.g. "#006438"
 */
(function () {
  'use strict';

  const CATEGORY_META = {
    smg:         { label: 'Solar Mini-Grid Solutions', short: 'Mini-Grids', icon: 'grid', description: 'Integrated mini-grid packages (inverters, BESS, PV, controls) cleared for REA mini-grid projects.' },
    shs:         { label: 'Solar Home Systems', short: 'Home Systems', icon: 'home' },
    battery:     { label: 'Lithium (LiFePO4) Batteries', short: 'Batteries', icon: 'battery' },
    pv:          { label: 'PV Modules', short: 'PV Panels', icon: 'panel' },
    meter:       { label: 'Smart Meters', short: 'Smart Meters', icon: 'meter' },
    streetlight: { label: 'All-in-One Solar Street Lights', short: 'Street Lights', icon: 'light' },
    transformer: { label: 'Distribution Transformers', short: 'Transformers', icon: 'trafo' },
  };

  const ICONS = {
    all: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
    grid: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/><path d="M12 2v1M4.2 5.2l.7.7M19.8 5.2l-.7.7"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/><path d="M8 8l2-1.5"/>',
    battery: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M11 9l-2 3h4l-2 3"/>',
    panel: '<path d="M4 4h16l-2 12H6z"/><path d="M4.7 8h14.6M5.3 12h13.4M9.5 4l-.7 12M14.5 4l.7 12M12 16v4M8 20h8"/>',
    meter: '<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="7" y="6" width="10" height="5" rx="1"/><path d="M8 15h2M14 15h2M8 18h2M14 18h2"/>',
    light: '<path d="M12 21V8M12 8c0-3 2-5 6-5M14 3h7v3h-7z"/><path d="M17.5 8.5l-.8 1.6M20 8.5l.6 1.6M9 21h6"/>',
    trafo: '<rect x="5" y="7" width="14" height="13" rx="1.5"/><path d="M8 7V4M12 7V3M16 7V4M8 11h8M8 14h8M8 17h8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    cards: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    table: '<path d="M3 5h18M3 12h18M3 19h18"/>',
    live: '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>',
    printer: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/>',
  };
  const icon = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  const FIELDS = ['id','category','company','product','batch','testDate','result','status','standard','remarks','phone','email','testLocation','ratedPowerW','measuredVoltageV','measuredCurrentA','measuredPowerW','lumens','capacityKVA','primaryV','secondaryV','serialNo','impedancePct','calcCapacityKVA'];
  const LABELS = {
    company: 'Company', product: 'Product / Brand', batch: 'Test batch', testDate: 'Test date', result: 'Test result',
    status: 'Status', standard: 'Reference standard', remarks: 'Remarks', phone: 'Phone', email: 'E-mail',
    testLocation: 'Test location', ratedPowerW: 'Rated power (W)', measuredVoltageV: 'Measured voltage (V)',
    measuredCurrentA: 'Measured current (A)', measuredPowerW: 'Measured power (W)', lumens: 'Luminous flux (lm)',
    capacityKVA: 'Rated capacity (kVA)', primaryV: 'Primary voltage (V)', secondaryV: 'Secondary voltage (V)',
    serialNo: 'Serial no.', impedancePct: 'Impedance (%)', calcCapacityKVA: 'Calculated capacity (kVA)',
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (s) => {
    if (!s) return '';
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return s;
    return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  /* ---------- CSV ---------- */
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }

  // Accept friendly column headers ("Company Name", "Test Date", "Category") from a human-maintained sheet
  const HEADER_ALIASES = {
    category: ['category', 'product category', 'group'], company: ['company', 'company name', 'manufacturer', 'make'],
    product: ['product', 'product name', 'product description', 'brand'], batch: ['batch', 'test batch', 'cohort'],
    testDate: ['testdate', 'test date', 'date of test', 'date'], result: ['result', 'test result', 'remark', 'remarks/result'],
    status: ['status'], standard: ['standard', 'reference standard'], remarks: ['remarks', 'comment', 'comments'],
    phone: ['phone', 'phone no', 'contact', 'telephone'], email: ['email', 'e-mail', 'email address'],
  };
  function rowsToRecords(rows) {
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const idx = {};
    FIELDS.forEach((f) => {
      let i = head.indexOf(f.toLowerCase());
      if (i < 0 && HEADER_ALIASES[f]) i = head.findIndex((h) => HEADER_ALIASES[f].includes(h));
      if (i >= 0) idx[f] = i;
    });
    const catKeyFor = (v) => {
      const s = String(v || '').toLowerCase().trim();
      if (CATEGORY_META[s]) return s;
      const hit = Object.entries(CATEGORY_META).find(([, m]) => m.label.toLowerCase() === s || m.short.toLowerCase() === s);
      return hit ? hit[0] : s.replace(/\W+/g, '-');
    };
    return rows.slice(1).map((r, n) => {
      const o = {};
      FIELDS.forEach((f) => (o[f] = idx[f] != null ? String(r[idx[f]] ?? '').trim() : ''));
      o.category = catKeyFor(o.category);
      if (!o.id) o.id = `${o.category}-${n + 1}`;
      if (!o.status) o.status = /^pass/i.test(o.result) || !o.result ? 'Approved' : 'Not approved';
      return o;
    }).filter((o) => o.company || o.product);
  }

  async function loadSource(src) {
    let url = src;
    const g = /^gsheet:([\w-]+):?(\d*)$/.exec(src);
    if (g) url = `https://docs.google.com/spreadsheets/d/${g[1]}/gviz/tq?tqx=out:csv${g[2] ? '&gid=' + g[2] : ''}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (/^\s*[{[]/.test(text)) {
      const j = JSON.parse(text);
      return Array.isArray(j) ? { products: j } : j;
    }
    return { products: rowsToRecords(parseCSV(text)) };
  }

  /* ---------- Styles ---------- */
  const CSS = `
  :host{--accent:#006438;--accent-2:#0a7d4a;--accent-soft:#e6f2ec;--sun:#f5a623;--ink:#0f1f17;--muted:#5b6b62;--line:#e3e9e5;--bg:#f6f8f7;--card:#fff;--bad:#b42318;--bad-soft:#fdecea;
    display:block;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--ink);line-height:1.45;font-size:15px}
  *{box-sizing:border-box}
  button,input,select{font:inherit;color:inherit}
  .wrap{background:var(--bg);border:1px solid var(--line);border-radius:18px;overflow:hidden}
  .top{background:linear-gradient(135deg,var(--accent) 0%,#024a2a 100%);color:#fff;padding:22px 24px 18px;position:relative;overflow:hidden}
  .top:after{content:"";position:absolute;right:-60px;top:-60px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(245,166,35,.55),rgba(245,166,35,0) 70%)}
  .top h2{margin:0 0 4px;font-size:20px;font-weight:700;letter-spacing:-.01em}
  .top p{margin:0;opacity:.85;font-size:13.5px}
  .stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:16px;position:relative;z-index:1}
  .stat{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:10px 12px}
  .stat b{display:block;font-size:22px;line-height:1.1}
  .stat span{font-size:12px;opacity:.85}
  .src{display:flex;align-items:center;gap:6px;margin-top:12px;font-size:12px;opacity:.9;position:relative;z-index:1}
  .dot{width:8px;height:8px;border-radius:50%;background:#9be7b9;box-shadow:0 0 0 0 rgba(155,231,185,.7);animation:pulse 2s infinite}
  .dot.off{background:#f5c46b;animation:none}
  @keyframes pulse{70%{box-shadow:0 0 0 8px rgba(155,231,185,0)}100%{box-shadow:0 0 0 0 rgba(155,231,185,0)}}
  .tabs{position:relative;display:flex;flex-wrap:wrap;gap:8px;padding:14px 16px 4px;background:#fff;border-bottom:1px solid var(--line)}
  .tab{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;padding:9px 14px;border-radius:999px;border:1px solid var(--line);background:#fff;cursor:pointer;font-size:14px;margin-bottom:10px;transition:.15s}
  .tab:hover{border-color:var(--accent);color:var(--accent)}
  .tab[aria-selected="true"]{background:var(--accent);border-color:var(--accent);color:#fff}
  .tab .n{font-size:12px;padding:1px 7px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-weight:600}
  .tab[aria-selected="true"] .n{background:rgba(255,255,255,.2);color:#fff}
  .catdesc{padding:12px 18px 0;color:var(--muted);font-size:13.5px;min-height:18px}
  .tools{display:flex;flex-wrap:wrap;gap:10px;padding:12px 16px;align-items:center}
  .search{flex:1 1 260px;display:flex;align-items:center;gap:8px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:0 12px;color:var(--muted)}
  .search:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
  .search input{border:0;outline:0;padding:11px 0;width:100%;background:transparent;color:var(--ink)}
  select,.btn{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px;cursor:pointer}
  .btn{display:inline-flex;align-items:center;gap:6px}
  .btn:hover,select:hover{border-color:var(--accent)}
  .seg{display:inline-flex;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff}
  .seg button{border:0;background:transparent;padding:9px 11px;cursor:pointer;color:var(--muted)}
  .seg button[aria-pressed="true"]{background:var(--accent-soft);color:var(--accent)}
  label.chk{display:inline-flex;align-items:center;gap:6px;font-size:14px;color:var(--muted);cursor:pointer;user-select:none}
  label.chk input{accent-color:var(--accent);width:16px;height:16px}
  .count{padding:0 18px 8px;font-size:13px;color:var(--muted)}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:14px;padding:4px 16px 20px}
  .card{min-width:0;overflow-wrap:anywhere;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:10px;cursor:pointer;transition:transform .15s,box-shadow .15s,border-color .15s;text-align:left}
  .card:hover,.card:focus-visible{transform:translateY(-2px);box-shadow:0 10px 24px -12px rgba(0,60,30,.35);border-color:#b9d6c6;outline:none}
  .card .hd{display:flex;gap:12px;align-items:flex-start}
  .ic{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent)}
  .card h3{margin:0;font-size:15.5px;line-height:1.3}
  .card .co{font-size:13px;color:var(--muted);margin-top:2px}
  .badge{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;padding:3px 9px;border-radius:999px;background:var(--accent-soft);color:var(--accent);white-space:nowrap}
  .badge.bad{background:var(--bad-soft);color:var(--bad)}
  .chips{display:flex;flex-wrap:wrap;gap:6px}
  .chip{font-size:12px;padding:3px 8px;border-radius:8px;background:var(--bg);border:1px solid var(--line);color:#33463b}
  .chip.sun{background:#fff6e6;border-color:#fde3b5;color:#8a5a00}
  .ft{display:flex;justify-content:space-between;align-items:center;margin-top:auto;padding-top:8px;border-top:1px dashed var(--line);font-size:12.5px;color:var(--muted)}
  .acts{display:flex;gap:6px}
  .acts a{width:30px;height:30px;display:grid;place-items:center;border-radius:9px;border:1px solid var(--line);color:var(--accent);text-decoration:none}
  .acts a:hover{background:var(--accent);color:#fff;border-color:var(--accent)}
  .tbl{padding:4px 16px 20px;overflow-x:auto}
  table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden;font-size:14px}
  th,td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--line);vertical-align:top}
  th{background:#f0f5f2;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);position:sticky;top:0;cursor:pointer;white-space:nowrap}
  tr:last-child td{border-bottom:0}
  tbody tr{cursor:pointer}
  tbody tr:hover{background:#f7fbf9}
  .empty{padding:40px 20px;text-align:center;color:var(--muted)}
  .skel{height:150px;border-radius:16px;background:linear-gradient(90deg,#eef2f0 25%,#f7f9f8 50%,#eef2f0 75%);background-size:200% 100%;animation:sh 1.2s infinite}
  @keyframes sh{to{background-position:-200% 0}}
  .ov{position:fixed;inset:0;background:rgba(10,25,18,.45);display:flex;justify-content:flex-end;z-index:2147483000;animation:fade .15s}
  @keyframes fade{from{opacity:0}}
  .drawer{width:min(460px,100%);height:100%;background:#fff;overflow:auto;padding:22px;animation:slide .2s ease-out;box-shadow:-20px 0 40px -20px rgba(0,0,0,.3)}
  @keyframes slide{from{transform:translateX(40px);opacity:.4}}
  .drawer .x{float:right;border:1px solid var(--line);background:#fff;border-radius:10px;width:36px;height:36px;display:grid;place-items:center;cursor:pointer}
  .drawer h3{margin:6px 0 2px;font-size:20px}
  dl{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:18px 0;font-size:14px}
  dt{color:var(--muted)}
  dd{margin:0;font-weight:500;word-break:break-word}
  .cta{display:flex;gap:8px;flex-wrap:wrap}
  .cta a{display:inline-flex;align-items:center;gap:6px;padding:10px 14px;border-radius:12px;background:var(--accent);color:#fff;text-decoration:none;font-size:14px}
  .cta a.alt{background:#fff;color:var(--accent);border:1px solid var(--accent)}
  .note{font-size:12px;color:var(--muted);margin-top:16px;padding:10px 12px;background:var(--bg);border-radius:10px}
  .foot{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:12px 18px;border-top:1px solid var(--line);font-size:12px;color:var(--muted);background:#fff}
  .err{margin:12px 16px;padding:10px 12px;border-radius:10px;background:#fff6e6;color:#8a5a00;font-size:13px;display:flex;gap:8px;align-items:center}
  @media (max-width:640px){.search{flex-basis:100%}.tools select{flex:1 1 140px;min-width:0}.tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.tabs::-webkit-scrollbar{display:none}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.top{padding:18px}.tools{padding:10px 12px}.grid{padding:4px 12px 16px;grid-template-columns:minmax(0,1fr)}.hide-sm{display:none}}
  @media print{.tabs,.tools,.acts,.foot .btn{display:none}.wrap{border:0}.grid{grid-template-columns:1fr 1fr}.card{break-inside:avoid}}
  `;

  class REAProductRegister extends HTMLElement {
    constructor() {
      super();
      this.root = this.attachShadow({ mode: 'open' });
      this.state = { cat: 'all', q: '', approvedOnly: true, batch: '', sort: 'category', view: 'cards', products: [], categories: [], meta: {}, live: false, loadedAt: null, error: '' };
    }

    connectedCallback() {
      const accent = this.dataset.accent;
      if (accent) this.style.setProperty('--accent', accent);
      this.state.cat = this.dataset.category || this._fromHash('cat') || 'all';
      this.state.q = this._fromHash('q') || '';
      this.root.innerHTML = `<style>${CSS}</style><div class="wrap" part="container"><div class="grid">${'<div class="skel"></div>'.repeat(6)}</div></div>`;
      this.load();
      const every = +(this.dataset.refresh ?? 300);
      if (this.dataset.liveSrc && every > 0) this._timer = setInterval(() => this.load(true), every * 1000);
      this._hash = () => { const c = this._fromHash('cat'); if (c && c !== this.state.cat) { this.state.cat = c; this.render(); } };
      window.addEventListener('hashchange', this._hash);
    }
    disconnectedCallback() { clearInterval(this._timer); window.removeEventListener('hashchange', this._hash); }

    _fromHash(k) { return new URLSearchParams(location.hash.slice(1)).get(k); }
    _toHash() {
      const p = new URLSearchParams(location.hash.slice(1));
      this.state.cat === 'all' ? p.delete('cat') : p.set('cat', this.state.cat);
      this.state.q ? p.set('q', this.state.q) : p.delete('q');
      const h = p.toString();
      history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
    }

    async load(silent) {
      const live = this.dataset.liveSrc, snap = this.dataset.src || 'data/products.json';
      let data = null, isLive = false, err = '';
      if (live) {
        try { data = await loadSource(live); isLive = true; } catch (e) { err = 'Live register unreachable - showing the last published snapshot.'; }
      }
      if (!data) {
        try { data = await loadSource(snap); } catch (e) { if (!silent) { this.state.error = 'Could not load the product register (' + e.message + ').'; this.render(); } return; }
      }
      const products = (data.products || []).filter((p) => p.company || p.product);
      const canon = Object.keys(CATEGORY_META);
      const cats = (data.categories && data.categories.length ? data.categories.map((c) => c.key)
        : [...new Set(products.map((p) => p.category))].sort((a, b) => ((canon.indexOf(a) + 1) || 99) - ((canon.indexOf(b) + 1) || 99)));
      Object.assign(this.state, {
        products, meta: data, live: isLive, error: err, loadedAt: new Date(),
        categories: cats.map((k) => {
          const c = (data.categories || []).find((x) => x.key === k) || {};
          const m = CATEGORY_META[k] || { label: k, short: k, icon: 'all' };
          return { key: k, label: c.label || m.label, short: c.short || m.short, description: c.description || '', icon: m.icon };
        }),
      });
      this.dispatchEvent(new CustomEvent('register-loaded', { detail: { count: products.length, live: isLive }, bubbles: true, composed: true }));
      this.render();
    }

    filtered() {
      const { products, cat, q, approvedOnly, batch, sort } = this.state;
      const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      let list = products.filter((p) =>
        (cat === 'all' || p.category === cat) &&
        (!approvedOnly || p.status === 'Approved') &&
        (!batch || p.batch === batch) &&
        terms.every((t) => [p.company, p.product, p.email, p.batch, p.capacityKVA && p.capacityKVA + 'kva', (CATEGORY_META[p.category] || {}).short].join(' ').toLowerCase().includes(t)));
      const order = Object.fromEntries(this.state.categories.map((c, i) => [c.key, i]));
      const by = {
        company: (a, b) => a.company.localeCompare(b.company) || a.product.localeCompare(b.product),
        product: (a, b) => a.product.localeCompare(b.product),
        date: (a, b) => (b.testDate || '').localeCompare(a.testDate || ''),
        category: (a, b) => (order[a.category] ?? 99) - (order[b.category] ?? 99) || a.company.localeCompare(b.company) || a.product.localeCompare(b.product),
      }[sort];
      return list.sort(by);
    }

    specChips(p) {
      const c = [];
      if (p.ratedPowerW) c.push(`<span class="chip sun">${esc(p.ratedPowerW)} W rated</span>`);
      if (p.lumens) c.push(`<span class="chip sun">${esc(p.lumens)} lm</span>`);
      if (p.capacityKVA) c.push(`<span class="chip sun">${esc(p.capacityKVA)} kVA</span>`);
      if (p.primaryV) c.push(`<span class="chip">${esc((+p.primaryV / 1000) || p.primaryV)} kV primary</span>`);
      if (p.standard) c.push(`<span class="chip">${esc(p.standard)}</span>`);
      if (p.batch) c.push(`<span class="chip">${esc(p.batch)}</span>`);
      return c.join('');
    }

    contact(p) {
      const tel = (p.phone || '').replace(/\s/g, '');
      return `${tel ? `<a href="tel:${esc(tel)}" title="Call ${esc(p.phone)}" aria-label="Call ${esc(p.company)}">${icon('phone', 15)}</a>` : ''}${p.email ? `<a href="mailto:${esc(p.email)}" title="${esc(p.email)}" aria-label="E-mail ${esc(p.company)}">${icon('mail', 15)}</a>` : ''}`;
    }

    render() {
      const s = this.state;
      const list = this.filtered();
      const all = s.products;
      const scope = all.filter((p) => s.cat === 'all' || p.category === s.cat);
      const approved = all.filter((p) => p.status === 'Approved');
      const companies = new Set(approved.map((p) => p.company.toLowerCase().replace(/\W/g, '').slice(0, 12)));
      const batches = [...new Set(scope.map((p) => p.batch).filter(Boolean))].sort();
      if (s.batch && !batches.includes(s.batch)) s.batch = '';
      const catObj = s.categories.find((c) => c.key === s.cat);
      const compact = this.dataset.compact === 'true';
      const when = s.loadedAt ? s.loadedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
      const snapDate = s.meta.generated ? fmtDate(s.meta.generated.slice(0, 10)) : '';

      const tabs = [{ key: 'all', short: 'All products', icon: 'all' }, ...s.categories].map((c) => {
        const n = all.filter((p) => (c.key === 'all' || p.category === c.key) && (!s.approvedOnly || p.status === 'Approved')).length;
        return `<button class="tab" role="tab" data-cat="${c.key}" aria-selected="${s.cat === c.key}">${icon(c.icon, 16)}${esc(c.short)}<span class="n">${n}</span></button>`;
      }).join('');

      const cards = list.map((p) => {
        const m = CATEGORY_META[p.category] || { icon: 'all', short: p.category };
        const ok = p.status === 'Approved';
        return `<article class="card" tabindex="0" data-id="${esc(p.id)}" aria-label="${esc(p.product)} by ${esc(p.company)}">
          <div class="hd"><div class="ic">${icon(m.icon, 22)}</div>
            <div style="flex:1;min-width:0"><h3>${esc(p.product || p.company)}</h3><div class="co">${esc(p.company)}</div></div></div>
          <div class="chips"><span class="badge ${ok ? '' : 'bad'}">${icon(ok ? 'check' : 'alert', 13)}${ok ? 'Approved' : 'Not approved'}</span>${this.specChips(p)}</div>
          <div class="ft"><span>${esc(m.short)}${p.testDate ? ' · Tested ' + esc(fmtDate(p.testDate)) : ''}</span><span class="acts">${this.contact(p)}</span></div>
        </article>`;
      }).join('');

      const rows = list.map((p) => `<tr data-id="${esc(p.id)}"><td><b>${esc(p.product)}</b></td><td>${esc(p.company)}</td><td class="hide-sm">${esc((CATEGORY_META[p.category] || {}).short || p.category)}</td><td class="hide-sm">${esc(fmtDate(p.testDate))}</td><td><span class="badge ${p.status === 'Approved' ? '' : 'bad'}">${esc(p.status)}</span></td><td class="hide-sm">${esc(p.phone)}</td></tr>`).join('');

      this.root.innerHTML = `<style>${CSS}</style>
      <div class="wrap" part="container">
        ${compact ? '' : `<div class="top">
          <h2>REA Approved Products Register</h2>
          <p>${esc(s.meta.title || 'Product brands tested and approved for REA capital projects')}</p>
          <div class="stats">
            <div class="stat"><b>${approved.length}</b><span>Approved products</span></div>
            <div class="stat"><b>${companies.size}</b><span>Suppliers / makes</span></div>
            <div class="stat"><b>${s.categories.length}</b><span>Product categories</span></div>
            <div class="stat"><b>${all.length - approved.length}</b><span>Failed / needs upgrade</span></div>
          </div>
          <div class="src"><span class="dot ${s.live ? '' : 'off'}"></span>${s.live ? `Live from the REA TSD register · refreshed ${when}` : `Published snapshot${snapDate ? ' · ' + snapDate : ''}`}</div>
        </div>`}
        ${s.error ? `<div class="err">${icon('alert', 16)}${esc(s.error)}</div>` : ''}
        <div class="tabs" role="tablist" aria-label="Product categories">${tabs}</div>
        <div class="catdesc">${esc(catObj ? catObj.description : 'All product categories tested by the REA Technical Services Directorate (TSD).')}</div>
        <div class="tools">
          <label class="search">${icon('search', 17)}<input type="search" placeholder="Search company, brand, rating (e.g. 500kVA)…" value="${esc(s.q)}" aria-label="Search products"></label>
          ${batches.length > 1 ? `<select data-k="batch" aria-label="Test batch"><option value="">All test batches</option>${batches.map((b) => `<option ${b === s.batch ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>` : ''}
          <select data-k="sort" aria-label="Sort"><option value="company" ${s.sort === 'company' ? 'selected' : ''}>Sort: Company A–Z</option><option value="product" ${s.sort === 'product' ? 'selected' : ''}>Sort: Product A–Z</option><option value="date" ${s.sort === 'date' ? 'selected' : ''}>Sort: Latest test</option><option value="category" ${s.sort === 'category' ? 'selected' : ''}>Sort: Category</option></select>
          <label class="chk"><input type="checkbox" data-k="approved" ${s.approvedOnly ? 'checked' : ''}>Approved only</label>
          <span class="seg" role="group" aria-label="View"><button data-view="cards" aria-pressed="${s.view === 'cards'}" title="Card view">${icon('cards', 16)}</button><button data-view="table" aria-pressed="${s.view === 'table'}" title="Table view">${icon('table', 16)}</button></span>
          <button class="btn" data-act="csv" title="Download the current list as CSV">${icon('download', 16)}<span class="hide-sm">CSV</span></button>
        </div>
        <div class="count">${list.length} of ${scope.length} ${catObj ? esc(catObj.label.toLowerCase()) : 'products'} shown</div>
        ${!list.length ? `<div class="empty">No products match your search.<br><button class="btn" data-act="reset" style="margin-top:10px">Clear filters</button></div>`
          : s.view === 'cards' ? `<div class="grid">${cards}</div>`
          : `<div class="tbl"><table><thead><tr><th>Product</th><th>Company</th><th class="hide-sm">Category</th><th class="hide-sm">Test date</th><th>Status</th><th class="hide-sm">Phone</th></tr></thead><tbody>${rows}</tbody></table></div>`}
        <div class="foot"><span>Source: ${esc(s.meta.source || 'REA Technical Services Directorate (TSD)')}</span><span>Inclusion confirms a passed REA QA test; it is not a procurement endorsement.</span></div>
      </div>`;
      this.bind();
    }

    bind() {
      const $ = (q) => this.root.querySelector(q);
      const tabsEl = $('.tabs'), act = $('.tab[aria-selected="true"]');
      if (tabsEl && act && tabsEl.scrollWidth > tabsEl.clientWidth) tabsEl.scrollLeft = act.offsetLeft - (tabsEl.clientWidth - act.offsetWidth) / 2;
      this.root.querySelectorAll('.tab').forEach((b) => b.onclick = () => { this.state.cat = b.dataset.cat; this._toHash(); this.render(); });
      const inp = $('.search input');
      if (inp) {
        inp.oninput = () => {
          clearTimeout(this._deb);
          this._deb = setTimeout(() => { this.state.q = inp.value; this._toHash(); const pos = inp.selectionStart; this.render(); const n = this.root.querySelector('.search input'); n.focus(); n.setSelectionRange(pos, pos); }, 180);
        };
      }
      this.root.querySelectorAll('select').forEach((sel) => sel.onchange = () => { this.state[sel.dataset.k] = sel.value; this.render(); });
      const chk = $('input[data-k="approved"]'); if (chk) chk.onchange = () => { this.state.approvedOnly = chk.checked; this.render(); };
      this.root.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => { this.state.view = b.dataset.view; this.render(); });
      const csv = $('[data-act="csv"]'); if (csv) csv.onclick = () => this.exportCSV();
      const rs = $('[data-act="reset"]'); if (rs) rs.onclick = () => { Object.assign(this.state, { q: '', batch: '', approvedOnly: false }); this._toHash(); this.render(); };
      this.root.querySelectorAll('[data-id]').forEach((el) => {
        el.onclick = (e) => { if (e.target.closest('a')) return; this.open(el.dataset.id); };
        el.onkeydown = (e) => { if (e.key === 'Enter') this.open(el.dataset.id); };
      });
    }

    open(id) {
      const p = this.state.products.find((x) => x.id === id); if (!p) return;
      const m = CATEGORY_META[p.category] || { icon: 'all', label: p.category };
      const ok = p.status === 'Approved';
      const keys = Object.keys(LABELS).filter((k) => p[k] && !['company', 'product', 'status'].includes(k));
      const tel = (p.phone || '').replace(/\s/g, '');
      const ov = document.createElement('div');
      ov.className = 'ov';
      ov.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true" aria-label="${esc(p.product)}">
        <button class="x" aria-label="Close">${icon('x', 18)}</button>
        <div class="ic" style="width:48px;height:48px">${icon(m.icon, 26)}</div>
        <h3>${esc(p.product || p.company)}</h3><div style="color:var(--muted)">${esc(p.company)} · ${esc(m.label)}</div>
        <div style="margin-top:10px"><span class="badge ${ok ? '' : 'bad'}">${icon(ok ? 'check' : 'alert', 13)}${ok ? 'Approved for REA projects' : 'Not approved - ' + esc(p.result || 'failed test')}</span></div>
        <dl>${keys.map((k) => `<dt>${LABELS[k]}</dt><dd>${esc(k === 'testDate' ? fmtDate(p[k]) : p[k])}</dd>`).join('')}</dl>
        <div class="cta">${tel ? `<a href="tel:${esc(tel)}">${icon('phone', 16)}Call supplier</a>` : ''}${p.email ? `<a class="alt" href="mailto:${esc(p.email)}?subject=${encodeURIComponent('Enquiry: ' + p.product + ' (REA approved products register)')}">${icon('mail', 16)}E-mail</a>` : ''}</div>
        <div class="note">Results as recorded by the REA Technical Services Directorate (TSD). Verify the current certification status with REA before procurement.</div>
      </aside>`;
      const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); };
      const onKey = (e) => { if (e.key === 'Escape') close(); };
      ov.onclick = (e) => { if (e.target === ov || e.target.closest('.x')) close(); };
      document.addEventListener('keydown', onKey);
      this.root.appendChild(ov);
      ov.querySelector('.x').focus();
    }

    exportCSV() {
      const list = this.filtered();
      const cols = ['category', 'company', 'product', 'status', 'result', 'testDate', 'batch', 'phone', 'email', 'ratedPowerW', 'lumens', 'capacityKVA', 'primaryV', 'serialNo'];
      const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const csv = [cols.map((c) => q(LABELS[c] || c)).join(','), ...list.map((p) => cols.map((c) => q(c === 'category' ? (CATEGORY_META[p.category] || {}).label || p.category : p[c])).join(','))].join('\r\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
      a.download = `REA-approved-products${this.state.cat !== 'all' ? '-' + this.state.cat : ''}.csv`;
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  }

  if (!customElements.get('rea-product-register')) customElements.define('rea-product-register', REAProductRegister);
})();
