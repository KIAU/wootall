const Game = (() => {
  const set = {size: 18, speed: 30};
  const DEF = {
    box: {c1: '#ffffff', c2: '#e6e3f0', a: 90, angle: 180, r: 4, tc: '#333344', bottom: 14, width: 100},
    name: {c1: '#9e2f2f', c2: '#c4554a', a: 95, angle: 90, r: 2, tc: '#ffffff', x: 55},
    choice: {c1: '#1c2340', c2: '#3b4580', a: 88, angle: 90, r: 24, tc: '#ffffff', top: 30, width: 84},
    menu: {c1: '#2a335c', c2: '#4b568c', a: 90, angle: 135, r: 12, tc: '#ffffff', top: 20, width: 100},
    back: {c1: '#000000', c2: '#000000', a: 60, angle: 90, r: 8, tc: '#ffffff'},
    panel: {c1: '#1c2340', c2: '#1c2340', a: 90, angle: 180, r: 12, tc: '#ffffff'},
    history: {c1: '#000000', c2: '#000000', a: 60, angle: 90, r: 8, tc: '#ffffff'},
    log: {c1: '#10142a', c2: '#10142a', a: 96, angle: 180, r: 0, tc: '#ffffff', nc: '#ffc45c'},
    list: {gap: 12, width: 100, tall: 52, x: 0},
    slider: {track: '#8c93c4', thumb: '#ffc45c', h: 6, size: 24}
  };
  const audio = new Audio(), sound = {vol: 60, mute: false};
  let track = ''; audio.loop = true;
  const mark = (e, o, k) => { e.editRef = [o, k]; return e; };
  const TEXTS = {"loading": "載入中", "start": "開始遊戲", "settings": "設定", "help": "玩法說明", "helpBody": "點「開始遊戲」選章節。\n閱讀時點畫面任一處繼續；文字還在跑時，點一下會全部顯示。\n出現選項時，點選項決定走向。\n左上角箭頭可回主畫面。遊戲不存檔。", "chapters": "選擇章節", "size": "文字大小", "speed": "顯示速度", "sample": "這是目前的文字大小。", "volume": "音樂音量", "mute": "靜音", "log": "回顧", "logTitle": "對話回顧", "next": "繼續", "replay": "重玩本章", "menu": "回章節選單", "skip": "跳過", "win": "通關！", "wrongCode": "密碼不對", "wrongOrder": "順序不對，重新開始", "unset": "這個玩法還沒設定完成。", "missing": "這個分支還沒寫好。"};
  for (const k of ['box', 'name', 'choice', 'menu', 'back', 'panel', 'history', 'log']) Object.assign(DEF[k], {bw: 0, bc: '#ffffff'});
  Object.assign(DEF, {
    title: {c1: '#000000', c2: '#000000', a: 0, angle: 90, r: 8, tc: '#ffffff'},
    key: {c1: '#1c2340', c2: '#3b4580', a: 88, angle: 90, r: 24, tc: '#ffffff'},
    note: {c1: '#000000', c2: '#000000', a: 65, angle: 90, r: 8, tc: '#ffffff'},
    close: {c1: '#ffffff', c2: '#ffffff', a: 100, angle: 90, r: 40, tc: '#000000'}
  });
  const GROUPS = ['box', 'name', 'choice', 'menu', 'back', 'panel', 'history', 'log', 'title', 'key', 'note', 'close'];
  for (const k of GROUPS) DEF[k] = {bw: 0, bc: '#ffffff', fz: k === 'title' ? 180 : k === 'history' ? 85 : k === 'back' ? 170 : 100, ...DEF[k]};
  for (const k of GROUPS) DEF[k] = {wd: null, ht: null, ...DEF[k]};
  const plain = t => (t || '').replace(/⟦[^|⟧]*\|([^⟧]*)⟧/g, '$1');
  function rich(t) {
    const out = [];
    for (const part of (t || '').split(/(⟦[^|⟧]*\|[^⟧]*⟧)/)) {
      const m = part.match(/^⟦([^|⟧]*)\|([^⟧]*)⟧$/), [fz, color, fx] = m ? m[1].split(',') : [];
      for (const c of Array.from(m ? m[2] : part)) out.push({c, fz, color, fx});
    }
    return out;
  }
  function glyph(g, i) {
    if (!g.fz && !g.color && !g.fx) return document.createTextNode(g.c);
    const e = document.createElement('span'); e.textContent = g.c; if (g.fx) e.className = 'fx-' + g.fx;
    if (g.fz) e.style.fontSize = g.fz / 100 + 'em'; if (g.color) e.style.color = g.color; e.style.animationDelay = i * 0.06 + 's';
    return e;
  }
  const CAP = {menu: 320, choice: 320, back: 56, history: 72, key: 90, close: 44}, dims = {};
  const kind = e => { const id = e.art?.id || ''; return e.matches('.choice') ? 'choice' : e.matches('.key') ? 'key' : e.matches('.close') ? 'close' : id === 'history' || e.matches('.history') ? 'history' : id === 'back' || e.matches('.back') ? 'back' : e.matches('.btn') || /^(start|settings|help|ch\d+)$/.test(id) ? 'menu' : null; };
  DEF.menu.gap = 12; DEF.choice.gap = 10;
  const BASE = [['dialog', 'translateX(-50%)'], ['choices', 'translateX(-50%)'], ['char', 'translateX(-50%)'], ['speaker', 'translateX(calc(var(--name-x) * -1))']];
  function turn(e, o) {
    const base = BASE.find(([c]) => e.classList.contains(c))?.[1] || '';
    e.style.transform = o && (o.r || o.flipX || o.flipY) ? `${base} rotate(${o.r || 0}deg) scale(${o.flipX ? -1 : 1}, ${o.flipY ? -1 : 1})` : '';
  }
  for (const k of GROUPS) DEF[k] = {blur: 0, shadow: 0, shape: '', ...DEF[k]};
  const SHAPES = {slant: 'polygon(6% 0,100% 0,94% 100%,0 100%)', notch: 'polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px)', wave: 'polygon(0 8%,12% 0,27% 8%,45% 0,62% 8%,80% 0,100% 8%,100% 92%,86% 100%,70% 92%,52% 100%,34% 92%,16% 100%,0 92%)', hex: 'polygon(7% 0,93% 0,100% 50%,93% 100%,7% 100%,0 50%)'};
  // 版面只記尺寸與位置；顏色、劇情三種裝置共用
  const SIZE_KEYS = ['wd', 'ht', 'fz', 'gap', 'tall', 'width', 'x', 'top', 'bottom', 'height', 'r', 'bw', 'blur', 'shadow', 'size', 'h'], FX = ['zoom', 'x', 'y', 'r', 'flipX', 'flipY'], PLACE = ['x', 'y', 'w', 'h', 'r', 'flipX', 'flipY', 'pos', 'tx', 'ty'];
  const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
  function movables(s) {
    const out = Object.entries(s.chars || {}).map(([id, c]) => ['char:' + id, c]);
    s.chapters.forEach((c, i) => Object.entries(c.nodes).forEach(([n, node]) => (node.items || []).forEach((t, k) => out.push([`item:${i}:${n}:${k}`, t]))));
    s.chapters.forEach((c, i) => Object.entries(c.nodes).forEach(([n, node]) => (Array.isArray(node.puzzle) ? node.puzzle : []).forEach((b, j) => {
      Object.entries(b.layout || {}).forEach(([name, o]) => out.push([`pz:${i}:${n}:${j}:${name}`, o]));
      (b.list || []).forEach((t, k) => out.push([`pzi:${i}:${n}:${j}:${k}`, t]));
    })));
    return out;
  }
  const snapLayout = s => structuredClone({pos: s.pos, theme: Object.fromEntries(Object.entries(s.theme).map(([k, t]) => [k, pick(t, SIZE_KEYS)])),
    chapters: s.chapters.map(c => c.pos || null), fx: Object.fromEntries(Object.entries(s.scenes).map(([k, x]) => [k, pick(x.fx || {}, FX)])), box: {...s.box}, textSize: s.textAll?.size ?? 100, objects: Object.fromEntries(movables(s).map(([k, o]) => [k, pick(o, PLACE)]))});
  function applyLayout(s, l) {
    l = structuredClone(l); s.pos = l.pos || {};
    for (const [k, v] of Object.entries(l.fx || {})) if (s.scenes[k]) Object.assign(s.scenes[k].fx ||= {}, v);
    if (l.box) Object.assign(s.box ||= {}, l.box);
    if (l.textSize !== undefined) (s.textAll ||= {}).size = l.textSize;
    for (const [k, v] of Object.entries(l.theme || {})) Object.assign(s.theme[k] ||= {}, v);
    s.chapters.forEach((c, i) => { if (l.chapters?.[i]) c.pos = l.chapters[i]; else delete c.pos; });
    for (const [k, o] of movables(s)) if (l.objects?.[k]) { delete o.r; delete o.flipX; delete o.flipY; Object.assign(o, l.objects[k]); }
  }
  const detect = () => innerWidth < innerHeight ? 'phone' : matchMedia('(pointer: coarse)').matches ? 'tablet' : 'desktop';
  function boot(root, story) {
    upgrade(story);
    const box = document.createElement('div'); box.className = 'loading';
    const text = document.createElement('p'), bar = document.createElement('progress'); box.append(text, bar); document.body.append(box);
    const name = story.texts.loading, keep = [];
    const image = src => new Promise((ok, no) => { const i = new Image(); keep.push(i); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(ok, ok); i.onerror = no; i.src = src; });
    const jobs = [
      ...[...Object.values(story.images), ...Object.values(story.variants || {}).flatMap(Object.values)].map(p => () => image(p)),
      ...Object.entries(story.fonts || {}).map(([id, f]) => () => new FontFace('f_' + id, `url("${f.src}")`).load().then(x => document.fonts.add(x))),
      ...Object.values(story.music || {}).filter(m => m.src && location.protocol !== 'file:').map(m => () => fetch(m.src).then(r => { if (!r.ok) throw 0; return r.blob(); }))];
    const run = () => {
      box.querySelectorAll('button').forEach(b => b.remove());
      let done = 0, failed = 0; bar.max = jobs.length || 1; bar.value = 0; text.textContent = name;
      const go = () => { box.remove(); start(root, story); };
      Promise.all(jobs.map(j => j().catch(() => failed++).finally(() => { bar.value = ++done; text.textContent = `${name} ${Math.round(done / jobs.length * 100)}%`; }))).then(() => {
        if (!failed) return go();
        text.textContent = `有 ${failed} 個素材載入失敗`;
        for (const [t, fn] of [['重試', run], ['直接開始', go]]) { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; box.append(b); }
      });
    };
    run();
  }
  function toPercent(theme) {
    for (const t of Object.values(theme || {})) { if ('wd' in t) t.wd = t.wd ? Math.round(t.wd / 3.9) : null; if ('ht' in t) t.ht = t.ht ? Math.round(t.ht / 8.44) : null; }
  }
  function upgrade(s) {
    if (s.sizeVer !== 2) { toPercent(s.theme); Object.values(s.layouts || {}).forEach(l => toPercent(l.theme)); s.sizeVer = 2; }
    s.variants ||= {}; s.logStyle ||= 'full'; s.box ||= {logW: 86, logH: 70, lightW: 90, lightH: 70};
    s.texts ||= {}; for (const k in TEXTS) s.texts[k] ??= TEXTS[k];
    s.objects ||= {}; s.music ||= {};
    s.chapters.forEach((c, i) => { if (s.pos?.['ch' + i]) { c.pos = s.pos['ch' + i]; delete s.pos['ch' + i]; } });
    s.images ||= {}; s.ui ||= {}; s.scenes ||= {}; s.theme ||= {};
    for (const k in DEF) s.theme[k] = Object.assign(s.theme[k] || {}, {...DEF[k], ...s.theme[k]});
    s.chapters.forEach(c => Object.values(c.nodes).forEach(n => {
      if (n.bg) { s.scenes[n.bg] ||= {name: '場景 ' + (Object.keys(s.scenes).length + 1), img: n.bg}; n.scene = n.bg; delete n.bg; }
    }));
    s.pos ||= {}; s.chars ||= {}; s.font ||= 'sans';
    const old = {height: 92, bottom: 0, x: 50, ...s.theme.char}; delete s.theme.char;
    s.chapters.forEach(c => Object.values(c.nodes).forEach(n => {
      if (n.char && !s.chars[n.char] && s.images[n.char]) s.chars[n.char] = {name: '角色 ' + (Object.keys(s.chars).length + 1), img: n.char, x: old.x, y: old.bottom, h: old.height};
    }));
    return s;
  }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))},${a / 100})`;
  const mix = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } if (r.length > 1 && r.every((v, i) => v === a[i])) r.push(r.shift()); return r; };
  function puzzle(stage, b, done, object, btn, tx) {
    const note = mark(el('p', 'note', b.hint || ''), b, 'hint'), say = k => { note.textContent = tx[k]; mark(note, tx, k); }; stage.append(note);
    const list = (b.list || []).filter(t => object(t.obj));
    const bad = () => { say('unset'); mark(btn(tx.skip, done, 'choice', null, stage), tx, 'skip'); };
    const at = (e, x, y, w) => Object.assign(e.style, {left: x + '%', top: y + '%', width: w + '%'});
    const face = (b2, id) => { const o = object(id); if (!o) return; const i = el('img'); i.src = o.src; i.alt = o.name; b2.textContent = ''; b2.append(i); };
    if (b.t === 'keypad') {
      if (!b.code) return bad();
      let v = ''; const show = el('p', 'code', '＿'), pad = el('div', 'pad'); stage.append(show, pad);
      for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']) btn(k, () => {
        if (k === '✓') { if (v === b.code) return done(); say('wrongCode'); v = ''; } else v = k === '⌫' ? v.slice(0, -1) : (v + k).slice(0, 12);
        show.textContent = v || '＿';
      }, 'key', null, pad);
    } else if (b.t === 'jigsaw' || b.t === 'rotate') {
      const o = object(b.obj), n = +b.n || 3; if (!o) return bad();
      const board = el('div', 'board'); board.style.gridTemplateColumns = `repeat(${n},1fr)`; stage.append(board);
      const ids = [...Array(n * n).keys()], order = b.t === 'jigsaw' ? mix(ids) : ids;
      const turn = ids.map(() => b.t === 'rotate' ? Math.floor(Math.random() * 4) : 0); if (b.t === 'rotate') turn[0] ||= 1;
      let first = null;
      const paint = () => {
        board.textContent = '';
        order.forEach((v, i) => {
          const t = btn('', () => {
            if (b.t === 'rotate') turn[i]++; else if (first === null) first = i; else { [order[first], order[i]] = [order[i], order[first]]; first = null; }
            paint();
            if (order.every((x, j) => x === j) && turn.every(r => r % 4 === 0)) done();
          }, 'tile' + (first === i ? ' on' : ''), null, board);
          t.ariaLabel = '拼圖塊 ' + (i + 1);
          Object.assign(t.style, {backgroundImage: `url("${o.src}")`, backgroundSize: n * 100 + '%', backgroundPosition: `${v % n / (n - 1) * 100}% ${Math.floor(v / n) / (n - 1) * 100}%`, rotate: turn[i] * 90 + 'deg'});
        });
      };
      paint();
    } else if (b.t === 'order' || b.t === 'find' || b.t === 'place') {
      if (!list.length) return bad();
      const field = el('div', 'field'); stage.append(field);
      let left = list.length, k = 0;
      list.forEach(t => {
        if (b.t === 'place') { const s = el('div', 'slot'); at(s, t.tx, t.ty, t.w); field.append(s); }
        const e = btn('', () => {
          if (b.t === 'find') { e.remove(); if (!--left) done(); }
          if (b.t !== 'order') return;
          if (t === list[k]) { e.disabled = true; if (++k === list.length) done(); }
          else { k = 0; say('wrongOrder'); field.querySelectorAll('button').forEach(x => x.disabled = false); }
        }, 'piece', null, field);
        face(e, t.obj); at(e, t.x, t.y, t.w);
        if (b.t !== 'place') return;
        let from = null;
        e.onpointerdown = ev => { ev.preventDefault(); const z = field.getBoundingClientRect().width / field.clientWidth; from = [ev.clientX / z - e.offsetLeft, ev.clientY / z - e.offsetTop, z]; e.setPointerCapture(ev.pointerId); };
        e.onpointermove = ev => { if (from) { e.style.left = (ev.clientX / from[2] - from[0]) / field.clientWidth * 100 + '%'; e.style.top = (ev.clientY / from[2] - from[1]) / field.clientHeight * 100 + '%'; } };
        e.onpointercancel = () => from = null;
        e.onpointerup = () => {
          if (!from) return; from = null;
          if (Math.hypot(parseFloat(e.style.left) - t.tx, parseFloat(e.style.top) - t.ty) < 12) { at(e, t.tx, t.ty, t.w); e.disabled = true; if (!--left) done(); }
        };
      });
    }
  }
  function start(root, story, at, urls = {}) {
    upgrade(story);
    const holder = root.parentElement;
    let device = window.EDITOR_DEVICE;
    if (!device) { story.base ||= snapLayout(story); }
    const fit = () => {
      const W = holder.clientWidth, H = holder.clientHeight; if (!W || !H) return;
      if (!window.EDITOR_DEVICE && detect() !== device) { device = detect(); applyLayout(story, (device !== 'phone' && story.layouts?.[device]) || story.base); }
      const d = window.EDITOR_DEVICE || device;
      const s = d === 'phone' ? Math.min(W, H * 0.6) / 390 : Math.min(W / (d === 'tablet' ? 1024 : 1280), H / (d === 'tablet' ? 768 : 720));
      const width = d === 'phone' ? 390 : W / s;
      Object.assign(root.style, {position: 'absolute', width: width + 'px', maxWidth: 'none', height: H / s + 'px', left: (W - width * s) / 2 + 'px', top: '0', margin: '0', transformOrigin: '0 0', transform: `scale(${s})`});
      root.dataset.device = d;
    };
    root.ro?.disconnect(); root.ro = new ResizeObserver(fit); root.ro.observe(holder); fit();
    const tx = story.texts;
    const tbtn = (k, fn, cls, pic, parent) => mark(btn(tx[k], fn, cls, pic, parent), tx, k);
    const url = s => s && (urls[s] || s);
    function music(id, restart) {
      audio.volume = sound.vol / 100; audio.muted = sound.mute;
      if (!story.musicOn || id === 'none') { track = ''; return audio.pause(); }
      const src = url(story.music[id]?.src);
      if (src && (track !== id || audio.src !== new URL(src, location.href).href)) { track = id; audio.src = src; }
      else if (restart) audio.currentTime = 0;
      if (track) audio.play().catch(() => {});
    }
    root.onpointerdown = () => { if (track && audio.paused && story.musicOn) audio.play().catch(() => {}); };
    let timer, scene, history = [];
    const img = id => url(story.variants?.[id]?.[window.EDITOR_DEVICE || root.dataset.device] || story.images[id]);
    function theme() {
      for (const [k, t] of Object.entries(story.theme)) for (const [p, v] of Object.entries(t)) if (p === 'wd' || p === 'ht') {
        if (v === null || v === '') root.style.removeProperty(`--${k}-${p}`); else root.style.setProperty(`--${k}-${p}`, Math.abs(v) + (p === 'wd' ? 'cqw' : 'cqh'));
        root.style.setProperty(`--${k}-vis`, t.wd === 0 || t.ht === 0 ? 'hidden' : 'visible');
      } else root.style.setProperty(`--${k}-${p}`, ['r', 'h', 'size', 'bw', 'gap', 'tall', 'wd', 'ht'].includes(p) ? v + 'px' : ['top', 'bottom', 'width', 'height', 'x'].includes(p) ? v + '%' : v);
      for (const k of ['box', 'name', 'choice', 'menu', 'back', 'panel', 'history', 'log', 'title', 'key', 'note', 'close']) { const t = story.theme[k]; root.style.setProperty(`--${k}-fill`, `linear-gradient(${t.angle}deg,${rgba(t.c1, t.a)},${rgba(t.c2, t.a)})`); }
    }
    const place = (e, key, p = story.pos[key]) => { turn(e, p); if (key) e.art = {id: key}; if (p) { e.style.translate = `${p.x}cqw ${p.y}cqh`; e.style.scale = p.s / 100; } return e; };
    let instant = at?.instant, forced = at?.char, jump = at?.puzzle;
    function effects() {
      for (const k of GROUPS) {
        const t = story.theme[k], put = (n, v) => v ? root.style.setProperty(`--${k}-${n}`, v) : root.style.removeProperty(`--${k}-${n}`);
        put('bf', t.blur > 0 && `blur(${t.blur}px)`); put('sh', t.shadow > 0 && `0 ${t.shadow / 3}px ${t.shadow}px rgba(0,0,0,.45)`); put('clip', SHAPES[t.shape]);
      }
    }
    function pictures() {
      for (const k of [...GROUPS, 'slider']) { const src = img(story.ui['img_' + k]); if (src) root.style.setProperty(`--${k}-img`, `url("${src}")`); else root.style.removeProperty(`--${k}-img`); }
    }
    function fitButtons() {
      root.querySelectorAll('button').forEach(b => {
        const g = kind(b); if (!g) return;
        for (const node of [...b.childNodes]) if (node.nodeType === 3 && node.textContent.trim().length > 1) {
          const lbl = el('span', 'lbl', node.textContent); node.replaceWith(lbl); place(lbl, 'lbl:' + g);
        }
        const whole = b.classList.contains('imgbtn'), src = whole ? b.querySelector('img')?.src : img(story.ui['img_' + g]);
        if (!src) return;
        const apply = ([w, h]) => {
          const t = story.theme[g];
          Object.assign(b.style, {width: t.wd ?? null ? Math.abs(t.wd) + 'cqw' : t.wd === 0 ? '0' : Math.min(w, CAP[g]) + 'px', maxWidth: 'none', minWidth: '0', minHeight: '0', height: t.ht != null ? Math.abs(t.ht) + 'cqh' : 'auto', aspectRatio: t.ht != null ? 'auto' : `${w} / ${h}`, padding: '0'});
          if (!whole) Object.assign(b.style, {backgroundSize: '100% 100%', border: '0'});
        };
        if (dims[src]) return apply(dims[src]);
        const probe = new Image(); probe.onload = () => apply(dims[src] = [probe.naturalWidth, probe.naturalHeight]); probe.src = src;
      });
    }
    root.mo?.disconnect(); root.mo = new MutationObserver(fitButtons); root.mo.observe(root, {childList: true, subtree: true});
    function typeStyle() {
      const all = story.textAll || {}, fonts = story.fonts || {};
      const family = v => v?.startsWith('custom:') && fonts[v.slice(7)] ? `"f_${v.slice(7)}"` : {sans: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', serif: '"Noto Serif TC","Songti TC",PMingLiU,serif', kai: '"Kaiti TC",BiauKai,DFKai-SB,serif'}[v];
      for (const [id, f] of Object.entries(fonts)) if (f.src && ![...document.fonts].some(x => x.family.includes('f_' + id))) new FontFace('f_' + id, `url("${url(f.src)}")`).load().then(x => document.fonts.add(x)).catch(() => {});
      root.style.fontFamily = family(story.font) || family('sans');
      root.style.fontWeight = all.bold ? '700' : ''; root.style.fontStyle = all.italic ? 'italic' : '';
      root.style.setProperty('--tscale', (all.size || 100) / 100);
      for (const k of GROUPS) {
        const t = story.theme[k], put = (n, v) => v ? root.style.setProperty(`--${k}-${n}`, v) : root.style.removeProperty(`--${k}-${n}`);
        put('fw', t.fw); put('fi', t.fi); put('ff', family(t.ff));
      }
    }
    const background = id => root.style.backgroundImage = img(id) ? `url("${img(id)}")` : 'none';
    function screen(heading, playing) {
      clearInterval(timer); root.onclick = null; root.textContent = ''; root.scrollTop = 0; if (!playing) { root.style.display = 'none'; void root.offsetHeight; root.style.display = ''; }
      root.classList.toggle('playing', !!playing);
      theme(); pictures(); effects(); typeStyle();
      for (const [k, v] of Object.entries(story.box)) root.style.setProperty('--' + k, Math.max(0, v) + '%'); root.style.fontFamily = {sans: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', serif: '"Noto Serif TC","Songti TC",PMingLiU,serif', kai: '"Kaiti TC",BiauKai,DFKai-SB,serif'}[story.font]; root.style.setProperty('--fs', set.size + 'px');
      if (!playing) { history = []; scene = null; background(story.ui.bg); root.append(mark(place(el('h1', '', heading), 'title'), story, 'title')); }
    }
    function btn(text, fn, cls = 'btn', picture, parent = root) {
      const b = el('button', cls, text); b.type = 'button'; b.onclick = fn;
      if (img(picture)) { const i = el('img'); i.src = img(picture); i.alt = text; b.textContent = ''; b.classList.add('imgbtn'); b.append(i); }
      parent.append(b); return b;
    }
    const back = fn => { const b = btn('‹', fn, 'back', story.ui.back); b.ariaLabel = '返回'; place(b, 'back'); };
    function home() {
      screen(story.title); music(story.homeMusic || 'none');
      if (img(story.ui.logo)) { const e = el('img', 'logo'); e.src = img(story.ui.logo); e.alt = story.title; root.firstChild.replaceWith(place(e, 'title')); }
      const m = el('div', 'menu'); root.append(m);
      place(tbtn('start', chapters, 'btn', story.ui.start, m), 'start');
      place(tbtn('settings', settings, 'btn', story.ui.settings, m), 'settings');
      place(tbtn('help', help, 'btn', story.ui.help, m), 'help');
    }
    function help() {
      screen(tx.help); mark(root.firstChild, tx, 'help'); back(home); background(story.ui.bg_help || story.ui.bg);
      root.append(place(mark(el('p', 'panel', tx.helpBody), tx, 'helpBody'), 'helpPanel'));
    }
    function settings() {
      screen(tx.settings); mark(root.firstChild, tx, 'settings'); back(home); background(story.ui.bg_settings || story.ui.bg);
      const panel = place(el('div', 'panel'), 'panel'); root.append(panel);
      const slider = (name, key, min, max) => {
        const label = mark(el('label', '', tx[name]), tx, name), input = el('input');
        Object.assign(input, {type: 'range', min, max, value: set[key]});
        input.oninput = () => { set[key] = +input.value; root.style.setProperty('--fs', set.size + 'px'); };
        label.append(input); panel.append(label);
      };
      slider('size', 'size', 15, 26); slider('speed', 'speed', 5, 60);
      panel.append(mark(el('p', 'sample', tx.sample), tx, 'sample'));
      if (story.musicOn) {
        const vol = el('input'), mute = el('input');
        Object.assign(vol, {type: 'range', min: 0, max: 100, value: sound.vol, oninput: () => { sound.vol = +vol.value; audio.volume = sound.vol / 100; }});
        Object.assign(mute, {type: 'checkbox', checked: sound.mute, onchange: () => { sound.mute = audio.muted = mute.checked; }});
        panel.append(mark(el('label', '', tx.volume), tx, 'volume'), vol, mark(el('label', '', tx.mute + ' '), tx, 'mute'));
        panel.lastChild.append(mute);
      }
    }
    function chapters() {
      screen(tx.chapters); mark(root.firstChild, tx, 'chapters'); back(home); background(story.ui.bg_chapters || story.ui.bg);
      story.chapters.forEach((c, i) => {
        if (c.hidden) return;
        const b = mark(place(btn(c.title, () => play(i, c.start), 'btn', c.image), null, c.pos), c, 'title'); b.art = {id: 'ch' + i, obj: c}; b.classList.add('chap');
        if (c.locked) {
          b.disabled = true;
          if (img(story.ui.lock)) { const l = el('img', 'lock'); l.src = img(story.ui.lock); l.alt = '未開放'; b.prepend(l); }
          else b.prepend('🔒 ');
        }
      });
    }
    function showLog() {
      const log = el('div', 'light log'), list = el('div'); log.art = {id: 'log'}; log.classList.toggle('boxed', story.logStyle === 'box');
      place(list, 'logtext');
      history.forEach(h => { if (h.who) list.append(el('strong', '', h.who)); list.append(el('p', '', h.text)); });
      log.append(mark(el('h2', '', tx.logTitle), tx, 'logTitle'), list);
      btn('✕', () => log.remove(), 'close', null, log).ariaLabel = '關閉';
      root.append(log); list.scrollTop = list.scrollHeight;
    }
    function play(i, id) {
      const c = story.chapters[i]; let node = c.nodes[id];
      if (at?.demo && node) {
        if (at.puzzle) {
          const three = [0, 1, 2].map(k => ({obj: 'mock' + (k + 1), x: 8 + k * 31, y: 12, w: 24, tx: 8 + k * 31, ty: 60}));
          const type = at.type || 'keypad', sample = {t: type, code: '1234', obj: 'mock1', n: 3, list: three, hint: '提示文字（排版示意）'};
          node = {...node, text: '', choices: [], puzzle: [at.solo ? node.puzzle[at.solo.index] : sample]};
        }
        else node = {...node, puzzle: [], choices: node.choices.length ? node.choices : [{label: '選項示意一'}, {label: '選項示意二'}]};
      }
      const prev = root.querySelector('.char');
      const prevBg = root.querySelector('.bg');
      screen('', true); back(home);
      if (!node) { root.append(mark(el('p', 'dialog', tx.missing), tx, 'missing')); return; }
      scene = node.scene || scene || c.scene;
      if (at?.scene) scene = at.scene;
      background();
      const set_ = story.scenes[scene];
      if (set_ && img(set_.img)) {
        const f = {zoom: 100, x: 0, y: 0, blur: 0, bright: 100, sat: 100, hue: 0, sepia: 0, vig: 0, tint: '#000000', ta: 0, ...set_.fx};
        const bg = prevBg || el('div', 'bg'), url_ = `url("${img(set_.img)}")`;
        if (bg.dataset.src !== url_) { bg.dataset.src = url_; bg.style.backgroundImage = url_; }
        Object.assign(bg.style, {transform: `translate(${f.x}%, ${f.y}%) scale(${f.zoom / 100 * (f.flipX ? -1 : 1)}, ${f.zoom / 100 * (f.flipY ? -1 : 1)}) rotate(${f.r || 0}deg)`, filter: `blur(${f.blur}px) brightness(${f.bright}%) saturate(${f.sat}%) hue-rotate(${f.hue}deg) sepia(${f.sepia}%)`});
        const shade = el('div', 'shade');
        shade.style.background = `radial-gradient(ellipse at center, transparent ${100 - f.vig}%, rgba(0,0,0,${f.vig / 100}) 100%), ${rgba(f.tint, f.ta)}`;
        const top = el('div', 'shade pat ' + (f.pattern === 'grain' ? 'grain' : ''));
        top.style.setProperty('--ps', (f.psize || 24) + 'px'); top.style.opacity = f.pattern === 'grain' ? (f.pa ?? 40) / 100 : 1;
        root.prepend(bg, shade, top);
      }
      music(node.music, node.restart);
      const items = (node.items || []).filter(t => img(story.objects[t.obj]?.img));
      const who = story.chars[forced || node.char]; forced = null;
      const shot = who && img(who.faces?.[node.face]?.img || who.img);
      if (shot) { const e = prev?.getAttribute('src') === shot ? prev : el('img', 'char'); if (e !== prev) e.src = shot; e.className = 'char'; turn(e, who.h < 0 ? {...who, flipX: !who.flipX} : who); e.style.translate = e.style.scale = ''; e.alt = who.name; Object.assign(e.style, {left: who.x + '%', bottom: who.y + '%', height: Math.abs(who.h) + '%'}); e.art = {id: 'char', obj: who}; root.append(e); }
      const box = el('div', 'dialog'), p = mark(el('p'), node, 'text');
      if (node.speaker) box.append(mark(place(el('strong', 'speaker', node.speaker), 'name'), node, 'speaker'));
      box.append(place(p, 'dtext')); root.append(place(box, 'dialog'));
      place(tbtn('log', showLog, 'history', story.ui.history, box), 'history');
      items.forEach(t => {
        const o = story.objects[t.obj], b = btn('', () => {
          const light = el('div', 'light'), pic = el('img'); pic.src = img(o.img); pic.alt = o.name;
          light.append(pic); if (t.desc) light.append(mark(el('p', 'note', t.desc), t, 'desc')); btn('✕', () => light.remove(), 'close', null, light).ariaLabel = '關閉'; root.append(light);
        }, 'item');
        const pic = el('img'); pic.src = img(o.img); pic.alt = o.name; b.append(pic);
        Object.assign(b.style, {left: t.x + '%', top: t.y + '%', width: Math.abs(t.w) + '%'}); turn(b, t.w < 0 ? {...t, flipX: !t.flipX} : t); if (t.frost) { b.classList.add('frost'); b.style.setProperty('--frost', t.frost + 'px'); } b.art = {id: 'item' + node.items.indexOf(t), obj: t}; b.classList.add(t.locked ? 'locked' : 'hot'); if (t.locked) { b.onclick = null; b.tabIndex = -1; }
      });
      const options = () => {
        const list = place(el('div', 'choices'), 'choices'); root.append(list);
        node.choices.forEach(ch => mark(btn(ch.label, () => { history.push({text: '▶ ' + ch.label}); play(i, ch.to); }, 'choice', null, list), ch, 'label'));
        if (!node.choices.length) { tbtn('replay', () => { history = []; scene = null; play(i, c.start); }, 'choice', null, list); tbtn('menu', chapters, 'choice', null, list); }
      };
      const object = id => {
        if (at?.demo && String(id).startsWith('mock')) return {name: '物件' + id.slice(4), src: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" rx="24" fill="#8a93c8"/><path d="M0 200 200 0" stroke="#fff" stroke-width="6"/><text x="100" y="125" font-size="80" text-anchor="middle" fill="#222">${id.slice(4)}</text></svg>`)};
        const o = story.objects[id]; return o && img(o.img) ? {src: img(o.img), name: o.name} : null; };
      const startPuzzle = () => {
        root.onclick = null; box.remove(); root.querySelectorAll('.item').forEach(e => e.remove());
        const stage = el('div', 'stage'); root.append(stage);
        let k = 0, skip = false;
        const leave = () => { stage.remove(); if (!node.choices.length && node.next) play(i, node.next); else options(); };
        const step = () => {
          stage.textContent = '';
          let b = node.puzzle[k++]; while (b?.t === 'cube') b = node.puzzle[k++];
          if (!b) return leave();
          if (b.t === 'skip') { skip = true; return step(); }
          if (b.t === 'goto') return c.nodes[b.to] ? play(i, b.to) : step();
          if (b.t === 'say') { stage.append(mark(el('p', 'note', b.text || ''), b, 'text')); tbtn('next', step, 'choice', null, stage); return; }
          puzzle(stage, b, b.t === 'cube' ? step : () => { stage.textContent = ''; stage.append(mark(el('p', 'note', b.win || tx.win), b.win ? b : tx, 'win')); tbtn('next', step, 'choice', null, stage); }, object, btn, tx);
          const part = (e, name) => {
            if (!e) return;
            const tpl = `pz:${b.t}:${name}`;
            if (at?.solo) {
              const o = (b.layout ||= {})[name] ||= {};
              o.pos ||= {...(story.pos[tpl] || {x: 0, y: 0, s: 100})};
              place(e, tpl, o.pos); e.art = {id: tpl, obj: o};
            } else { place(e, tpl, b.layout?.[name]?.pos || story.pos[tpl]); e.art = {id: tpl}; }
          };
          part(stage.querySelector('.note'), 'note'); part(stage.querySelector('.code'), 'code');
          part(stage.querySelector('.pad, .board, .field, .row3'), 'board');
          stage.querySelectorAll('.key').forEach((e, k) => part(e, 'k' + k));
          const items = (b.list || []).filter(t => object(t.obj));
          const look = {style: 'shape', color: '#ffffff', a: 45, glow: 6, ...(b.slot || story.slot)};
          stage.querySelectorAll('.slot').forEach((s, k) => {
            const src = object(items[k].obj).src, sizer = el('img'), shape = el('span');
            sizer.src = src; sizer.alt = ''; shape.style.maskImage = shape.style.webkitMaskImage = `url("${src}")`;
            s.className = 'slot ' + look.style;
            for (const [n, v] of [['--sc', look.color], ['--sa', look.a / 100], ['--sg', look.glow + 'px']]) s.style.setProperty(n, v);
            s.append(sizer, shape);
          });
          stage.querySelectorAll('.piece').forEach((e, k) => { e.art = at?.solo ? {id: 'itempz' + k, obj: items[k]} : {id: `pz:${b.t}:p${k}`, fixed: true}; });
          if (skip) tbtn('skip', step, 'choice', null, stage);
        };
        step();
      };
      history.push({who: node.speaker, text: plain(node.text)});
      const chars = rich(node.text);
      if (node.anim === 'shake') { root.classList.remove('a-shake'); void root.offsetWidth; root.classList.add('a-shake'); } else root.classList.remove('a-shake');
      if (['black', 'white'].includes(node.anim)) root.append(el('div', 'veil ' + node.anim));
      if (['out', 'in'].includes(node.anim)) root.querySelector('.char')?.classList.add('a-' + node.anim); let n = 0, done = false;
      const diamond = () => {
        if (box.querySelector('.more')) return;
        const m = place(el('span', 'more', '◆'), 'more'), pic = img(story.ui.more);
        if (pic) { const i = el('img'); i.src = pic; i.alt = ''; m.textContent = ''; m.append(i); }
        if (story.moreColor) m.style.color = story.moreColor;
        box.append(m);
      };
      const finish = () => {
        if (at?.more) diamond();
        if (at?.log && !root.querySelector('.log')) showLog();
        done = true; clearInterval(timer); p.replaceChildren(...chars.map(glyph));
        if (node.puzzle?.length) { if (node.text && !jump) diamond(); else { jump = false; startPuzzle(); } return; }
        if (!node.choices.length && node.next) {
          if (items.some(t => !t.locked)) tbtn('next', () => play(i, node.next), 'choice go', null, box); else diamond();
          return;
        }
        options();
      };
      root.onclick = e => {
        if (e.target.closest('button, .light, .stage')) return;
        if (!done) finish(); else if (node.puzzle?.length) startPuzzle(); else if (!items.some(t => !t.locked) && !node.choices.length && node.next) play(i, node.next);
      };
      if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { instant = false; return finish(); }
      timer = setInterval(() => { if (chars[n]) p.append(glyph(chars[n], n)); n++; if (n >= chars.length) finish(); }, 1000 / set.speed);
    }
    if (!at) home(); else ({chapters, settings, help}[at.screen] || (() => play(at.chapter, at.node)))();
    return () => { clearInterval(timer); audio.pause(); };
  }
  return {start, boot, upgrade, plain, snapLayout, applyLayout};
})();
