/* =====================================================================
   Farmer Kamol — পুরনো পাতার লেখা (Old Paper Note Studio)
   ফাইল: public/tools/old-paper-note.js   (পেজ: public/tools/old-paper-note.html)
   কাজ: পুরনো কাগজের পাতায় লেখা → ছবি (PNG) ও ভিডিও রিল (৯:১৬ / ১৬:৯), মিউজিকসহ
   ব্যাকগ্রাউন্ড ছবি: public/tools/paper/*.jpg  |  মিউজিক: public/audio/paper-note-1.mp3, paper-note-2.mp3
   সবকিছু ব্রাউজারেই চলে (কোনো সার্ভার লাগে না)।
   ===================================================================== */
   (function () {
    "use strict";
  
    /* ---------------- ধ্রুবক ---------------- */
    let W = 1080, H = 1920, PW = 540, PH = 960; // W/H = আসল মাপ, PW/PH = প্রিভিউ ক্যানভাস
    const FPS = 30;
    const LS_KEY = "fk_old_paper_v1";
    const $ = (id) => document.getElementById(id);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const rnd = (seed) => { const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
    const bnDigits = (n) => String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[c]);
    const enDigits = (s) => String(s).replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c));
    const segmenter = (typeof Intl !== "undefined" && Intl.Segmenter) ? new Intl.Segmenter("bn", { granularity: "grapheme" }) : null;
    const graphemes = (s) => (segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : Array.from(s));
    const isLand = () => W > H;
  
    /* ফাইলের জায়গা — এখানেই নাম বদলাতে হবে */
    const PAPERS = {
      old: {
        name: "পুরনো পাতা (ছবি)", v: "/tools/paper/old-paper-9x16.jpg", h: "/tools/paper/old-paper-16x9.jpg",
        ink: "#3a2415", box: { v: [11, 10, 14, 14], h: [17, 17, 12, 12] },
      },
      banyan: {
        name: "বটগাছ-নদী-নৌকা (ছবি)", v: "/tools/paper/banyan-9x16.jpg", h: "/tools/paper/banyan-16x9.jpg",
        ink: "#201a14", box: { v: [8, 34, 10, 30], h: [6, 48, 12, 16] },
      },
      plain: { name: "কোডের বানানো পুরনো কাগজ", ink: "#3a2415", box: { v: [11, 10, 14, 14], h: [18, 18, 12, 12] } },
      custom: { name: "নিজের ছবি আপলোড", ink: "#3a2415", box: { v: [11, 10, 14, 14], h: [11, 11, 12, 12] } },
    };
    const MUSIC = { m1: "/audio/paper-note-1.mp3", m2: "/audio/paper-note-2.mp3" };
    const FONTS = ["Atma", "Tiro Bangla", "Mina", "Galada", "Hind Siliguri"];
  
    const cloneBox = (b) => ({ v: b.v.slice(), h: b.h.slice() });
    const DEF = {
      orient: "v", paper: "old",
      text: "", eng: "", sign: "", showSign: true,
      showWd: true, showBn: true, showEn: true, showHj: true, hjOff: "0",
      font: "Atma", bold: false, size: 56, lh: 1.55, ink: "#3a2415", align: "left", valign: "top", fit: true, jitter: true,
      anim: "type", speed: 16, startDelay: 1, hold: 3.5, zoom: 3, fx: true, age: 60,
      music: "none", musicVol: 0.5, res: "1080",
      box: cloneBox(PAPERS.old.box),
    };
  
    /* ---------------- স্টেট ---------------- */
    const S = {
      st: JSON.parse(JSON.stringify(DEF)),
      dv: { wd: "", bn: "", en: "", hj: "" }, dvManual: {},
      lines: [], revealEnd: 5, total: 9, rect: { x: 0, y: 0, w: W, h: H },
      t: 0, playing: false, mode: "preview", raf: 0, onEnd: null, recording: false, recDest: null,
      ac: null, nodes: null, music: null, imgs: {}, customImg: null, proc: null, grain: null, built: false,
    };
    const mctx = document.createElement("canvas").getContext("2d");
    let previewCtx = null, recCanvas = null, recCtx = null;
  
    /* ---------------- তারিখ (Daily Reel-এর মতোই পুরো বাংলায়) ---------------- */
    const BN_MONTHS_EN = {
      January: "জানুয়ারি", February: "ফেব্রুয়ারি", March: "মার্চ", April: "এপ্রিল", May: "মে", June: "জুন",
      July: "জুলাই", August: "আগস্ট", September: "সেপ্টেম্বর", October: "অক্টোবর", November: "নভেম্বর", December: "ডিসেম্বর",
    };
    const BN_DAYS_EN = {
      Saturday: "শনিবার", Sunday: "রবিবার", Monday: "সোমবার", Tuesday: "মঙ্গলবার",
      Wednesday: "বুধবার", Thursday: "বৃহস্পতিবার", Friday: "শুক্রবার",
    };
    const BN_MONTHS = ["বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"];
    function bnify(s) {
      if (!s) return s;
      let o = String(s);
      Object.keys(BN_MONTHS_EN).forEach((m) => { o = o.replace(new RegExp(m, "gi"), BN_MONTHS_EN[m]); });
      Object.keys(BN_DAYS_EN).forEach((d) => { o = o.replace(new RegExp(d, "gi"), BN_DAYS_EN[d]); });
      o = o.replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[c]);
      o = o.replace(/\s*এএইচ/g, " হিজরি");
      return o;
    }
    function dhakaYMD() {
      const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      const [y, m, d] = p.split("-").map(Number);
      return { y, m, d };
    }
    function getDayOrdinal(day) {
      const dayBn = bnDigits(day);
      let suffix = "ই";
      if (day === 1) suffix = "লা";
      else if (day === 2 || day === 3) suffix = "রা";
      else if (day === 4) suffix = "ঠা";
      else if (day >= 5 && day <= 18) suffix = "ই";
      else if (day >= 19 && day <= 31) suffix = "শে";
      return dayBn + suffix;
    }
    // বাংলাদেশের সংশোধিত বাংলা পঞ্জিকা (১৪ এপ্রিল = ১ বৈশাখ)
    function bnCalendar() {
      const { y, m, d } = dhakaYMD();
      const cur = Date.UTC(y, m - 1, d);
      const startY = (m > 4 || (m === 4 && d >= 14)) ? y : y - 1;
      const leap = (yy) => (yy % 4 === 0 && yy % 100 !== 0) || yy % 400 === 0;
      const falgunLen = leap(startY + 1) ? 30 : 29;
      const len = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, falgunLen, 30];
      let diff = Math.round((cur - Date.UTC(startY, 3, 14)) / 86400000);
      let mi = 0;
      while (mi < 11 && diff >= len[mi]) { diff -= len[mi]; mi++; }
      const ritu = ["গ্রীষ্ম", "বর্ষা", "শরৎ", "হেমন্ত", "শীত", "বসন্ত"][Math.floor(mi / 2)];
      return getDayOrdinal(diff + 1) + " " + BN_MONTHS[mi] + ", " + bnDigits(startY - 593) + " বঙ্গাব্দ-" + ritu + "কাল";
    }
    function autoDates() {
      const now = new Date();
      let wd = "", bn = "", en = "", hj = "";
      try { wd = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", weekday: "long" }).format(now); } catch (_) {}
      try { bn = bnCalendar(); } catch (_) {}
      try {
        const { y, d } = dhakaYMD();
        const monthBn = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", month: "long" }).format(now);
        en = getDayOrdinal(d) + " " + monthBn + ", " + bnDigits(y) + " খ্রিস্টাব্দ";
      } catch (_) {}
      try {
        const off = Number(S.st.hjOff || 0);
        const dd = new Date(now.getTime() + off * 86400000);
        const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { timeZone: "Asia/Dhaka", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(dd);
        const dayNum = Number(enDigits((parts.find((p) => p.type === "day") || {}).value || 0));
        const mon = ["মুহাররম","সফর","রবিউল আউয়াল","রবিউস সানি","জমাদিউল আউয়াল","জমাদিউস সানি","রজব","শাবান","রমজান","শাওয়াল","জিলকদ","জিলহজ"][parseInt((parts.find((p) => p.type === "month") || {}).value, 10) - 1] || "";
        const yr = (parts.find((p) => p.type === "year") || {}).value || "";
        hj = getDayOrdinal(dayNum) + " " + mon + ", " + bnDigits(enDigits(yr)) + " হিজরি";
      } catch (_) {}
      return { wd: bnify(wd), bn: bnify(bn), en: bnify(en), hj: bnify(hj) };
    }
    function refreshDates(force) {
      const a = autoDates();
      Object.keys(a).forEach((k) => {
        if (force) S.dvManual[k] = false;
        if (!S.dvManual[k]) S.dv[k] = a[k];
        const e = $("op_dv_" + k); if (e) e.value = S.dv[k];
      });
    }
  
    /* ---------------- ছবি লোড ---------------- */
    function getImg(url) {
      let o = S.imgs[url];
      if (!o) {
        o = S.imgs[url] = { img: new Image(), ok: false, fail: false };
        o.img.onload = () => { o.ok = true; rebuild(); };
        o.img.onerror = () => { o.fail = true; rebuild(); };
        o.img.src = url;
      }
      return o;
    }
    function paperSpec() {
      const st = S.st, land = isLand();
      if (st.paper === "custom") return S.customImg && S.customImg.ok ? { kind: "cover", img: S.customImg.img } : { kind: "proc" };
      if (st.paper === "plain") return { kind: "proc" };
      const P = PAPERS[st.paper] || PAPERS.old;
      const main = getImg(land ? P.h : P.v);
      if (main.ok) return { kind: "cover", img: main.img };
      if (land && main.fail) {
        const alt = getImg(P.v);
        if (alt.ok) return { kind: "contain", img: alt.img };
      }
      return { kind: "proc" };
    }
    function paperRect(spec) {
      if (spec.kind !== "contain") return { x: 0, y: 0, w: W, h: H };
      const ih = H * 0.94, iw = ih * (spec.img.naturalWidth / spec.img.naturalHeight);
      return { x: (W - iw) / 2, y: (H - ih) / 2, w: iw, h: ih };
    }
  
    /* ---------------- কোডে বানানো পুরনো কাগজ ---------------- */
    function getProc() {
      const key = W + "x" + H + "-" + S.st.age;
      if (S.proc && S.proc.key === key) return S.proc.c;
      const age = clamp(Number(S.st.age) || 0, 0, 100) / 100;
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d");
      const mix = (a, b, t) => Math.round(a + (b - a) * t);
      const base = `rgb(${mix(236, 206, age)},${mix(224, 172, age)},${mix(192, 112, age)})`;
      x.fillStyle = base; x.fillRect(0, 0, W, H);
      const lg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.1, W / 2, H / 2, Math.max(W, H) * 0.7);
      lg.addColorStop(0, "rgba(255,245,215,0.35)"); lg.addColorStop(1, "rgba(120,80,30,0.12)");
      x.fillStyle = lg; x.fillRect(0, 0, W, H);
      // দানাদার টেক্সচার
      const nw = Math.round(W / 3), nh = Math.round(H / 3), nc = document.createElement("canvas"); nc.width = nw; nc.height = nh;
      const nx = nc.getContext("2d"), id = nx.createImageData(nw, nh);
      for (let i = 0; i < nw * nh; i++) {
        const v = rnd(i + 1) * 255, o = i * 4;
        id.data[o] = 90; id.data[o + 1] = 60; id.data[o + 2] = 25; id.data[o + 3] = Math.round((v > 128 ? (v - 128) : (128 - v)) * 0.35);
      }
      nx.putImageData(id, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(nc, 0, 0, W, H);
      // বড় বড় ফ্যাকাশে-গাঢ় ছোপ (পুরনো কাগজের অসমান রং)
      for (let i = 0; i < 16; i++) {
        const mx = rnd(i * 17 + 1) * W, my = rnd(i * 17 + 2) * H, mr = Math.min(W, H) * (0.18 + rnd(i * 17 + 3) * 0.3);
        const dk = i % 2 === 0, g = x.createRadialGradient(mx, my, 0, mx, my, mr);
        g.addColorStop(0, dk ? `rgba(120,75,25,${0.07 + age * 0.12})` : `rgba(255,240,200,${0.1 + (1 - age) * 0.1})`); g.addColorStop(1, "rgba(0,0,0,0)");
        x.fillStyle = g; x.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
      }
      // কাগজের আঁশ
      x.lineCap = "round";
      for (let i = 0; i < 700; i++) {
        const px = rnd(i * 3 + 1) * W, py = rnd(i * 3 + 2) * H, len = 8 + rnd(i * 3 + 3) * 28, ang = rnd(i * 7) * Math.PI * 2;
        x.strokeStyle = i % 2 ? `rgba(110,70,25,${0.05 + rnd(i) * 0.08})` : `rgba(255,248,225,${0.08 + rnd(i + 9) * 0.1})`;
        x.lineWidth = 0.6 + rnd(i * 2) * 1.2;
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(ang) * len * 0.5 + 3, py + Math.sin(ang) * len * 0.5 - 3, px + Math.cos(ang) * len, py + Math.sin(ang) * len); x.stroke();
      }
      // দাগ-ছোপ
      const stains = 4 + Math.round(age * 7);
      for (let i = 0; i < stains; i++) {
        const sx = rnd(i * 11 + 5) * W, sy = rnd(i * 11 + 6) * H, r = Math.min(W, H) * (0.04 + rnd(i * 11 + 7) * 0.12);
        const g = x.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, `rgba(110,65,20,${0.1 + age * 0.22})`); g.addColorStop(0.6, `rgba(120,75,25,${0.05 + age * 0.08})`); g.addColorStop(1, "rgba(120,75,25,0)");
        x.fillStyle = g; x.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
      // ভাঁজ
      const fold = (horizontal) => {
        const len = horizontal ? W : H, at = horizontal ? H / 2 : W / 2;
        x.save(); if (!horizontal) { x.translate(0, 0); }
        const grd = horizontal ? x.createLinearGradient(0, at - 22, 0, at + 22) : x.createLinearGradient(at - 22, 0, at + 22, 0);
        grd.addColorStop(0, "rgba(80,45,10,0)"); grd.addColorStop(0.5, "rgba(80,45,10,0.22)"); grd.addColorStop(1, "rgba(80,45,10,0)");
        x.fillStyle = grd;
        if (horizontal) x.fillRect(0, at - 22, W, 44); else x.fillRect(at - 22, 0, 44, H);
        x.lineWidth = 2;
        x.strokeStyle = "rgba(60,32,8,0.35)"; x.beginPath();
        if (horizontal) { x.moveTo(0, at); x.lineTo(W, at); } else { x.moveTo(at, 0); x.lineTo(at, H); } x.stroke();
        x.strokeStyle = "rgba(255,245,215,0.4)"; x.beginPath();
        if (horizontal) { x.moveTo(0, at + 2.5); x.lineTo(W, at + 2.5); } else { x.moveTo(at + 2.5, 0); x.lineTo(at + 2.5, H); } x.stroke();
        x.restore(); return len;
      };
      fold(true); if (isLand()) fold(false);
      // পোড়া কিনারা
      const edge = Math.min(W, H) * (0.07 + age * 0.06), ea = 0.25 + age * 0.4;
      [[0, 0, 0, edge, 0, 0, W, edge], [0, H, 0, H - edge, 0, H - edge, W, edge], [0, 0, edge, 0, 0, 0, edge, H], [W, 0, W - edge, 0, W - edge, 0, edge, H]].forEach((e) => {
        const g = x.createLinearGradient(e[0], e[1], e[2], e[3]);
        g.addColorStop(0, `rgba(90,50,12,${ea})`); g.addColorStop(1, "rgba(90,50,12,0)");
        x.fillStyle = g; x.fillRect(e[4], e[5], e[6], e[7]);
      });
      S.proc = { key, c };
      return c;
    }
  
    /* ---------------- লেখার লেআউট ---------------- */
    function fontStr(size, italic) {
      return `${italic ? "italic " : ""}${S.st.bold ? "700" : "400"} ${size}px "${S.st.font}", "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    }
    function hardBreak(str, font, maxW) {
      mctx.font = font;
      const g = graphemes(str), out = []; let cur = "";
      g.forEach((ch) => { if (cur && mctx.measureText(cur + ch).width > maxW) { out.push(cur); cur = ch; } else cur += ch; });
      if (cur) out.push(cur);
      return out;
    }
    function wrap(text, font, maxW) {
      mctx.font = font;
      const words = text.split(/\s+/).filter(Boolean), out = []; let line = "";
      words.forEach((w) => {
        const t = line ? line + " " + w : w;
        if (!line || mctx.measureText(t).width <= maxW) line = t; else { out.push(line); line = w; }
      });
      if (line) out.push(line);
      const res = [];
      out.forEach((l) => { if (mctx.measureText(l).width > maxW + 1 && l.indexOf(" ") < 0) hardBreak(l, font, maxW).forEach((p) => res.push(p)); else res.push(l); });
      return res;
    }
    function shownDates() {
      const st = S.st, dv = S.dv, a = [];
      if (st.showWd && dv.wd) a.push(dv.wd);
      if (st.showBn && dv.bn) a.push(dv.bn);
      if (st.showEn && dv.en) a.push(dv.en);
      if (st.showHj && dv.hj) a.push(dv.hj);
      return a;
    }
    function buildLines(scale, bx, bw) {
      const st = S.st, base = st.size * (isLand() ? 0.82 : 1) * scale, lh = Number(st.lh) || 1.5;
      const paras = []; // {t, kind, k, italic, align, gap}
      shownDates().forEach((d, i) => paras.push({ t: d, kind: "date", k: 0.78, gap: i ? 0.12 : 0 }));
      let pendingBlank = false, firstBody = true;
      String(st.text || "").split("\n").forEach((raw) => {
        const t = raw.trim();
        if (!t) { pendingBlank = true; return; }
        paras.push({ t, kind: "body", k: 1, gap: firstBody ? (paras.length ? 1.0 : 0) : (pendingBlank ? 0.95 : 0.45) });
        firstBody = false; pendingBlank = false;
      });
      String(st.eng || "").split("\n").map((s) => s.trim()).filter(Boolean).forEach((t, i) => paras.push({ t, kind: "eng", k: 0.92, italic: true, gap: i ? 0.2 : 0.8 }));
      if (st.showSign && String(st.sign || "").trim()) paras.push({ t: String(st.sign).trim(), kind: "sign", k: 0.8, align: "right", gap: 1.1 });
  
      const lines = []; let yy = 0;
      paras.forEach((p, pi) => {
        const fs = base * p.k, font = fontStr(fs, p.italic), lineH = fs * lh;
        if (pi > 0) yy += p.gap * base;
        wrap(p.t, font, bw).forEach((txt) => {
          mctx.font = font;
          const w = mctx.measureText(txt).width, al = p.align || st.align;
          const x = al === "center" ? bx + (bw - w) / 2 : al === "right" ? bx + bw - w : bx;
          lines.push({ t: txt, g: graphemes(txt), font, fs, x, y: yy + lineH / 2, w, kind: p.kind, para: pi, idx: lines.length });
          yy += lineH;
        });
      });
      return { lines, height: yy };
    }
    function computeLayout() {
      const st = S.st, spec = paperSpec(), r = S.rect = paperRect(spec);
      const b = st.box[isLand() ? "h" : "v"];
      const bx = r.x + r.w * b[0] / 100, bw = Math.max(60, r.w * (1 - (b[0] + b[1]) / 100));
      const by = r.y + r.h * b[2] / 100, bh = Math.max(60, r.h * (1 - (b[2] + b[3]) / 100));
      let scale = 1, res = buildLines(scale, bx, bw);
      if (st.fit) {
        for (let i = 0; i < 16 && res.height > bh && scale > 0.4; i++) { scale *= 0.93; res = buildLines(scale, bx, bw); }
      }
      const y0 = st.valign === "middle" ? by + (bh - res.height) / 2 : st.valign === "bottom" ? by + bh - res.height : by;
      res.lines.forEach((L) => { L.y += y0; });
      S.lines = res.lines;
      // সময় ঠিক করা
      const speed = Math.max(1, Number(st.speed) || 16); let t = Number(st.startDelay) || 0, prevKind = null, prevPara = -1;
      S.lines.forEach((L) => {
        const n = L.g.length;
        if (st.anim === "all") { L.s = t; L.d = 1.2; }
        else {
          if (prevKind && L.kind !== prevKind) t += 0.6; else if (prevPara !== -1 && L.para !== prevPara) t += 0.45;
          L.s = t; L.d = st.anim === "type" ? Math.max(0.3, n / speed) : clamp(n / speed, 0.6, 1.6);
          t = L.s + L.d + (st.anim === "line" ? 0.12 : 0.05);
        }
        prevKind = L.kind; prevPara = L.para;
      });
      S.revealEnd = st.anim === "all" ? (Number(st.startDelay) || 0) + 1.2 : Math.max(t, 1);
      S.total = S.revealEnd + (Number(st.hold) || 0);
      const sl = $("opSeek"); if (sl) { sl.max = S.total.toFixed(2); }
      updateClock(S.t);
    }
  
    /* ---------------- আঁকা ---------------- */
    function hexLum(hex) {
      const h = (hex || "#000000").replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
      return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    }
    function hexA(hex, a) {
      const h = (hex || "#000000").replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }
    function drawCover(ctx, img, dx, dy, dw, dh) {
      const ir = img.naturalWidth / img.naturalHeight, dr = dw / dh;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (ir > dr) { sw = sh * dr; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / dr; sy = (img.naturalHeight - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    function drawPaper(ctx, spec) {
      if (spec.kind === "cover") drawCover(ctx, spec.img, 0, 0, W, H);
      else if (spec.kind === "contain") {
        const bg = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, Math.max(W, H) * 0.7);
        bg.addColorStop(0, "#3a2e22"); bg.addColorStop(1, "#14100c");
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        const r = S.rect;
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 12;
        ctx.drawImage(spec.img, r.x, r.y, r.w, r.h); ctx.restore();
      } else ctx.drawImage(getProc(), 0, 0, W, H);
    }
    function drawTextLines(ctx, t, K, still) {
      const st = S.st, dark = hexLum(st.ink) < 0.55;
      ctx.save();
      ctx.globalCompositeOperation = dark ? "multiply" : "source-over";
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      S.lines.forEach((L) => {
        let part = L.t, a = 1, dy = 0;
        if (!still) {
          if (t < L.s) return;
          const f = clamp((t - L.s) / L.d, 0, 1);
          if (st.anim === "type") part = L.g.slice(0, Math.max(1, Math.ceil(f * L.g.length))).join("");
          else { a = ease(f); dy = (1 - a) * 14; }
        }
        const inkA = 0.86 + 0.14 * rnd(L.idx * 3 + 1);
        ctx.save();
        ctx.globalAlpha = clamp(a * inkA, 0, 1);
        const rot = st.jitter ? (rnd(L.idx * 5 + 2) - 0.5) * 0.008 : 0, jy = st.jitter ? (rnd(L.idx * 7 + 3) - 0.5) * 3 : 0;
        ctx.translate(L.x, L.y + dy + jy); ctx.rotate(rot);
        ctx.font = L.font; ctx.fillStyle = st.ink;
        ctx.shadowColor = hexA(st.ink, 0.4); ctx.shadowBlur = 1.6 * K; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
        ctx.fillText(part, 0, 0);
        ctx.restore();
      });
      ctx.restore();
    }
    function getGrain() {
      if (S.grain) return S.grain;
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const x = c.getContext("2d"), id = x.createImageData(256, 256);
      for (let i = 0; i < 65536; i++) { const v = rnd(i + 3) * 255, o = i * 4; id.data[o] = id.data[o + 1] = id.data[o + 2] = v; id.data[o + 3] = 255; }
      x.putImageData(id, 0, 0); S.grain = c; return c;
    }
    function drawOverlays(ctx, t) {
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      vg.addColorStop(0, "rgba(40,20,5,0)"); vg.addColorStop(1, "rgba(40,20,5,0.32)");
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      if (!S.st.fx) return;
      const fr = Math.floor(t * 12);
      ctx.save(); ctx.globalAlpha = 0.055; ctx.globalCompositeOperation = "overlay";
      const p = ctx.createPattern(getGrain(), "repeat");
      ctx.translate(rnd(fr + 1) * 256, rnd(fr + 2) * 256); ctx.fillStyle = p; ctx.fillRect(-256, -256, W + 512, H + 512);
      ctx.restore();
      ctx.fillStyle = `rgba(0,0,0,${0.025 * rnd(fr + 7)})`; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) {
        if (Math.sin(t * 2.6 + i * 5.3) > 0.93) {
          ctx.fillStyle = "rgba(40,25,10,0.5)";
          ctx.beginPath(); ctx.arc(rnd(i * 13 + 1) * W, rnd(i * 13 + 2) * H, 1.5 + rnd(i * 13 + 3) * 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    function drawFrame(ctx, w, h, t, still) {
      const K = w / W, spec = paperSpec();
      ctx.save(); ctx.setTransform(K, 0, 0, K, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.save();
      const zoom = still ? 0 : (Number(S.st.zoom) || 0) / 100 * clamp(t / S.total, 0, 1);
      if (zoom) { ctx.translate(W / 2, H / 2); ctx.scale(1 + zoom, 1 + zoom); ctx.translate(-W / 2, -H / 2); }
      drawPaper(ctx, spec);
      drawTextLines(ctx, t, K, still);
      ctx.restore();
      if (!still) drawOverlays(ctx, t); else { const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, "rgba(40,20,5,0)"); vg.addColorStop(1, "rgba(40,20,5,0.28)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }
  
    /* ---------------- ফন্ট, রিবিল্ড, প্রিভিউ ---------------- */
    async function ensureFonts() {
      try {
        const st = S.st, txt = "আবকখগঘ ০১২৩ Farmer";
        await Promise.all(["400", "700"].map((wt) => document.fonts.load(`${wt} 48px "${st.font}"`, txt)));
        await document.fonts.load('400 48px "Noto Sans Bengali"', txt);
      } catch (_) {}
      rebuild();
    }
    function rebuild() {
      if (!S.built) return;
      computeLayout();
      if (!S.playing) { if (S.t > S.total || S.followEnd !== false) S.t = S.revealEnd; renderStill(); }
    }
    function pctx() { if (!previewCtx) previewCtx = $("opCanvas").getContext("2d"); return previewCtx; }
    function renderStill() { if (!$("opCanvas")) return; drawFrame(pctx(), PW, PH, S.t, false); updateClock(S.t); const sl = $("opSeek"); if (sl) sl.value = S.t; }
    function updateClock(t) { const e = $("opClock"); if (e) e.textContent = `${t.toFixed(1)} / ${S.total.toFixed(1)} সে.`; }
    function setStatus(m) { const e = $("opStatus"); if (e) e.textContent = m; }
  
    /* ---------------- মিউজিক ও অডিও ---------------- */
    function getAC() { if (!S.ac) S.ac = new (window.AudioContext || window.webkitAudioContext)(); return S.ac; }
    async function decodeMusic(buf, name) {
      const ac = getAC(); const ab = await ac.decodeAudioData(buf);
      S.music = { buffer: ab, dur: ab.duration, name };
    }
    async function loadMusic(key, file) {
      S.music = null;
      if (key === "none") { setStatus("মিউজিক বন্ধ।"); return; }
      try {
        if (key === "custom") {
          if (!file) return;
          setStatus("মিউজিক লোড হচ্ছে…"); await decodeMusic(await file.arrayBuffer(), file.name);
        } else {
          setStatus("মিউজিক লোড হচ্ছে…");
          const r = await fetch(MUSIC[key]);
          if (!r.ok) throw new Error("ফাইল পাওয়া যায়নি: public" + MUSIC[key]);
          await decodeMusic(await r.arrayBuffer(), MUSIC[key]);
        }
        setStatus("🎵 মিউজিক তৈরি: " + S.music.name);
      } catch (e) { S.music = null; setStatus("❌ মিউজিক লোড হয়নি — " + (e && e.message ? e.message : e)); }
    }
    function setupAudio(from, mute, recDest) {
      const ac = getAC(); if (ac.state === "suspended") ac.resume();
      const master = ac.createGain(); master.gain.value = mute ? 0 : 1; master.connect(ac.destination);
      if (recDest) master.connect(recDest);
      const N = { master, src: null };
      if (S.music) {
        const s = ac.createBufferSource(); s.buffer = S.music.buffer; s.loop = true;
        const g = ac.createGain(), vol = Number(S.st.musicVol), now = ac.currentTime + 0.06, remain = Math.max(0, S.total - from);
        g.gain.setValueAtTime(from < 0.1 ? 0 : vol, now);
        if (from < 0.1) g.gain.linearRampToValueAtTime(vol, now + 1.2);
        g.gain.setValueAtTime(vol, now + Math.max(1.3, remain - 2.5));
        g.gain.linearRampToValueAtTime(0, now + remain);
        s.connect(g); g.connect(master); s.start(now, from % S.music.dur); N.src = s; N.gain = g;
      }
      S.nodes = N;
    }
    function teardownAudio() {
      const N = S.nodes; if (!N) return;
      try { if (N.src) { N.src.stop(); N.src.disconnect(); } } catch (_) {}
      try { N.master.disconnect(); } catch (_) {}
      S.nodes = null;
    }
  
    /* ---------------- চালানো / থামানো ---------------- */
    function setBtns() {
      const busy = S.playing || S.recording;
      ["opPlay", "opImg", "opVid"].forEach((id) => { const e = $(id); if (e) e.disabled = busy; });
      const st = $("opStop"); if (st) st.disabled = !S.playing || S.recording;
    }
    function play(from, mode) {
      if (S.playing) stop(true);
      S.mode = mode || "preview"; S.playing = true; setBtns();
      setupAudio(from, S.mode === "record", S.recDest);
      const startPerf = performance.now() - from * 1000;
      const tick = () => {
        if (!S.playing) return;
        const t = (performance.now() - startPerf) / 1000; S.t = Math.min(t, S.total);
        if (S.mode === "record") { drawFrame(recCtx, recCanvas.width, recCanvas.height, S.t, false); pctx().drawImage(recCanvas, 0, 0, PW, PH); }
        else drawFrame(pctx(), PW, PH, S.t, false);
        updateClock(S.t); const sl = $("opSeek"); if (sl) sl.value = S.t;
        if (t >= S.total) {
          S.playing = false; teardownAudio(); setBtns();
          const cb = S.onEnd; S.onEnd = null; if (cb) cb(); else { S.t = S.revealEnd; renderStill(); }
        } else S.raf = requestAnimationFrame(tick);
      };
      S.raf = requestAnimationFrame(tick);
    }
    function stop(silent) {
      cancelAnimationFrame(S.raf); S.playing = false; teardownAudio(); setBtns();
      if (!silent) { S.t = S.revealEnd; renderStill(); }
    }
  
    /* ---------------- আউটপুট ---------------- */
    function outSize() {
      const land = isLand(), hi = S.st.res !== "720";
      return land ? (hi ? [1920, 1080] : [1280, 720]) : (hi ? [1080, 1920] : [720, 1280]);
    }
    function stamp() { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; }
    function download(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
    async function makeImage() {
      if (S.recording) return;
      await ensureFonts();
      const [w, h] = outSize(), c = document.createElement("canvas"); c.width = w; c.height = h;
      drawFrame(c.getContext("2d"), w, h, S.revealEnd, true);
      c.toBlob((b) => {
        if (!b) { setStatus("❌ ছবি তৈরি হয়নি।"); return; }
        const url = URL.createObjectURL(b); download(url, `Old-Paper-Note-${isLand() ? "16x9" : "9x16"}-${stamp()}.png`);
        setTimeout(() => URL.revokeObjectURL(url), 60000); setStatus("✅ ছবি (PNG) তৈরি হয়েছে, ডাউনলোড শুরু হয়েছে।");
      }, "image/png");
    }
    async function makeVideo() {
      if (S.recording) return;
      if (!shownDates().length && !String(S.st.text || "").trim()) { alert("আগে কিছু লেখা লিখুন।"); return; }
      await ensureFonts();
      S.recording = true; setBtns();
      try {
        const [w, h] = outSize();
        recCanvas = document.createElement("canvas"); recCanvas.width = w; recCanvas.height = h; recCtx = recCanvas.getContext("2d");
        const ac = getAC(); if (ac.state === "suspended") await ac.resume();
        const dest = ac.createMediaStreamDestination(); S.recDest = dest;
        const vs = recCanvas.captureStream(FPS);
        const stream = new MediaStream([...vs.getVideoTracks(), ...dest.stream.getAudioTracks()]);
        const types = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
        const mime = types.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
        const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: S.st.res === "720" ? 4000000 : 8000000 } : undefined);
        const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        const stopped = new Promise((r) => { rec.onstop = r; });
        let wl = null; try { wl = await navigator.wakeLock.request("screen"); } catch (_) {}
        setStatus("⏳ ভিডিও তৈরি হচ্ছে… এই ট্যাব সামনে খোলা রাখুন (ঘড়ির সময় ধরে রেকর্ড হয়)।");
        const ended = new Promise((r) => { S.onEnd = r; });
        rec.start(250); play(0, "record");
        const prog = setInterval(() => setStatus(`⏳ ভিডিও তৈরি হচ্ছে… ${Math.round(clamp(S.t / S.total, 0, 1) * 100)}% — ট্যাব সামনে খোলা রাখুন`), 500);
        await ended; clearInterval(prog);
        await new Promise((r) => setTimeout(r, 400));
        rec.stop(); await stopped; if (wl) { try { wl.release(); } catch (_) {} }
        const ext = mime.indexOf("mp4") >= 0 ? "mp4" : "webm";
        const url = URL.createObjectURL(new Blob(chunks, { type: mime || "video/webm" }));
        download(url, `Old-Paper-Note-${isLand() ? "16x9" : "9x16"}-${stamp()}.${ext}`); setTimeout(() => URL.revokeObjectURL(url), 60000);
        setStatus(ext === "mp4" ? "✅ MP4 ভিডিও তৈরি হয়েছে, ডাউনলোড শুরু হয়েছে।" : "✅ WebM ভিডিও তৈরি হয়েছে। এই ব্রাউজারে MP4 সাপোর্ট নেই — Chrome/Edge-এর নতুন সংস্করণে MP4 পাবেন।");
      } catch (e) {
        console.error(e); stop(false); setStatus("❌ ভিডিও তৈরি ব্যর্থ: " + (e && e.message ? e.message : e));
      }
      S.onEnd = null; S.recDest = null; S.recording = false; setBtns(); S.t = S.revealEnd; renderStill();
    }
  
    /* ---------------- সেটিংস সেভ/লোড ---------------- */
    function saveSt() { try { localStorage.setItem(LS_KEY, JSON.stringify(S.st)); } catch (_) {} }
    function loadSt() {
      try {
        const o = JSON.parse(localStorage.getItem(LS_KEY) || "null");
        if (o) Object.keys(DEF).forEach((k) => { if (k in o && o[k] !== undefined) S.st[k] = o[k]; });
        const b = S.st.box;
        if (!b || !b.v || !b.h || b.v.length !== 4 || b.h.length !== 4) S.st.box = cloneBox(PAPERS[S.st.paper] ? PAPERS[S.st.paper].box : PAPERS.old.box);
        if (!PAPERS[S.st.paper]) S.st.paper = "old";
        if (S.st.paper === "custom") S.st.paper = "old"; // আপলোড করা ছবি আবার খুললে থাকে না
      } catch (_) {}
    }
  
    /* ---------------- ইউজার ইন্টারফেস ---------------- */
    const CSS = `
  #opRoot{position:fixed;inset:0;z-index:2147482000;background:#f3ecdc;color:#2a1d10;font-family:'Hind Siliguri','Noto Sans Bengali',sans-serif;overflow:auto}
  #opRoot *{box-sizing:border-box}
  #opRoot .oph{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 16px;background:#6b4423;color:#fff}
  #opRoot .oph b{font-size:16px}
  #opRoot .opbtn{border:0;border-radius:8px;padding:7px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;background:#fff;color:#6b4423}
  #opRoot .opbtn:disabled{opacity:.5;cursor:default}
  #opRoot .opgrid{display:grid;grid-template-columns:minmax(250px,310px) 1fr minmax(200px,230px);gap:14px;padding:12px 16px;align-items:start}
  #opRoot .opctl{order:1;display:flex;flex-direction:column;gap:6px;position:sticky;top:56px;max-height:calc(100vh - 70px);overflow-y:auto;padding-right:2px}
  #opRoot .oppv{order:2;position:sticky;top:56px;display:flex;flex-direction:column;align-items:center;gap:8px}
  #opRoot .opact{order:3;position:sticky;top:60px;display:flex;flex-direction:column;gap:9px}
  #opRoot .opact .opbtn{background:#fff;border:1px solid #d8c7a6;padding:10px 12px;text-align:left;font-size:14px}
  #opRoot .opact .opbtn.pri{background:#6b4423;color:#fff;border-color:#6b4423}
  #opRoot details.opg{background:#fffaf0;border:1px solid #d8c7a6;border-radius:9px}
  #opRoot .opg>summary{cursor:pointer;padding:7px 10px;font-size:13.5px;font-weight:700;color:#6b4423}
  #opRoot .opb{padding:2px 10px 10px;display:flex;flex-direction:column;gap:7px}
  #opRoot .opl{display:flex;flex-direction:column;gap:2px;font-size:12.5px;font-weight:600}
  #opRoot .opc{display:flex;gap:6px;align-items:center;font-size:12.5px;font-weight:600}
  #opRoot .oprow{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  #opRoot input[type=text],#opRoot textarea,#opRoot select{width:100%;padding:5px 8px;border:1px solid #cdb98f;border-radius:7px;font:inherit;font-size:12.5px;background:#fff}
  #opRoot textarea{resize:vertical}
  #opRoot input[type=color]{width:46px;height:26px;padding:0;border:1px solid #cdb98f;border-radius:6px;background:#fff}
  #opRoot .rg{display:flex;gap:6px;align-items:center}
  #opRoot .rg input[type=range]{flex:1;height:14px;margin:0}
  #opRoot .rg output{min-width:34px;text-align:right;font-size:12px}
  #opRoot .opdv{display:grid;grid-template-columns:auto 1fr;gap:6px;align-items:center}
  #opRoot .oprat{display:flex;gap:6px}
  #opRoot .oprb{border:1px solid #cdb98f;background:#fff;color:#6b4423;border-radius:8px;padding:5px 12px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
  #opRoot .oprb.on{background:#6b4423;color:#fff;border-color:#6b4423}
  #opRoot #opCanvas{height:min(64vh,600px);width:auto;aspect-ratio:9/16;border-radius:6px;background:#000;box-shadow:0 8px 30px rgba(0,0,0,.3)}
  #opRoot.land #opCanvas{width:min(100%,700px);height:auto;aspect-ratio:16/9}
  #opRoot #opSeek{width:min(100%,460px)}
  #opRoot #opClock{font-size:12px}
  #opRoot #opStatus{font-size:12px;min-height:16px;text-align:center;max-width:460px}
  #opRoot .oph2{font-size:11.5px;color:#7a6445;line-height:1.35}
  @media (max-width:980px){#opRoot .opgrid{grid-template-columns:1fr}#opRoot .oppv{position:static;order:1}#opRoot .opact{position:static;order:2}#opRoot .opctl{position:static;max-height:none;overflow:visible;order:3}#opRoot #opCanvas{height:min(62vh,640px)}}
  `;
    const fSel = (k, label, opts) => `<label class="opl">${label}<select data-k="${k}">${opts.map((o) => `<option value="${o[0]}">${o[1]}</option>`).join("")}</select></label>`;
    const fRng = (k, label, mn, mx, step) => `<label class="opl">${label}<span class="rg"><input type="range" data-k="${k}" min="${mn}" max="${mx}" step="${step}"><output data-o="${k}"></output></span></label>`;
    const fChk = (k, label) => `<label class="opc"><input type="checkbox" data-k="${k}">${label}</label>`;
    const fTxt = (k, label, ph) => `<label class="opl">${label}<input type="text" data-k="${k}" placeholder="${ph || ""}"></label>`;
    const fBox = (i, label) => `<label class="opl">${label}<span class="rg"><input type="range" data-box="${i}" min="0" max="70" step="1"><output data-bo="${i}"></output></span></label>`;
    const grp = (title, body) => `<details class="opg"><summary>${title}</summary><div class="opb">${body}</div></details>`;
  
    function buildUI() {
      if ($("opRoot")) return;
      const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
      const root = document.createElement("div"); root.id = "opRoot";
      root.innerHTML = `
  <div class="oph"><b>📜 Farmer Kamol — পুরনো পাতার লেখা</b><span><button class="opbtn" id="opReset">↺ ডিফল্ট</button></span></div>
  <div class="opgrid">
   <div class="oppv">
    <div class="oprat"><button class="oprb on" data-ratio="v">📱 ৯:১৬ (রিল)</button><button class="oprb" data-ratio="h">🖥️ ১৬:৯ (আড়াআড়ি)</button></div>
    <canvas id="opCanvas" width="540" height="960"></canvas>
    <input type="range" id="opSeek" min="0" max="10" step="0.05" value="0">
    <div id="opClock"></div>
    <div id="opStatus"></div>
   </div>
   <div class="opctl">
    ${grp("১. লেখা", `
      <label class="opl">মূল লেখা (Enter = নতুন অনুচ্ছেদ)<textarea data-k="text" rows="8" placeholder="এখানে আপনার লেখা লিখুন…"></textarea></label>
      ${fTxt("eng", "শেষের লাইন (ইংরেজি বা অন্য, ঐচ্ছিক)", "Not every effort gets the appreciation it deserves.")}
      ${fTxt("sign", "নাম / সাইট (ঐচ্ছিক, লোগো নেই)", "— আপনার নাম")}
      ${fChk("showSign", "নাম/সাইট দেখাও")}`)}
    ${grp("২. তারিখ (Daily Post-এর মতো পুরো বাংলায়)", `
      <div class="oprow">${fChk("showWd", "বার")}${fChk("showBn", "বাংলা")}${fChk("showEn", "ইংরেজি")}${fChk("showHj", "হিজরি")}</div>
      <div class="opdv"><span class="oph2">বার</span><input type="text" id="op_dv_wd" data-dv="wd"></div>
      <div class="opdv"><span class="oph2">বাংলা</span><input type="text" id="op_dv_bn" data-dv="bn"></div>
      <div class="opdv"><span class="oph2">ইংরেজি</span><input type="text" id="op_dv_en" data-dv="en"></div>
      <div class="opdv"><span class="oph2">হিজরি</span><input type="text" id="op_dv_hj" data-dv="hj"></div>
      ${fSel("hjOff", "হিজরি তারিখ সমন্বয়", [["-1", "১ দিন আগে"], ["0", "ঠিক আছে"], ["1", "১ দিন পরে"], ["2", "২ দিন পরে"]])}
      <button class="opbtn" id="opDates" style="border:1px solid #cdb98f">↻ আজকের তারিখ আবার আনো</button>`)}
    ${grp("৩. কাগজ / ব্যাকগ্রাউন্ড", `
      ${fSel("paper", "কাগজ বেছে নিন", Object.keys(PAPERS).map((k) => [k, PAPERS[k].name]))}
      <label class="opl">নিজের ছবি আপলোড (JPG/PNG)<input type="file" id="opPaperFile" accept="image/*"></label>
      ${fRng("age", "কোডের কাগজের বয়স (শুধু কোডের কাগজে)", 0, 100, 1)}
      <div class="oph2">ছবির জায়গা: public/tools/paper/ — old-paper-9x16.jpg, old-paper-16x9.jpg, banyan-9x16.jpg, banyan-16x9.jpg। ছবি না পেলে কোডের কাগজ দেখাবে।</div>`)}
    ${grp("৪. লেখার স্টাইল ও জায়গা", `
      ${fSel("font", "ফন্ট", FONTS.map((f) => [f, f]))}
      ${fChk("bold", "মোটা অক্ষর")}
      ${fRng("size", "লেখার আকার", 30, 110, 1)}
      ${fRng("lh", "লাইনের ফাঁক", 1.1, 2.2, 0.05)}
      <label class="opc">কালির রং <input type="color" data-k="ink"></label>
      <div class="oprow">${fSel("align", "সাজানো", [["left", "বাঁয়ে"], ["center", "মাঝে"], ["right", "ডানে"]])}${fSel("valign", "উপর-নিচ", [["top", "উপরে"], ["middle", "মাঝে"], ["bottom", "নিচে"]])}</div>
      ${fChk("fit", "জায়গায় না ধরলে নিজে ছোট করো")}
      ${fChk("jitter", "হাতের লেখার মতো হালকা কাঁপন")}
      <div class="oph2">লেখার জায়গা (কাগজের কিনারা থেকে ফাঁকা %)</div>
      ${fBox(0, "বাঁ")}${fBox(1, "ডান")}${fBox(2, "উপর")}${fBox(3, "নিচ")}`)}
    ${grp("৫. অ্যানিমেশন ও সময়", `
      ${fSel("anim", "লেখা ফুটবে যেভাবে", [["type", "অক্ষর একটা একটা করে"], ["line", "লাইন ধরে ধীরে ফুটে"], ["all", "একসাথে"]])}
      ${fRng("speed", "গতি (অক্ষর/সেকেন্ড)", 4, 40, 1)}
      ${fRng("startDelay", "শুরুর অপেক্ষা (সে.)", 0, 5, 0.1)}
      ${fRng("hold", "শেষে থেমে থাকা (সে.)", 1, 10, 0.5)}
      ${fRng("zoom", "ধীরে জুম (%)", 0, 10, 0.5)}
      ${fChk("fx", "ফিল্মের দানা, ধুলো ও ঝিলিক")}`)}
    ${grp("৬. মিউজিক", `
      ${fSel("music", "ট্র্যাক", [["none", "কোনোটা না"], ["m1", "ট্র্যাক ১ (paper-note-1.mp3)"], ["m2", "ট্র্যাক ২ (paper-note-2.mp3)"], ["custom", "নিজের MP3 আপলোড"]])}
      <label class="opl">নিজের মিউজিক (MP3/WAV)<input type="file" id="opMusicFile" accept="audio/*"></label>
      ${fRng("musicVol", "ভলিউম", 0, 1, 0.05)}`)}
    ${grp("৭. আউটপুট", `${fSel("res", "মান", [["1080", "পূর্ণ (১০৮০)"], ["720", "ছোট ফাইল (৭২০)"]])}`)}
   </div>
   <div class="opact">
    <button class="opbtn pri" id="opPlay">▶ প্রিভিউ</button>
    <button class="opbtn" id="opStop">⏹ থামাও</button>
    <button class="opbtn" id="opImg">🖼️ ছবি ডাউনলোড (PNG)</button>
    <button class="opbtn" id="opVid">🎬 ভিডিও তৈরি ও ডাউনলোড</button>
   </div>
  </div>`;
      document.body.appendChild(root);
      bindUI(root);
    }
    const fmtOut = (k, v) => (k === "musicVol" ? Math.round(v * 100) + "%" : String(v));
    function syncUI() {
      const root = $("opRoot"); if (!root) return;
      const st = S.st;
      root.querySelectorAll("[data-k]").forEach((e) => {
        const k = e.dataset.k, v = st[k]; if (v === undefined) return;
        if (e.type === "checkbox") e.checked = !!v; else e.value = v;
        const o = root.querySelector(`[data-o="${k}"]`); if (o) o.textContent = fmtOut(k, v);
      });
      const b = st.box[isLand() ? "h" : "v"];
      root.querySelectorAll("[data-box]").forEach((e) => { const i = +e.dataset.box; e.value = b[i]; const o = root.querySelector(`[data-bo="${i}"]`); if (o) o.textContent = b[i]; });
      root.classList.toggle("land", isLand());
      root.querySelectorAll(".oprb").forEach((x) => x.classList.toggle("on", x.dataset.ratio === st.orient));
      Object.keys(S.dv).forEach((k) => { const e = $("op_dv_" + k); if (e) e.value = S.dv[k]; });
    }
    function applyOrient(skipRender) {
      if (S.recording) return;
      if (S.playing) stop(true);
      const land = S.st.orient === "h";
      W = land ? 1920 : 1080; H = land ? 1080 : 1920; PW = land ? 960 : 540; PH = land ? 540 : 960;
      const cv = $("opCanvas"); if (cv) { cv.width = PW; cv.height = PH; }
      previewCtx = null; S.proc = null;
      syncUI();
      if (!skipRender) { rebuild(); saveSt(); }
    }
    function onSet(k, v) {
      const st = S.st; st[k] = v;
      if (k === "paper") { const P = PAPERS[v]; st.box = cloneBox(P.box); st.ink = P.ink; syncUI(); }
      if (k === "music") { loadMusic(v, null); }
      if (k === "hjOff") { S.dvManual.hj = false; refreshDates(false); }
      if (k === "font") { ensureFonts(); } else rebuild();
      const o = $("opRoot").querySelector(`[data-o="${k}"]`); if (o) o.textContent = fmtOut(k, v);
      saveSt();
    }
    function bindUI(root) {
      root.querySelectorAll("[data-k]").forEach((e) => {
        const ev = (e.type === "checkbox" || e.tagName === "SELECT" || e.type === "color") ? "change" : "input";
        e.addEventListener(ev, () => {
          let v = e.type === "checkbox" ? e.checked : e.value;
          if (e.type === "range") v = Number(v);
          onSet(e.dataset.k, v);
        });
      });
      root.querySelectorAll("[data-box]").forEach((e) => e.addEventListener("input", () => {
        const b = S.st.box[isLand() ? "h" : "v"], i = +e.dataset.box; b[i] = Number(e.value);
        const o = root.querySelector(`[data-bo="${i}"]`); if (o) o.textContent = b[i];
        rebuild(); saveSt();
      }));
      root.querySelectorAll("[data-dv]").forEach((e) => e.addEventListener("input", () => { S.dv[e.dataset.dv] = e.value; S.dvManual[e.dataset.dv] = true; rebuild(); }));
      root.querySelectorAll(".oprb").forEach((b) => { b.onclick = () => { S.st.orient = b.dataset.ratio; applyOrient(false); }; });
      $("opDates").onclick = () => { refreshDates(true); rebuild(); };
      $("opPaperFile").onchange = (e) => {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        const o = { img: new Image(), ok: false, fail: false };
        o.img.onload = () => { o.ok = true; S.customImg = o; S.st.paper = "custom"; const P = PAPERS.custom; S.st.box = cloneBox(P.box); syncUI(); rebuild(); };
        o.img.onerror = () => setStatus("❌ ছবিটি খোলা যায়নি।");
        o.img.src = URL.createObjectURL(f);
      };
      $("opMusicFile").onchange = (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; S.st.music = "custom"; syncUI(); loadMusic("custom", f); saveSt(); };
      $("opPlay").onclick = () => { play(0, "preview"); };
      $("opStop").onclick = () => stop(false);
      $("opImg").onclick = makeImage;
      $("opVid").onclick = makeVideo;
      $("opSeek").oninput = (e) => { if (S.playing) stop(true); S.t = Number(e.target.value); renderStill(); };
      $("opReset").onclick = () => {
        const keepText = S.st.text, keepEng = S.st.eng, keepSign = S.st.sign, keepOrient = S.st.orient;
        S.st = JSON.parse(JSON.stringify(DEF)); S.st.text = keepText; S.st.eng = keepEng; S.st.sign = keepSign; S.st.orient = keepOrient;
        S.st.box = cloneBox(PAPERS.old.box); syncUI(); ensureFonts(); saveSt();
      };
    }
    async function openOldPaperNote() {
      loadSt(); buildUI();
      const root = $("opRoot"); root.style.display = "block";
      S.built = true;
      refreshDates(true);
      applyOrient(true);
      setBtns();
      await ensureFonts();
      if (S.st.music && S.st.music !== "none" && S.st.music !== "custom") loadMusic(S.st.music, null);
    }
    window.openOldPaperNote = openOldPaperNote;
    window.__OP_TEST = { S, computeLayout, drawFrame, applyOrient, refreshDates, bnCalendar, autoDates, setSize: (l) => { S.st.orient = l ? "h" : "v"; } };
  })();