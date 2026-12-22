import {
  LINKS,
  ABOUT_PARAGRAPHS,
  ABOUT_MARKDOWN,
  EXPERIENCE,
  EXPERIENCE_MARKDOWN,
  EDUCATION,
  PROJECTS,
  TECH_STACK,
  STACK_JSON,
} from './data.js';
import { ICONS } from './icons.js';
import { createFrostedFloraWallpaper } from './frostedFloraWallpaper.js';
import { renderStackIcon } from './stackIcons.js';

const APP_ICONS_BASE = '/public/assets/logos/apps';

const APP_LIST = [
  { id: 'projects', label: 'Projects', iconFile: `${APP_ICONS_BASE}/finder.svg` },
  { id: 'about', label: 'About Sandhya', iconFile: `${APP_ICONS_BASE}/about.svg` },
  { id: 'skills', label: 'Tech Stack', iconFile: `${APP_ICONS_BASE}/skills.svg` },
  { id: 'chrome', label: 'Chrome', iconFile: `${APP_ICONS_BASE}/chrome.svg` },
  { id: 'code', label: 'VS Code', iconFile: `${APP_ICONS_BASE}/vscode.svg` },
  { id: 'spotify', label: 'Spotify', iconFile: `${APP_ICONS_BASE}/spotify.svg` },
  { id: 'terminal', label: 'Terminal', iconFile: `${APP_ICONS_BASE}/terminal.svg` },
  { id: 'calculator', label: 'Calculator', iconFile: `${APP_ICONS_BASE}/calculator.svg` },
  { id: 'messages', label: 'Contact', iconFile: `${APP_ICONS_BASE}/messages.svg` },
  { id: 'settings', label: 'Settings', iconFile: `${APP_ICONS_BASE}/settings.svg` },
  { id: 'trash', label: 'Trash', iconFile: `${APP_ICONS_BASE}/trash.svg` },
];

const WIN_SPECS = {
  projects: { title: 'Projects — Finder', w: 940, h: 580, x: 76, y: 46 },
  about: { title: 'About Sandhya', w: 880, h: 560, x: 108, y: 56 },
  skills: { title: 'Tech Stack', w: 820, h: 530, x: 140, y: 66 },
  chrome: { title: 'Google Chrome', w: 900, h: 550, x: 96, y: 48 },
  code: { title: 'Visual Studio Code — Sandhya-RJ-Portfolio', w: 920, h: 560, x: 104, y: 52, dark: true },
  spotify: { title: 'Spotify', w: 430, h: 500, x: 380, y: 70, dark: true },
  terminal: { title: 'Terminal — zsh', w: 700, h: 430, x: 190, y: 90, dark: true },
  calculator: { title: 'Calculator', w: 280, h: 390, x: 480, y: 104, dark: true },
  messages: { title: 'Contact — Messages', w: 410, h: 500, x: 415, y: 66, dark: true },
  settings: { title: 'Settings', w: 690, h: 460, x: 195, y: 78 },
  trash: { title: 'Trash', w: 480, h: 320, x: 310, y: 120 },
};

const BLOCKED_FRAME_HOSTS = ['github.com', 'linkedin.com', 'www.linkedin.com', 'x.com', 'twitter.com'];

function isBlockedFrameUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return BLOCKED_FRAME_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderBanner(p, large = false) {
  const toneCls = p.bannerTone === 'dark' ? 'proj-banner--dark' : 'proj-banner--light';
  const sizeCls = large ? 'proj-banner--large' : '';
  return `
    <div class="proj-banner ${toneCls} ${sizeCls}">
      <img src="${p.banner}" alt="${escapeHtml(p.title)} project banner" loading="eager" decoding="async" />
    </div>
  `;
}

function renderProjectCard(p) {
  return `
    <article class="proj-card" data-proj-card="${p.id}">
      ${renderBanner(p, false)}
      <div class="proj-card__body">
        <div class="proj-card__head">
          <span class="proj-card__order">${p.order}.</span>
          <h3>${escapeHtml(p.title)}</h3>
        </div>
        <div class="proj-card__sub">${escapeHtml(p.subtitle)}</div>
        <p class="proj-card__preview">${escapeHtml(p.preview)}</p>
        <div class="proj-card__foot">
          <div class="proj-logos" aria-label="Core technologies">
            ${p.logos
              .map(
                (l) => `
                <span class="proj-logo" title="${escapeHtml(l.name)}" aria-label="${escapeHtml(l.name)}">
                  <img src="${l.file}" alt="${escapeHtml(l.name)}" width="22" height="22" />
                </span>
              `
              )
              .join('')}
          </div>
          <button type="button" class="os-btn os-btn--sm" data-proj-open="${p.id}">View details</button>
        </div>
      </div>
    </article>
  `;
}

function renderProjectDetail(p) {
  const symbols = p.stackSymbols || [];
  return `
    <div class="proj-detail">
      <button type="button" class="proj-back" data-proj-back>
        <span class="proj-back__ico">${ICONS.arrowLeft}</span>
        <span>All Projects</span>
      </button>
      ${renderBanner(p, true)}
      <div class="proj-detail__header">
        <span class="proj-card__order">${p.order}.</span>
        <h2>${escapeHtml(p.title)}</h2>
      </div>
      <div class="proj-detail__sub">${escapeHtml(p.subtitle)}</div>
      <div class="proj-detail__copy">
        ${p.detailParagraphs.map((para) => `<p>${escapeHtml(para)}</p>`).join('')}
      </div>
      <div class="proj-principle">${escapeHtml(p.principle)}</div>
      <div class="proj-stack-strip">
        <span class="proj-stack-strip__label">Main Stack</span>
        <div class="proj-stack-strip__icons" role="list" aria-label="Main stack technologies">
          ${symbols
            .map(
              (sym) => `
              <span class="proj-stack-badge" role="listitem" tabindex="0" data-label="${escapeHtml(sym.name)}" aria-label="${escapeHtml(sym.name)}">${renderStackIcon(sym.key)}</span>
            `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderAboutMeHtml() {
  return `
    <div class="about-pane about-pane--me">
      <div class="about-pane__head">
        <h2>About Me</h2>
        <span class="about-pane__file">about.md</span>
      </div>
      <div class="about-prose about-prose--plain">
        ${ABOUT_PARAGRAPHS.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>
    </div>
  `;
}

function renderExperienceHtml() {
  return `
    <div class="about-pane">
      <div class="about-pane__head">
        <h2>Experience</h2>
        <span class="about-pane__dates">${escapeHtml(EXPERIENCE.dates)}</span>
      </div>
      <div class="exp-role">${escapeHtml(EXPERIENCE.role)}</div>
      <div class="about-prose">
        ${EXPERIENCE.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>
    </div>
  `;
}

function renderEducationHtml() {
  return `
    <div class="about-pane">
      <div class="about-pane__head">
        <h2>Education</h2>
        <span class="about-pane__dates">${escapeHtml(EDUCATION.status)}</span>
      </div>
      <div class="edu-card">
        <h3>${escapeHtml(EDUCATION.degree)}</h3>
        <div class="edu-card__inst">${escapeHtml(EDUCATION.institution)}</div>
        <div class="edu-card__loc">${escapeHtml(EDUCATION.location)}</div>
        <p>${escapeHtml(EDUCATION.notes)}</p>
      </div>
    </div>
  `;
}

function renderTechStackHtml() {
  return `
    <div class="skills-pane">
      <div class="about-pane__head">
        <h2>Tech Stack</h2>
        <span class="about-pane__file">offline local badges</span>
      </div>
      <div class="skills-groups">
        ${TECH_STACK.map(
          (g) => `
          <section class="skills-group">
            <h3 class="skills-group__title">${escapeHtml(g.category)}</h3>
            <div class="skills-row">
              ${g.items
                .map(
                  (it) => `
                  <span class="skill-badge" style="--badge-color:${it.color};--badge-bg:${it.bg};">
                    <img src="${it.icon}" alt="" width="16" height="16" aria-hidden="true" />
                    <span>${escapeHtml(it.name)}</span>
                  </span>
                `
                )
                .join('')}
            </div>
          </section>
        `
        ).join('')}
      </div>
    </div>
  `;
}

function mountProjectsGallery(container) {
  let activeId = null;
  const render = () => {
    if (activeId) {
      const p = PROJECTS.find((x) => x.id === activeId);
      if (p) {
        container.innerHTML = renderProjectDetail(p);
        container.scrollTop = 0;
        container.querySelector('[data-proj-back]')?.addEventListener('click', () => {
          activeId = null;
          render();
        });
        return;
      }
    }
    container.innerHTML = `
      <div class="proj-grid-head">
        <h2>Projects</h2>
        <span class="proj-grid-count">4 flagship builds</span>
      </div>
      <div class="proj-grid">
        ${PROJECTS.map(renderProjectCard).join('')}
      </div>
    `;
    container.scrollTop = 0;
    container.querySelectorAll('[data-proj-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeId = btn.dataset.projOpen;
        render();
      });
    });
  };
  render();
}

function highlightCodeLine(rawLine, lang) {
  const escaped = escapeHtml(rawLine);
  if (lang === 'Markdown') {
    if (/^\s*#{1,6}\s/.test(rawLine)) return `<span class="vsc-tok-md-h">${escaped}</span>`;
    return escaped
      .replace(/(`[^`]+`)/g, '<span class="vsc-tok-str">$1</span>')
      .replace(/(\*\*[^*]+\*\*)/g, '<span class="vsc-tok-kw">$1</span>')
      .replace(/(\[[^\]]+\]\([^)]+\))/g, '<span class="vsc-tok-fn">$1</span>');
  }
  if (lang === 'HTML') {
    return escaped.replace(
      /(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?[a-zA-Z0-9-]+)|(\s[a-zA-Z-:]+)(=)(&quot;[^&]*&quot;|&#39;[^&]*&#39;)|(\/?&gt;)/g,
      (m, com, tag, attr, eq, val, close) => {
        if (com) return `<span class="vsc-tok-com">${com}</span>`;
        if (tag) return `<span class="vsc-tok-tag">${tag}</span>`;
        if (attr && eq && val) {
          return `<span class="vsc-tok-attr">${attr}</span>${eq}<span class="vsc-tok-str">${val}</span>`;
        }
        if (close) return `<span class="vsc-tok-punct">${close}</span>`;
        return m;
      }
    );
  }
  if (lang === 'CSS') {
    if (/^\s*\/\*/.test(rawLine) || /\*\/\s*$/.test(rawLine)) {
      return `<span class="vsc-tok-com">${escaped}</span>`;
    }
    return escaped.replace(
      /(\/\*.*?\*\/)|(&quot;[^&]*&quot;|&#39;[^&]*&#39;)|(#[0-9a-fA-F]{3,8}\b)|(--[a-zA-Z0-9-]+)|([a-z-]+(?=\s*:))|\b(\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|ms|s|deg|fr)?)\b/g,
      (m, com, str, hex, varName, prop, num) => {
        if (com) return `<span class="vsc-tok-com">${com}</span>`;
        if (str) return `<span class="vsc-tok-str">${str}</span>`;
        if (hex) return `<span class="vsc-tok-num">${hex}</span>`;
        if (varName) return `<span class="vsc-tok-attr">${varName}</span>`;
        if (prop) return `<span class="vsc-tok-prop">${prop}</span>`;
        if (num) return `<span class="vsc-tok-num">${num}</span>`;
        return m;
      }
    );
  }
  // JavaScript Dark+ tokenizer
  return escaped.replace(
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(&quot;(?:\\.|[^&]|&(?!quot;))*&quot;|&#39;(?:\\.|[^&#])*&#39;|`[^`]*`)|\b(import|export|from|default|const|let|var|function|return|if|else|for|while|switch|case|break|new|async|await|class|extends|true|false|null|undefined|try|catch|finally|throw|typeof|instanceof|of|in|void)\b|\b([a-zA-Z_$][a-zA-Z0-9_$]*)(?=\s*\()|\b(\d+(?:\.\d+)?)\b/g,
    (match, comment, str, kw, fn, num) => {
      if (comment) return `<span class="vsc-tok-com">${comment}</span>`;
      if (str) return `<span class="vsc-tok-str">${str}</span>`;
      if (kw) {
        if (/^(import|export|from|default|return|if|else|for|while|switch|case|break|async|await|try|catch|finally|throw)$/.test(kw)) {
          return `<span class="vsc-tok-ctrl">${kw}</span>`;
        }
        return `<span class="vsc-tok-kw">${kw}</span>`;
      }
      if (fn) return `<span class="vsc-tok-fn">${fn}</span>`;
      if (num) return `<span class="vsc-tok-num">${num}</span>`;
      return match;
    }
  );
}

function renderCodeLinesHtml(src, lang) {
  const lines = String(src).replace(/\r\n/g, '\n').split('\n');
  return lines
    .map(
      (line, idx) =>
        `<div class="vsc-line" data-line="${idx + 1}"><span class="vsc-ln" aria-hidden="true">${idx + 1}</span><span class="vsc-lc">${highlightCodeLine(line, lang) || ' '}</span></div>`
    )
    .join('');
}

function isolateInputEvents(el) {
  if (!el) return;
  ['pointerdown', 'mousedown', 'click', 'keydown', 'keyup', 'keypress'].forEach((evt) => {
    el.addEventListener(evt, (e) => {
      e.stopPropagation();
    });
  });
}

export function createBlueMacOS({ onSwitchToDesk, onScreenInteract } = {}) {
  const root = document.createElement('div');
  root.className = 'macos';
  root.dataset.wallpaper = '0';

  const desktopIcons = ['about', 'projects', 'trash', 'messages'];

  root.innerHTML = `
    <div class="macos__bar">
      <div class="macos__bar-left">
        <span class="macos__brand">${ICONS.apple}<span data-active-app>Finder</span></span>
        <button type="button" class="macos__bar-btn" data-open="projects">Projects</button>
        <button type="button" class="macos__bar-btn" data-open="about">About</button>
        <button type="button" class="macos__bar-btn" data-open="skills">Tech Stack</button>
        <button type="button" class="macos__bar-btn" data-open="terminal">Terminal</button>
        <button type="button" class="macos__bar-btn" data-open="messages">Contact</button>
      </div>
      <div class="macos__bar-right">
        <button type="button" class="macos__bar-btn" data-desk-return style="display:none;">Desk View</button>
        <span class="macos__bar-btn" aria-hidden="true">${ICONS.wifi}</span>
        <button type="button" class="macos__bar-btn" data-toggle-cc aria-label="Control Center">${ICONS.sliders}</button>
        <span data-macos-clock>13:50</span>
      </div>
    </div>

    <div class="macos__cc" data-cc aria-hidden="true">
      <div class="macos__cc-title">Quick Links</div>
      <a class="macos__cc-item" href="${LINKS.github}" target="_blank" rel="noopener noreferrer"><span>GitHub</span><span>github.com/sandhya-rj</span></a>
      <a class="macos__cc-item" href="${LINKS.linkedin}" target="_blank" rel="noopener noreferrer"><span>LinkedIn</span><span>in/sandhya-rj</span></a>
      <button type="button" class="macos__cc-item" data-cc-copy><span>Copy Email</span><span data-cc-copy-lbl>${LINKS.email}</span></button>
      <button type="button" class="macos__cc-item" data-wp-next><span>Wallpaper</span><span>Cycle</span></button>
    </div>

    <div class="macos__desktop-icons">
      ${desktopIcons
        .map((id) => {
          const app = APP_LIST.find((a) => a.id === id);
          const iconSrc = id === 'projects' ? `${APP_ICONS_BASE}/projects.svg` : app.iconFile;
          const shortLabel = id === 'messages' ? 'Contact' : app.label;
          return `
            <button type="button" class="macos__icon-btn" data-dbl-open="${id}">
              <span class="macos__icon-img"><img src="${iconSrc}" alt="" width="48" height="48" draggable="false" /></span>
              <span class="macos__icon-label">${shortLabel}</span>
            </button>
          `;
        })
        .join('')}
    </div>

    <div class="macos__windows" data-windows></div>

    <div class="macos__launchpad" data-launchpad>
      <div class="lp-grid">
        ${APP_LIST.map((app) => {
          const iconSrc = app.id === 'projects' ? `${APP_ICONS_BASE}/projects.svg` : app.iconFile;
          return `
            <button type="button" class="lp-item" data-lp-open="${app.id}">
              <span class="macos__icon-img macos__icon-img--lp"><img src="${iconSrc}" alt="" width="56" height="56" draggable="false" /></span>
              <span>${app.label}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="macos__ctx" data-ctx>
      <button type="button" data-ctx-act="projects">Open Projects</button>
      <button type="button" data-ctx-act="about">About Sandhya</button>
      <button type="button" data-ctx-act="terminal">Open Terminal</button>
      <button type="button" data-ctx-act="wallpaper">Change Wallpaper</button>
      <button type="button" data-ctx-act="reset">Reset Layout</button>
    </div>

    <div class="macos__dock">
      <button type="button" class="macos__dock-btn" data-toggle-lp title="Launchpad" aria-label="Launchpad">
        <img src="${APP_ICONS_BASE}/launchpad.svg" alt="" width="44" height="44" draggable="false" />
      </button>
      <span class="macos__dock-sep" aria-hidden="true"></span>
      ${APP_LIST.map((app) => {
        return `<button type="button" class="macos__dock-btn" data-dock="${app.id}" data-open="${app.id}" title="${app.label}" aria-label="${app.label}"><img src="${app.iconFile}" alt="" width="44" height="44" draggable="false" /></button>`;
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
  const floraWallpaper = createFrostedFloraWallpaper(root);
  root.prepend(floraWallpaper.element);
  const syncFloraActive = () => {
    floraWallpaper.setActive(root.dataset.wallpaper === '0');
  };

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

  function syncActiveApp() {
    let topWin = null;
    let topZ = -1;
    windows.forEach((w, id) => {
      if (w.classList.contains('is-minimized')) return;
      const z = parseInt(w.style.zIndex || '0', 10);
      if (z >= topZ) {
        topZ = z;
        topWin = id;
      }
    });
    if (!topWin) {
      activeAppLabel.textContent = 'Finder';
      return;
    }
    const app = APP_LIST.find((a) => a.id === topWin);
    activeAppLabel.textContent = app ? app.label : 'Finder';
  }

  function focusWin(id, win) {
    if (win.style.zIndex !== String(zTop)) {
      zTop++;
      win.style.zIndex = String(zTop);
    }
    const app = APP_LIST.find((a) => a.id === id);
    activeAppLabel.textContent = app ? app.label : 'Finder';
  }

  function cycleWallpaper() {
    wallpaperIdx = (wallpaperIdx + 1) % 4;
    root.dataset.wallpaper = String(wallpaperIdx);
    syncFloraActive();
  }

  /* ---------- Dedicated Projects Finder Window ---------- */
  function buildProjects(body) {
    body.innerHTML = `<div class="projects-wrap" data-projects-wrap></div>`;
    mountProjectsGallery(body.querySelector('[data-projects-wrap]'));
  }

  /* ---------- Dedicated About Sandhya Window (Tabbed Sidebar) ---------- */
  function buildAbout(body) {
    body.innerHTML = `
      <div class="finder">
        <aside class="finder__side">
          <div class="finder__side-label">Sandhya RJ</div>
          <button type="button" class="finder__nav-btn is-active" data-aview="about">
            <span class="finder__nav-ico">${ICONS.user}</span><span>About Me</span>
          </button>
          <button type="button" class="finder__nav-btn" data-aview="experience">
            <span class="finder__nav-ico">${ICONS.briefcase}</span><span>Experience</span>
          </button>
          <button type="button" class="finder__nav-btn" data-aview="projects">
            <span class="finder__nav-ico">${ICONS.folder}</span><span>Projects</span>
          </button>
          <button type="button" class="finder__nav-btn" data-aview="skills">
            <span class="finder__nav-ico">${ICONS.layers}</span><span>Tech Stack</span>
          </button>
          <button type="button" class="finder__nav-btn" data-aview="education">
            <span class="finder__nav-ico">${ICONS.cap}</span><span>Education</span>
          </button>
        </aside>
        <section class="finder__main" data-amain></section>
      </div>
    `;
    const main = body.querySelector('[data-amain]');
    const render = (view) => {
      body
        .querySelectorAll('[data-aview]')
        .forEach((b) => b.classList.toggle('is-active', b.dataset.aview === view));
      main.scrollTop = 0;
      if (view === 'about') main.innerHTML = renderAboutMeHtml();
      else if (view === 'experience') main.innerHTML = renderExperienceHtml();
      else if (view === 'projects') mountProjectsGallery(main);
      else if (view === 'skills') main.innerHTML = renderTechStackHtml();
      else if (view === 'education') main.innerHTML = renderEducationHtml();
    };
    body.querySelectorAll('[data-aview]').forEach((b) => {
      b.addEventListener('click', () => render(b.dataset.aview));
    });
    render('about');
  }

  /* ---------- Standalone Tech Stack Window ---------- */
  function buildSkills(body) {
    body.innerHTML = `<div class="skills-wrap">${renderTechStackHtml()}</div>`;
  }

  /* ---------- Authentic Google Chrome (No Bookmarks Bar + Real Typing + Live Search SERP) ---------- */
  function buildChrome(body) {
    const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${LINKS.email}`;
    const IMAGES_URL = 'https://www.google.com/imghp';

    const GOOGLE_WORDMARK_SVG = `<svg class="gntp__wordmark" viewBox="0 0 272 92" width="224" height="76" role="img" aria-label="Google">
      <path fill="#4285F4" d="M115.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18C71.25 34.32 81.24 25 93.5 25s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44S80.99 39.2 80.99 47.18c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z"/>
      <path fill="#EA4335" d="M163.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18c0-12.85 9.99-22.18 22.25-22.18s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44s-12.51 5.46-12.51 13.44c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z"/>
      <path fill="#FBBC05" d="M209.75 26.34v39.82c0 16.38-9.66 23.07-21.08 23.07-10.75 0-17.22-7.19-19.66-13.07l8.48-3.53c1.51 3.61 5.21 7.87 11.17 7.87 7.31 0 11.84-4.51 11.84-13v-3.19h-.34c-2.18 2.69-6.38 5.04-11.68 5.04-11.09 0-21.25-9.66-21.25-22.09 0-12.52 10.16-22.26 21.25-22.26 5.29 0 9.49 2.35 11.68 4.96h.34v-3.61h9.25zm-8.56 20.92c0-7.81-5.21-13.52-11.84-13.52-6.72 0-12.35 5.71-12.35 13.52 0 7.73 5.63 13.36 12.35 13.36 6.63 0 11.84-5.63 11.84-13.36z"/>
      <path fill="#4285F4" d="M225 3v65h-9.5V3h9.5z"/>
      <path fill="#34A853" d="M262.02 54.48l7.56 5.04c-2.44 3.61-8.32 9.83-18.48 9.83-12.6 0-22.01-9.74-22.01-22.18 0-13.19 9.49-22.18 20.92-22.18 11.51 0 17.14 9.16 18.98 14.11l1.01 2.52-29.65 12.28c2.27 4.45 5.8 6.72 10.75 6.72 4.96 0 8.4-2.44 10.92-6.14zm-23.27-7.98l19.82-8.23c-1.09-2.77-4.37-4.7-8.23-4.7-4.95 0-11.84 4.37-11.59 12.93z"/>
      <path fill="#EA4335" d="M35.29 41.41V32H67c.31 1.64.47 3.58.47 5.68 0 7.06-1.93 15.79-8.15 22.01-6.05 6.3-13.78 9.66-24.02 9.66C16.32 69.35.36 53.89.36 34.91.36 15.93 16.32.47 35.3.47c10.5 0 17.98 4.12 23.6 9.49l-6.64 6.64c-4.03-3.78-9.49-6.72-16.97-6.72-13.86 0-24.7 11.17-24.7 25.03 0 13.86 10.84 25.03 24.7 25.03 8.99 0 14.11-3.61 17.39-6.89 2.66-2.66 4.41-6.46 5.1-11.65l-22.49.01z"/>
    </svg>`;

    const GOOGLE_MINI_SVG = `<svg class="gserp__logo" viewBox="0 0 272 92" width="76" height="26" role="img" aria-label="Google">
      <path fill="#4285F4" d="M115.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18C71.25 34.32 81.24 25 93.5 25s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44S80.99 39.2 80.99 47.18c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z"/>
      <path fill="#EA4335" d="M163.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18c0-12.85 9.99-22.18 22.25-22.18s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44s-12.51 5.46-12.51 13.44c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z"/>
      <path fill="#FBBC05" d="M209.75 26.34v39.82c0 16.38-9.66 23.07-21.08 23.07-10.75 0-17.22-7.19-19.66-13.07l8.48-3.53c1.51 3.61 5.21 7.87 11.17 7.87 7.31 0 11.84-4.51 11.84-13v-3.19h-.34c-2.18 2.69-6.38 5.04-11.68 5.04-11.09 0-21.25-9.66-21.25-22.09 0-12.52 10.16-22.26 21.25-22.26 5.29 0 9.49 2.35 11.68 4.96h.34v-3.61h9.25zm-8.56 20.92c0-7.81-5.21-13.52-11.84-13.52-6.72 0-12.35 5.71-12.35 13.52 0 7.73 5.63 13.36 12.35 13.36 6.63 0 11.84-5.63 11.84-13.36z"/>
      <path fill="#4285F4" d="M225 3v65h-9.5V3h9.5z"/>
      <path fill="#34A853" d="M262.02 54.48l7.56 5.04c-2.44 3.61-8.32 9.83-18.48 9.83-12.6 0-22.01-9.74-22.01-22.18 0-13.19 9.49-22.18 20.92-22.18 11.51 0 17.14 9.16 18.98 14.11l1.01 2.52-29.65 12.28c2.27 4.45 5.8 6.72 10.75 6.72 4.96 0 8.4-2.44 10.92-6.14zm-23.27-7.98l19.82-8.23c-1.09-2.77-4.37-4.7-8.23-4.7-4.95 0-11.84 4.37-11.59 12.93z"/>
      <path fill="#EA4335" d="M35.29 41.41V32H67c.31 1.64.47 3.58.47 5.68 0 7.06-1.93 15.79-8.15 22.01-6.05 6.3-13.78 9.66-24.02 9.66C16.32 69.35.36 53.89.36 34.91.36 15.93 16.32.47 35.3.47c10.5 0 17.98 4.12 23.6 9.49l-6.64 6.64c-4.03-3.78-9.49-6.72-16.97-6.72-13.86 0-24.7 11.17-24.7 25.03 0 13.86 10.84 25.03 24.7 25.03 8.99 0 14.11-3.61 17.39-6.89 2.66-2.66 4.41-6.46 5.1-11.65l-22.49.01z"/>
    </svg>`;

    const APPS_GRID_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <circle cx="6" cy="6" r="1.8"/><circle cx="12" cy="6" r="1.8"/><circle cx="18" cy="6" r="1.8"/>
      <circle cx="6" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18" cy="12" r="1.8"/>
      <circle cx="6" cy="18" r="1.8"/><circle cx="12" cy="18" r="1.8"/><circle cx="18" cy="18" r="1.8"/>
    </svg>`;

    const SEARCH_ICO_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/>
    </svg>`;

    const LOCK_ICO_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>
    </svg>`;

    const MIC_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
      <path fill="#4285F4" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z"/>
      <path fill="#34A853" d="M11 19.93V22h2v-2.07a7.01 7.01 0 0 1-2 0z"/>
      <path fill="#FBBC05" d="M7.05 15.54A6.97 6.97 0 0 1 5 12h2a5 5 0 0 0 1.46 3.54l-1.41 1.41c0 .01 0 .01 0 0z"/>
      <path fill="#EA4335" d="M17 12c0 2.76-2.24 5-5 5-1.38 0-2.63-.56-3.54-1.46l-1.41 1.41A6.98 6.98 0 0 0 12 19a7 7 0 0 0 7-7h-2z"/>
    </svg>`;

    const LENS_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
      <path fill="#4285F4" d="M17 7h-2.1l-1.1-1.3a1 1 0 0 0-.77-.36h-2.06a1 1 0 0 0-.77.36L9.1 7H7a3 3 0 0 0-3 3v3h2v-3a1 1 0 0 1 1-1h2.57l1.13-1.34a.5.5 0 0 1 .38-.16h1.84a.5.5 0 0 1 .38.16L14.43 9H17a1 1 0 0 1 1 1v2h2v-2a3 3 0 0 0-3-3z"/>
      <path fill="#EA4335" d="M7 17h4v2H7a3 3 0 0 1-3-3v-3h2v3a1 1 0 0 0 1 1z"/>
      <path fill="#FBBC05" d="M12 10.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z"/>
      <circle cx="17.5" cy="17.5" r="2.2" fill="#34A853"/>
    </svg>`;

    const PENCIL_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
    </svg>`;

    const SHORTCUTS = [
      {
        label: 'GitHub',
        href: LINKS.github,
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="#24292F" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.7.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>`,
      },
      {
        label: 'LinkedIn',
        href: LINKS.linkedin,
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2"/><path d="M7.5 10.2v6.3M7.5 7.4v.1M11.2 16.5v-6.3m0 2.6c0-1.6 1.1-2.6 2.5-2.6 1.4 0 2.4 1 2.4 2.7v3.6" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>`,
      },
      {
        label: 'Portfolio',
        href: LINKS.portfolioRepo,
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2f78de" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
      },
      {
        label: 'Projects',
        internal: 'projects',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="#4285F4" aria-hidden="true"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H9l2 2h7.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11z"/></svg>`,
      },
      {
        label: 'Gmail',
        href: GMAIL_COMPOSE_URL,
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#4285F4" d="M3 7.5V17a2 2 0 0 0 2 2h2v-7.2L3 8.8z"/><path fill="#34A853" d="M21 7.5V17a2 2 0 0 1-2 2h-2v-7.2l4-3z"/><path fill="#FBBC05" d="M17 11.8l4-3V7a2 2 0 0 0-3.2-1.6L12 9.75l-5.8-4.35A2 2 0 0 0 3 7v1.8l4 3 5 3.75 5-3.75z"/><path fill="#EA4335" d="M12 13.75L7 10V19h10v-9l-5 3.75z" fill-opacity="0.12"/><path fill="#EA4335" d="M3 7a2 2 0 0 1 3.2-1.6L12 9.75l5.8-4.35A2 2 0 0 1 21 7v1.8l-9 6.75L3 8.8V7z"/></svg>`,
      },
    ];

    const searchCache = new Map();
    let searchReqSeq = 0;
    let tabCounter = 1;
    let frostTheme = false;
    let tabs = [
      {
        id: tabCounter++,
        title: 'New Tab',
        history: [{ type: 'newtab', url: 'about:newtab' }],
        histIdx: 0,
        serpFilter: 'all',
      },
    ];
    let activeTabId = tabs[0].id;

    body.innerHTML = `
      <div class="chrome" data-chrome-root>
        <div class="chrome__tabs" data-ctabs></div>
        <div class="chrome__toolbar">
          <div class="chrome__nav">
            <button type="button" class="chrome__icon-btn" data-cact="back" aria-label="Back">${ICONS.arrowLeft}</button>
            <button type="button" class="chrome__icon-btn" data-cact="fwd" aria-label="Forward">${ICONS.arrowRight}</button>
            <button type="button" class="chrome__icon-btn" data-cact="reload" aria-label="Reload">${ICONS.refresh}</button>
            <button type="button" class="chrome__icon-btn" data-cact="home" aria-label="Home">${ICONS.home}</button>
          </div>
          <div class="chrome__omnibox">
            <span class="chrome__omnibox-ico" data-comni-ico aria-hidden="true">${SEARCH_ICO_SVG}</span>
            <input type="text" class="chrome__url" data-curl spellcheck="false" autocomplete="off" placeholder="Search Google or type a URL" aria-label="Search Google or type a URL" />
          </div>
        </div>
        <div class="chrome__stage" data-cstage></div>
      </div>
    `;

    const tabsEl = body.querySelector('[data-ctabs]');
    const urlInput = body.querySelector('[data-curl]');
    const omniIco = body.querySelector('[data-comni-ico]');
    const stageEl = body.querySelector('[data-cstage]');
    const backBtn = body.querySelector('[data-cact="back"]');
    const fwdBtn = body.querySelector('[data-cact="fwd"]');

    isolateInputEvents(urlInput);

    const getActive = () => tabs.find((t) => t.id === activeTabId) || tabs[0];

    const stripHtml = (s) =>
      String(s || '')
        .replace(/<[^>]*>/g, '')
        .replace(/&quot;/g, '"')
        .replace(/&#039;|&apos;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .trim();

    const hostnameOf = (url) => {
      try {
        return new URL(url).hostname.replace(/^www\./, '');
      } catch {
        return 'web';
      }
    };

    const normalizeInput = (raw) => {
      const trimmed = String(raw || '').trim();
      if (!trimmed || trimmed === 'about:newtab') return { type: 'newtab', url: 'about:newtab' };
      if (/^https?:\/\/(?:www\.)?google\.com\/search\b/i.test(trimmed)) {
        try {
          const u = new URL(trimmed);
          const q = u.searchParams.get('q');
          if (q) return { type: 'search', query: q, url: `https://www.google.com/search?q=${encodeURIComponent(q)}` };
        } catch {}
      }
      if (/^https?:\/\//i.test(trimmed)) return { type: 'url', url: trimmed };
      if (trimmed.includes('.') && !trimmed.includes(' ') && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
        return { type: 'url', url: `https://${trimmed}` };
      }
      return {
        type: 'search',
        query: trimmed,
        url: `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`,
      };
    };

    const fetchWithTimeout = async (url, timeoutMs = 5500) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } finally {
        clearTimeout(timer);
      }
    };

    const fetchLiveSearchResults = async (query) => {
      const key = query.trim().toLowerCase();
      if (searchCache.has(key)) return searchCache.get(key);

      const enc = encodeURIComponent(query.trim());
      const [wikiRes, ddgRes, hnRes] = await Promise.allSettled([
        fetchWithTimeout(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${enc}&srlimit=6&utf8=&format=json&origin=*`),
        fetchWithTimeout(`https://api.duckduckgo.com/?q=${enc}&format=json&no_html=1&skip_disambig=1`),
        fetchWithTimeout(`https://hn.algolia.com/api/v1/search?query=${enc}&hitsPerPage=6`),
      ]);

      let knowledge = null;
      const results = [];

      if (ddgRes.status === 'fulfilled' && ddgRes.value) {
        const d = ddgRes.value;
        if (d.AbstractText) {
          knowledge = {
            title: d.Heading || query,
            text: d.AbstractText,
            source: d.AbstractSource || 'DuckDuckGo',
            url: d.AbstractURL || `https://duckduckgo.com/?q=${enc}`,
          };
        }
        if (Array.isArray(d.RelatedTopics)) {
          for (const topic of d.RelatedTopics.slice(0, 3)) {
            if (topic && topic.FirstURL && topic.Text) {
              results.push({
                kind: 'web',
                site: hostnameOf(topic.FirstURL),
                breadcrumb: topic.FirstURL,
                title: topic.Text.split(' - ')[0].slice(0, 72),
                snippet: topic.Text,
                url: topic.FirstURL,
                badge: 'D',
                badgeBg: '#de5833',
              });
            }
          }
        }
      }

      if (wikiRes.status === 'fulfilled' && wikiRes.value?.query?.search) {
        for (const item of wikiRes.value.query.search) {
          const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`;
          const snippet = stripHtml(item.snippet);
          results.push({
            kind: 'wiki',
            site: 'Wikipedia',
            breadcrumb: `en.wikipedia.org › wiki › ${item.title.replace(/ /g, '_')}`,
            title: `${item.title} — Wikipedia`,
            snippet: snippet ? `${snippet}...` : `Encyclopedia entry for ${item.title}.`,
            url,
            badge: 'W',
            badgeBg: '#1f2937',
          });
          if (!knowledge && item === wikiRes.value.query.search[0] && snippet) {
            knowledge = {
              title: item.title,
              text: `${snippet}...`,
              source: 'Wikipedia',
              url,
            };
          }
        }
      }

      if (hnRes.status === 'fulfilled' && Array.isArray(hnRes.value?.hits)) {
        for (const hit of hnRes.value.hits) {
          const targetUrl = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
          const title = hit.title || hit.story_title || '';
          if (!title) continue;
          const host = hostnameOf(targetUrl);
          results.push({
            kind: 'tech',
            site: host === 'news.ycombinator.com' ? 'Hacker News' : host,
            breadcrumb: targetUrl.length > 68 ? `${targetUrl.slice(0, 68)}…` : targetUrl,
            title,
            snippet: `${hit.points || 0} points · ${hit.num_comments || 0} comments · by ${hit.author || 'community'} on Hacker News discussion.`,
            url: targetUrl,
            badge: 'H',
            badgeBg: '#ff6600',
          });
        }
      }

      const payload = { knowledge, results, timestamp: Date.now() };
      if (results.length > 0 || knowledge) {
        searchCache.set(key, payload);
      }
      return payload;
    };

    const bindAutocomplete = (inputEl, formEl, acListEl) => {
      let acTimer = 0;
      let acItems = [];
      let acIdx = -1;
      let acSeq = 0;

      const closeAc = () => {
        acItems = [];
        acIdx = -1;
        acListEl.innerHTML = '';
        acListEl.hidden = true;
        formEl.classList.remove('has-ac');
      };

      const renderAc = () => {
        if (!acItems.length) {
          closeAc();
          return;
        }
        acListEl.innerHTML = acItems
          .map(
            (text, i) => `
            <button type="button" class="gntp__ac-item ${i === acIdx ? 'is-selected' : ''}" data-ac-idx="${i}">
              <span class="gntp__ac-ico" aria-hidden="true">${SEARCH_ICO_SVG}</span>
              <span class="gntp__ac-txt">${escapeHtml(text)}</span>
            </button>
          `
          )
          .join('');
        acListEl.hidden = false;
        formEl.classList.add('has-ac');
        acListEl.querySelectorAll('[data-ac-idx]').forEach((btn) => {
          btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const chosen = acItems[Number(btn.dataset.acIdx)];
            if (chosen) {
              inputEl.value = chosen;
              closeAc();
              handleSearchOrUrl(chosen);
            }
          });
        });
      };

      inputEl.addEventListener('input', () => {
        const q = inputEl.value.trim();
        clearTimeout(acTimer);
        if (q.length < 2) {
          closeAc();
          return;
        }
        const mySeq = ++acSeq;
        acTimer = setTimeout(async () => {
          try {
            const data = await fetchWithTimeout(
              `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=6&format=json&origin=*`,
              3500
            );
            if (mySeq !== acSeq) return;
            acItems = Array.isArray(data?.[1]) ? data[1] : [];
            acIdx = -1;
            renderAc();
          } catch {
            if (mySeq === acSeq) closeAc();
          }
        }, 180);
      });

      inputEl.addEventListener('keydown', (e) => {
        if (acListEl.hidden || !acItems.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          acIdx = (acIdx + 1) % acItems.length;
          inputEl.value = acItems[acIdx];
          renderAc();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          acIdx = (acIdx - 1 + acItems.length) % acItems.length;
          inputEl.value = acItems[acIdx];
          renderAc();
        } else if (e.key === 'Escape') {
          closeAc();
        }
      });

      inputEl.addEventListener('blur', () => {
        setTimeout(closeAc, 120);
      });
    };

    const syncNavButtons = (tab) => {
      if (backBtn) backBtn.disabled = tab.histIdx <= 0;
      if (fwdBtn) fwdBtn.disabled = tab.histIdx >= tab.history.length - 1;
    };

    const renderTabs = () => {
      tabsEl.innerHTML =
        tabs
          .map(
            (t) => `
            <div class="chrome__tab ${t.id === activeTabId ? 'is-active' : ''}" data-ctab="${t.id}" title="${escapeHtml(t.title)}">
              <span class="chrome__tab-title">${escapeHtml(t.title)}</span>
              ${tabs.length > 1 ? `<button type="button" class="chrome__tab-close" data-cclose="${t.id}" aria-label="Close tab">${ICONS.close}</button>` : ''}
            </div>
          `
          )
          .join('') + `<button type="button" class="chrome__newtab" data-cnew aria-label="New Tab">${ICONS.plus}</button>`;

      tabsEl.querySelectorAll('[data-ctab]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-cclose]')) return;
          activeTabId = Number(el.dataset.ctab);
          renderView();
        });
      });
      tabsEl.querySelectorAll('[data-cclose]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = Number(btn.dataset.cclose);
          tabs = tabs.filter((t) => t.id !== id);
          if (activeTabId === id) activeTabId = tabs[tabs.length - 1].id;
          renderView();
        });
      });
      tabsEl.querySelector('[data-cnew]')?.addEventListener('click', () => {
        const nt = {
          id: tabCounter++,
          title: 'New Tab',
          history: [{ type: 'newtab', url: 'about:newtab' }],
          histIdx: 0,
          serpFilter: 'all',
        };
        tabs.push(nt);
        activeTabId = nt.id;
        renderView();
      });
    };

    const renderSerpResults = (serpBodyEl, query, payload, filter) => {
      const enc = encodeURIComponent(query);
      const googleUrl = `https://www.google.com/search?q=${enc}`;
      const filtered = (payload.results || []).filter((r) => {
        if (filter === 'wiki') return r.kind === 'wiki';
        if (filter === 'tech') return r.kind === 'tech';
        return true;
      });

      const knowledgeHtml =
        filter === 'all' && payload.knowledge
          ? `
          <aside class="gserp__knowledge">
            <div class="gserp__k-head">
              <h3>${escapeHtml(payload.knowledge.title)}</h3>
              <span class="gserp__k-src">${escapeHtml(payload.knowledge.source)}</span>
            </div>
            <p>${escapeHtml(payload.knowledge.text)}</p>
            <a href="${escapeHtml(payload.knowledge.url)}" target="_blank" rel="noopener noreferrer">Read more on ${escapeHtml(payload.knowledge.source)} &#8599;</a>
          </aside>
        `
          : '';

      const itemsHtml = filtered.length
        ? filtered
            .map(
              (r) => `
              <article class="gserp__item">
                <div class="gserp__site">
                  <span class="gserp__fav" style="background:${r.badgeBg};">${escapeHtml(r.badge)}</span>
                  <div class="gserp__site-meta">
                    <span class="gserp__site-name">${escapeHtml(r.site)}</span>
                    <span class="gserp__site-url">${escapeHtml(r.breadcrumb)}</span>
                  </div>
                </div>
                <a class="gserp__title" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.title)}</a>
                <p class="gserp__snippet">${escapeHtml(r.snippet)}</p>
              </article>
            `
            )
            .join('')
        : `
          <div class="gserp__empty">
            <p>No live ${filter === 'all' ? '' : `${escapeHtml(filter)} `}results could be fetched for <strong>${escapeHtml(query)}</strong> right now.</p>
            <a class="gserp__google-link" href="${googleUrl}" target="_blank" rel="noopener noreferrer">Search "${escapeHtml(query)}" on Google.com &#8599;</a>
          </div>
        `;

      serpBodyEl.innerHTML = `
        <div class="gserp__stats">Showing live web results for <strong>${escapeHtml(query)}</strong> (${filtered.length} ${filtered.length === 1 ? 'result' : 'results'})</div>
        ${knowledgeHtml}
        <div class="gserp__list">${itemsHtml}</div>
        <div class="gserp__foot">
          <a class="gserp__google-link" href="${googleUrl}" target="_blank" rel="noopener noreferrer">View full results on Google.com &#8599;</a>
        </div>
      `;
    };

    const renderSerpView = (tab, entry) => {
      const query = entry.query || '';
      const enc = encodeURIComponent(query);
      const googleUrl = `https://www.google.com/search?q=${enc}`;
      const activeFilter = tab.serpFilter || 'all';

      stageEl.innerHTML = `
        <div class="gserp" data-gserp>
          <header class="gserp__header">
            <div class="gserp__top">
              <button type="button" class="gserp__logo-btn" data-gserp-home aria-label="Google Home">${GOOGLE_MINI_SVG}</button>
              <form class="gserp__form" data-gserp-form role="search">
                <input type="text" class="gserp__input" data-gserp-input value="${escapeHtml(query)}" autocomplete="off" spellcheck="false" aria-label="Search Google" />
                <button type="button" class="gserp__clear" data-gserp-clear aria-label="Clear search">&times;</button>
                <button type="submit" class="gserp__submit" aria-label="Search">${SEARCH_ICO_SVG}</button>
                <div class="gntp__ac" data-gserp-ac hidden></div>
              </form>
            </div>
            <nav class="gserp__tabs" aria-label="Search filters">
              <button type="button" class="gserp__tab ${activeFilter === 'all' ? 'is-active' : ''}" data-sfilter="all">All</button>
              <button type="button" class="gserp__tab ${activeFilter === 'tech' ? 'is-active' : ''}" data-sfilter="tech">Tech</button>
              <button type="button" class="gserp__tab ${activeFilter === 'wiki' ? 'is-active' : ''}" data-sfilter="wiki">Wiki</button>
              <a class="gserp__tab gserp__tab--ext" href="${googleUrl}" target="_blank" rel="noopener noreferrer">Open on Google &#8599;</a>
            </nav>
          </header>
          <main class="gserp__body" data-gserp-body>
            <div class="gserp__loading">Searching live web sources for <strong>${escapeHtml(query)}</strong>&hellip;</div>
          </main>
        </div>
      `;

      const form = stageEl.querySelector('[data-gserp-form]');
      const input = stageEl.querySelector('[data-gserp-input]');
      const clearBtn = stageEl.querySelector('[data-gserp-clear]');
      const acList = stageEl.querySelector('[data-gserp-ac]');
      const serpBody = stageEl.querySelector('[data-gserp-body]');

      isolateInputEvents(input);
      bindAutocomplete(input, form, acList);

      stageEl.querySelector('[data-gserp-home]').addEventListener('click', () => {
        navigate({ type: 'newtab', url: 'about:newtab' });
      });

      clearBtn.addEventListener('click', () => {
        input.value = '';
        input.focus();
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!input.value.trim()) return;
        handleSearchOrUrl(input.value);
      });

      let loadedPayload = null;
      stageEl.querySelectorAll('[data-sfilter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          tab.serpFilter = btn.dataset.sfilter;
          stageEl.querySelectorAll('[data-sfilter]').forEach((b) => b.classList.toggle('is-active', b.dataset.sfilter === tab.serpFilter));
          if (loadedPayload) renderSerpResults(serpBody, query, loadedPayload, tab.serpFilter);
        });
      });

      const reqId = ++searchReqSeq;
      fetchLiveSearchResults(query).then((payload) => {
        if (reqId !== searchReqSeq) return;
        loadedPayload = payload;
        renderSerpResults(serpBody, query, payload, tab.serpFilter || 'all');
      });
    };

    const renderView = () => {
      const tab = getActive();
      const entry = tab.history[tab.histIdx];
      syncNavButtons(tab);
      renderTabs();

      if (entry.type === 'newtab') {
        urlInput.value = '';
        omniIco.innerHTML = SEARCH_ICO_SVG;
        stageEl.innerHTML = `
          <div class="gntp ${frostTheme ? 'is-frost' : ''}" data-gntp>
            <header class="gntp__top">
              <a class="gntp__top-link" href="${GMAIL_COMPOSE_URL}" target="_blank" rel="noopener noreferrer">Gmail</a>
              <a class="gntp__top-link" href="${IMAGES_URL}" target="_blank" rel="noopener noreferrer">Images</a>
              <div class="gntp__apps-wrap">
                <button type="button" class="gntp__apps-btn" data-gntp-apps aria-label="Google apps" aria-expanded="false">${APPS_GRID_SVG}</button>
                <div class="gntp__apps-pop" data-gntp-pop hidden>
                  <a href="${LINKS.github}" target="_blank" rel="noopener noreferrer">GitHub</a>
                  <a href="${LINKS.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                  <button type="button" data-gntp-open="projects">Projects</button>
                  <button type="button" data-gntp-open="about">About</button>
                  <a href="${GMAIL_COMPOSE_URL}" target="_blank" rel="noopener noreferrer">Gmail</a>
                </div>
              </div>
              <span class="gntp__avatar" aria-label="Sandhya RJ">S</span>
            </header>

            <main class="gntp__center">
              ${GOOGLE_WORDMARK_SVG}
              <form class="gntp__search" data-gntp-form role="search">
                <span class="gntp__search-ico" aria-hidden="true">${SEARCH_ICO_SVG}</span>
                <input
                  type="text"
                  class="gntp__search-input"
                  data-gntp-input
                  placeholder="Search Google or type a URL"
                  autocomplete="off"
                  spellcheck="false"
                  aria-label="Search Google or type a URL"
                />
                <span class="gntp__search-tools" aria-hidden="true">
                  <span class="gntp__tool-ico">${MIC_SVG}</span>
                  <span class="gntp__tool-ico">${LENS_SVG}</span>
                </span>
                <div class="gntp__ac" data-gntp-ac hidden></div>
              </form>

              <nav class="gntp__shortcuts" aria-label="Shortcuts">
                ${SHORTCUTS.map((s) =>
                  s.internal
                    ? `<button type="button" class="gntp__shortcut" data-gntp-open="${s.internal}">
                        <span class="gntp__sc-badge">${s.icon}</span>
                        <span class="gntp__sc-label">${escapeHtml(s.label)}</span>
                      </button>`
                    : `<a class="gntp__shortcut" href="${s.href}" target="_blank" rel="noopener noreferrer">
                        <span class="gntp__sc-badge">${s.icon}</span>
                        <span class="gntp__sc-label">${escapeHtml(s.label)}</span>
                      </a>`
                ).join('')}
              </nav>
            </main>

            <button type="button" class="gntp__customize" data-gntp-customize>
              ${PENCIL_SVG}
              <span>Customize Chrome</span>
            </button>
          </div>
        `;

        const gntpEl = stageEl.querySelector('[data-gntp]');
        const form = stageEl.querySelector('[data-gntp-form]');
        const input = stageEl.querySelector('[data-gntp-input]');
        const acList = stageEl.querySelector('[data-gntp-ac]');
        const appsBtn = stageEl.querySelector('[data-gntp-apps]');
        const appsPop = stageEl.querySelector('[data-gntp-pop]');
        const customizeBtn = stageEl.querySelector('[data-gntp-customize]');

        isolateInputEvents(input);
        bindAutocomplete(input, form, acList);

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          if (!input.value.trim()) return;
          handleSearchOrUrl(input.value);
        });

        appsBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const willOpen = appsPop.hidden;
          appsPop.hidden = !willOpen;
          appsBtn.setAttribute('aria-expanded', String(willOpen));
        });

        gntpEl.addEventListener('click', (e) => {
          if (!e.target.closest('.gntp__apps-wrap')) {
            appsPop.hidden = true;
            appsBtn.setAttribute('aria-expanded', 'false');
          }
        });

        stageEl.querySelectorAll('[data-gntp-open]').forEach((btn) => {
          btn.addEventListener('click', () => {
            appsPop.hidden = true;
            appsBtn.setAttribute('aria-expanded', 'false');
            openApp(btn.dataset.gntpOpen);
          });
        });

        customizeBtn.addEventListener('click', () => {
          frostTheme = !frostTheme;
          gntpEl.classList.toggle('is-frost', frostTheme);
        });
        return;
      }

      if (entry.type === 'search') {
        urlInput.value = entry.url;
        omniIco.innerHTML = LOCK_ICO_SVG;
        renderSerpView(tab, entry);
        return;
      }

      urlInput.value = entry.url;
      omniIco.innerHTML = LOCK_ICO_SVG;
      if (isBlockedFrameUrl(entry.url)) {
        const label = entry.url.includes('linkedin.com')
          ? 'LinkedIn'
          : entry.url.includes('Sandhya-RJ-Portfolio')
          ? 'Sandhya-RJ-Portfolio'
          : hostnameOf(entry.url);
        stageEl.innerHTML = `
          <div class="chrome__fallback">
            <div class="chrome__fallback-card">
              <h3>${escapeHtml(label)}</h3>
              <p>This domain restricts embedded frames via browser security headers (X-Frame-Options). Open it directly in a new tab:</p>
              <div class="chrome__fallback-url">${escapeHtml(entry.url)}</div>
              <a class="os-btn" href="${escapeHtml(entry.url)}" target="_blank" rel="noopener noreferrer">
                <span>Open in New Tab &#8599;</span>
              </a>
            </div>
          </div>
        `;
        return;
      }

      stageEl.innerHTML = `
        <div class="chrome__frame-wrap">
          <div class="chrome__frame-bar">
            <span>Blocked by site security?</span>
            <a href="${escapeHtml(entry.url)}" target="_blank" rel="noopener noreferrer">Open in new tab &#8599;</a>
          </div>
          <iframe class="chrome__iframe" src="${escapeHtml(entry.url)}" title="Chrome Browser" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>
        </div>
      `;
    };

    const navigate = (entry) => {
      const next =
        typeof entry === 'string'
          ? normalizeInput(entry)
          : entry || { type: 'newtab', url: 'about:newtab' };
      const tab = getActive();
      tab.history = tab.history.slice(0, tab.histIdx + 1);
      tab.history.push(next);
      tab.histIdx = tab.history.length - 1;
      tab.serpFilter = 'all';
      if (next.type === 'newtab') tab.title = 'New Tab';
      else if (next.type === 'search') tab.title = `${next.query} - Google Search`;
      else tab.title = next.url.replace(/^https?:\/\//, '').slice(0, 28);
      renderView();
    };

    const handleSearchOrUrl = (raw) => {
      navigate(normalizeInput(raw));
    };

    urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSearchOrUrl(urlInput.value);
        urlInput.blur();
      }
    });

    body.querySelectorAll('[data-cact]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.cact;
        const tab = getActive();
        if (act === 'back' && tab.histIdx > 0) {
          tab.histIdx--;
          const entry = tab.history[tab.histIdx];
          tab.title =
            entry.type === 'newtab'
              ? 'New Tab'
              : entry.type === 'search'
              ? `${entry.query} - Google Search`
              : entry.url.replace(/^https?:\/\//, '').slice(0, 28);
          renderView();
        } else if (act === 'fwd' && tab.histIdx < tab.history.length - 1) {
          tab.histIdx++;
          const entry = tab.history[tab.histIdx];
          tab.title =
            entry.type === 'newtab'
              ? 'New Tab'
              : entry.type === 'search'
              ? `${entry.query} - Google Search`
              : entry.url.replace(/^https?:\/\//, '').slice(0, 28);
          renderView();
        } else if (act === 'reload') {
          renderView();
        } else if (act === 'home') {
          navigate({ type: 'newtab', url: 'about:newtab' });
        }
      });
    });

    renderView();
  }

  /* ---------- Authentic VS Code Dark Modern Workbench ---------- */
  function buildCode(body) {
    const TREE = [
      {
        type: 'dir',
        name: 'src',
        path: 'src',
        children: [
          {
            type: 'dir',
            name: 'core',
            path: 'src/core',
            children: [{ type: 'file', name: 'stageDirector.js', path: 'src/core/stageDirector.js', lang: 'JavaScript', ext: 'js' }],
          },
          {
            type: 'dir',
            name: 'sections',
            path: 'src/sections',
            children: [
              {
                type: 'dir',
                name: 'hero',
                path: 'src/sections/hero',
                children: [
                  { type: 'file', name: 'hero.js', path: 'src/sections/hero/hero.js', lang: 'JavaScript', ext: 'js' },
                  { type: 'file', name: 'flutedBg.js', path: 'src/sections/hero/flutedBg.js', lang: 'JavaScript', ext: 'js' },
                  { type: 'file', name: 'avatarHead.js', path: 'src/sections/hero/avatarHead.js', lang: 'JavaScript', ext: 'js' },
                  { type: 'file', name: 'hero.css', path: 'src/sections/hero/hero.css', lang: 'CSS', ext: 'css' },
                ],
              },
              {
                type: 'dir',
                name: 'workstation',
                path: 'src/sections/workstation',
                children: [
                  { type: 'file', name: 'workstation.js', path: 'src/sections/workstation/workstation.js', lang: 'JavaScript', ext: 'js' },
                  {
                    type: 'dir',
                    name: 'scene',
                    path: 'src/sections/workstation/scene',
                    children: [
                      { type: 'file', name: 'imacDesk.js', path: 'src/sections/workstation/scene/imacDesk.js', lang: 'JavaScript', ext: 'js' },
                      { type: 'file', name: 'satinDome.js', path: 'src/sections/workstation/scene/satinDome.js', lang: 'JavaScript', ext: 'js' },
                    ],
                  },
                  {
                    type: 'dir',
                    name: 'os',
                    path: 'src/sections/workstation/os',
                    children: [
                      { type: 'file', name: 'blueMacOS.js', path: 'src/sections/workstation/os/blueMacOS.js', lang: 'JavaScript', ext: 'js' },
                      { type: 'file', name: 'data.js', path: 'src/sections/workstation/os/data.js', lang: 'JavaScript', ext: 'js' },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { type: 'file', name: 'index.html', path: 'index.html', lang: 'HTML', ext: 'html' },
      { type: 'file', name: 'README.md', path: 'README.md', lang: 'Markdown', ext: 'md' },
    ];

    const ALL_FILES = [];
    const flattenTree = (nodes) => {
      for (const n of nodes) {
        if (n.type === 'file') ALL_FILES.push(n);
        else if (n.children) flattenTree(n.children);
      }
    };
    flattenTree(TREE);

    const RECENT_COMMITS = [
      { hash: 'b9e9033', msg: 'feat(workstation): add authentic Chrome homepage & SVG stack symbols', time: 'recent' },
      { hash: '0d5ec83', msg: 'style(hero): fluid widescreen clamp scaling & optical centering', time: '30m ago' },
      { hash: 'b915f20', msg: 'refactor(portfolio): streamline Hero-to-Workstation flow', time: '2h ago' },
      { hash: '4c010da', msg: 'feat(projects): rebuild 4-stage gravity-well funnel', time: '2h ago' },
    ];

    const EXTENSIONS = [
      { name: 'ESLint', pub: 'Microsoft', desc: 'Integrates ESLint JavaScript into VS Code.' },
      { name: 'Prettier', pub: 'Esben Petersen', desc: 'Code formatter using prettier.' },
      { name: 'GitLens', pub: 'GitKraken', desc: 'Supercharge Git within VS Code.' },
      { name: 'Three.js Snippets', pub: 'Community', desc: 'WebGL & Three.js code snippets.' },
    ];

    const fileBadge = (ext) => {
      const map = {
        js: { label: 'JS', cls: 'vsc-fbadge--js' },
        css: { label: 'CS', cls: 'vsc-fbadge--css' },
        html: { label: 'HT', cls: 'vsc-fbadge--html' },
        md: { label: 'MD', cls: 'vsc-fbadge--md' },
      };
      const meta = map[ext] || { label: 'TX', cls: 'vsc-fbadge--txt' };
      return `<span class="vsc-fbadge ${meta.cls}" aria-hidden="true">${meta.label}</span>`;
    };

    const VSC_ICONS = {
      files: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
      search: `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>`,
      git: `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8.5v7M18 8.5c0 4-3 5-6 5H8.5"/></svg>`,
      debug: `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
      ext: `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
      sidebar: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/></svg>`,
      panel: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="14" x2="21" y2="14"/></svg>`,
    };

    const fileCache = new Map();
    const expandedDirs = new Set(['root', 'src', 'src/core', 'src/sections', 'src/sections/hero', 'src/sections/workstation', 'src/sections/workstation/scene', 'src/sections/workstation/os']);
    let openTabs = ['src/core/stageDirector.js'];
    let activePath = 'src/core/stageDirector.js';
    let editorHistory = ['src/core/stageDirector.js'];
    let editorHistIdx = 0;
    let activeActivity = 'explorer';
    let sidebarOpen = true;
    let panelOpen = false;
    let searchQuery = '';
    let cursorLine = 1;
    let cursorCol = 1;
    let quickOpenVisible = false;

    const getFileMeta = (path) => ALL_FILES.find((f) => f.path === path) || ALL_FILES[0];

    body.innerHTML = `
      <div class="vsc-wb" data-vsc-wb>
        <div class="macos__win-titlebar vsc-titlebar">
          <div class="vsc-titlebar__left">
            <div class="macos__lights">
              <button type="button" class="macos__light macos__light--red" data-act="close" aria-label="Close"></button>
              <button type="button" class="macos__light macos__light--yellow" data-act="min" aria-label="Minimize"></button>
              <button type="button" class="macos__light macos__light--green" data-act="max" aria-label="Maximize"></button>
            </div>
            <div class="vsc-hist-nav">
              <button type="button" class="vsc-tb-btn" data-vhist="back" aria-label="Go Back">${ICONS.arrowLeft}</button>
              <button type="button" class="vsc-tb-btn" data-vhist="fwd" aria-label="Go Forward">${ICONS.arrowRight}</button>
            </div>
          </div>
          <button type="button" class="vsc-cmd-pill" data-vsc-quickopen-btn aria-label="Quick Open">
            <span class="vsc-cmd-pill__ico" aria-hidden="true">${VSC_ICONS.search}</span>
            <span>Sandhya-RJ-Portfolio</span>
          </button>
          <div class="vsc-titlebar__right">
            <button type="button" class="vsc-tb-btn is-active" data-vsc-toggle="side" title="Toggle Primary Side Bar" aria-label="Toggle Primary Side Bar">${VSC_ICONS.sidebar}</button>
            <button type="button" class="vsc-tb-btn" data-vsc-toggle="panel" title="Toggle Panel" aria-label="Toggle Panel">${VSC_ICONS.panel}</button>
          </div>
        </div>

        <div class="vsc-wb__main">
          <div class="vsc-wb__activity">
            <button type="button" class="vsc-wb__act is-active" data-vact="explorer" title="Explorer" aria-label="Explorer">${VSC_ICONS.files}</button>
            <button type="button" class="vsc-wb__act" data-vact="search" title="Search" aria-label="Search">${VSC_ICONS.search}</button>
            <button type="button" class="vsc-wb__act" data-vact="scm" title="Source Control" aria-label="Source Control">${VSC_ICONS.git}</button>
            <button type="button" class="vsc-wb__act" data-vact="debug" title="Run and Debug" aria-label="Run and Debug">${VSC_ICONS.debug}</button>
            <button type="button" class="vsc-wb__act" data-vact="ext" title="Extensions" aria-label="Extensions">${VSC_ICONS.ext}</button>
          </div>

          <aside class="vsc-wb__side" data-vside></aside>

          <div class="vsc-wb__right">
            <div class="vsc-wb__editor-wrap">
              <div class="vsc-wb__tabs" data-vtabs></div>
              <div class="vsc-wb__crumb" data-vcrumb></div>
              <div class="vsc-wb__code" data-vcode-wrap></div>
            </div>
            <div class="vsc-panel" data-vpanel hidden>
              <div class="vsc-panel__tabs">
                <span class="vsc-panel__tab is-active">TERMINAL</span>
                <span class="vsc-panel__tab">PROBLEMS <span class="vsc-panel__badge">0</span></span>
                <span class="vsc-panel__tab">OUTPUT</span>
              </div>
              <div class="vsc-panel__body">sandhya@ws01 Sandhya-RJ-Portfolio % git status -sb<br/><span class="vsc-tok-com">## main...origin/main</span></div>
            </div>
          </div>
        </div>

        <div class="vsc-wb__status">
          <span class="vsc-wb__st-left">
            <span class="vsc-st-item">&#x2387; main</span>
            <span class="vsc-st-item">&otimes; 0 &nbsp;&#9888; 0</span>
          </span>
          <span class="vsc-wb__st-right">
            <span class="vsc-st-item" data-vcursor>Ln 1, Col 1</span>
            <span class="vsc-st-item">Spaces: 2</span>
            <span class="vsc-st-item">UTF-8</span>
            <span class="vsc-st-item" data-vlang>JavaScript</span>
          </span>
        </div>

        <div class="vsc-qo" data-vqo hidden>
          <div class="vsc-qo__box">
            <input type="text" class="vsc-qo__input" data-vqo-input placeholder="Search files by name..." spellcheck="false" autocomplete="off" />
            <div class="vsc-qo__list" data-vqo-list></div>
          </div>
        </div>
      </div>
    `;

    const sideEl = body.querySelector('[data-vside]');
    const tabsEl = body.querySelector('[data-vtabs]');
    const crumbEl = body.querySelector('[data-vcrumb]');
    const codeWrap = body.querySelector('[data-vcode-wrap]');
    const langEl = body.querySelector('[data-vlang]');
    const cursorEl = body.querySelector('[data-vcursor]');
    const panelEl = body.querySelector('[data-vpanel]');
    const qoEl = body.querySelector('[data-vqo]');
    const qoInput = body.querySelector('[data-vqo-input]');
    const qoList = body.querySelector('[data-vqo-list]');
    const histBackBtn = body.querySelector('[data-vhist="back"]');
    const histFwdBtn = body.querySelector('[data-vhist="fwd"]');

    isolateInputEvents(qoInput);

    const fetchFile = async (path) => {
      if (fileCache.has(path)) return fileCache.get(path);
      const res = await fetch(`/${path}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      fileCache.set(path, text);
      return text;
    };

    const preloadAllForSearch = async () => {
      await Promise.allSettled(ALL_FILES.map((f) => fetchFile(f.path)));
    };

    const renderExplorerNodes = (nodes, depth = 1) =>
      nodes
        .map((node) => {
          const pad = 10 + depth * 12;
          if (node.type === 'dir') {
            const isOpen = expandedDirs.has(node.path);
            return `
              <button type="button" class="vsc-tree-dir" data-vdir="${escapeHtml(node.path)}" style="padding-left:${pad}px;">
                <span class="vsc-chev">${isOpen ? '▾' : '▸'}</span>
                <span class="vsc-dir-name">${escapeHtml(node.name)}</span>
              </button>
              ${isOpen ? renderExplorerNodes(node.children, depth + 1) : ''}
            `;
          }
          const isActive = activePath === node.path;
          return `
            <button type="button" class="vsc-tree-file ${isActive ? 'is-active' : ''}" data-vfile="${escapeHtml(node.path)}" style="padding-left:${pad + 12}px;" title="${escapeHtml(node.path)}">
              ${fileBadge(node.ext)}
              <span class="vsc-file-name">${escapeHtml(node.name)}</span>
            </button>
          `;
        })
        .join('');

    const renderSearchResults = (targetEl) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) {
        targetEl.innerHTML = `<div class="vsc-side-hint">Type to search across ${ALL_FILES.length} repository files.</div>`;
        return;
      }
      const matches = [];
      for (const f of ALL_FILES) {
        const text = fileCache.get(f.path);
        if (!text) continue;
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].toLowerCase().includes(q)) {
            matches.push({ file: f, lineNum: i + 1, preview: lines[i].trim().slice(0, 70) });
            if (matches.length >= 40) break;
          }
        }
        if (matches.length >= 40) break;
      }
      if (!matches.length) {
        targetEl.innerHTML = `<div class="vsc-side-hint">No results found for "${escapeHtml(searchQuery)}".</div>`;
        return;
      }
      targetEl.innerHTML = matches
        .map(
          (m) => `
          <button type="button" class="vsc-search-hit" data-vhit-path="${escapeHtml(m.file.path)}" data-vhit-line="${m.lineNum}">
            <span class="vsc-search-hit__top">${fileBadge(m.file.ext)} <strong>${escapeHtml(m.file.name)}</strong> <span class="vsc-search-hit__ln">:${m.lineNum}</span></span>
            <span class="vsc-search-hit__txt">${escapeHtml(m.preview)}</span>
          </button>
        `
        )
        .join('');
      targetEl.querySelectorAll('[data-vhit-path]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openFile(btn.dataset.vhitPath, Number(btn.dataset.vhitLine));
        });
      });
    };

    const renderSidebar = () => {
      sideEl.style.display = sidebarOpen ? 'flex' : 'none';
      body.querySelectorAll('[data-vact]').forEach((b) => {
        b.classList.toggle('is-active', sidebarOpen && b.dataset.vact === activeActivity);
      });
      body.querySelector('[data-vsc-toggle="side"]')?.classList.toggle('is-active', sidebarOpen);
      body.querySelector('[data-vsc-toggle="panel"]')?.classList.toggle('is-active', panelOpen);
      panelEl.hidden = !panelOpen;

      if (!sidebarOpen) return;

      if (activeActivity === 'explorer') {
        const rootOpen = expandedDirs.has('root');
        sideEl.innerHTML = `
          <div class="vsc-wb__side-title">EXPLORER</div>
          <button type="button" class="vsc-tree-root" data-vdir="root">
            <span class="vsc-chev">${rootOpen ? '▾' : '▸'}</span>
            <span>SANDHYA-RJ-PORTFOLIO</span>
          </button>
          <div class="vsc-tree-scroll">
            ${rootOpen ? renderExplorerNodes(TREE, 1) : ''}
          </div>
        `;
        sideEl.querySelectorAll('[data-vdir]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const key = btn.dataset.vdir;
            if (expandedDirs.has(key)) expandedDirs.delete(key);
            else expandedDirs.add(key);
            renderSidebar();
          });
        });
        sideEl.querySelectorAll('[data-vfile]').forEach((btn) => {
          btn.addEventListener('click', () => openFile(btn.dataset.vfile));
        });
        return;
      }

      if (activeActivity === 'search') {
        sideEl.innerHTML = `
          <div class="vsc-wb__side-title">SEARCH</div>
          <div class="vsc-search-box">
            <input type="text" class="vsc-search-input" data-vsearch-input value="${escapeHtml(searchQuery)}" placeholder="Search files..." spellcheck="false" autocomplete="off" />
          </div>
          <div class="vsc-tree-scroll" data-vsearch-res></div>
        `;
        const sInput = sideEl.querySelector('[data-vsearch-input]');
        const sRes = sideEl.querySelector('[data-vsearch-res]');
        isolateInputEvents(sInput);
        renderSearchResults(sRes);
        preloadAllForSearch().then(() => {
          if (activeActivity === 'search' && sideEl.contains(sRes)) {
            renderSearchResults(sRes);
          }
        });
        sInput.addEventListener('input', () => {
          searchQuery = sInput.value;
          renderSearchResults(sRes);
        });
        return;
      }

      if (activeActivity === 'scm') {
        sideEl.innerHTML = `
          <div class="vsc-wb__side-title">SOURCE CONTROL</div>
          <div class="vsc-scm-branch">&#x2387; main &middot; clean</div>
          <div class="vsc-side-sub">RECENT COMMITS</div>
          <div class="vsc-tree-scroll">
            ${RECENT_COMMITS.map(
              (c) => `
              <div class="vsc-commit">
                <div class="vsc-commit__msg">${escapeHtml(c.msg)}</div>
                <div class="vsc-commit__meta"><span>${escapeHtml(c.hash)}</span><span>${escapeHtml(c.time)}</span></div>
              </div>
            `
            ).join('')}
          </div>
        `;
        return;
      }

      if (activeActivity === 'debug') {
        sideEl.innerHTML = `
          <div class="vsc-wb__side-title">RUN AND DEBUG</div>
          <div class="vsc-side-hint">No active debug sessions.<br/>Serve statically on <code>localhost:4180</code> to preview the portfolio.</div>
        `;
        return;
      }

      if (activeActivity === 'ext') {
        sideEl.innerHTML = `
          <div class="vsc-wb__side-title">EXTENSIONS</div>
          <div class="vsc-tree-scroll">
            ${EXTENSIONS.map(
              (ex) => `
              <div class="vsc-ext-item">
                <div class="vsc-ext-item__name">${escapeHtml(ex.name)}</div>
                <div class="vsc-ext-item__desc">${escapeHtml(ex.desc)}</div>
                <div class="vsc-ext-item__pub">${escapeHtml(ex.pub)}</div>
              </div>
            `
            ).join('')}
          </div>
        `;
      }
    };

    const renderTabsAndBreadcrumb = () => {
      if (histBackBtn) histBackBtn.disabled = editorHistIdx <= 0;
      if (histFwdBtn) histFwdBtn.disabled = editorHistIdx >= editorHistory.length - 1;

      tabsEl.innerHTML = openTabs
        .map((path) => {
          const f = getFileMeta(path);
          return `
            <div class="vsc-wb__tab ${path === activePath ? 'is-active' : ''}" data-vtab="${escapeHtml(path)}" role="tab" aria-selected="${path === activePath}">
              ${fileBadge(f.ext)}
              <span class="vsc-tab-label">${escapeHtml(f.name)}</span>
              <button type="button" class="vsc-tab-close" data-vtab-close="${escapeHtml(path)}" aria-label="Close ${escapeHtml(f.name)}">&times;</button>
            </div>
          `;
        })
        .join('');

      tabsEl.querySelectorAll('[data-vtab]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (e.target.closest('[data-vtab-close]')) return;
          openFile(el.dataset.vtab);
        });
      });

      tabsEl.querySelectorAll('[data-vtab-close]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const target = btn.dataset.vtabClose;
          const idx = openTabs.indexOf(target);
          openTabs = openTabs.filter((p) => p !== target);
          if (activePath === target) {
            activePath = openTabs[Math.min(idx, openTabs.length - 1)] || null;
          }
          renderTabsAndBreadcrumb();
          renderSidebar();
          renderActiveCode();
        });
      });

      if (!activePath) {
        crumbEl.innerHTML = '';
        langEl.textContent = 'Plain Text';
        return;
      }
      const f = getFileMeta(activePath);
      langEl.textContent = f.lang;
      const parts = f.path.split('/');
      crumbEl.innerHTML = parts
        .map((seg, i) => `<span class="vsc-crumb-seg">${escapeHtml(seg)}</span>${i < parts.length - 1 ? '<span class="vsc-crumb-sep">›</span>' : ''}`)
        .join('');
    };

    const renderActiveCode = async (scrollToLine = null) => {
      if (!activePath) {
        codeWrap.innerHTML = `<div class="vsc-empty"><span>VS Code</span><p>Select a file from the Explorer or press Search to open code.</p></div>`;
        return;
      }
      const f = getFileMeta(activePath);
      const reqPath = f.path;
      const draw = (text) => {
        if (activePath !== reqPath) return;
        codeWrap.innerHTML = `<div class="vsc-lines">${renderCodeLinesHtml(text, f.lang)}</div>`;
        codeWrap.querySelectorAll('.vsc-line').forEach((lineEl) => {
          lineEl.addEventListener('click', () => {
            cursorLine = Number(lineEl.dataset.line) || 1;
            cursorCol = 1;
            cursorEl.textContent = `Ln ${cursorLine}, Col ${cursorCol}`;
            codeWrap.querySelectorAll('.vsc-line.is-current').forEach((x) => x.classList.remove('is-current'));
            lineEl.classList.add('is-current');
          });
        });
        if (scrollToLine) {
          const targetLine = codeWrap.querySelector(`[data-line="${scrollToLine}"]`);
          if (targetLine) {
            targetLine.classList.add('is-current');
            targetLine.scrollIntoView({ block: 'center' });
            cursorLine = scrollToLine;
            cursorEl.textContent = `Ln ${cursorLine}, Col 1`;
          }
        }
      };

      if (fileCache.has(reqPath)) {
        draw(fileCache.get(reqPath));
        return;
      }
      codeWrap.innerHTML = `<div class="vsc-loading">Loading ${escapeHtml(reqPath)}&hellip;</div>`;
      try {
        const text = await fetchFile(reqPath);
        draw(text);
      } catch (err) {
        if (activePath === reqPath) {
          codeWrap.innerHTML = `<div class="vsc-loading">Could not load /${escapeHtml(reqPath)} (${escapeHtml(err.message)}).</div>`;
        }
      }
    };

    const openFile = (path, scrollToLine = null, pushHist = true) => {
      if (!openTabs.includes(path)) openTabs.push(path);
      activePath = path;
      cursorLine = scrollToLine || 1;
      cursorCol = 1;
      cursorEl.textContent = `Ln ${cursorLine}, Col ${cursorCol}`;
      if (pushHist && editorHistory[editorHistIdx] !== path) {
        editorHistory = editorHistory.slice(0, editorHistIdx + 1);
        editorHistory.push(path);
        editorHistIdx = editorHistory.length - 1;
      }
      renderTabsAndBreadcrumb();
      renderSidebar();
      renderActiveCode(scrollToLine);
    };

    const renderQuickOpen = (filter = '') => {
      const q = filter.trim().toLowerCase();
      const items = ALL_FILES.filter((f) => !q || f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q));
      qoList.innerHTML = items
        .map(
          (f) => `
          <button type="button" class="vsc-qo__item" data-vqo-open="${escapeHtml(f.path)}">
            ${fileBadge(f.ext)}
            <span class="vsc-qo__name">${escapeHtml(f.name)}</span>
            <span class="vsc-qo__path">${escapeHtml(f.path)}</span>
          </button>
        `
        )
        .join('');
      qoList.querySelectorAll('[data-vqo-open]').forEach((btn) => {
        btn.addEventListener('click', () => {
          quickOpenVisible = false;
          qoEl.hidden = true;
          openFile(btn.dataset.vqoOpen);
        });
      });
    };

    body.querySelectorAll('[data-vact]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.vact;
        if (activeActivity === next && sidebarOpen) sidebarOpen = false;
        else {
          activeActivity = next;
          sidebarOpen = true;
        }
        renderSidebar();
      });
    });

    body.querySelector('[data-vsc-toggle="side"]').addEventListener('click', () => {
      sidebarOpen = !sidebarOpen;
      renderSidebar();
    });

    body.querySelector('[data-vsc-toggle="panel"]').addEventListener('click', () => {
      panelOpen = !panelOpen;
      renderSidebar();
    });

    body.querySelector('[data-vsc-quickopen-btn]').addEventListener('click', () => {
      quickOpenVisible = !quickOpenVisible;
      qoEl.hidden = !quickOpenVisible;
      if (quickOpenVisible) {
        qoInput.value = '';
        renderQuickOpen('');
        setTimeout(() => qoInput.focus(), 10);
      }
    });

    qoEl.addEventListener('click', (e) => {
      if (e.target === qoEl) {
        quickOpenVisible = false;
        qoEl.hidden = true;
      }
    });

    qoInput.addEventListener('input', () => renderQuickOpen(qoInput.value));
    qoInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        quickOpenVisible = false;
        qoEl.hidden = true;
      } else if (e.key === 'Enter') {
        const first = qoList.querySelector('[data-vqo-open]');
        if (first) first.click();
      }
    });

    histBackBtn.addEventListener('click', () => {
      if (editorHistIdx > 0) {
        editorHistIdx--;
        openFile(editorHistory[editorHistIdx], null, false);
      }
    });

    histFwdBtn.addEventListener('click', () => {
      if (editorHistIdx < editorHistory.length - 1) {
        editorHistIdx++;
        openFile(editorHistory[editorHistIdx], null, false);
      }
    });

    renderSidebar();
    renderTabsAndBreadcrumb();
    renderActiveCode();
  }

  /* ---------- Real Spotify (Official Embed + Graceful Offline Fallback) ---------- */
  function buildSpotify(body, win) {
    let mode = 'embed';
    let playing = false;
    let progress = 24;
    let timer = 0;
    let audioCtx = null;
    let osc = null;
    let gain = null;
    const tracks = [
      { title: 'Glacial Glass', artist: 'Workstation Focus', dur: 196, freq: 220 },
      { title: 'Late Tab Drift', artist: 'Deep Build Sessions', dur: 214, freq: 196 },
      { title: 'Arctic Morning', artist: 'Minimal Sine Series', dur: 172, freq: 246.94 },
    ];
    let idx = 0;

    const stopAudio = () => {
      try {
        osc?.stop();
      } catch {}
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

    body.innerHTML = `
      <div class="spotify-app">
        <div class="spotify-top">
          <span class="spotify-brand">${ICONS.spotify}<span>Spotify</span></span>
          <button type="button" class="spotify-toggle" data-sp-mode>Offline Player</button>
        </div>
        <div class="spotify-stage" data-sp-stage></div>
      </div>
    `;

    const modeBtn = body.querySelector('[data-sp-mode]');
    const stage = body.querySelector('[data-sp-stage]');

    const render = () => {
      if (mode === 'embed') {
        clearInterval(timer);
        stopAudio();
        playing = false;
        modeBtn.textContent = 'Offline Player';
        stage.innerHTML = `
          <iframe
            class="spotify-iframe"
            src="${LINKS.spotifyEmbed}"
            title="Spotify Focus Playlist"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy">
          </iframe>
          <div class="spotify-foot">
            <span>Muted until Play is pressed.</span>
            <a href="${LINKS.spotifyUrl}" target="_blank" rel="noopener noreferrer">Open in Spotify</a>
          </div>
        `;
      } else {
        modeBtn.textContent = 'Spotify Embed';
        const tr = tracks[idx];
        stage.innerHTML = `
          <div class="music-app">
            <div class="music-art"><span>${ICONS.spotify}</span></div>
            <div class="music-meta">
              <div class="music-title">${escapeHtml(tr.title)}</div>
              <div class="music-artist">${escapeHtml(tr.artist)}</div>
            </div>
            <div class="music-bar"><div class="music-bar__fill" style="width:${Math.min(100, (progress / tr.dur) * 100)}%"></div></div>
            <div class="music-ctrls">
              <button type="button" class="music-btn" data-mp="prev" aria-label="Previous">${ICONS.arrowLeft}</button>
              <button type="button" class="music-btn music-btn--main" data-mp="toggle" aria-label="Play or Pause">${playing ? ICONS.pause : ICONS.play}</button>
              <button type="button" class="music-btn" data-mp="next" aria-label="Next">${ICONS.arrowRight}</button>
            </div>
            <div class="music-note">Offline ambient fallback. Muted until Play is pressed.</div>
          </div>
        `;
        stage.querySelectorAll('[data-mp]').forEach((b) => {
          b.addEventListener('click', () => {
            const act = b.dataset.mp;
            if (act === 'toggle') {
              playing = !playing;
              if (playing) {
                startAudio();
                timer = setInterval(() => {
                  progress = (progress + 1) % tracks[idx].dur;
                  const fill = stage.querySelector('.music-bar__fill');
                  if (fill) fill.style.width = `${Math.min(100, (progress / tracks[idx].dur) * 100)}%`;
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
      }
    };

    modeBtn.addEventListener('click', () => {
      mode = mode === 'embed' ? 'offline' : 'embed';
      render();
    });

    win.__cleanup = () => {
      clearInterval(timer);
      stopAudio();
      try {
        audioCtx?.close();
      } catch {}
    };

    render();
  }

  /* ---------- Terminal (zsh) ---------- */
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
        println(
          'Commands: help, whoami, ls, projects, cat <litmus|tangled|dictlo|rover|about|experience>, experience, skills, about, contact, github, linkedin, email, neofetch, date, clear, open <app>'
        );
      } else if (lc === 'whoami') {
        println('sandhya-rj — Software Engineer Intern at SNS Square');
      } else if (lc === 'ls') {
        println('litmus.md  tangled.md  dictlo.md  rover.md  about.md  experience.md  stack.json');
      } else if (lc === 'projects') {
        PROJECTS.forEach((p) => println(`${p.order}. ${p.title} — ${p.subtitle}`));
      } else if (lc === 'experience') {
        println(`\n${EXPERIENCE.role} (${EXPERIENCE.dates})\n\n${EXPERIENCE.paragraphs.join('\n\n')}\n`);
      } else if (lc === 'skills') {
        println('');
        TECH_STACK.forEach((g) => {
          println(`${g.category}: ${g.items.map((i) => i.name).join(', ')}`);
        });
        println('');
      } else if (lc === 'about') {
        println(`\n${ABOUT_PARAGRAPHS.map((p) => p.replace(/\*\*/g, '')).join('\n\n')}\n`);
      } else if (lc.startsWith('cat ')) {
        const key = lc.slice(4).replace(/\.md$/, '').trim();
        const p = PROJECTS.find((x) => x.id === key);
        if (p) {
          println(
            `\n${p.order}. ${p.title}\n${p.subtitle}\n\n${p.detailParagraphs.join('\n\n')}\n\n${p.principle}\n\nMain Stack: ${p.stack}\n`
          );
        } else if (key === 'about') {
          println(`\n${ABOUT_PARAGRAPHS.map((x) => x.replace(/\*\*/g, '')).join('\n\n')}\n`);
        } else if (key === 'experience') {
          println(`\n${EXPERIENCE.role} (${EXPERIENCE.dates})\n\n${EXPERIENCE.paragraphs.join('\n\n')}\n`);
        } else if (key === 'stack' || key === 'stack.json') {
          println(STACK_JSON);
        } else {
          println(`cat: ${lc.slice(4)}: No such file`);
        }
      } else if (lc === 'contact') {
        println(`GitHub:   ${LINKS.github}\nLinkedIn: ${LINKS.linkedin}\nEmail:    ${LINKS.email}\nRoblox:   ${LINKS.roblox}`);
      } else if (lc === 'github') {
        println(LINKS.github);
      } else if (lc === 'linkedin') {
        println(LINKS.linkedin);
      } else if (lc === 'email') {
        println(LINKS.email);
      } else if (lc === 'date') {
        println(new Date().toString());
      } else if (lc === 'neofetch') {
        println(
          `sandhya@workstation-01\n----------------------\nOS: Ice-Blue macOS\nRole: ${EXPERIENCE.role}\nEducation: ${EDUCATION.status} ${EDUCATION.degree}\nProjects: 01. LITMUS  02. TANGLED  03. DICTLO  04. ROVER\nShell: zsh\nContact: ${LINKS.email}`
        );
      } else if (lc.startsWith('open ')) {
        const target = lc.slice(5).trim();
        if (WIN_SPECS[target]) {
          openApp(target);
          println(`Opening ${target}...`);
        } else {
          println(`open: unknown app '${target}'`);
        }
      } else if (WIN_SPECS[lc]) {
        openApp(lc);
        println(`Opening ${lc}...`);
      } else if (lc === 'clear') {
        out.textContent = '';
      } else {
        println(`zsh: command not found: ${cmd} (type 'help')`);
      }
    };

    println("Last login: today on ttys001 — type 'help', 'projects', or 'skills'.");
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      runCmd(input.value);
      input.value = '';
    });
    win.__runCmd = runCmd;
  }

  /* ---------- Calculator ---------- */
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
      else if (k === '±') expr = expr.startsWith('-') ? expr.slice(1) : expr === '0' ? '0' : `-${expr}`;
      else if (k === '%') expr = String(parseFloat(expr || '0') / 100);
      else if (k === '=') {
        try {
          const safe = expr.replace(/[^0-9+\-*/.()]/g, '');
          const res = Function(`"use strict";return (${safe || 0})`)();
          expr = Number.isFinite(res) ? String(Number(res.toFixed(6))) : 'Error';
        } catch {
          expr = 'Error';
        }
      } else {
        expr = expr === '0' || expr === 'Error' ? k : expr + k;
      }
      disp.textContent = expr;
    };
    body.querySelectorAll('[data-ck]').forEach((b) => b.addEventListener('click', () => press(b.dataset.ck)));
  }

  /* ---------- Messages (Connect) ---------- */
  function buildMessages(body) {
    body.innerHTML = `
      <div class="msg-app">
        <div class="msg-app__head">
          <div class="msg-app__mono">SR</div>
          <div class="msg-app__name">Sandhya RJ</div>
          <div class="msg-app__time">Today</div>
        </div>
        <div class="msg-app__body" data-mthread>
          <div class="msg-b msg-b--in">hey, i'm sandhya.</div>
          <div class="msg-b msg-b--in">Send a note below or reach out via GitHub, LinkedIn, or Mail. For Roblox, find me at ${LINKS.roblox}.</div>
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
      try {
        await navigator.clipboard.writeText(LINKS.email);
      } catch {}
      copyBtn.textContent = 'Copied';
      setTimeout(() => {
        copyBtn.textContent = LINKS.email;
      }, 1800);
    });

    form.addEventListener('click', (e) => {
      if (!e.target.closest('button')) input.focus();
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

      const status = document.createElement('div');
      status.className = 'msg-delivered';
      status.textContent = 'Delivered';
      thread.appendChild(status);

      const actions = document.createElement('div');
      actions.className = 'msg-out-actions';

      const mailLink = document.createElement('a');
      mailLink.className = 'msg-pill';
      mailLink.href = `mailto:${LINKS.email}?subject=${encodeURIComponent('Portfolio Message')}&body=${encodeURIComponent(text)}`;
      mailLink.textContent = 'Send via Mail';
      actions.appendChild(mailLink);

      const copyMsg = document.createElement('button');
      copyMsg.type = 'button';
      copyMsg.className = 'msg-pill';
      copyMsg.textContent = 'Copy Message';
      copyMsg.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {}
        copyMsg.textContent = 'Copied';
        setTimeout(() => {
          copyMsg.textContent = 'Copy Message';
        }, 1600);
      });
      actions.appendChild(copyMsg);

      thread.appendChild(actions);
      thread.scrollTop = thread.scrollHeight;
      input.focus();
    });
  }

  /* ---------- Settings ---------- */
  function buildSettings(body) {
    const walls = [
      { id: '0', name: 'Live Flora' },
      { id: '1', name: 'Arctic Mist' },
      { id: '2', name: 'Glacial Cobalt' },
      { id: '3', name: 'Midnight Satin' },
    ];
    body.innerHTML = `
      <div class="settings-app">
        <div class="settings-sec">
          <h3>Appearance &amp; Wallpaper</h3>
          <div class="settings-walls">
            ${walls
              .map(
                (w) =>
                  `<button type="button" class="wp-tile wp-tile--${w.id}" data-wp="${w.id}"><span>${w.name}</span></button>`
              )
              .join('')}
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
            <div><span>Owner</span><span>Sandhya RJ</span></div>
            <div><span>Role</span><span>${escapeHtml(EXPERIENCE.role)}</span></div>
            <div><span>Education</span><span>${escapeHtml(EDUCATION.institution)}</span></div>
            <div><span>Roblox</span><span>${LINKS.roblox}</span></div>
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
        wallpaperIdx = Number(btn.dataset.wp);
        syncFloraActive();
        syncWp();
      });
    });
    body.querySelector('[data-mag-toggle]').addEventListener('change', (e) => {
      root.classList.toggle('no-dock-mag', !e.target.checked);
    });
    syncWp();
  }

  /* ---------- Trash ---------- */
  function buildTrash(body) {
    body.innerHTML = `
      <div style="padding:20px;font-size:13px;color:#365073;display:grid;gap:10px;">
        <div class="trash-item"><strong>unused_boilerplates/</strong><p>Archived starter templates.</p></div>
        <div class="trash-item"><strong>abandoned_tabs.txt</strong><p>47 tabs that turned into shipped systems.</p></div>
      </div>
    `;
  }

  /* ---------- Window Manager ---------- */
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
    win.innerHTML =
      id === 'code'
        ? `<div class="macos__win-body macos__win-body--frameless" data-body></div>`
        : `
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
    if (id === 'projects') buildProjects(body);
    else if (id === 'about') buildAbout(body);
    else if (id === 'skills') buildSkills(body);
    else if (id === 'chrome') buildChrome(body);
    else if (id === 'code') buildCode(body);
    else if (id === 'spotify') buildSpotify(body, win);
    else if (id === 'terminal') buildTerminal(body, win);
    else if (id === 'calculator') buildCalculator(body);
    else if (id === 'messages') buildMessages(body);
    else if (id === 'settings') buildSettings(body);
    else if (id === 'trash') buildTrash(body);

    win.addEventListener('pointerdown', (e) => {
      focusWin(id, win);
      if (e.target.closest('input, textarea, select, [contenteditable]')) {
        e.stopPropagation();
      }
    });
    win.querySelector('[data-act="close"]').addEventListener('click', (e) => {
      e.stopPropagation();
      win.__cleanup?.();
      win.remove();
      windows.delete(id);
      syncDockDots();
      syncActiveApp();
    });
    win.querySelector('[data-act="min"]').addEventListener('click', (e) => {
      e.stopPropagation();
      win.classList.add('is-minimized');
      syncActiveApp();
    });
    win.querySelector('[data-act="max"]').addEventListener('click', (e) => {
      e.stopPropagation();
      win.classList.toggle('is-max');
    });

    const bar = win.querySelector('.macos__win-titlebar');
    bar.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a, input, textarea, select, [contenteditable]') || win.classList.contains('is-max')) return;
      focusWin(id, win);
      root.classList.add('is-dragging-win');
      const sx = e.clientX;
      const sy = e.clientY;
      const ol = parseFloat(win.style.left) || 0;
      const ot = parseFloat(win.style.top) || 0;
      const move = (ev) => {
        const maxL = Math.max(0, root.clientWidth - Math.min(spec.w, 260));
        const maxT = Math.max(30, root.clientHeight - 100);
        win.style.left = `${Math.max(0, Math.min(maxL, ol + (ev.clientX - sx)))}px`;
        win.style.top = `${Math.max(30, Math.min(maxT, ot + (ev.clientY - sy)))}px`;
      };
      const up = () => {
        root.classList.remove('is-dragging-win');
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });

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
    ccEl.classList.remove('is-open');
    ccEl.setAttribute('aria-hidden', 'true');
    ctxEl.classList.remove('is-open');
    lpEl.classList.remove('is-open');
    syncDockDots();
    syncActiveApp();
  }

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
    const open = ccEl.classList.toggle('is-open');
    ccEl.setAttribute('aria-hidden', String(!open));
  });

  root.querySelector('[data-cc-copy]').addEventListener('click', async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(LINKS.email);
    } catch {}
    const lbl = root.querySelector('[data-cc-copy-lbl]');
    lbl.textContent = 'Copied';
    setTimeout(() => {
      lbl.textContent = LINKS.email;
    }, 1600);
  });

  root.querySelector('[data-wp-next]').addEventListener('click', (e) => {
    e.stopPropagation();
    cycleWallpaper();
  });

  deskReturnBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onSwitchToDesk?.();
  });

  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.macos__win')) return;
    e.preventDefault();
    ctxEl.style.left = `${Math.min(root.clientWidth - 196, e.offsetX)}px`;
    ctxEl.style.top = `${Math.min(root.clientHeight - 160, e.offsetY)}px`;
    ctxEl.classList.add('is-open');
  });

  root.querySelectorAll('[data-ctx-act]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const act = btn.dataset.ctxAct;
      ctxEl.classList.remove('is-open');
      if (act === 'projects') openApp('projects');
      else if (act === 'about') openApp('about');
      else if (act === 'terminal') openApp('terminal');
      else if (act === 'wallpaper') cycleWallpaper();
      else if (act === 'reset') closeAll();
    });
  });

  root.addEventListener('click', (e) => {
    if (!e.target.closest('[data-ctx]')) ctxEl.classList.remove('is-open');
    if (!e.target.closest('[data-cc]') && !e.target.closest('[data-toggle-cc]')) ccEl.classList.remove('is-open');
  });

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
      requestAnimationFrame(() => floraWallpaper.resize());
    },
    pause() {
      floraWallpaper.pause();
    },
    resume() {
      floraWallpaper.resume();
    },
    getOpenApps: () => [...windows.keys()],
    dispose() {
      clearInterval(clockId);
      floraWallpaper.dispose();
    },
  };
}
