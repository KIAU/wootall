const Game = (() => {
  const set = {size: 18, speed: 30};
  const DEF = {
    box: {c1: '#ffffff', c2: '#e6e3f0', a: 90, angle: 180, r: 4, tc: '#333344', bottom: 14, width: 100},
    name: {c1: '#9e2f2f', c2: '#c4554a', a: 95, angle: 90, r: 2, tc: '#ffffff', x: 55},
    choice: {c1: '#1c2340', c2: '#3b4580', a: 88, angle: 90, r: 24, tc: '#ffffff', top: 30, width: 84},
    menu: {c1: '#2a335c', c2: '#4b568c', a: 90, angle: 135, r: 12, tc: '#ffffff', top: 20, width: 100},
    back: {c1: '#000000', c2: '#000000', a: 60, angle: 90, r: 8, tc: '#ffffff'},
    panel: {c1: '#1c2340', c2: '#1c2340', a: 90, angle: 180, r: 12, tc: '#ffffff'},
    slider: {track: '#8c93c4', thumb: '#ffc45c', h: 6, size: 24}
  };
  const audio = new Audio(), sound = {vol: 60, mute: false};
  let track = ''; audio.loop = true;
  const mark = (e, o, k) => { e.editRef = [o, k]; return e; };
  const TEXTS = {"start": "開始遊戲", "settings": "設定", "help": "玩法說明", "helpBody": "點「開始遊戲」選章節。\n閱讀時點畫面任一處繼續；文字還在跑時，點一下會全部顯示。\n出現選項時，點選項決定走向。\n左上角箭頭可回主畫面。遊戲不存檔。", "chapters": "選擇章節", "size": "文字大小", "speed": "顯示速度", "sample": "這是目前的文字大小。", "volume": "音樂音量", "mute": "靜音", "log": "回顧", "logTitle": "對話回顧", "next": "繼續", "replay": "重玩本章", "menu": "回章節選單", "skip": "跳過", "win": "通關！", "wrongCode": "密碼不對", "wrongOrder": "順序不對，重新開始", "unset": "這個玩法還沒設定完成。", "missing": "這個分支還沒寫好。"};
  function upgrade(s) {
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
        e.onpointerdown = ev => { ev.preventDefault(); from = [ev.clientX - e.offsetLeft, ev.clientY - e.offsetTop]; e.setPointerCapture(ev.pointerId); };
        e.onpointermove = ev => { if (from) { e.style.left = (ev.clientX - from[0]) / field.clientWidth * 100 + '%'; e.style.top = (ev.clientY - from[1]) / field.clientHeight * 100 + '%'; } };
        e.onpointercancel = () => from = null;
        e.onpointerup = () => {
          if (!from) return; from = null;
          if (Math.hypot(parseFloat(e.style.left) - t.tx, parseFloat(e.style.top) - t.ty) < 12) { at(e, t.tx, t.ty, t.w); e.disabled = true; if (!--left) done(); }
        };
      });
    } else if (b.t === 'cube') {
      if (!list.length) return bad();
      const view = el('div', 'view'), cube = el('div', 'cube'); view.append(cube); stage.append(view);
      for (let k = 0; k < 6; k++) { const f = el('div', 'face f' + k); face(f, b.list[k]?.obj); cube.append(f); }
      let m = new DOMMatrix().rotateAxisAngle(1, 0, 0, -18).rotateAxisAngle(0, 1, 0, 28), from = null;
      const paint = () => cube.style.transform = `translateZ(-90px) ${m}`;
      view.onpointerdown = e => { e.preventDefault(); from = [e.clientX, e.clientY]; view.setPointerCapture(e.pointerId); };
      view.onpointerup = view.onpointercancel = () => from = null;
      view.onpointermove = e => {
        if (!from) return;
        const dx = e.clientX - from[0], dy = e.clientY - from[1], d = Math.hypot(dx, dy); if (!d) return;
        from = [e.clientX, e.clientY];
        m = new DOMMatrix().rotateAxisAngle(-dy, dx, 0, d * 0.6).multiply(m); paint();
      };
      paint(); mark(btn(tx.next, done, 'choice', null, stage), tx, 'next');
    }
  }
  function start(root, story, at, urls = {}) {
    upgrade(story);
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
    const img = id => url(story.images[id]);
    function theme() {
      for (const [k, t] of Object.entries(story.theme)) for (const [p, v] of Object.entries(t)) root.style.setProperty(`--${k}-${p}`, ['r', 'h', 'size'].includes(p) ? v + 'px' : ['top', 'bottom', 'width', 'height', 'x'].includes(p) ? v + '%' : v);
      for (const k of ['box', 'name', 'choice', 'menu', 'back', 'panel']) { const t = story.theme[k]; root.style.setProperty(`--${k}-fill`, `linear-gradient(${t.angle}deg,${rgba(t.c1, t.a)},${rgba(t.c2, t.a)})`); }
    }
    const place = (e, key, p = story.pos[key]) => { if (key) e.art = {id: key}; if (p) { e.style.translate = `${p.x}cqw ${p.y}cqh`; e.style.scale = p.s / 100; } return e; };
    let instant = at?.instant, forced = at?.char, jump = at?.puzzle;
    const background = id => root.style.backgroundImage = img(id) ? `url("${img(id)}")` : 'none';
    function screen(heading, playing) {
      clearInterval(timer); root.onclick = null; root.textContent = ''; root.scrollTop = 0; root.style.display = 'none'; void root.offsetHeight; root.style.display = '';
      root.classList.toggle('playing', !!playing);
      theme(); root.style.fontFamily = {sans: '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', serif: '"Noto Serif TC","Songti TC",PMingLiU,serif', kai: '"Kaiti TC",BiauKai,DFKai-SB,serif'}[story.font]; root.style.setProperty('--fs', set.size + 'px');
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
      screen(tx.help); mark(root.firstChild, tx, 'help'); back(home);
      root.append(place(mark(el('p', 'panel', tx.helpBody), tx, 'helpBody'), 'helpPanel'));
    }
    function settings() {
      screen(tx.settings); mark(root.firstChild, tx, 'settings'); back(home);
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
      screen(tx.chapters); mark(root.firstChild, tx, 'chapters'); back(home);
      story.chapters.forEach((c, i) => {
        if (c.hidden) return;
        const b = mark(place(btn(c.title, () => play(i, c.start), 'btn', c.image), null, c.pos), c, 'title'); b.art = {id: 'ch' + i, obj: c};
        if (c.locked) {
          b.disabled = true;
          if (img(story.ui.lock)) { const l = el('img', 'lock'); l.src = img(story.ui.lock); l.alt = '未開放'; b.prepend(l); }
          else b.prepend('🔒 ');
        }
      });
    }
    function showLog() {
      const log = el('div', 'light log'), list = el('div');
      history.forEach(h => { if (h.who) list.append(el('strong', '', h.who)); list.append(el('p', '', h.text)); });
      log.append(mark(el('h2', '', tx.logTitle), tx, 'logTitle'), list);
      btn('✕', () => log.remove(), 'close', null, log).ariaLabel = '關閉';
      root.append(log); list.scrollTop = list.scrollHeight;
    }
    function play(i, id) {
      const c = story.chapters[i], node = c.nodes[id];
      screen('', true); back(home);
      if (!node) { root.append(mark(el('p', 'dialog', tx.missing), tx, 'missing')); return; }
      scene = node.scene || scene || c.scene;
      background(story.scenes[scene]?.img);
      music(node.music, node.restart);
      const items = (node.items || []).filter(t => img(story.objects[t.obj]?.img));
      const who = story.chars[forced || node.char]; forced = null;
      if (who && img(who.img)) { const e = el('img', 'char'); e.src = img(who.img); e.alt = who.name; Object.assign(e.style, {left: who.x + '%', bottom: who.y + '%', height: who.h + '%'}); e.art = {id: 'char', obj: who}; root.append(e); }
      const box = el('div', 'dialog'), p = mark(el('p'), node, 'text');
      if (node.speaker) box.append(mark(place(el('strong', 'speaker', node.speaker), 'name'), node, 'speaker'));
      box.append(p); root.append(place(box, 'dialog'));
      place(tbtn('log', showLog, 'history', story.ui.history, box), 'history');
      items.forEach(t => {
        const o = story.objects[t.obj], b = btn('', () => {
          const light = el('div', 'light'), pic = el('img'); pic.src = img(o.img); pic.alt = o.name;
          light.append(pic); btn('✕', () => light.remove(), 'close', null, light).ariaLabel = '關閉'; root.append(light);
        }, 'item');
        const pic = el('img'); pic.src = img(o.img); pic.alt = o.name; b.append(pic);
        Object.assign(b.style, {left: t.x + '%', top: t.y + '%', width: t.w + '%'}); b.art = {id: 'item' + node.items.indexOf(t), obj: t};
      });
      const options = () => {
        const list = place(el('div', 'choices'), 'choices'); root.append(list);
        node.choices.forEach(ch => mark(btn(ch.label, () => { history.push({text: '▶ ' + ch.label}); play(i, ch.to); }, 'choice', null, list), ch, 'label'));
        if (!node.choices.length) { tbtn('replay', () => { history = []; scene = null; play(i, c.start); }, 'choice', null, list); tbtn('menu', chapters, 'choice', null, list); }
      };
      const object = id => { const o = story.objects[id]; return o && img(o.img) ? {src: img(o.img), name: o.name} : null; };
      const startPuzzle = () => {
        root.onclick = null; box.remove(); root.querySelectorAll('.item').forEach(e => e.remove());
        const stage = el('div', 'stage'); root.append(stage);
        let k = 0, skip = false;
        const leave = () => { stage.remove(); if (!node.choices.length && node.next) play(i, node.next); else options(); };
        const step = () => {
          stage.textContent = '';
          const b = node.puzzle[k++];
          if (!b) return leave();
          if (b.t === 'skip') { skip = true; return step(); }
          if (b.t === 'goto') return c.nodes[b.to] ? play(i, b.to) : step();
          if (b.t === 'say') { stage.append(mark(el('p', 'note', b.text || ''), b, 'text')); tbtn('next', step, 'choice', null, stage); return; }
          puzzle(stage, b, b.t === 'cube' ? step : () => { stage.textContent = ''; stage.append(mark(el('p', 'note', b.win || tx.win), b.win ? b : tx, 'win')); tbtn('next', step, 'choice', null, stage); }, object, btn, tx);
          if (skip) tbtn('skip', step, 'choice', null, stage);
        };
        step();
      };
      history.push({who: node.speaker, text: node.text});
      const chars = Array.from(node.text); let n = 0, done = false;
      const finish = () => {
        done = true; clearInterval(timer); p.textContent = node.text;
        if (node.puzzle?.length) { if (node.text && !jump) box.append(el('span', 'more', '◆')); else { jump = false; startPuzzle(); } return; }
        if (!node.choices.length && node.next) {
          if (items.length) tbtn('next', () => play(i, node.next), 'choice go', null, box); else box.append(el('span', 'more', '◆'));
          return;
        }
        options();
      };
      root.onclick = e => {
        if (e.target.closest('button, .light, .stage')) return;
        if (!done) finish(); else if (node.puzzle?.length) startPuzzle(); else if (!items.length && !node.choices.length && node.next) play(i, node.next);
      };
      if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { instant = false; return finish(); }
      timer = setInterval(() => { p.textContent = chars.slice(0, ++n).join(''); if (n >= chars.length) finish(); }, 1000 / set.speed);
    }
    if (!at) home(); else ({chapters, settings, help}[at.screen] || (() => play(at.chapter, at.node)))();
    return () => { clearInterval(timer); audio.pause(); };
  }
  return {start, upgrade};
})();
