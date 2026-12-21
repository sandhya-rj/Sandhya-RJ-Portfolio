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

function formatBold(text) {
  return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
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
        <span class="proj-stack-strip__items">${escapeHtml(p.stack)}</span>
      </div>
    </div>
  `;
}

function renderAboutMeHtml() {
  return `
    <div class="about-pane">
      <div class="about-pane__head">
        <h2>About Me</h2>
        <span class="about-pane__file">about.md</span>
      </div>
      <div class="about-prose">
        ${ABOUT_PARAGRAPHS.map((p) => `<p>${formatBold(p)}</p>`).join('')}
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

function highlightCode(src) {
  const escaped = escapeHtml(src);
  return escaped.replace(
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|&lt;!--[\s\S]*?--&gt;)|(&quot;(?:\\.|[^&]|&(?!quot;))*&quot;|&#39;(?:\\.|[^&#])*&#39;|`[^`]*`)|\b(import|export|from|const|let|var|function|return|if|else|for|while|new|async|await|class|extends|true|false|null|undefined|try|catch|typeof|of|in)\b|\b(\d+(?:\.\d+)?)\b/g,
    (match, comment, str, kw, num) => {
      if (comment) return `<span class="vsc-tok-com">${comment}</span>`;
      if (str) return `<span class="vsc-tok-str">${str}</span>`;
      if (kw) return `<span class="vsc-tok-kw">${kw}</span>`;
      if (num) return `<span class="vsc-tok-num">${num}</span>`;
      return match;
    }
  );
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

  /* ---------- Real Chrome (Multi-Tab + igu=1 Embed + Bookmarks) ---------- */
  function buildChrome(body) {
    const HOME_URL = 'https://www.google.com/webhp?igu=1';
    const bookmarks = [
      { label: 'GitHub', url: LINKS.github },
      { label: 'LinkedIn', url: LINKS.linkedin },
      { label: 'Portfolio Repo', url: LINKS.portfolioRepo },
      { label: 'Projects', internal: 'projects' },
      { label: 'Search', url: HOME_URL, display: 'https://www.google.com' },
    ];

    let tabCounter = 1;
    let tabs = [
      {
        id: tabCounter++,
        title: 'New Tab',
        history: ['about:newtab'],
        histIdx: 0,
      },
    ];
    let activeTabId = tabs[0].id;

    try {
      const savedUrl = localStorage.getItem('ws01_chrome_url');
      if (savedUrl && savedUrl !== 'about:newtab') {
        tabs[0].history = [savedUrl];
        tabs[0].title = savedUrl.includes('google.com') ? 'Google' : savedUrl.replace(/^https?:\/\//, '').slice(0, 22);
      }
    } catch {}

    body.innerHTML = `
      <div class="chrome">
        <div class="chrome__tabs" data-ctabs></div>
        <div class="chrome__toolbar">
          <div class="chrome__nav">
            <button type="button" class="chrome__icon-btn" data-cact="back" aria-label="Back">${ICONS.arrowLeft}</button>
            <button type="button" class="chrome__icon-btn" data-cact="fwd" aria-label="Forward">${ICONS.arrowRight}</button>
            <button type="button" class="chrome__icon-btn" data-cact="reload" aria-label="Reload">${ICONS.refresh}</button>
            <button type="button" class="chrome__icon-btn" data-cact="home" aria-label="Home">${ICONS.home}</button>
          </div>
          <input type="text" class="chrome__url" data-curl spellcheck="false" autocomplete="off" placeholder="Search Google or type a URL" />
        </div>
        <div class="chrome__bookmarks">
          ${bookmarks
            .map((bm, i) => `<button type="button" class="chrome__bm" data-cbm="${i}">${escapeHtml(bm.label)}</button>`)
            .join('')}
        </div>
        <div class="chrome__stage" data-cstage></div>
      </div>
    `;

    const tabsEl = body.querySelector('[data-ctabs]');
    const urlInput = body.querySelector('[data-curl]');
    const stageEl = body.querySelector('[data-cstage]');

    const getActive = () => tabs.find((t) => t.id === activeTabId) || tabs[0];

    const normalizeUrl = (raw) => {
      const trimmed = raw.trim();
      if (!trimmed || trimmed === 'about:newtab') return { iframeUrl: 'about:newtab', display: '' };
      if (/^https?:\/\//i.test(trimmed)) {
        const lower = trimmed.toLowerCase();
        if (lower.includes('google.com') && !lower.includes('igu=1')) {
          return { iframeUrl: HOME_URL, display: 'https://www.google.com' };
        }
        return { iframeUrl: trimmed, display: trimmed };
      }
      if (trimmed.includes('.') && !trimmed.includes(' ')) {
        const full = `https://${trimmed}`;
        if (full.toLowerCase().includes('google.com')) {
          return { iframeUrl: HOME_URL, display: 'https://www.google.com' };
        }
        return { iframeUrl: full, display: full };
      }
      const q = encodeURIComponent(trimmed);
      return {
        iframeUrl: `https://en.wikipedia.org/w/index.php?search=${q}`,
        display: `https://en.wikipedia.org/w/index.php?search=${q}`,
      };
    };

    const renderTabs = () => {
      tabsEl.innerHTML =
        tabs
          .map(
            (t) => `
            <div class="chrome__tab ${t.id === activeTabId ? 'is-active' : ''}" data-ctab="${t.id}">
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
        const nt = { id: tabCounter++, title: 'New Tab', history: ['about:newtab'], histIdx: 0 };
        tabs.push(nt);
        activeTabId = nt.id;
        renderView();
      });
    };

    const renderView = () => {
      const tab = getActive();
      const current = tab.history[tab.histIdx];
      renderTabs();
      urlInput.value = current === 'about:newtab' ? '' : current === HOME_URL ? 'https://www.google.com' : current;

      if (current === 'about:newtab') {
        stageEl.innerHTML = `
          <div class="chrome__start">
            <h2>Sandhya RJ</h2>
            <p class="chrome__start-sub">Quick links and embeddable web search</p>
            <form class="chrome__start-search" data-cstart-form>
              <input type="text" placeholder="Search Wikipedia or enter a URL" data-cstart-input />
              <button type="submit" class="os-btn os-btn--sm">Go</button>
            </form>
            <div class="chrome__start-grid">
              <button type="button" class="chrome__tile" data-tile-url="${LINKS.github}">
                <strong>GitHub</strong><span>github.com/sandhya-rj</span>
              </button>
              <button type="button" class="chrome__tile" data-tile-url="${LINKS.linkedin}">
                <strong>LinkedIn</strong><span>in/sandhya-rj</span>
              </button>
              <button type="button" class="chrome__tile" data-tile-url="${LINKS.portfolioRepo}">
                <strong>Portfolio Repo</strong><span>Sandhya-RJ-Portfolio</span>
              </button>
              <button type="button" class="chrome__tile" data-tile-open="projects">
                <strong>Projects</strong><span>4 flagship builds</span>
              </button>
            </div>
          </div>
        `;
        stageEl.querySelector('[data-cstart-form]').addEventListener('submit', (e) => {
          e.preventDefault();
          const val = stageEl.querySelector('[data-cstart-input]').value;
          navigate(val);
        });
        stageEl.querySelectorAll('[data-tile-url]').forEach((b) => {
          b.addEventListener('click', () => navigate(b.dataset.tileUrl));
        });
        stageEl.querySelectorAll('[data-tile-open]').forEach((b) => {
          b.addEventListener('click', () => openApp(b.dataset.tileOpen));
        });
        return;
      }

      if (isBlockedFrameUrl(current)) {
        const label = current.includes('linkedin.com')
          ? 'LinkedIn'
          : current.includes('Sandhya-RJ-Portfolio')
          ? 'Sandhya-RJ-Portfolio'
          : 'GitHub';
        stageEl.innerHTML = `
          <div class="chrome__fallback">
            <div class="chrome__fallback-card">
              <h3>${escapeHtml(label)}</h3>
              <p>This domain restricts embedded frames via browser security headers (X-Frame-Options). Open it directly in a new tab:</p>
              <div class="chrome__fallback-url">${escapeHtml(current)}</div>
              <a class="os-btn" href="${escapeHtml(current)}" target="_blank" rel="noopener noreferrer">
                <span>Open in New Tab</span>
              </a>
            </div>
          </div>
        `;
        return;
      }

      stageEl.innerHTML = `<iframe class="chrome__iframe" src="${escapeHtml(current)}" title="Chrome Browser" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>`;
    };

    const navigate = (raw) => {
      const { iframeUrl, display } = normalizeUrl(raw);
      const tab = getActive();
      tab.history = tab.history.slice(0, tab.histIdx + 1);
      tab.history.push(iframeUrl);
      tab.histIdx = tab.history.length - 1;
      tab.title =
        iframeUrl === 'about:newtab'
          ? 'New Tab'
          : iframeUrl === HOME_URL
          ? 'Google'
          : display.replace(/^https?:\/\//, '').slice(0, 22);
      try {
        localStorage.setItem('ws01_chrome_url', iframeUrl);
      } catch {}
      renderView();
    };

    urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        navigate(urlInput.value);
        urlInput.blur();
      }
    });

    body.querySelectorAll('[data-cact]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.cact;
        const tab = getActive();
        if (act === 'back' && tab.histIdx > 0) {
          tab.histIdx--;
          renderView();
        } else if (act === 'fwd' && tab.histIdx < tab.history.length - 1) {
          tab.histIdx++;
          renderView();
        } else if (act === 'reload') {
          renderView();
        } else if (act === 'home') {
          navigate(HOME_URL);
        }
      });
    });

    body.querySelectorAll('[data-cbm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bm = bookmarks[Number(btn.dataset.cbm)];
        if (bm.internal) openApp(bm.internal);
        else navigate(bm.url);
      });
    });

    renderView();
  }

  /* ---------- Real VS Code (Live github1s.com + Real Local Repo File Viewer) ---------- */
  function buildCode(body) {
    const repoFiles = [
      { path: 'src/core/stageDirector.js', label: 'stageDirector.js', lang: 'JavaScript' },
      { path: 'src/sections/hero/avatarHead.js', label: 'avatarHead.js', lang: 'JavaScript' },
      { path: 'src/sections/workstation/scene/satinDome.js', label: 'satinDome.js', lang: 'JavaScript' },
      { path: 'src/sections/workstation/scene/imacDesk.js', label: 'imacDesk.js', lang: 'JavaScript' },
      { path: 'src/sections/workstation/os/blueMacOS.js', label: 'blueMacOS.js', lang: 'JavaScript' },
      { path: 'index.html', label: 'index.html', lang: 'HTML' },
    ];

    const fileCache = new Map();
    let mode = 'live';
    let activeFile = 0;

    body.innerHTML = `
      <div class="vsc-wb">
        <div class="vsc-wb__top">
          <div class="vsc-wb__modes">
            <button type="button" class="vsc-wb__mode is-active" data-vmode="live">Live Repo</button>
            <button type="button" class="vsc-wb__mode" data-vmode="local">Local Files</button>
          </div>
          <a class="vsc-wb__repo" href="${LINKS.portfolioRepo}" target="_blank" rel="noopener noreferrer">Open on GitHub &#8599;</a>
        </div>
        <div class="vsc-wb__stage" data-vstage></div>
        <div class="vsc-wb__status">
          <span class="vsc-wb__st-left">
            <span>main</span>
            <span>sandhya-rj/Sandhya-RJ-Portfolio</span>
            <span>UTF-8</span>
          </span>
          <span class="vsc-wb__st-right" data-vlang>github1s</span>
        </div>
      </div>
    `;

    const stage = body.querySelector('[data-vstage]');
    const langEl = body.querySelector('[data-vlang]');

    const loadLocalFile = async (idx) => {
      const f = repoFiles[idx];
      const codeEl = stage.querySelector('[data-vcode]');
      if (!codeEl) return;
      if (fileCache.has(f.path)) {
        codeEl.innerHTML = highlightCode(fileCache.get(f.path));
        return;
      }
      codeEl.textContent = `Loading ${f.path}...`;
      try {
        const res = await fetch(`/${f.path}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        fileCache.set(f.path, text);
        if (mode === 'local' && activeFile === idx) {
          codeEl.innerHTML = highlightCode(text);
        }
      } catch (err) {
        if (mode === 'local' && activeFile === idx) {
          codeEl.textContent = `Could not load /${f.path} (${err.message}).`;
        }
      }
    };

    const render = () => {
      body
        .querySelectorAll('[data-vmode]')
        .forEach((b) => b.classList.toggle('is-active', b.dataset.vmode === mode));
      if (mode === 'live') {
        langEl.textContent = 'github1s';
        stage.innerHTML = `
          <div class="vscode-live">
            <iframe
              class="vscode-iframe"
              src="${LINKS.portfolioVsCode}"
              title="VS Code — sandhya-rj/Sandhya-RJ-Portfolio"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              style="background:#1e1e1e;"
            ></iframe>
          </div>
        `;
        return;
      }

      const f = repoFiles[activeFile];
      langEl.textContent = f.lang;
      stage.innerHTML = `
        <div class="vsc-wb__main">
          <div class="vsc-wb__activity" aria-hidden="true">
            <span class="vsc-wb__act is-active">${ICONS.folder}</span>
            <span class="vsc-wb__act">${ICONS.code}</span>
            <span class="vsc-wb__act">${ICONS.layers}</span>
            <span class="vsc-wb__act">${ICONS.settings}</span>
          </div>
          <aside class="vsc-wb__side">
            <div class="vsc-wb__side-title">EXPLORER</div>
            <div class="vsc-wb__folder">SANDHYA-RJ-PORTFOLIO</div>
            ${repoFiles
              .map(
                (file, i) =>
                  `<button type="button" class="vsc-wb__file ${i === activeFile ? 'is-active' : ''}" data-file="${i}" title="${escapeHtml(file.path)}">${escapeHtml(file.label)}</button>`
              )
              .join('')}
          </aside>
          <div class="vsc-wb__editor-wrap">
            <div class="vsc-wb__tabs">
              ${repoFiles
                .map(
                  (file, i) =>
                    `<button type="button" class="vsc-wb__tab ${i === activeFile ? 'is-active' : ''}" data-file="${i}">${escapeHtml(file.label)}</button>`
                )
                .join('')}
            </div>
            <div class="vsc-wb__crumb">${escapeHtml(f.path)}</div>
            <pre class="vsc-wb__code"><code data-vcode></code></pre>
          </div>
        </div>
      `;
      stage.querySelectorAll('[data-file]').forEach((b) => {
        b.addEventListener('click', () => {
          activeFile = Number(b.dataset.file);
          render();
        });
      });
      loadLocalFile(activeFile);
    };

    body.querySelectorAll('[data-vmode]').forEach((b) => {
      b.addEventListener('click', () => {
        mode = b.dataset.vmode;
        render();
      });
    });

    render();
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
      { id: '0', name: 'Glacial Flora' },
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
