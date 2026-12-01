/* Moodle-szerű gyakorló kvíz – egyetlen oldalas alkalmazás, adatbázis nélkül (localStorage). */
(function () {
  "use strict";

  const K = window.KURZUS;
  const TAROLO_KULCS = "nytech-zh2-gyakorlo-v1";
  const app = document.getElementById("app");
  const drawer = document.getElementById("drawer");
  const modalRoot = document.getElementById("modal-root");

  // ------------------------------------------------------------------ segédfüggvények
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const fmt = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace(".", ",");
  const betu = (i) => String.fromCharCode(97 + i) + ".";
  const kever = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const datum = (ms) => new Date(ms).toLocaleString("hu-HU", { year: "numeric", month: "long", day: "numeric", weekday: "long", hour: "2-digit", minute: "2-digit" });
  const idotartam = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), mp = s % 60;
    return (h ? h + " óra " : "") + (m ? m + " perc " : "") + mp + " mp"; };

  const IKON = {
    kviz: '<svg viewBox="0 0 24 24"><path d="M9 3h6v2h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h3V3zm1 2v1h4V5h-4zM8.3 12.3l1.4-1.4 1.3 1.3 3.3-3.3 1.4 1.4L11 15l-2.7-2.7zM8 17h8v1.5H8V17z"/></svg>',
    fajl: '<svg viewBox="0 0 24 24"><path d="M6 2h8l5 5v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zm7 1.5V8h4.5L13 3.5zM8 12h8v1.5H8V12zm0 3h8v1.5H8V15zm0 3h5v1.5H8V18z"/></svg>',
    pipa: '<svg viewBox="0 0 16 16" class="text-success"><path d="M6.2 11.6 2.6 8l1.1-1.1 2.5 2.5 6.1-6.1 1.1 1.1z"/></svg>',
    x: '<svg viewBox="0 0 16 16" class="text-danger"><path d="M4.2 3.1 8 6.9l3.8-3.8 1.1 1.1L9.1 8l3.8 3.8-1.1 1.1L8 9.1l-3.8 3.8-1.1-1.1L6.9 8 3.1 4.2z"/></svg>',
    reszben: '<svg viewBox="0 0 16 16" class="text-warning"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 2a6 6 0 0 1 0 12z"/></svg>',
    zaszlo: '<svg viewBox="0 0 16 16"><path d="M3 1.5v13.5h1.5V9.5h8l-1.8-3 1.8-3h-8V1.5z"/></svg>',
  };
  const visszaIkon = (frac) => `<span class="feedback-icon">${frac >= 0.999 ? IKON.pipa : frac <= 0.001 ? IKON.x : IKON.reszben}</span>`;

  // ------------------------------------------------------------------ kérdésbank
  const BANK = {};          // qid -> kérdés
  const BANK_LISTA = {};    // "moodle:gyakorlo" -> [qid, ...]
  function bankFeltolt(elotag, obj) {
    for (const [nev, lista] of Object.entries(obj || {})) {
      const kulcs = `${elotag}:${nev}`;
      BANK_LISTA[kulcs] = lista.map((q, i) => { const id = `${kulcs}:${i + 1}`; BANK[id] = q; return id; });
    }
  }
  bankFeltolt("moodle", window.KVIZ_MOODLE);
  bankFeltolt("uj", window.KVIZ_UJ);
  const MINDEN_QID = Object.values(BANK_LISTA).flat();

  // ------------------------------------------------------------------ tárolás
  function betolt() {
    try { return JSON.parse(localStorage.getItem(TAROLO_KULCS)) || { probak: {}, kerdesStat: {} }; }
    catch (e) { return { probak: {}, kerdesStat: {} }; }
  }
  let T = betolt();
  T.probak = T.probak || {}; T.kerdesStat = T.kerdesStat || {};
  const ment = () => { try { localStorage.setItem(TAROLO_KULCS, JSON.stringify(T)); } catch (e) { /* tele a tároló */ } };
  const probak = (kid) => (T.probak[kid] = T.probak[kid] || []);
  const folyamatban = (kid) => probak(kid).find((p) => p.allapot === "folyamatban");

  // ------------------------------------------------------------------ kvíz összeállítása
  function forrasQidk(kviz) {
    if (kviz.forras.includes("*")) return MINDEN_QID.slice();
    if (kviz.forras.includes("hibak")) return MINDEN_QID.filter((id) => T.kerdesStat[id] && T.kerdesStat[id].utolso < 0.999);
    return kviz.forras.flatMap((f) => BANK_LISTA[f] || []);
  }

  function ujProba(kid) {
    const kviz = K.kvizek[kid];
    let qidk = forrasQidk(kviz);
    if (kviz.kever) qidk = kever(qidk);
    if (kviz.darab) qidk = qidk.slice(0, kviz.darab);
    if (!qidk.length) return null;
    const perm = {};
    for (const id of qidk) {
      const q = BANK[id];
      if (q.t === "mc") perm[id] = kever(range(q.o.length));
      if (q.t === "match") perm[id] = kever(range(q.r.length + (q.x || []).length));
    }
    const p = { no: probak(kid).length + 1, kezdes: Date.now(), vege: null, allapot: "folyamatban", qidk, perm, valasz: {}, ellenorizve: {}, jelolt: {}, eredmeny: {} };
    probak(kid).push(p); ment();
    return p;
  }

  // ------------------------------------------------------------------ javítás
  function normSzoveg(s) { return String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!]+$/, ""); }
  function szam(s) {
    let t = String(s ?? "").trim().replace(/\s+/g, "");
    if (!t) return NaN;
    const ut = Math.max(t.lastIndexOf("="), t.lastIndexOf("≈"));
    if (ut >= 0) t = t.slice(ut + 1);
    t = t.replace(/,/g, ".").replace(/[·×]/g, "*").replace(/%$/, "");
    if (/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(t)) return parseFloat(t);
    if (!/^[0-9+\-*/().]+$/.test(t)) return NaN;
    try { const v = Function('"use strict";return (' + t + ")")(); return typeof v === "number" && isFinite(v) ? v : NaN; } catch (e) { return NaN; }
  }
  function tobbesPont(jo, kivalasztott, opcioDb) {
    if (!kivalasztott || !kivalasztott.length) return 0;
    const k = jo.length;
    let p = 0;
    for (const i of kivalasztott) p += jo.includes(i) ? 1 / k : -1 / k;
    return Math.max(0, Math.min(1, p));
  }
  function reszPont(r, v) {
    if (r.k === "text") return r.a.some((a) => normSzoveg(a) === normSzoveg(v)) ? 1 : 0;
    if (r.k === "num" || r.k === "expr") { const x = szam(v); return isFinite(x) && Math.abs(x - r.a) <= (r.tol || 0) + 1e-9 ? 1 : 0; }
    if (r.k === "sel") return v !== undefined && v !== "" && Number(v) === r.c ? 1 : 0;
    if (r.k === "multi") return tobbesPont(r.c, v || [], r.o.length);
    return 0;
  }
  function pontoz(qid, v) {
    const q = BANK[qid];
    if (q.t === "mc") return q.c.length > 1 || q.m ? tobbesPont(q.c, v || [], q.o.length) : v && v.length && q.c.includes(v[0]) ? 1 : 0;
    if (q.t === "tf") return v === undefined || v === null ? 0 : v === q.c ? 1 : 0;
    if (q.t === "cloze") { const vv = v || []; return q.p.reduce((s, r, i) => s + reszPont(r, vv[i]), 0) / q.p.length; }
    if (q.t === "match") { const vv = v || []; return q.r.reduce((s, _, i) => s + (vv[i] !== undefined && vv[i] !== "" && Number(vv[i]) === i ? 1 : 0), 0) / q.r.length; }
    return 0;
  }
  function megvalaszolt(qid, v) {
    const q = BANK[qid];
    if (v === undefined || v === null) return false;
    if (q.t === "tf") return typeof v === "boolean";
    if (q.t === "mc") return v.length > 0;
    if (q.t === "cloze") return q.p.some((r, i) => (r.k === "multi" ? (v[i] || []).length > 0 : v[i] !== undefined && String(v[i]).trim() !== ""));
    if (q.t === "match") return v.some((x) => x !== undefined && x !== "");
    return false;
  }
  function allapotSzoveg(frac) { return frac >= 0.999 ? "Helyes" : frac <= 0.001 ? "Hibás" : "Részben helyes"; }
  function allapotOsztaly(frac) { return frac >= 0.999 ? "correct" : frac <= 0.001 ? "incorrect" : "partiallycorrect"; }

  function helyesValaszSzoveg(qid) {
    const q = BANK[qid];
    const strip = (h) => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent; };
    if (q.t === "mc") { const t = q.c.map((i) => strip(q.o[i])); return (t.length > 1 ? "A helyes válaszok: " : "A helyes válasz: ") + t.join(", "); }
    if (q.t === "tf") return `A helyes válasz az '${q.c ? "Igaz" : "Hamis"}'.`;
    if (q.t === "match") return "A helyes válasz: " + q.r.map(([b, j]) => `${strip(b)} → ${strip(j)}`).join("; ");
    if (q.t === "cloze") return "A helyes válaszok: " + q.p.map((r, i) => `(${i + 1}) ` + (r.k === "text" ? r.a[0] : r.k === "sel" ? r.o[r.c] : r.k === "multi" ? r.c.map((j) => r.o[j]).join(" + ") : r.mut || fmt(r.a, r.tol && r.tol < 0.01 ? 3 : r.tol ? 2 : 0))).join("; ");
    return "";
  }

  // ------------------------------------------------------------------ kérdés megjelenítése
  // mod: "proba" (szerkeszthető) vagy "attekintes"
  function kerdesHTML(kid, p, qid, sorszam, mod) {
    const q = BANK[qid];
    const kviz = K.kvizek[kid];
    const v = p.valasz[qid];
    const lezart = mod === "attekintes" || p.ellenorizve[qid];
    const mutat = lezart;
    const frac = pontoz(qid, v);
    const valaszolt = megvalaszolt(qid, v);
    const tipusOszt = { mc: "multichoice", tf: "truefalse", cloze: "multianswer", match: "match" }[q.t];
    const dis = lezart ? " disabled" : "";
    const nev = `q${sorszam}`;

    let allapot, pontSz;
    if (mutat) { allapot = valaszolt ? allapotSzoveg(frac) : "Nincs rá válasz"; pontSz = `${fmt(valaszolt ? frac : 0)}/1,00 pont`; }
    else { allapot = valaszolt ? "Válasz elmentve" : "Még nincs rá válasz"; pontSz = "1,00 pont szerezhető"; }
    const allOszt = mutat ? (valaszolt ? allapotOsztaly(frac) : "notanswered") : valaszolt ? "answersaved" : "notyetanswered";

    let torzs = "";
    if (q.t === "mc") {
      const tobb = q.c.length > 1 || q.m;
      const sorrend = p.perm[qid] || range(q.o.length);
      const kiv = v || [];
      torzs += `<div class="ablock"><div class="prompt">${tobb ? "Válasszon ki egy vagy több lehetőséget:" : "Válasszon ki egyet:"}</div><div class="answer">`;
      sorrend.forEach((oi, pos) => {
        const be = kiv.includes(oi);
        let cls = "", ik = "";
        if (mutat && be) { cls = q.c.includes(oi) ? "correct" : "incorrect"; ik = visszaIkon(q.c.includes(oi) ? 1 : 0); }
        const id = `${nev}_${oi}`;
        torzs += `<div class="r${pos % 2} ${cls}"><input type="${tobb ? "checkbox" : "radio"}" id="${id}" name="${nev}" data-qid="${qid}" data-opt="${oi}"${be ? " checked" : ""}${dis}>` +
          `<label for="${id}"><span class="answernumber">${betu(pos)}</span>${q.o[oi]}</label>${ik}</div>`;
      });
      torzs += `</div></div>`;
    } else if (q.t === "tf") {
      torzs += `<div class="ablock"><div class="prompt">Válasszon ki egyet:</div><div class="answer">`;
      [[true, "Igaz"], [false, "Hamis"]].forEach(([ert, cim], pos) => {
        const be = v === ert;
        let cls = "", ik = "";
        if (mutat && be) { cls = ert === q.c ? "correct" : "incorrect"; ik = visszaIkon(ert === q.c ? 1 : 0); }
        const id = `${nev}_${pos}`;
        torzs += `<div class="r${pos} ${cls}"><input type="radio" id="${id}" name="${nev}" data-qid="${qid}" data-tf="${ert}"${be ? " checked" : ""}${dis}><label for="${id}">${cim}</label>${ik}</div>`;
      });
      torzs += `</div></div>`;
    } else if (q.t === "match") {
      const jobbok = q.r.map((r) => r[1]).concat(q.x || []);
      const sorrend = p.perm[qid] || range(jobbok.length);
      const vv = v || [];
      torzs += `<table class="answer"><tbody>`;
      q.r.forEach(([bal], i) => {
        const val = vv[i];
        let cls = "", ik = "";
        if (mutat && val !== undefined && val !== "") { const ok = Number(val) === i; cls = ok ? "correct" : "incorrect"; ik = visszaIkon(ok ? 1 : 0); }
        torzs += `<tr><td class="text">${bal}</td><td class="control"><select class="${cls}" data-qid="${qid}" data-row="${i}"${dis}><option value="">Válasszon...</option>` +
          sorrend.map((j) => `<option value="${j}"${String(val) === String(j) ? " selected" : ""}>${jobbok[j]}</option>`).join("") + `</select>${ik}</td></tr>`;
      });
      torzs += `</tbody></table>`;
    }

    let szoveg = q.q;
    if (q.t === "cloze") {
      const vv = v || [];
      szoveg = q.q.replace(/\[\[(\d+)\]\]/g, (_, n) => {
        const i = Number(n) - 1, r = q.p[i], val = vv[i];
        const fr = reszPont(r, val);
        const van = r.k === "multi" ? (val || []).length > 0 : val !== undefined && String(val).trim() !== "";
        const cls = mutat && van ? allapotOsztaly(fr).replace("partiallycorrect", "incorrect") : mutat ? "incorrect" : "";
        const ik = mutat ? visszaIkon(van ? fr : 0) : "";
        if (r.k === "sel") {
          return `<span class="subquestion"><select class="${cls}" data-qid="${qid}" data-part="${i}"${dis}><option value="">Válasszon...</option>` +
            r.o.map((o, j) => `<option value="${j}"${String(val) === String(j) ? " selected" : ""}>${esc(o)}</option>`).join("") + `</select>${ik}</span>`;
        }
        if (r.k === "multi") {
          const kiv = val || [];
          return `<span class="multipart">` + r.o.map((o, j) => {
            const be = kiv.includes(j);
            const lc = mutat && be ? (r.c.includes(j) ? "correct" : "incorrect") : "";
            return `<label class="${lc}"><input type="checkbox" data-qid="${qid}" data-part="${i}" data-opt="${j}"${be ? " checked" : ""}${dis}> ${esc(o)}${mutat && be ? visszaIkon(r.c.includes(j) ? 1 : 0) : ""}</label>`;
          }).join("") + `</span>`;
        }
        const meret = Math.max(4, Math.min(30, (r.s || 6) + 2));
        return `<span class="subquestion"><input type="text" size="${meret}" class="${cls}" data-qid="${qid}" data-part="${i}" value="${esc(val ?? "")}" autocomplete="off" spellcheck="false"${dis}>${ik}</span>`;
      });
    }

    const ellenorzesGomb = mod === "proba" && kviz.viselkedes === "azonnali" && !p.ellenorizve[qid]
      ? `<div class="im-controls"><button class="btn btn-secondary" data-act="ellenoriz" data-qid="${qid}">Ellenőrzés</button></div>` : "";

    let kimenet = "";
    if (mutat) {
      const spec = !valaszolt ? "Nem adott választ." : frac >= 0.999 ? "A válasz helyes." : frac <= 0.001 ? "A válasz helytelen." : "A válasz részben helyes.";
      kimenet = `<div class="outcome"><div class="feedback"><div class="specificfeedback">${spec}</div>` +
        (q.fb ? `<div class="generalfeedback">${q.fb}</div>` : "") +
        `<div class="rightanswer">${esc(helyesValaszSzoveg(qid))}</div></div></div>`;
    }

    const jelolt = !!p.jelolt[qid];
    return `<div class="que ${tipusOszt} ${kviz.viselkedes === "azonnali" ? "immediatefeedback" : "deferredfeedback"} ${allOszt}" id="kerdes-${sorszam}">
      <div class="info"><h3 class="no">Kérdés <span class="qno">${sorszam}</span></h3><div class="state">${allapot}</div><div class="grade">${pontSz}</div>
        <div class="questionflag ${jelolt ? "flagged" : ""}"><a href="#" data-act="zaszlo" data-qid="${qid}">${IKON.zaszlo}<span>${jelolt ? "Megjelölés eltávolítása" : "Kérdés megjelölése"}</span></a></div></div>
      <div class="content"><div class="formulation clearfix"><div class="qtext">${szoveg}</div>${torzs}${ellenorzesGomb}</div>${kimenet}</div></div>`;
  }

  // ------------------------------------------------------------------ oldalak
  const morzsa = (elemek) => `<nav class="breadcrumb">` + elemek.map(([c, h]) => (h ? `<a href="${h}">${esc(c)}</a>` : `<span>${esc(c)}</span>`)).join('<span class="sep">/</span>') + `</nav>`;
  const fejlec = (aktiv) => `<div class="page-header"><h1>${esc(K.cim)}</h1></div>
    <nav class="secondary-nav"><a href="#/" class="${aktiv === "kurzus" ? "active" : ""}">Kurzus</a><a href="#/eredmenyek" class="${aktiv === "eredmenyek" ? "active" : ""}">Eredményeim</a><a href="#/kviz/hibaim" class="${aktiv === "hibaim" ? "active" : ""}">Hibáim gyakorlása</a></nav>`;
  const tevekenysegFej = (kid, alcim) => `<div class="activity-header"><span class="activityiconcontainer quiz">${IKON.kviz}</span><div><div class="modtype">Kvíz</div><h1>${esc(K.kvizek[kid].cim)}</h1>${alcim ? `<div class="muted">${alcim}</div>` : ""}</div></div>`;

  function legjobb(kid) {
    const kesz = probak(kid).filter((p) => p.allapot === "befejezve");
    if (!kesz.length) return null;
    return Math.max(...kesz.map((p) => p.osszpont / p.qidk.length));
  }

  function kurzusIndex(aktivKid) {
    let h = `<h5>Kurzustartalom</h5><div class="courseindex">`;
    for (const sz of K.szekciok) {
      h += `<div class="ci-section"><a href="#/">${esc(sz.cim)}</a>`;
      for (const e of sz.elemek) {
        if (e.tip === "kviz") {
          const lj = legjobb(e.id);
          h += `<div class="ci-item ${e.id === aktivKid ? "current" : ""}"><a href="#/kviz/${e.id}"><span class="ci-dot ${lj !== null && lj >= 0.6 ? "done" : ""}"></span>${esc(K.kvizek[e.id].cim)}</a></div>`;
        } else {
          h += `<div class="ci-item"><a href="${e.href}" target="_blank" rel="noopener"><span class="ci-dot"></span>${esc(e.cim)}</a></div>`;
        }
      }
      h += `</div>`;
    }
    return h + `</div>`;
  }

  function oldalKurzus() {
    drawer.innerHTML = kurzusIndex(null);
    let h = morzsa([["Kezdőlap", "#/"], [K.rovid]]) + fejlec("kurzus");
    K.szekciok.forEach((sz, si) => {
      h += `<div class="course-section" data-sec="${si}"><h3 data-act="szekcio"><span class="chev">▼</span>${esc(sz.cim)}</h3><div class="section-body">`;
      if (sz.leiras) h += `<div class="section-summary">${esc(sz.leiras)}</div>`;
      for (const e of sz.elemek) {
        if (e.tip === "kviz") {
          const kv = K.kvizek[e.id];
          const lj = legjobb(e.id);
          const fut = folyamatban(e.id);
          const db = e.id === "hibaim" ? forrasQidk(kv).length : kv.darab || forrasQidk(kv).length;
          const jobb = fut ? `<span class="badge badge-warning">Folyamatban</span>` : lj === null ? `<span class="badge badge-light">Még nincs próbálkozás</span>`
            : `<span class="badge ${lj >= 0.6 ? "badge-success" : "badge-info"}">Legjobb: ${fmt(lj * 100, 0)}%</span>`;
          h += `<div class="activity"><span class="activityiconcontainer small quiz">${IKON.kviz}</span><div><a class="act-name" href="#/kviz/${e.id}">${esc(kv.cim)}</a>
            <div class="act-desc">${esc(kv.leiras || "")} · ${e.id === "hibaim" ? `${db} hibás kérdés vár` : `${db} kérdés`}</div></div><div class="act-right">${jobb}</div></div>`;
        } else {
          h += `<div class="activity"><span class="activityiconcontainer small file">${IKON.fajl}</span><div><a class="act-name" href="${e.href}" target="_blank" rel="noopener">${esc(e.cim)}</a><div class="act-desc">${esc(e.leiras || "")}</div></div></div>`;
        }
      }
      h += `</div></div>`;
    });
    h += `<div class="footer-note">Nem hivatalos gyakorlóoldal. A kérdések egy része a kurzus Moodle-oldaláról származik, a többi az órai anyagok alapján készült. Az eredmények csak ebben a böngészőben tárolódnak.</div>`;
    app.innerHTML = h;
  }

  function oldalKviz(kid) {
    const kv = K.kvizek[kid];
    if (!kv) return oldalKurzus();
    drawer.innerHTML = kurzusIndex(kid);
    const lista = probak(kid);
    const fut = folyamatban(kid);
    const db = kid === "hibaim" ? forrasQidk(kv).length : kv.darab || forrasQidk(kv).length;
    let h = morzsa([["Kezdőlap", "#/"], [K.rovid, "#/"], [kv.cim]]) + tevekenysegFej(kid) + `<p>${esc(kv.leiras || "")}</p>`;
    h += `<div class="quizinfo"><p>Kérdések száma: ${kid === "hibaim" ? Math.min(db, kv.darab) : db}</p>` +
      `<p>Visszajelzés: ${kv.viselkedes === "azonnali" ? "azonnali (Ellenőrzés gomb kérdésenként)" : "halasztott (a beküldés után)"}</p>` +
      (kv.idokorlat ? `<p>Időkorlát: ${kv.idokorlat} perc</p>` : "") + `<p>Értékelési módszer: Legmagasabb pontszám</p></div>`;
    const kesz = lista.filter((p) => p.allapot === "befejezve");
    if (lista.length) {
      h += `<h3>Előző próbálkozásai összesítése</h3><table class="generaltable"><thead><tr><th>Próbálkozás</th><th>Állapot</th><th>Pont</th><th>Osztályzat / 10,00</th><th>Áttekintés</th></tr></thead><tbody>`;
      for (const p of lista) {
        const kesz1 = p.allapot === "befejezve";
        h += `<tr><td>${p.no}</td><td>${kesz1 ? `Befejezve<br><span class="muted">Beküldve: ${datum(p.vege)}</span>` : "Folyamatban"}</td>` +
          `<td>${kesz1 ? `${fmt(p.osszpont)} / ${fmt(p.qidk.length)}` : ""}</td><td>${kesz1 ? fmt((10 * p.osszpont) / p.qidk.length) : ""}</td>` +
          `<td>${kesz1 ? `<a href="#/attekintes/${kid}/${p.no}">Áttekintés</a>` : ""}</td></tr>`;
      }
      h += `</tbody></table>`;
      if (kesz.length) { const lj = legjobb(kid); h += `<p style="text-align:center"><b>Legmagasabb osztályzat: ${fmt(10 * lj)} / 10,00.</b></p>`; }
    }
    if (kid === "hibaim" && !db) {
      h += `<div class="alert alert-info">Még nincs hibásan megválaszolt kérdés. Ha egy kvízben elrontasz vagy csak részben jól oldasz meg egy kérdést, az ide kerül.</div>`;
    } else {
      h += `<div class="quizattempt"><a class="btn btn-primary" href="#/proba/${kid}">${fut ? "Próbálkozás folytatása" : lista.length ? "Újabb próbálkozás" : "Kvíz kipróbálása most"}</a></div>`;
    }
    app.innerHTML = h;
  }

  // ---- próbálkozás
  let idozito = null;
  function oldalProba(kid, oldalSz) {
    const kv = K.kvizek[kid];
    if (!kv) return oldalKurzus();
    let p = folyamatban(kid);
    if (!p) { p = ujProba(kid); if (!p) { location.hash = `#/kviz/${kid}`; return; } }
    if (kv.idokorlat && Date.now() > p.kezdes + kv.idokorlat * 60000) { befejez(kid, p); return; }
    const per = kv.oldalankent || 5;
    const oldalak = Math.ceil(p.qidk.length / per);
    let o = Math.min(Math.max(0, (oldalSz ?? p.oldal ?? 0)), oldalak - 1);
    p.oldal = o; ment();

    drawer.innerHTML = navBlokk(kid, p, "proba", o);
    let h = morzsa([["Kezdőlap", "#/"], [K.rovid, "#/"], [kv.cim, `#/kviz/${kid}`], [`${p.no}. próbálkozás`]]) + tevekenysegFej(kid);
    h += `<div class="mobile-nav">${navBlokk(kid, p, "proba", o)}</div>`;
    const tol = o * per;
    p.qidk.slice(tol, tol + per).forEach((qid, i) => { h += kerdesHTML(kid, p, qid, tol + i + 1, "proba"); });
    h += `<div class="submitbtns">${o > 0 ? `<a class="btn btn-secondary" href="#/proba/${kid}/${o - 1}">Előző oldal</a>` : ""}` +
      (o < oldalak - 1 ? `<a class="btn btn-primary right" href="#/proba/${kid}/${o + 1}">Következő oldal</a>` : `<a class="btn btn-primary right" href="#/osszegzes/${kid}">Próbálkozás befejezése...</a>`) + `</div>`;
    app.innerHTML = h;
    idozitoIndit(kid, p);
  }

  function navBlokk(kid, p, mod, aktOldal) {
    const kv = K.kvizek[kid];
    const per = kv.oldalankent || 5;
    let h = `<section class="block quiznav"><h5>Kvíznavigáció</h5><div class="qn_buttons">`;
    p.qidk.forEach((qid, i) => {
      const v = p.valasz[qid];
      const mutat = mod === "attekintes" || p.ellenorizve[qid];
      let cls = megvalaszolt(qid, v) ? "answersaved" : "";
      if (mutat) cls = megvalaszolt(qid, v) ? allapotOsztaly(pontoz(qid, v)) : "incorrect";
      const oldal = Math.floor(i / per);
      const href = mod === "proba" ? `#/proba/${kid}/${oldal}` : `#/attekintes/${kid}/${p.no}`;
      h += `<a class="qnbutton ${cls} ${mod === "proba" && oldal === aktOldal ? "thispage" : ""} ${p.jelolt[qid] ? "flagged" : ""}" href="${href}" data-ugras="${i + 1}" title="Kérdés ${i + 1}">${i + 1}<span class="trafficlight"></span></a>`;
    });
    h += `</div><div class="othernav">`;
    if (mod === "proba") h += `<a href="#/osszegzes/${kid}">Próbálkozás befejezése...</a>`;
    else h += `<a href="#/kviz/${kid}">Áttekintés befejezése</a>`;
    h += `</div>`;
    if (mod === "proba" && kv.idokorlat) h += `<div class="quiz-timer" id="quiz-timer"><div>Hátralévő idő</div><div class="t">–</div></div>`;
    return h + `</section>`;
  }

  function idozitoIndit(kid, p) {
    clearInterval(idozito);
    const kv = K.kvizek[kid];
    if (!kv.idokorlat) return;
    const lejar = p.kezdes + kv.idokorlat * 60000;
    const frissit = () => {
      const maradt = lejar - Date.now();
      const s = Math.max(0, Math.floor(maradt / 1000));
      const szoveg = `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
      document.querySelectorAll("#quiz-timer").forEach((el) => { el.querySelector(".t").textContent = szoveg; el.classList.toggle("urgent", s < 300); });
      if (maradt <= 0) { clearInterval(idozito); if (folyamatban(kid) === p) { befejez(kid, p); } }
    };
    frissit();
    idozito = setInterval(frissit, 1000);
  }

  function oldalOsszegzes(kid) {
    const kv = K.kvizek[kid];
    const p = folyamatban(kid);
    if (!p) { location.hash = `#/kviz/${kid}`; return; }
    drawer.innerHTML = navBlokk(kid, p, "proba", -1);
    const per = kv.oldalankent || 5;
    let h = morzsa([["Kezdőlap", "#/"], [K.rovid, "#/"], [kv.cim, `#/kviz/${kid}`], ["Próbálkozás összegzése"]]) + tevekenysegFej(kid, "Próbálkozás összegzése");
    h += `<table class="generaltable"><thead><tr><th>Kérdés</th><th>Állapot</th></tr></thead><tbody>`;
    p.qidk.forEach((qid, i) => {
      const v = p.valasz[qid];
      const all = p.ellenorizve[qid] ? (megvalaszolt(qid, v) ? allapotSzoveg(pontoz(qid, v)) : "Nincs rá válasz") : megvalaszolt(qid, v) ? "Válasz elmentve" : "Még nincs rá válasz";
      h += `<tr><td><a href="#/proba/${kid}/${Math.floor(i / per)}">${i + 1}</a>${p.jelolt[qid] ? " 🚩" : ""}</td><td>${all}</td></tr>`;
    });
    h += `</tbody></table>`;
    const nincs = p.qidk.filter((qid) => !megvalaszolt(qid, p.valasz[qid])).length;
    if (nincs) h += `<div class="alert alert-warning">${nincs} kérdésre még nem válaszolt.</div>`;
    h += `<div class="quizattempt"><a class="btn btn-secondary" href="#/proba/${kid}">Vissza a próbálkozáshoz</a></div>
      <div class="quizattempt"><button class="btn btn-primary" data-act="bekuld" data-kid="${kid}">Minden elküldése és befejezés</button></div>`;
    app.innerHTML = h;
    idozitoIndit(kid, p);
  }

  function befejez(kid, p) {
    clearInterval(idozito);
    p.allapot = "befejezve";
    p.vege = Date.now();
    let ossz = 0;
    for (const qid of p.qidk) {
      const fr = pontoz(qid, p.valasz[qid]);
      p.eredmeny[qid] = fr; ossz += fr;
      if (!megvalaszolt(qid, p.valasz[qid])) continue;   // a kihagyott kérdés nem számít hibának
      const st = (T.kerdesStat[qid] = T.kerdesStat[qid] || { jo: 0, rossz: 0, utolso: null });
      if (fr >= 0.999) st.jo++; else st.rossz++;
      st.utolso = fr;
    }
    p.osszpont = ossz;
    ment();
    location.hash = `#/attekintes/${kid}/${p.no}`;
  }

  function oldalAttekintes(kid, no) {
    const kv = K.kvizek[kid];
    const p = probak(kid).find((x) => x.no === Number(no));
    if (!p || p.allapot !== "befejezve") { location.hash = `#/kviz/${kid}`; return; }
    drawer.innerHTML = navBlokk(kid, p, "attekintes", -1);
    const max = p.qidk.length;
    const szazalek = (100 * p.osszpont) / max;
    let h = morzsa([["Kezdőlap", "#/"], [K.rovid, "#/"], [kv.cim, `#/kviz/${kid}`], [`${p.no}. próbálkozás áttekintése`]]) + tevekenysegFej(kid);
    h += `<table class="generaltable quizreviewsummary"><tbody>
      <tr><th>Kezdés ideje</th><td>${datum(p.kezdes)}</td></tr>
      <tr><th>Állapot</th><td>Befejezve</td></tr>
      <tr><th>Befejezés</th><td>${datum(p.vege)}</td></tr>
      <tr><th>Felhasznált idő</th><td>${idotartam(p.vege - p.kezdes)}</td></tr>
      <tr><th>Pont</th><td>${fmt(p.osszpont)}/${fmt(max)}</td></tr>
      <tr><th>Osztályzat</th><td><b>${fmt((10 * p.osszpont) / max)}</b> a maximum 10,00-ből (<b>${fmt(szazalek, 0)}</b>%)</td></tr>
      <tr><th>Visszajelzés</th><td>${szazalek >= 85 ? "Kiváló! Ez az anyag megy." : szazalek >= 60 ? "Jó eredmény – a hibás kérdéseket nézd át a „Hibáim gyakorlása” részben." : szazalek >= 50 ? "Éppen elérted az 50%-ot. Érdemes még gyakorolni." : "Ez még kevés. Olvasd át az összefoglalót, és próbáld újra!"}</td></tr>
    </tbody></table>`;
    h += `<div class="mobile-nav">${navBlokk(kid, p, "attekintes", -1)}</div>`;
    p.qidk.forEach((qid, i) => { h += kerdesHTML(kid, p, qid, i + 1, "attekintes"); });
    h += `<div class="submitbtns"><a class="btn btn-primary right" href="#/kviz/${kid}">Áttekintés befejezése</a></div>`;
    app.innerHTML = h;
  }

  function oldalEredmenyek() {
    drawer.innerHTML = kurzusIndex(null);
    let h = morzsa([["Kezdőlap", "#/"], [K.rovid, "#/"], ["Eredményeim"]]) + fejlec("eredmenyek");
    h += `<table class="generaltable"><thead><tr><th>Kvíz</th><th>Próbálkozások</th><th>Legjobb</th><th>Utolsó</th></tr></thead><tbody>`;
    let osszJo = 0, osszRossz = 0;
    for (const st of Object.values(T.kerdesStat)) { osszJo += st.jo; osszRossz += st.rossz; }
    for (const [kid, kv] of Object.entries(K.kvizek)) {
      const kesz = probak(kid).filter((p) => p.allapot === "befejezve");
      const lj = legjobb(kid);
      const ut = kesz[kesz.length - 1];
      h += `<tr><td><a href="#/kviz/${kid}">${esc(kv.cim)}</a></td><td>${kesz.length}</td><td>${lj === null ? "–" : fmt(lj * 100, 0) + "%"}</td>` +
        `<td>${ut ? `${fmt((100 * ut.osszpont) / ut.qidk.length, 0)}% <span class="muted">(${new Date(ut.vege).toLocaleDateString("hu-HU")})</span>` : "–"}</td></tr>`;
    }
    h += `</tbody></table>`;
    const latott = Object.keys(T.kerdesStat).length;
    h += `<div class="alert alert-info">Eddig <b>${latott}</b> különböző kérdéssel találkoztál a ${MINDEN_QID.length}-ből. Helyes válaszok: <b>${osszJo}</b>, hibás vagy részben helyes: <b>${osszRossz}</b>.</div>`;
    h += `<p><button class="btn btn-danger btn-sm" data-act="torol">Minden eredmény törlése</button></p>`;
    app.innerHTML = h;
  }

  // ------------------------------------------------------------------ modális ablak
  function megerosit(cim, szoveg, gomb, cb) {
    modalRoot.innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true"><div class="modal-header">${esc(cim)}</div>
      <div class="modal-body">${szoveg}</div><div class="modal-footer"><button class="btn btn-secondary" data-m="megse">Mégse</button><button class="btn btn-primary" data-m="ok">${esc(gomb)}</button></div></div></div>`;
    modalRoot.onclick = (e) => {
      const m = e.target.getAttribute("data-m");
      if (m === "ok") { modalRoot.innerHTML = ""; cb(); }
      else if (m === "megse" || e.target.classList.contains("modal-backdrop")) modalRoot.innerHTML = "";
    };
  }

  // ------------------------------------------------------------------ események
  function aktProba() { const m = location.hash.match(/^#\/(proba|osszegzes)\/([^/]+)/); return m ? [m[2], folyamatban(m[2])] : [null, null]; }
  function navFrissit() {
    const [kid, p] = aktProba();
    if (!p) return;
    const m = location.hash.match(/^#\/proba\/[^/]+\/(\d+)/);
    const o = m ? Number(m[1]) : p.oldal || 0;
    drawer.innerHTML = navBlokk(kid, p, "proba", o);
    const mob = app.querySelector(".mobile-nav");
    if (mob) mob.innerHTML = navBlokk(kid, p, "proba", o);
    if (K.kvizek[kid].idokorlat) idozitoIndit(kid, p);
  }

  function valtozas(e) {
    const el = e.target;
    const qid = el.getAttribute && el.getAttribute("data-qid");
    if (!qid) return;
    const [kid, p] = aktProba();
    if (!p || p.ellenorizve[qid]) return;
    const q = BANK[qid];
    if (q.t === "mc") {
      const opt = Number(el.getAttribute("data-opt"));
      if (el.type === "radio") p.valasz[qid] = [opt];
      else { const s = new Set(p.valasz[qid] || []); el.checked ? s.add(opt) : s.delete(opt); p.valasz[qid] = [...s].sort((a, b) => a - b); }
    } else if (q.t === "tf") {
      p.valasz[qid] = el.getAttribute("data-tf") === "true";
    } else if (q.t === "match") {
      const v = p.valasz[qid] || []; v[Number(el.getAttribute("data-row"))] = el.value; p.valasz[qid] = v;
    } else if (q.t === "cloze") {
      const v = p.valasz[qid] || []; const i = Number(el.getAttribute("data-part"));
      if (q.p[i].k === "multi") { const s = new Set(v[i] || []); const j = Number(el.getAttribute("data-opt")); el.checked ? s.add(j) : s.delete(j); v[i] = [...s].sort((a, b) => a - b); }
      else v[i] = el.value;
      p.valasz[qid] = v;
    }
    ment();
    // az állapotfelirat frissítése újrarajzolás nélkül (hogy a fókusz megmaradjon)
    const que = el.closest(".que");
    if (que) { const st = que.querySelector(".state"); if (st) st.textContent = megvalaszolt(qid, p.valasz[qid]) ? "Válasz elmentve" : "Még nincs rá válasz"; }
    navFrissit();
  }
  app.addEventListener("change", valtozas);
  app.addEventListener("input", (e) => { if (e.target.matches('input[type="text"]')) valtozas(e); });

  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-act]");
    if (a) {
      const act = a.getAttribute("data-act");
      if (act === "szekcio") { a.closest(".course-section").classList.toggle("collapsed"); return; }
      if (act === "ellenoriz") {
        e.preventDefault();
        const [kid, p] = aktProba(); const qid = a.getAttribute("data-qid");
        if (!p) return;
        p.ellenorizve[qid] = true; ment();
        const que = a.closest(".que"); const sorszam = Number(que.id.replace("kerdes-", ""));
        que.outerHTML = kerdesHTML(kid, p, qid, sorszam, "proba");
        navFrissit();
        return;
      }
      if (act === "zaszlo") {
        e.preventDefault();
        const m = location.hash.match(/^#\/(proba|attekintes)\/([^/]+)(?:\/(\d+))?/);
        if (!m) return;
        const kid = m[2];
        const p = m[1] === "proba" ? folyamatban(kid) : probak(kid).find((x) => x.no === Number(m[3]));
        if (!p) return;
        const qid = a.getAttribute("data-qid");
        p.jelolt[qid] = !p.jelolt[qid]; ment();
        const fl = a.closest(".questionflag");
        fl.classList.toggle("flagged", p.jelolt[qid]);
        a.querySelector("span").textContent = p.jelolt[qid] ? "Megjelölés eltávolítása" : "Kérdés megjelölése";
        if (m[1] === "proba") navFrissit(); else { drawer.innerHTML = navBlokk(kid, p, "attekintes", -1); }
        return;
      }
      if (act === "bekuld") {
        const kid = a.getAttribute("data-kid");
        megerosit("Elküldés megerősítése", "Elküldése után ebben a próbálkozásban nem tudja tovább módosítani a válaszait.", "Minden elküldése és befejezés", () => {
          const p = folyamatban(kid); if (p) befejez(kid, p);
        });
        return;
      }
      if (act === "torol") {
        megerosit("Eredmények törlése", "Minden próbálkozás és statisztika törlődik ebből a böngészőből. Biztosan folytatja?", "Törlés", () => {
          T = { probak: {}, kerdesStat: {} }; ment(); route();
        });
        return;
      }
    }
    // kvíznavigációs gomb: ugrás a kérdéshez
    const ugr = e.target.closest("[data-ugras]");
    if (ugr) {
      const n = ugr.getAttribute("data-ugras");
      const cel = ugr.getAttribute("href");
      if (cel === location.hash || (location.hash.startsWith("#/attekintes") && cel.startsWith("#/attekintes"))) {
        e.preventDefault();
        const el = document.getElementById("kerdes-" + n); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        sessionStorage.setItem("ugras", n);
      }
    }
  });

  // ------------------------------------------------------------------ útválasztás
  function route() {
    clearInterval(idozito);
    modalRoot.innerHTML = "";
    const r = location.hash.replace(/^#\/?/, "").split("/");
    document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", (r[0] || "kurzus") === a.getAttribute("data-nav") || (a.getAttribute("data-nav") === "kurzus" && ["", "kviz", "proba", "osszegzes", "attekintes"].includes(r[0]))));
    switch (r[0]) {
      case "kviz": oldalKviz(r[1]); break;
      case "proba": oldalProba(r[1], r[2] !== undefined ? Number(r[2]) : undefined); break;
      case "osszegzes": oldalOsszegzes(r[1]); break;
      case "attekintes": oldalAttekintes(r[1], r[2]); break;
      case "eredmenyek": oldalEredmenyek(); break;
      default: oldalKurzus();
    }
    const n = sessionStorage.getItem("ugras");
    sessionStorage.removeItem("ugras");
    const el = n && document.getElementById("kerdes-" + n);
    if (el) el.scrollIntoView({ block: "start" }); else window.scrollTo(0, 0);
  }
  window.__kviz = { BANK, pontoz, megvalaszolt, szam, helyesValaszSzoveg };
  window.addEventListener("hashchange", route);
  route();
})();
