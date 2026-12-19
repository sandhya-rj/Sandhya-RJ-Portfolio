import { LINKS, BIO, PROJECTS, STACK_JSON } from './data.js';
import { ICONS } from './icons.js';

const APP_LIST = [
  { id: 'finder', label: 'Finder', icon: 'finder', style: 'accent' },
  { id: 'code', label: 'Code', icon: 'code', style: 'dark' },
  { id: 'terminal', label: 'Terminal', icon: 'terminal', style: 'dark' },
  { id: 'safari', label: 'Safari', icon: 'safari', style: 'light' },
  { id: 'calculator', label: 'Calculator', icon: 'calculator', style: 'light' },
  { id: 'music', label: 'Music', icon: 'music', style: 'dark' },
  { id: 'settings', label: 'Settings', icon: 'settings', style: 'light' },
  { id: 'notes', label: 'Notes', icon: 'notes', style: 'light' },
  { id: 'messages', label: 'Messages', icon: 'messages', style: 'dark' },
  { id: 'trash', label: 'Trash', icon: 'trash', style: 'light' },
];

const WIN_SPECS = {
  finder: { title: 'Finder — Projects', w: 860, h: 520, x: 96, y: 56 },
  code: { title: 'Code — Architecture Specs', w: 800, h: 490, x: 130, y: 74, dark: true },
  terminal: { title: 'Terminal — zsh', w: 660, h: 420, x: 190, y: 92, dark: true },
  safari: { title: 'Safari', w: 740, h: 470, x: 155, y: 68 },
  calculator: { title: 'Calculator', w: 280, h: 380, x: 460, y: 112, dark: true },
  music: { title: 'Music — Studio Ambient', w: 360, h: 420, x: 360, y: 98, dark: true },
  settings: { title: 'System Settings', w: 620, h: 430, x: 220, y: 84 },
  notes: { title: 'Notes — About.md', w: 640, h: 430, x: 210, y: 86 },
  messages: { title: 'Messages', w: 390, h: 490, x: 410, y: 68, dark: true },
  trash: { title: 'Trash', w: 460, h: 300, x: 320, y: 130 },
};

function renderProjectCard(p) {
  return `
    <article class="proj-card">
      <div class="proj-card__head">
        <h3>${p.title}</h3>
      </div>
      <div class="proj-card__sub">${p.subtitle}</div>
      <p>${p.description}</p>
      <div class="proj-tags">
        ${p.tags.map((t) => `<span class="proj-tag">${t}</span>`).join('')}
      </div>
    </article>
  `;
}

export function createBlueMacOS({ onSwitchToDesk, onScreenInteract } = {}) {
  const root = document.createElement('div');
  root.className = 'macos';
  root.dataset.wallpaper = '0';

  const desktopIcons = ['finder', 'code', 'terminal', 'music', 'notes', 'messages'];

  root.innerHTML = `
    <div class="macos__bar">
      <div class="macos__bar-left">
        <span class="macos__brand">${ICONS.apple}<span data-active-app>Finder</span></span>
        <button type="button" class="macos__bar-btn" data-open="finder">Projects</button>
        <button type="button" class="macos__bar-btn" data-open="terminal">Terminal</button>
        <button type="button" class="macos__bar-btn" data-open="messages">Connect</button>
      </div>
      <div class="macos__bar-right">
        <button type="button" class="macos__bar-btn" data-desk-return style="display:none;">Desk View</button>
        <span class="macos__bar-btn" aria-hidden="true">${ICONS.wifi}</span>
        <button type="button" class="macos__bar-btn" data-toggle-cc aria-label="Control Center">${ICONS.sliders}</button>
        <span data-macos-clock>13:50</span>
      </div>
    </div>

    <div class="macos__cc" data-cc>
      <div class="macos__cc-title">Quick Links</div>
      <a class="macos__cc-item" href="${LINKS.github}" target="_blank" rel="noopener noreferrer"><span>GitHub</span><span>github.com/sandhya-rj</span></a>
      <a class="macos__cc-item" href="${LINKS.linkedin}" target="_blank" rel="noopener noreferrer"><span>LinkedIn</span><span>in/sandhya-rj</span></a>
      <button type="button" class="macos__cc-item" data-cc-copy><span>Copy Email</span><span data-cc-copy-lbl>sandhyarj777@gmail.com</span></button>
      <button type="button" class="macos__cc-item" data-wp-next><span>Wallpaper</span><span>Cycle</span></button>
    </div>

    <div class="macos__desktop-icons">
      ${desktopIcons
        .map((id) => {
          const app = APP_LIST.find((a) => a.id === id);
          const cls = app.style === 'accent' ? 'macos__icon-glyph--accent' : app.style === 'dark' ? 'macos__icon-glyph--dark' : '';
          const label = id === 'finder' ? 'Projects' : id === 'notes' ? 'About.md' : id === 'messages' ? 'Connect' : app.label;
          return `
            <button type="button" class="macos__icon-btn" data-dbl-open="${id}">
              <span class="macos__icon-glyph ${cls}">${ICONS[app.icon]}</span>
              <span>${label}</span>
            </button>
          `;
        })
        .join('')}
    </div>

    <div class="macos__windows" data-windows></div>

    <div class="macos__launchpad" data-launchpad>
      <div class="lp-grid">
        ${APP_LIST.map((app) => {
          const cls = app.style === 'accent' ? 'macos__icon-glyph--accent' : app.style === 'dark' ? 'macos__icon-glyph--dark' : '';
          return `
            <button type="button" class="lp-item" data-lp-open="${app.id}">
              <span class="macos__icon-glyph ${cls}">${ICONS[app.icon]}</span>
              <span>${app.label}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="macos__ctx" data-ctx>
      <button type="button" data-ctx-act="note">New Note</button>
      <button type="button" data-ctx-act="terminal">Open Terminal</button>
      <button type="button" data-ctx-act="wallpaper">Change Wallpaper</button>
      <button type="button" data-ctx-act="reset">Reset Layout</button>
    </div>

    <div class="macos__dock">
      <button type="button" class="macos__dock-btn" data-toggle-lp title="Launchpad" aria-label="Launchpad">${ICONS.launchpad}</button>
      ${APP_LIST.map((app) => {
        const cls = app.style === 'accent' ? 'macos__dock-btn--accent' : app.style === 'dark' ? 'macos__dock-btn--dark' : '';
        return `<button type="button" class="macos__dock-btn ${cls}" data-dock="${app.id}" data-open="${app.id}" title="${app.label}" aria-label="${app.label}">${ICONS[app.icon]}</button>`;
      }).join('')}
    </div>

    <div class="macos__sheen"></div>
  `;

  const winLayer = root.querySelector('[data-windows]');
  const activeAppLabel = root.querySelector('[data-active-app]');
  const clockEl = root.querySelector('[data-macos-clock]');
  const ccEl = root.querySelector('[data-cc]');
  const ctxEl = root.querySelector('[data-ctx]');
  const lpEl = root.querySelector('[data-launchpad]');
  const deskReturnBtn = root.querySelector('[data-desk-return]');

  const windows = new Map();
  let zTop = 10;
  let wallpaperIdx = 0;

  const updateClock = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    clockEl.textContent = `${dateStr}  ${timeStr}`;
  };
  updateClock();
  const clockId = setInterval(updateClock, 15000);

  function syncDockDots() {
    root.querySelectorAll('[data-dock]').forEach((btn) => {
      btn.classList.toggle('is-open', windows.has(btn.dataset.dock));
    });
  }

  function focusWin(id, win) {
    zTop++;
    win.style.zIndex = String(zTop);
    const app = APP_LIST.find((a) => a.id === id);
    activeAppLabel.textContent = app ? app.label : 'Finder';
  }

  function cycleWallpaper() {
    wallpaperIdx = (wallpaperIdx + 1) % 3;
    root.dataset.wallpaper = String(wallpaperIdx);
  }

  function buildFinder(body) {
    body.innerHTML = `
      <div class="finder">
        <aside class="finder__side">
          <div class="finder__side-label">Favorites</div>
          <button type="button" class="finder__nav-btn is-active" data-fview="flagship">Flagship Systems</button>
          <button type="button" class="finder__nav-btn" data-fview="all">All Projects</button>
          <button type="button" class="finder__nav-btn" data-fview="about">About</button>
          <button type="button" class="finder__nav-btn" data-fview="links">Links</button>
        </aside>
        <section class="finder__main" data-fmain></section>
      </div>
    `;
    const main = body.querySelector('[data-fmain]');
    const render = (view) => {
      body.querySelectorAll('[data-fview]').forEach((b) => b.classList.toggle('is-active', b.dataset.fview === view));
      if (view === 'flagship' || view === 'all') {
        main.innerHTML = `<div class="proj-list">${PROJECTS.map(renderProjectCard).join('')}</div>`;
      } else if (view === 'about') {
        main.innerHTML = `
          <div class="proj-card">
            <h3>Sandhya RJ</h3>
            <div class="proj-card__sub">Workstation 01</div>
            <p>${BIO}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              <a class="os-btn" href="${LINKS.github}" target="_blank" rel="noopener noreferrer">GitHub</a>
              <a class="os-btn os-btn--ghost" href="${LINKS.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <a class="os-btn os-btn--ghost" href="mailto:${LINKS.email}">Mail</a>
            </div>
          </div>
        `;
      } else {
        main.innerHTML = `
          <div class="proj-list">
            <div class="proj-card"><h3>GitHub</h3><p><a href="${LINKS.github}" target="_blank" rel="noopener noreferrer" style="color:#164f9d;font-weight:600;">${LINKS.github}</a></p></div>
            <div class="proj-card"><h3>LinkedIn</h3><p><a href="${LINKS.linkedin}" target="_blank" rel="noopener noreferrer" style="color:#164f9d;font-weight:600;">${LINKS.linkedin}</a></p></div>
            <div class="proj-card"><h3>Email</h3><p><a href="mailto:${LINKS.email}" style="color:#164f9d;font-weight:600;">${LINKS.email}</a></p></div>
          </div>
        `;
      }
    };
    body.querySelectorAll('[data-fview]').forEach((b) => b.addEventListener('click', () => render(b.dataset.fview)));
    render('flagship');
  }

  function buildCode(body) {
    const files = [
      ...PROJECTS.map((p) => ({
        name: p.file,
        content: `# ${p.title}\n## ${p.subtitle}\n\n${p.description}\n\nStack:\n${p.tags.map((t) => `- ${t}`).join('\n')}\n`,
      })),
      { name: 'about.md', content: `# Sandhya RJ\n\n${BIO}\n` },
      { name: 'stack.json', content: STACK_JSON },
    ];
    body.innerHTML = `
      <div class="vscode">
        <div class="vscode__tree">
          ${files.map((f, i) => `<button type="button" class="vscode__file ${i === 0 ? 'is-active' : ''}" data-file="${i}">${f.name}</button>`).join('')}
        </div>
        <pre class="vscode__editor" data-editor></pre>
      </div>
    `;
    const ed = body.querySelector('[data-editor]');
    const show = (idx) => {
      body.querySelectorAll('[data-file]').forEach((b, i) => b.classList.toggle('is-active', i === idx));
      ed.textContent = files[idx].content;
    };
    body.querySelectorAll('[data-file]').forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.file))));
    show(0);
  }

  function buildTerminal(body, win) {
    body.innerHTML = `
      <div class="term">
        <div class="term__out" data-out></div>
        <form class="term__form" data-tform>
          <span class="term__prompt">sandhya@ws01 ~ %</span>
          <input class="term__input" type="text" autocomplete="off" spellcheck="false" data-tinput />
        </form>
      </div>
    `;
    const out = body.querySelector('[data-out]');
    const form = body.querySelector('[data-tform]');
    const input = body.querySelector('[data-tinput]');

    const println = (txt = '') => {
      out.textContent += `${txt}\n`;
      out.scrollTop = out.scrollHeight;
    };

    const runCmd = (raw) => {
      const cmd = raw.trim();
      println(`sandhya@ws01 ~ % ${cmd}`);
      const lc = cmd.toLowerCase();
      if (!lc) return;
      if (lc === 'help') {
        println('Commands: help, whoami, ls, projects, cat <tangled|dictlo|litmus|rover|bidbase>, contact, github, linkedin, email, clear, date, neofetch');
      } else if (lc === 'whoami') {
        println('sandhya-rj — Workstation 01');
      } else if (lc === 'ls') {
        println('tangled.md  dictlo.md  litmus.md  rover.md  bid-base.md  about.md  stack.json');
      } else if (lc === 'projects') {
        PROJECTS.forEach((p, i) => println(`0${i + 1}. ${p.title} — ${p.subtitle}`));
      } else if (lc.startsWith('cat ')) {
        const key = lc.slice(4).replace(/\.md$/, '').replace('-', '');
        const p = PROJECTS.find((x) => x.id === key);
        if (p) println(`\n${p.title}\n${p.subtitle}\n\n${p.description}\n`);
        else if (key === 'about') println(`\n${BIO}\n`);
        else println(`cat: ${lc.slice(4)}: No such file`);
      } else if (lc === 'contact') {
        println(`GitHub:   ${LINKS.github}\nLinkedIn: ${LINKS.linkedin}\nEmail:    ${LINKS.email}`);
      } else if (lc === 'github') {
        println(LINKS.github);
      } else if (lc === 'linkedin') {
        println(LINKS.linkedin);
      } else if (lc === 'email') {
        println(LINKS.email);
      } else if (lc === 'date') {
        println(new Date().toString());
      } else if (lc === 'neofetch') {
        println('sandhya@workstation-01\n----------------------\nOS: Ice-Blue macOS (WebGL + CSS3D)\nHost: 24-inch Ice-Blue iMac\nProjects: 5 Flagship Systems\nShell: zsh\nContact: sandhyarj777@gmail.com');
      } else if (lc === 'clear') {
        out.textContent = '';
      } else {
        println(`zsh: command not found: ${cmd} (type 'help')`);
      }
    };

    println("Last login: today on ttys001 — type 'help' or 'projects'.");
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      runCmd(input.value);
      input.value = '';
    });
    win.__runCmd = runCmd;
  }

  function buildSafari(body) {
    const tabs = [
      { id: 'gh', label: 'GitHub', url: LINKS.github, title: 'GitHub — sandhya-rj', text: 'Source repositories, local AI prototypes, WebGL experiments, and systems engineering builds.', href: LINKS.github },
      { id: 'li', label: 'LinkedIn', url: LINKS.linkedin, title: 'LinkedIn — Sandhya RJ', text: 'Professional profile, engineering background, and direct messaging.', href: LINKS.linkedin },
      { id: 'idx', label: 'Projects Index', url: 'https://sandhya.local/projects', title: 'Flagship Systems', text: PROJECTS.map((p) => `${p.title}: ${p.subtitle}`).join(' · '), href: null },
      { id: 'notes', label: 'Engineering Notes', url: 'https://sandhya.local/notes', title: 'Engineering Notes', text: BIO, href: null },
    ];
    body.innerHTML = `
      <div class="safari">
        <div class="safari__bar"><div class="safari__url" data-url></div></div>
        <div class="safari__tabs">
          ${tabs.map((t, i) => `<button type="button" class="safari__tab ${i === 0 ? 'is-active' : ''}" data-stab="${i}">${t.label}</button>`).join('')}
        </div>
        <div class="safari__view" data-sview></div>
      </div>
    `;
    const urlEl = body.querySelector('[data-url]');
    const viewEl = body.querySelector('[data-sview]');
    const show = (i) => {
      const t = tabs[i];
      body.querySelectorAll('[data-stab]').forEach((b, j) => b.classList.toggle('is-active', j === i));
      urlEl.textContent = t.url;
      viewEl.innerHTML = `
        <div class="proj-card">
          <h3>${t.title}</h3>
          <p>${t.text}</p>
          ${t.href ? `<a class="os-btn" href="${t.href}" target="_blank" rel="noopener noreferrer">Open External Profile</a>` : ''}
        </div>
      `;
    };
    body.querySelectorAll('[data-stab]').forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.stab))));
    show(0);
  }

  function buildCalculator(body) {
    body.innerHTML = `
      <div class="calc">
        <div class="calc__disp" data-cdisp>0</div>
        <div class="calc__grid">
          <button type="button" class="calc__btn calc__btn--fn" data-ck="C">C</button>
          <button type="button" class="calc__btn calc__btn--fn" data-ck="±">±</button>
          <button type="button" class="calc__btn calc__btn--fn" data-ck="%">%</button>
          <button type="button" class="calc__btn calc__btn--op" data-ck="/">÷</button>
          <button type="button" class="calc__btn" data-ck="7">7</button>
          <button type="button" class="calc__btn" data-ck="8">8</button>
          <button type="button" class="calc__btn" data-ck="9">9</button>
          <button type="button" class="calc__btn calc__btn--op" data-ck="*">×</button>
          <button type="button" class="calc__btn" data-ck="4">4</button>
          <button type="button" class="calc__btn" data-ck="5">5</button>
          <button type="button" class="calc__btn" data-ck="6">6</button>
          <button type="button" class="calc__btn calc__btn--op" data-ck="-">−</button>
          <button type="button" class="calc__btn" data-ck="1">1</button>
          <button type="button" class="calc__btn" data-ck="2">2</button>
          <button type="button" class="calc__btn" data-ck="3">3</button>
          <button type="button" class="calc__btn calc__btn--op" data-ck="+">+</button>
          <button type="button" class="calc__btn calc__btn--wide" data-ck="0">0</button>
          <button type="button" class="calc__btn" data-ck=".">.</button>
          <button type="button" class="calc__btn calc__btn--op" data-ck="=">=</button>
        </div>
      </div>
    `;
    const disp = body.querySelector('[data-cdisp]');
    let expr = '0';
    const press = (k) => {
      if (k === 'C') expr = '0';
      else if (k === '±') expr = expr.startsWith('-') ? expr.slice(1) : (expr === '0' ? '0' : `-${expr}`);
      else if (k === '%') expr = String(parseFloat(expr || '0') / 100);
      else if (k === '=') {
        try {
          const safe = expr.replace(/[^0-9+\-*/.()]/g, '');
          const res = Function(`"use strict";return (${safe || 0})`)();
          expr = Number.isFinite(res) ? String(Number(res.toFixed(6))) : 'Error';
        } catch { expr = 'Error'; }
      } else {
        expr = expr === '0' || expr === 'Error' ? k : expr + k;
      }
      disp.textContent = expr;
    };
    body.querySelectorAll('[data-ck]').forEach((b) => b.addEventListener('click', () => press(b.dataset.ck)));
  }

  function buildNotes(body) {
    const savedKey = 'ws01_scratchpad';
    body.innerHTML = `
      <div class="notes">
        <div class="notes__side">
          <button type="button" class="notes__item is-active" data-nt="about">About.md</button>
          <button type="button" class="notes__item" data-nt="pad">Scratchpad</button>
        </div>
        <div class="notes__editor" data-nedit></div>
      </div>
    `;
    const edit = body.querySelector('[data-nedit]');
    const show = (tab) => {
      body.querySelectorAll('[data-nt]').forEach((b) => b.classList.toggle('is-active', b.dataset.nt === tab));
      if (tab === 'about') {
        edit.innerHTML = `
          <h3 style="margin:0;color:#0b2447;">Sandhya RJ</h3>
          <p style="margin:0;font-size:13.5px;line-height:1.6;color:#2e486a;">${BIO}</p>
        `;
      } else {
        const val = (() => { try { return localStorage.getItem(savedKey) || ''; } catch { return ''; } })();
        edit.innerHTML = `<textarea class="notes__area" placeholder="Write a quick note (saved locally)..." data-pad></textarea>`;
        const ta = edit.querySelector('[data-pad]');
        ta.value = val;
        ta.addEventListener('input', () => { try { localStorage.setItem(savedKey, ta.value); } catch {} });
      }
    };
    body.querySelectorAll('[data-nt]').forEach((b) => b.addEventListener('click', () => show(b.dataset.nt)));
    show('about');
  }

  function buildMessages(body) {
    body.innerHTML = `
      <div class="msg-app">
        <div class="msg-app__head">
          <div class="msg-app__mono">SR</div>
          <div class="msg-app__name">Sandhya RJ</div>
          <div class="msg-app__time">Today</div>
        </div>
        <div class="msg-app__body" data-mthread>
          <div class="msg-b msg-b--in">Hello there.</div>
          <div class="msg-b msg-b--in">Send a note below along with your email, or reach out directly via GitHub, LinkedIn, or Mail.</div>
          <div class="msg-b msg-b--in">Direct links are pinned in the header and below.</div>
        </div>
        <div class="msg-app__links">
          <a class="msg-pill" href="${LINKS.github}" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a class="msg-pill" href="${LINKS.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <button type="button" class="msg-pill" data-mcopy>${LINKS.email}</button>
          <a class="msg-pill" href="mailto:${LINKS.email}">Open Mail</a>
        </div>
        <form class="msg-app__composer" data-mform>
          <input class="msg-app__input" type="text" placeholder="iMessage" autocomplete="off" data-minput />
          <button class="msg-app__send" type="submit" aria-label="Send">${ICONS.arrowUp}</button>
        </form>
      </div>
    `;
    const thread = body.querySelector('[data-mthread]');
    const form = body.querySelector('[data-mform]');
    const input = body.querySelector('[data-minput]');
    const copyBtn = body.querySelector('[data-mcopy]');

    copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(LINKS.email); } catch {}
      copyBtn.textContent = 'Copied';
      setTimeout(() => { copyBtn.textContent = LINKS.email; }, 1800);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      const out = document.createElement('div');
      out.className = 'msg-b msg-b--out';
      out.textContent = text;
      thread.appendChild(out);

      const mailLink = document.createElement('a');
      mailLink.className = 'msg-pill';
      mailLink.style.alignSelf = 'flex-start';
      mailLink.href = `mailto:${LINKS.email}?subject=${encodeURIComponent('Hello Sandhya')}&body=${encodeURIComponent(text)}`;
      mailLink.textContent = 'Send via Mail';
      thread.appendChild(mailLink);
      thread.scrollTop = thread.scrollHeight;
    });
  }

  function buildMusic(body, win) {
    const tracks = [
      { title: 'Glacial Glass', artist: 'Workstation Ambient', dur: 184, freq: 220 },
      { title: 'Late Tab Drift', artist: 'Local Focus Sessions', dur: 212, freq: 196 },
      { title: 'Arctic Morning', artist: 'Minimal Sine Series', dur: 168, freq: 246.94 },
    ];
    let idx = 0;
    let playing = false;
    let progress = 22;
    let timer = 0;
    let audioCtx = null;
    let osc = null;
    let gain = null;

    body.innerHTML = `
      <div class="music-app">
        <div class="music-art"><span>${ICONS.music}</span></div>
        <div class="music-meta">
          <div class="music-title" data-mt></div>
          <div class="music-artist" data-ma></div>
        </div>
        <div class="music-bar"><div class="music-bar__fill" data-mf></div></div>
        <div class="music-ctrls">
          <button type="button" class="music-btn" data-mp="prev" aria-label="Previous">${ICONS.prev}</button>
          <button type="button" class="music-btn music-btn--main" data-mp="toggle" aria-label="Play or Pause">${ICONS.play}</button>
          <button type="button" class="music-btn" data-mp="next" aria-label="Next">${ICONS.next}</button>
        </div>
        <div class="music-note">Audio muted until Play is pressed.</div>
      </div>
    `;

    const titleEl = body.querySelector('[data-mt]');
    const artistEl = body.querySelector('[data-ma]');
    const fillEl = body.querySelector('[data-mf]');
    const toggleBtn = body.querySelector('[data-mp="toggle"]');

    const stopAudio = () => {
      try { osc?.stop(); } catch {}
      osc = null;
      gain = null;
    };

    const startAudio = () => {
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        stopAudio();
        osc = audioCtx.createOscillator();
        gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = tracks[idx].freq;
        gain.gain.value = 0.015;
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
      } catch {}
    };

    const render = () => {
      const tr = tracks[idx];
      titleEl.textContent = tr.title;
      artistEl.textContent = tr.artist;
      fillEl.style.width = `${Math.min(100, (progress / tr.dur) * 100)}%`;
      toggleBtn.innerHTML = playing ? ICONS.pause : ICONS.play;
    };

    body.querySelectorAll('[data-mp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.mp;
        if (act === 'toggle') {
          playing = !playing;
          if (playing) {
            startAudio();
            timer = setInterval(() => {
              progress = (progress + 1) % tracks[idx].dur;
              render();
            }, 1000);
          } else {
            clearInterval(timer);
            stopAudio();
          }
        } else if (act === 'next') {
          idx = (idx + 1) % tracks.length;
          progress = 0;
          if (playing) startAudio();
        } else if (act === 'prev') {
          idx = (idx - 1 + tracks.length) % tracks.length;
          progress = 0;
          if (playing) startAudio();
        }
        render();
      });
    });

    win.__cleanup = () => {
      clearInterval(timer);
      stopAudio();
      try { audioCtx?.close(); } catch {}
    };
    render();
  }

  function buildSettings(body) {
    const walls = [
      { id: '0', name: 'Ice Studio' },
      { id: '1', name: 'Arctic Mist' },
      { id: '2', name: 'Glacial Cobalt' },
      { id: '3', name: 'Midnight Satin' },
    ];
    body.innerHTML = `
      <div class="settings-app">
        <div class="settings-sec">
          <h3>Appearance &amp; Wallpaper</h3>
          <div class="settings-walls">
            ${walls.map((w) => `<button type="button" class="wp-tile wp-tile--${w.id}" data-wp="${w.id}"><span>${w.name}</span></button>`).join('')}
          </div>
        </div>
        <div class="settings-sec">
          <h3>Dock</h3>
          <label class="settings-row">
            <span>Dock Magnification</span>
            <input type="checkbox" checked data-mag-toggle />
          </label>
        </div>
        <div class="settings-sec">
          <h3>About This Workstation</h3>
          <div class="settings-specs">
            <div><span>Model</span><span>Workstation 01 (24-inch Ice-Blue)</span></div>
            <div><span>Owner</span><span>Sandhya RJ</span></div>
            <div><span>Graphics</span><span>WebGL + CSS3D Hybrid</span></div>
            <div><span>Status</span><span>Local-First Portfolio OS</span></div>
          </div>
        </div>
      </div>
    `;
    const syncWp = () => {
      body.querySelectorAll('[data-wp]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.wp === root.dataset.wallpaper);
      });
    };
    body.querySelectorAll('[data-wp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        root.dataset.wallpaper = btn.dataset.wp;
        syncWp();
      });
    });
    body.querySelector('[data-mag-toggle]').addEventListener('change', (e) => {
      root.classList.toggle('no-dock-mag', !e.target.checked);
    });
    syncWp();
  }

  function buildTrash(body) {
    body.innerHTML = `
      <div style="padding:20px;font-size:13px;color:#365073;">
        <div class="proj-card"><h3>unused_boilerplates/</h3><p>Archived starter templates.</p></div>
        <div class="proj-card" style="margin-top:10px;"><h3>abandoned_tabs.txt</h3><p>47 tabs that turned into shipped prototypes.</p></div>
      </div>
    `;
  }

  function openApp(id) {
    const spec = WIN_SPECS[id];
    if (!spec) return null;
    lpEl.classList.remove('is-open');
    ctxEl.classList.remove('is-open');
    ccEl.classList.remove('is-open');

    if (windows.has(id)) {
      const existing = windows.get(id);
      existing.classList.remove('is-minimized');
      focusWin(id, existing);
      return existing;
    }

    const win = document.createElement('div');
    win.className = `macos__win ${spec.dark ? 'is-dark' : ''}`;
    win.dataset.app = id;
    win.style.width = `${spec.w}px`;
    win.style.height = `${spec.h}px`;
    win.style.left = `${spec.x}px`;
    win.style.top = `${spec.y}px`;
    win.innerHTML = `
      <div class="macos__win-titlebar">
        <div class="macos__lights">
          <button type="button" class="macos__light macos__light--red" data-act="close" aria-label="Close"></button>
          <button type="button" class="macos__light macos__light--yellow" data-act="min" aria-label="Minimize"></button>
          <button type="button" class="macos__light macos__light--green" data-act="max" aria-label="Maximize"></button>
        </div>
        <span>${spec.title}</span>
      </div>
      <div class="macos__win-body" data-body></div>
    `;

    const body = win.querySelector('[data-body]');
    if (id === 'finder') buildFinder(body);
    else if (id === 'code') buildCode(body);
    else if (id === 'terminal') buildTerminal(body, win);
    else if (id === 'safari') buildSafari(body);
    else if (id === 'calculator') buildCalculator(body);
    else if (id === 'music') buildMusic(body, win);
    else if (id === 'settings') buildSettings(body);
    else if (id === 'notes') buildNotes(body);
    else if (id === 'messages') buildMessages(body);
    else if (id === 'trash') buildTrash(body);

    win.addEventListener('pointerdown', () => focusWin(id, win));
    win.querySelector('[data-act="close"]').addEventListener('click', (e) => {
      e.stopPropagation();
      win.__cleanup?.();
      win.remove();
      windows.delete(id);
      syncDockDots();
    });
    win.querySelector('[data-act="min"]').addEventListener('click', (e) => {
      e.stopPropagation();
      win.classList.add('is-minimized');
    });
    win.querySelector('[data-act="max"]').addEventListener('click', (e) => {
      e.stopPropagation();
      win.classList.toggle('is-max');
    });

    const bar = win.querySelector('.macos__win-titlebar');
    bar.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || win.classList.contains('is-max')) return;
      focusWin(id, win);
      const sx = e.clientX, sy = e.clientY;
      const ol = parseFloat(win.style.left) || 0;
      const ot = parseFloat(win.style.top) || 0;
      const move = (ev) => {
        const maxL = Math.max(0, root.clientWidth - Math.min(spec.w, 260));
        const maxT = Math.max(30, root.clientHeight - 100);
        win.style.left = `${Math.max(0, Math.min(maxL, ol + (ev.clientX - sx)))}px`;
        win.style.top = `${Math.max(30, Math.min(maxT, ot + (ev.clientY - sy)))}px`;
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });

    // Crisp macOS spring scale-in on launch
    win.classList.add('is-opening');
    winLayer.appendChild(win);
    windows.set(id, win);
    requestAnimationFrame(() => win.classList.remove('is-opening'));
    focusWin(id, win);
    syncDockDots();
    return win;
  }

  function closeAll() {
    windows.forEach((w) => {
      w.__cleanup?.();
      w.remove();
    });
    windows.clear();
    syncDockDots();
  }

  // Event bindings: single-click Dock/Launchpad/Menu, double-click Desktop icons
  root.addEventListener('pointerdown', () => onScreenInteract?.());

  root.querySelectorAll('[data-open]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onScreenInteract?.();
      openApp(el.dataset.open);
    });
  });

  root.querySelectorAll('[data-dbl-open]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onScreenInteract?.();
      if (root.classList.contains('is-mobile')) openApp(el.dataset.dblOpen);
    });
    el.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      onScreenInteract?.();
      openApp(el.dataset.dblOpen);
    });
  });

  root.querySelectorAll('[data-lp-open]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      openApp(el.dataset.lpOpen);
    });
  });

  root.querySelector('[data-toggle-lp]').addEventListener('click', (e) => {
    e.stopPropagation();
    lpEl.classList.toggle('is-open');
  });

  lpEl.addEventListener('click', (e) => {
    if (e.target === lpEl) lpEl.classList.remove('is-open');
  });

  root.querySelector('[data-toggle-cc]').addEventListener('click', (e) => {
    e.stopPropagation();
    ccEl.classList.toggle('is-open');
  });

  root.querySelector('[data-cc-copy]').addEventListener('click', async (e) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(LINKS.email); } catch {}
    const lbl = root.querySelector('[data-cc-copy-lbl]');
    lbl.textContent = 'Copied';
    setTimeout(() => { lbl.textContent = LINKS.email; }, 1600);
  });

  root.querySelector('[data-wp-next]').addEventListener('click', (e) => {
    e.stopPropagation();
    cycleWallpaper();
  });

  deskReturnBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onSwitchToDesk?.();
  });

  // Right-click desktop context menu
  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.macos__win')) return;
    e.preventDefault();
    ctxEl.style.left = `${Math.min(root.clientWidth - 196, e.offsetX)}px`;
    ctxEl.style.top = `${Math.min(root.clientHeight - 140, e.offsetY)}px`;
    ctxEl.classList.add('is-open');
  });

  root.querySelectorAll('[data-ctx-act]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const act = btn.dataset.ctxAct;
      ctxEl.classList.remove('is-open');
      if (act === 'note') openApp('notes');
      else if (act === 'terminal') openApp('terminal');
      else if (act === 'wallpaper') cycleWallpaper();
      else if (act === 'reset') closeAll();
    });
  });

  root.addEventListener('click', (e) => {
    if (!e.target.closest('[data-ctx]')) ctxEl.classList.remove('is-open');
    if (!e.target.closest('[data-cc]') && !e.target.closest('[data-toggle-cc]')) ccEl.classList.remove('is-open');
  });

  // Clean desktop on boot: ZERO windows open by default!
  return {
    element: root,
    openApp,
    closeAll,
    runTerminal(cmd) {
      const win = openApp('terminal');
      win?.__runCmd?.(cmd);
    },
    setMobileMode(mobile) {
      root.classList.toggle('is-mobile', Boolean(mobile));
      deskReturnBtn.style.display = mobile ? 'inline-flex' : 'none';
    },
    getOpenApps: () => [...windows.keys()],
    dispose() { clearInterval(clockId); },
  };
}
