import {
  VSCODE_GITHUB_REPO,
  SPOTIFY_EMBED_URL,
  RESUME_PDF_URL,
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
  { id: 'resume', label: 'Resume', iconFile: `${APP_ICONS_BASE}/resume.svg` },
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

const VSCODE_REPO_NAME = VSCODE_GITHUB_REPO.split('/').pop() || VSCODE_GITHUB_REPO;

const WIN_SPECS = {
  projects: { title: 'Projects — Finder', w: 940, h: 580, x: 76, y: 46 },
  about: { title: 'About Sandhya', w: 880, h: 560, x: 108, y: 56 },
  resume: { title: 'Preview — Sandhya RJ CV.pdf', w: 860, h: 560, x: 120, y: 48 },
  skills: { title: 'Tech Stack', w: 820, h: 530, x: 140, y: 66 },
  chrome: { title: 'Google Chrome', w: 900, h: 550, x: 96, y: 48 },
  code: { title: `Visual Studio Code — ${VSCODE_REPO_NAME}`, w: 920, h: 560, x: 104, y: 52, dark: true },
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
        <span>Back to Projects</span>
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
      <blockquote class="proj-principle"><strong>The core principle:</strong> ${escapeHtml(p.principle)}</blockquote>
      <div class="proj-stack-strip">
        <span class="proj-stack-strip__label">Main Stack</span>
        <div class="proj-stack-strip__chips" role="list" aria-label="Main stack technologies">
          ${symbols
            .map(
              (sym) => `
              <span class="proj-stack-chip" role="listitem">
                <span class="proj-stack-chip__ico" aria-hidden="true">${renderStackIcon(sym.key)}</span>
                <span>${escapeHtml(sym.name)}</span>
              </span>
            `
            )
            .join('')}
        </div>
      </div>
      ${
        p.githubUrl
          ? `
        <div class="proj-detail__links">
          <a
            class="os-btn os-btn--sm proj-github-link"
            href="${escapeHtml(p.githubUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>${escapeHtml(p.githubLabel || p.githubUrl)}</span>
            <span class="proj-github-link__ico" aria-hidden="true">${ICONS.external}</span>
          </a>
        </div>
      `
          : ''
      }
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
      <div class="exp-company">${escapeHtml(EXPERIENCE.company)}</div>
      <div class="exp-role">${escapeHtml(EXPERIENCE.title)}</div>
      <ul class="exp-list">
        ${EXPERIENCE.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>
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
        <span class="about-pane__file">stack.json</span>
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
                  <span class="skill-badge" style="--badge-color:${it.color};--badge-bg:${it.bg};"${it.title ? ` title="${escapeHtml(it.title)}"` : ''}>
                    <span class="skill-badge__icon" aria-hidden="true">${renderStackIcon(it.iconKey)}</span>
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
        <span class="proj-grid-count">${PROJECTS.length} flagship builds</span>
      </div>
      <div class="proj-grid">
        ${PROJECTS.map(renderProjectCard).join('')}
      </div>
    `;
    container.scrollTop = 0;
    container.querySelectorAll('[data-proj-card]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        activeId = card.dataset.projCard;
        render();
      });
    });
    container.querySelectorAll('[data-proj-open]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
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
  // Layout zoom (not a transform), so text is rasterized natively at the display's real size
  let displayScale = 1;
  root.dataset.wallpaper = '0';

  const desktopIcons = ['about', 'projects', 'resume', 'trash', 'messages'];

  root.innerHTML = `
    <div class="macos__bar">
      <div class="macos__bar-left">
        <span class="macos__brand">${ICONS.apple}<span data-active-app>Finder</span></span>
        <button type="button" class="macos__bar-btn" data-open="projects">Projects</button>
        <button type="button" class="macos__bar-btn" data-open="about">About</button>
        <button type="button" class="macos__bar-btn" data-open="resume">Resume</button>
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
      <button type="button" data-ctx-act="resume">Open Resume</button>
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
          <button type="button" class="finder__nav-btn" data-open-resume>
            <span class="finder__nav-ico">${ICONS.fileText}</span><span>Resume</span>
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
    body.querySelector('[data-open-resume]')?.addEventListener('click', () => {
      openApp('resume');
    });
    render('about');
  }

  /* ---------- Native macOS Preview — Resume PDF Window ---------- */
  function buildResume(body) {
    const viewUrl = `${RESUME_PDF_URL}#view=FitH&toolbar=1`;
    body.innerHTML = `
      <div class="resume-preview">
        <div class="resume-preview__toolbar">
          <div class="resume-preview__file">
            <span class="resume-preview__ico" aria-hidden="true">${ICONS.fileText}</span>
            <span class="resume-preview__name">Sandhya RJ CV.pdf</span>
          </div>
          <div class="resume-preview__actions">
            <a
              class="os-btn os-btn--sm"
              href="${RESUME_PDF_URL}"
              download="Sandhya-RJ-CV.pdf"
            >
              <span class="resume-preview__btn-ico" aria-hidden="true">${ICONS.download}</span>
              <span>Download PDF</span>
            </a>
            <a
              class="os-btn os-btn--sm os-btn--ghost"
              href="${RESUME_PDF_URL}"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>Open in New Tab</span>
              <span class="resume-preview__btn-ico" aria-hidden="true">${ICONS.external}</span>
            </a>
          </div>
        </div>
        <div class="resume-preview__stage">
          <object
            class="resume-preview__object"
            data="${viewUrl}"
            type="application/pdf"
            aria-label="Sandhya RJ CV.pdf"
          >
            <div class="resume-preview__fallback">
              <p>Inline PDF preview isn&rsquo;t available in this browser.</p>
              <div class="resume-preview__fallback-actions">
                <a class="os-btn os-btn--sm" href="${RESUME_PDF_URL}" download="Sandhya-RJ-CV.pdf">Download PDF</a>
                <a class="os-btn os-btn--sm os-btn--ghost" href="${RESUME_PDF_URL}" target="_blank" rel="noopener noreferrer">Open in New Tab</a>
              </div>
            </div>
          </object>
        </div>
      </div>
    `;
  }

  /* ---------- Standalone Tech Stack Window ---------- */
  function buildSkills(body) {
    body.innerHTML = `<div class="skills-wrap">${renderTechStackHtml()}</div>`;
  }

  /* ---------- Google Chrome (Embedded Browser + Live Search) ---------- */
  function buildChrome(body) {
    const HOME_URL = "https://www.google.com/webhp?igu=1";
    const HOME_DISPLAY = "https://www.google.com";
    const STORAGE_URL = "chrome-url";
    const STORAGE_DISPLAY = "chrome-display-url";

    const SEARCH_ICO_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/>
    </svg>`;

    const LOCK_ICO_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>
    </svg>`;

    const normalizeInput = (raw) => {
      const trimmed = String(raw || "").trim();
      if (!trimmed || trimmed === "about:newtab") {
        return { url: HOME_URL, display: HOME_DISPLAY, title: "New Tab" };
      }

      const looksLikeUrl =
        /^https?:\/\//i.test(trimmed) ||
        /^localhost(?::\d+)?(?:\/|$)/i.test(trimmed) ||
        (!trimmed.includes(' ') &&
          /^[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|org|net|io|dev|app|ai|edu|gov|co|me|info|xyz|tech|gg|tv|in|uk|de|fr|jp|ca|au|us|site|online|cloud|store|blog|wiki|page|sh|gl|ly|be)(?::\d+)?(?:[\/?#].*)?$/i.test(
            trimmed
          ));

      if (!looksLikeUrl) {
        const searchUrl = `https://www.google.com/search?igu=1&q=${encodeURIComponent(trimmed)}`;
        return { url: searchUrl, display: searchUrl, title: `${trimmed} - Google Search` };
      }

      let target = trimmed;
      if (!/^https?:\/\//i.test(target)) target = `https://${target}`;
      target = encodeURI(target);

      try {
        const parsed = new URL(target);
        if (parsed.hostname.includes("google.com")) {
          if (parsed.pathname === "/search" && parsed.searchParams.has("q")) {
            parsed.searchParams.set("igu", "1");
            const q = parsed.searchParams.get("q") || "";
            return { url: parsed.toString(), display: parsed.toString(), title: `${q} - Google Search` };
          }
          if (parsed.pathname === "/" || parsed.pathname === "/webhp") {
            return { url: HOME_URL, display: HOME_DISPLAY, title: "New Tab" };
          }
        }
        return {
          url: target,
          display: target,
          title: parsed.hostname.replace(/^www\./, "") || target,
        };
      } catch {
        const searchUrl = `https://www.google.com/search?igu=1&q=${encodeURIComponent(trimmed)}`;
        return { url: searchUrl, display: searchUrl, title: `${trimmed} - Google Search` };
      }
    };

    const hostnameOf = (url) => {
      try {
        return new URL(url).hostname.replace(/^www\./, "");
      } catch {
        return "web";
      }
    };

    let tabCounter = 1;
    let initial = { url: HOME_URL, display: HOME_DISPLAY, title: "New Tab" };
    try {
      const savedUrl = localStorage.getItem(STORAGE_URL);
      const savedDisplay = localStorage.getItem(STORAGE_DISPLAY);
      if (savedUrl) {
        initial = {
          url: savedUrl,
          display: savedDisplay || savedUrl,
          title: savedUrl.includes("/webhp") ? "New Tab" : hostnameOf(savedUrl),
        };
      }
    } catch {}

    let tabs = [
      {
        id: tabCounter++,
        title: initial.title,
        history: [initial],
        histIdx: 0,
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

    const tabsEl = body.querySelector("[data-ctabs]");
    const urlInput = body.querySelector("[data-curl]");
    const omniIco = body.querySelector("[data-comni-ico]");
    const stageEl = body.querySelector("[data-cstage]");
    const backBtn = body.querySelector("[data-cact=\"back\"]");
    const fwdBtn = body.querySelector("[data-cact=\"fwd\"]");

    isolateInputEvents(urlInput);

    const getActive = () => tabs.find((t) => t.id === activeTabId) || tabs[0];

    const storeVisited = (entry) => {
      try {
        localStorage.setItem(STORAGE_URL, entry.url);
        localStorage.setItem(STORAGE_DISPLAY, entry.display);
      } catch {}
    };

    const renderTabs = () => {
      tabsEl.innerHTML =
        tabs
          .map(
            (t) => `
            <div class="chrome__tab ${t.id === activeTabId ? "is-active" : ""}" data-ctab="${t.id}" title="${escapeHtml(t.title)}">
              <span class="chrome__tab-title">${escapeHtml(t.title)}</span>
              ${tabs.length > 1 ? `<button type="button" class="chrome__tab-close" data-cclose="${t.id}" aria-label="Close tab">${ICONS.close}</button>` : ""}
            </div>`
          )
          .join("") + `<button type="button" class="chrome__newtab" data-cnew aria-label="New Tab">${ICONS.plus}</button>`;

      tabsEl.querySelectorAll("[data-ctab]").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (e.target.closest("[data-cclose]")) return;
          activeTabId = Number(el.dataset.ctab);
          renderView();
        });
      });

      tabsEl.querySelectorAll("[data-cclose]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const closeId = Number(btn.dataset.cclose);
          if (tabs.length <= 1) return;
          const idx = tabs.findIndex((t) => t.id === closeId);
          tabs = tabs.filter((t) => t.id !== closeId);
          if (activeTabId === closeId) {
            activeTabId = (tabs[Math.max(0, idx - 1)] || tabs[0]).id;
          }
          renderView();
        });
      });

      tabsEl.querySelector("[data-cnew]").addEventListener("click", () => {
        const home = { url: HOME_URL, display: HOME_DISPLAY, title: "New Tab" };
        const nextTab = { id: tabCounter++, title: "New Tab", history: [home], histIdx: 0 };
        tabs.push(nextTab);
        activeTabId = nextTab.id;
        renderView();
      });
    };

    const renderView = () => {
      const tab = getActive();
      const entry = tab.history[tab.histIdx] || { url: HOME_URL, display: HOME_DISPLAY, title: "New Tab" };
      backBtn.disabled = tab.histIdx <= 0;
      fwdBtn.disabled = tab.histIdx >= tab.history.length - 1;
      urlInput.value = entry.display;
      omniIco.innerHTML = entry.url.startsWith("https://") ? LOCK_ICO_SVG : SEARCH_ICO_SVG;
      renderTabs();

      if (isBlockedFrameUrl(entry.url)) {
        const label = hostnameOf(entry.url);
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

      const existing = stageEl.querySelector("iframe.chrome__iframe");
      if (existing && existing.getAttribute("src") === entry.url) return;

      stageEl.innerHTML = `<iframe class="chrome__iframe" src="${escapeHtml(entry.url)}" frameborder="0" title="Google Chrome" allow="clipboard-read; clipboard-write; fullscreen"></iframe>`;
    };

    const navigate = (next) => {
      const tab = getActive();
      tab.history = tab.history.slice(0, tab.histIdx + 1);
      tab.history.push(next);
      tab.histIdx = tab.history.length - 1;
      tab.title = next.title || "New Tab";
      storeVisited(next);
      renderView();
    };

    urlInput.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        const next = normalizeInput(urlInput.value);
        navigate(next);
        urlInput.blur();
      }
    });

    body.querySelectorAll("[data-cact]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.cact;
        const tab = getActive();
        if (act === "back" && tab.histIdx > 0) {
          tab.histIdx--;
          tab.title = tab.history[tab.histIdx].title;
          renderView();
        } else if (act === "fwd" && tab.histIdx < tab.history.length - 1) {
          tab.histIdx++;
          tab.title = tab.history[tab.histIdx].title;
          renderView();
        } else if (act === "reload") {
          const iframe = stageEl.querySelector("iframe.chrome__iframe");
          if (iframe) iframe.src = iframe.src;
          else renderView();
        } else if (act === "home") {
          navigate({ url: HOME_URL, display: HOME_DISPLAY, title: "New Tab" });
        }
      });
    });

    renderView();
  }

  /* ---------- Visual Studio Code (Full-Bleed github1s Embed) ---------- */
  function buildCode(body) {
    body.innerHTML = `
      <div class="vscode-embed">
        <iframe
          class="vscode-embed__iframe"
          src="https://github1s.com/${VSCODE_GITHUB_REPO}"
          title="Visual Studio Code — ${escapeHtml(VSCODE_REPO_NAME)}"
          frameborder="0"
          allow="clipboard-read; clipboard-write"
        ></iframe>
      </div>
    `;
  }

  /* ---------- Spotify (Official Full-Bleed Embed) ---------- */
  function buildSpotify(body) {
    body.innerHTML = `
      <div class="spotify-embed">
        <iframe
          class="spotify-embed__iframe"
          src="${SPOTIFY_EMBED_URL}"
          title="Spotify"
          frameborder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        ></iframe>
      </div>
    `;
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
          'Commands: help, whoami, ls, projects, cat <litmus|dictlo|tangled|about|experience|stack>, experience, skills, resume, about, contact, github, linkedin, email, neofetch, date, clear, open <app>'
        );
      } else if (lc === 'whoami') {
        println(`sandhya-rj — ${EXPERIENCE.title} at ${EXPERIENCE.company}`);
      } else if (lc === 'ls') {
        println('litmus.md  dictlo.md  tangled.md  about.md  experience.md  stack.json  Sandhya-RJ-CV.pdf');
      } else if (lc === 'projects') {
        PROJECTS.forEach((p) => println(`${p.order}. ${p.title} — ${p.subtitle}`));
      } else if (lc === 'experience') {
        println(
          `\n${EXPERIENCE.company} — ${EXPERIENCE.title} (${EXPERIENCE.dates})\n\n${EXPERIENCE.highlights.map((h) => `• ${h}`).join('\n\n')}\n`
        );
      } else if (lc === 'skills') {
        println('');
        TECH_STACK.forEach((g) => {
          println(`${g.category}: ${g.items.map((i) => i.name).join(', ')}`);
        });
        println('');
      } else if (lc === 'about') {
        println(`\n${ABOUT_PARAGRAPHS.map((p) => p.replace(/\*\*/g, '')).join('\n\n')}\n`);
      } else if (lc === 'resume') {
        openApp('resume');
        println('Opening Preview — Sandhya RJ CV.pdf...');
      } else if (lc.startsWith('cat ')) {
        const key = lc.slice(4).replace(/\.md$/, '').trim();
        const p = PROJECTS.find((x) => x.id === key);
        if (p) {
          println(
            `\n${p.order}. ${p.title}\n${p.subtitle}\n\n${p.detailParagraphs.join('\n\n')}\n\nThe core principle: ${p.principle}\n\nMain Stack: ${p.stack}\nLink: ${p.githubUrl}\n`
          );
        } else if (key === 'about') {
          println(`\n${ABOUT_PARAGRAPHS.map((x) => x.replace(/\*\*/g, '')).join('\n\n')}\n`);
        } else if (key === 'experience') {
          println(
            `\n${EXPERIENCE.company} — ${EXPERIENCE.title} (${EXPERIENCE.dates})\n\n${EXPERIENCE.highlights.map((h) => `• ${h}`).join('\n\n')}\n`
          );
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
          `sandhya@workstation-01\n----------------------\nOS: Ice-Blue macOS\nRole: ${EXPERIENCE.role}\nEducation: ${EDUCATION.status} ${EDUCATION.degree}\nProjects: ${PROJECTS.map((p) => `${p.order}. ${p.title}`).join('  ')}\nShell: zsh\nContact: ${LINKS.email}`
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
    if (id === 'projects') buildProjects(body);
    else if (id === 'about') buildAbout(body);
    else if (id === 'resume') buildResume(body);
    else if (id === 'skills') buildSkills(body);
    else if (id === 'chrome') buildChrome(body);
    else if (id === 'code') buildCode(body);
    else if (id === 'spotify') buildSpotify(body);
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
        win.style.left = `${Math.max(0, Math.min(maxL, ol + (ev.clientX - sx) / displayScale))}px`;
        win.style.top = `${Math.max(30, Math.min(maxT, ot + (ev.clientY - sy) / displayScale))}px`;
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
    const box = root.parentElement.getBoundingClientRect();
    ctxEl.style.left = `${Math.min(root.clientWidth - 196, (e.clientX - box.left) / displayScale)}px`;
    ctxEl.style.top = `${Math.min(root.clientHeight - 160, (e.clientY - box.top) / displayScale)}px`;
    ctxEl.classList.add('is-open');
  });

  root.querySelectorAll('[data-ctx-act]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const act = btn.dataset.ctxAct;
      ctxEl.classList.remove('is-open');
      if (act === 'projects') openApp('projects');
      else if (act === 'about') openApp('about');
      else if (act === 'resume') openApp('resume');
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
    setDisplayScale(scale) {
      displayScale = scale > 0 ? scale : 1;
      root.style.zoom = displayScale === 1 ? '' : String(displayScale);
    },
    setFullDetail(full) {
      floraWallpaper.setFullDetail(full);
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
