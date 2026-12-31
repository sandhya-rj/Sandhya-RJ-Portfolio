export const VSCODE_GITHUB_REPO = 'sandhya-rj/Sandhya-RJ-Portfolio';
export const SPOTIFY_EMBED_URL = 'https://open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ?utm_source=generator&theme=0';
export const RESUME_PDF_URL = '/public/assets/resume/Sandhya-RJ-CV.pdf';

export const LINKS = {
  github: 'https://github.com/sandhya-rj',
  linkedin: 'https://www.linkedin.com/in/sandhya-rj/',
  portfolioRepo: 'https://github.com/sandhya-rj/Sandhya-RJ-Portfolio',
  email: 'sandhyarj777@gmail.com',
  roblox: '@sandythebrat',
  resume: RESUME_PDF_URL,
  spotifyEmbed: SPOTIFY_EMBED_URL,
  spotifyUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ',
};

export const ABOUT_PARAGRAPHS = [
  "hey, i'm sandhya!",
  "i'm a pre final year computer science student and a Software Engineer Intern at SNS Square, where i've been working for a year now.",
  "i get to work on real software projects, and i'm particularly drawn to the problems that aren't always obvious at first. the spreadsheet everyone depends on, the handoff where information gets lost, the same task repeated because two systems don't talk to each other.",
  "i like figuring out why those workarounds happen and building software that makes them unnecessary. to me, the satisfying part isn't adding more technology. it's making something complicated feel simple enough that people barely notice the software doing its job.",
  'outside of work and college, i have a few rather specific interests.',
  'SFX makeup is one of them. prosthetics, special effects, unusual textures and transformations. i love the creativity behind making something look convincingly unreal.',
  "i'm also fascinated by liminal spaces and surreal environments. empty malls, endless corridors, strangely familiar rooms and places that look like they belong in a dream. i could spend hours looking at them.",
  "And then there's Roblox.",
  'I have a very extensive gaming career consisting of exactly one game: Roblox.',
  "That's it. That's the whole catalogue.",
  "Find me at @sandythebrat. Add me and come play something. I'm accepting applications for Roblox teammates.",
  "A slightly unusual combination of interests. I think I'll keep it that way.",
];

export const ABOUT_MARKDOWN = `# about.md\n\n${ABOUT_PARAGRAPHS.map((p) => p.replace(/\*\*/g, '')).join('\n\n')}\n`;

export const EXPERIENCE = {
  company: 'SNS Square',
  title: 'Software Engineer Intern',
  role: 'Software Engineer Intern — SNS Square',
  dates: 'Jan 2026 – Present',
  highlights: [
    'Solo-built an end-to-end federal procurement platform in TypeScript, Node.js, and Next.js from zero to launch; replaced rate-limited API polling with daily keyless bulk sync applying incremental upserts for changed notices and amendments, and isolated the PostgreSQL schema from shared-repo resets.',
    'Engineered a hybrid RFP qualification engine with deterministic eligibility gates and exact decimal costing, rejecting out-of-scope notices instead of passing noise to LLMs while generating capability and past-performance scores with company-grounded rationales.',
    'Architected separate opportunity and company knowledge graphs to continuously cross-validate surfaced solicitations and amendments against onboarded company profiles, keeping qualification checks and proposal prep grounded in live company data.',
    'Developed an agentic workflow builder over MCP using Databricks for the node catalog, JSON schemas, and credential metadata, compiling plain-language prompts into executable pipelines with automated validation, error diagnosis, and bounded self-repair.',
  ],
};

export const EXPERIENCE_MARKDOWN = `# experience.md\n\n## ${EXPERIENCE.company} — ${EXPERIENCE.title}\n${EXPERIENCE.dates}\n\n${EXPERIENCE.highlights.map((h) => `- ${h}`).join('\n')}\n`;

export const EDUCATION = {
  degree: 'B.E. Computer Science and Engineering',
  status: 'Pre final year',
  institution: 'SNS College of Engineering / Technology',
  location: 'Coimbatore, IN',
  notes:
    'Focused on computer science fundamentals, systems programming, software engineering, and applied AI architectures alongside full time engineering internship work.',
};

export const PROJECTS = [
  {
    order: '01',
    id: 'litmus',
    file: 'litmus.md',
    title: 'LITMUS',
    banner: '/public/assets/projects/litmus.png',
    bannerTone: 'light',
    subtitle: 'Verification & Self-Healing for AI-Generated Code',
    preview:
      'AI coding agents can claim a task is complete while leaving behind mocked unit tests, broken API-to-database contracts, or conflicting Git changes. Litmus verifies code structure and line-level test coverage locally before merge, feeding exact fixes back to the agent and halting endless retry loops.',
    logos: [
      { name: 'TypeScript', file: '/public/assets/logos/tech/typescript.svg' },
      { name: 'Node.js', file: '/public/assets/logos/tech/nodejs.svg' },
      { name: 'Tree-sitter', file: '/public/assets/logos/tech/treesitter.svg' },
      { name: 'SQLite', file: '/public/assets/logos/tech/sqlite.svg' },
      { name: 'React', file: '/public/assets/logos/tech/react.svg' },
      { name: 'MCP', file: '/public/assets/logos/tech/mcp.svg' },
      { name: 'GitHub Actions', file: '/public/assets/logos/tech/githubactions.svg' },
    ],
    detailParagraphs: [
      'AI coding agents like Claude Code, Cursor, and Codex can generate code that compiles and passes mocked tests while still breaking real features. APIs can drift out of sync with databases, generated code paths can go untested, and parallel agent sessions can create conflicting Git worktree changes in the same codebase.',
      'Litmus acts as a local-first verification gate between code generation and merge. It maps code structure, a codebase knowledge graph, and line-level test coverage to block mocked unit tests, API-to-database contract breaks, and circular dependencies. When a check fails, its self-healing MCP server feeds exact file-and-line diffs back to the coding agent—stopping retries after three failed attempts. It pairs air-gapped local model inference and diff-scoped secret and supply-chain CI checks (with cryptographic audit trails) alongside an interactive workbench for live blast-radius and agent trace inspection.',
    ],
    principle:
      'Coding agents can write software quickly, but they cannot certify their own work.',
    stack: 'TypeScript · Node.js · Tree-sitter · SQLite · React · MCP · GitHub Actions',
    stackSymbols: [
      { key: 'typescript', name: 'TypeScript' },
      { key: 'nodejs', name: 'Node.js' },
      { key: 'treesitter', name: 'Tree-sitter' },
      { key: 'sqlite', name: 'SQLite' },
      { key: 'react', name: 'React' },
      { key: 'mcp', name: 'MCP' },
      { key: 'githubactions', name: 'GitHub Actions' },
    ],
    githubUrl: 'https://github.com/sandhya-rj/Litmus',
    githubLabel: 'github.com/sandhya-rj/Litmus',
  },
  {
    order: '02',
    id: 'dictlo',
    file: 'dictlo.md',
    title: 'DICTLO',
    banner: '/public/assets/projects/dictlo.jpeg',
    bannerTone: 'dark',
    subtitle: 'Private On-Device Computer-Use Agent',
    preview:
      'Most voice and desktop AI assistants stream your screen and microphone straight to the cloud. Dictlo runs locally on everyday laptops—combining offline dictation, meeting capture, and desktop automation with instant in-memory redaction of sensitive windows and zero cloud streaming.',
    logos: [
      { name: 'Rust', file: '/public/assets/logos/tech/rust.svg' },
      { name: 'Tauri', file: '/public/assets/logos/tech/tauri.svg' },
      { name: 'llama.cpp', file: '/public/assets/logos/tech/llamacpp.svg' },
      { name: 'Whisper', file: '/public/assets/logos/tech/whisper.svg' },
      { name: 'WebRTC', file: '/public/assets/logos/tech/webrtc.svg' },
    ],
    detailParagraphs: [
      'Giving an AI assistant access to your screen or meetings usually means sending private audio, passwords, and internal apps to external servers. On top of privacy risk, autonomous desktop agents can misread interfaces, falsely claim a task succeeded, or be hard to interrupt once they start acting.',
      'Dictlo is a lightweight cross-platform desktop runtime running in under 50 MB of memory on Windows, built for standard 8 GB laptops with zero cloud audio or screen streaming. It unifies offline voice dictation, echo-cancelled meeting capture with speaker separation, fast accessibility routing, and air-gapped local vision-language models. Sensitive windows and password fields are redacted in memory in under 2 milliseconds over native screen capture. Every automated step runs pre-action UI checks to reject false completion claims, enforces physical approval gates, supports hardware or voice interruption in under 10 milliseconds, and keeps local audit trails under enterprise device policies.',
    ],
    principle:
      'An assistant that sees your screen and hears your voice should never have to leave your machine.',
    stack: 'Rust · Tauri · llama.cpp · Whisper · WebRTC',
    stackSymbols: [
      { key: 'rust', name: 'Rust' },
      { key: 'tauri', name: 'Tauri' },
      { key: 'llamacpp', name: 'llama.cpp' },
      { key: 'whisper', name: 'Whisper' },
      { key: 'webrtc', name: 'WebRTC' },
    ],
    githubUrl: 'https://github.com/sandhya-rj/Dictlo',
    githubLabel: 'github.com/sandhya-rj/Dictlo',
  },
  {
    order: '03',
    id: 'tangled',
    file: 'tangled.md',
    title: 'TANGLED',
    banner: '/public/assets/projects/tangled.png',
    bannerTone: 'light',
    subtitle: 'Air-Gapped AI Audit Workbench for Enterprise Data',
    preview:
      'Company records are scattered across GitHub, Jira, Slack, Gmail, and SQL databases—making audits slow and risky to hand to cloud AI. Tangled unifies those sources completely offline with a time-aware relationship graph, grounded source citations, and human approval gates.',
    logos: [
      { name: 'Rust', file: '/public/assets/logos/tech/rust.svg' },
      { name: 'Python', file: '/public/assets/logos/tech/python.svg' },
      { name: 'FastAPI', file: '/public/assets/logos/tech/fastapi.svg' },
      { name: 'DuckDB', file: '/public/assets/logos/tech/duckdb.svg' },
      { name: 'React', file: '/public/assets/logos/tech/react.svg' },
      { name: 'MCP', file: '/public/assets/logos/tech/mcp.svg' },
    ],
    detailParagraphs: [
      'Answering a single audit or compliance question often means piecing together fragmented records across code repositories, issue trackers, chat threads, emails, and internal SQL databases. Sending that sensitive operational data to cloud AI tools creates privacy exposure, unverified answers, and weak accountability.',
      'Tangled is an offline enterprise audit workbench that unifies fragmented data sources inside a local workspace capped at 1 GB of memory, combining full-text search with automated quarantine gates for malformed records. A bi-temporal knowledge graph resolves entities across tools with deterministic confidence scoring, paired with a smooth sub-2 ms/frame interactive explorer to trace entity history and SQL lineage. Its citation-backed three-agent audit runtime runs compliance-as-code checks behind blocking human-in-the-loop approval gates, strips sensitive data through a PII redaction firewall, stores credentials in the OS keychain, and writes tamper-evident SHA-256 audit logs.',
    ],
    principle:
      'Enterprise AI audits should stay private by default, cite verifiable evidence, and require human sign-off.',
    stack: 'Rust · Python · FastAPI · DuckDB · React · MCP',
    stackSymbols: [
      { key: 'rust', name: 'Rust' },
      { key: 'python', name: 'Python' },
      { key: 'fastapi', name: 'FastAPI' },
      { key: 'duckdb', name: 'DuckDB' },
      { key: 'react', name: 'React' },
      { key: 'mcp', name: 'MCP' },
    ],
    githubUrl: 'https://github.com/sandhya-rj/Tangled',
    githubLabel: 'github.com/sandhya-rj/Tangled',
  },
];

export const TECH_STACK = [
  {
    category: 'LANGUAGES',
    items: [
      { name: 'Python', iconKey: 'python', color: '#2B5B84', bg: '#EFF6FF' },
      { name: 'TypeScript', iconKey: 'typescript', color: '#3178C6', bg: '#EFF6FF' },
      { name: 'Rust', iconKey: 'rust', color: '#CE422B', bg: '#FDF2F0' },
      { name: 'SQL', iconKey: 'sql', color: '#0F766E', bg: '#F0FDFA' },
    ],
  },
  {
    category: 'AI & AGENTS',
    items: [
      { name: 'MCP', title: 'Model Context Protocol (MCP)', iconKey: 'mcp', color: '#18181B', bg: '#F4F4F5' },
      { name: 'LangGraph', iconKey: 'langgraph', color: '#1C3C3C', bg: '#F0FDFA' },
      { name: 'LangChain', iconKey: 'langchain', color: '#1C3C3C', bg: '#F0FDFA' },
      { name: 'PyTorch', iconKey: 'pytorch', color: '#C83B1F', bg: '#FEF2F2' },
      { name: 'llama.cpp', iconKey: 'llamacpp', color: '#6D28D9', bg: '#F5F3FF' },
    ],
  },
  {
    category: 'BACKEND & WEB',
    items: [
      { name: 'FastAPI', iconKey: 'fastapi', color: '#00796B', bg: '#ECFDF5' },
      { name: 'Node.js', iconKey: 'nodejs', color: '#3D7E30', bg: '#F0FDF4' },
      { name: 'Next.js', iconKey: 'nextjs', color: '#111111', bg: '#F4F4F5' },
      { name: 'React', iconKey: 'react', color: '#0284C7', bg: '#F0F9FF' },
      { name: 'REST APIs', iconKey: 'rest', color: '#0369A1', bg: '#F0F9FF' },
    ],
  },
  {
    category: 'DATA & CLOUD',
    items: [
      { name: 'PostgreSQL', iconKey: 'postgresql', color: '#336791', bg: '#F0F7FC' },
      { name: 'pgvector', iconKey: 'pgvector', color: '#336791', bg: '#F0F7FC' },
      { name: 'MongoDB', iconKey: 'mongodb', color: '#0E7A3A', bg: '#F0FDF4' },
      { name: 'Redis', iconKey: 'redis', color: '#B91C1C', bg: '#FEF2F2' },
      { name: 'DuckDB', iconKey: 'duckdb', color: '#18181B', bg: '#FEFCE8' },
      { name: 'Neo4j', iconKey: 'neo4j', color: '#0A5F8A', bg: '#F0F9FF' },
      { name: 'Databricks', iconKey: 'databricks', color: '#C82A1A', bg: '#FEF2F2' },
      { name: 'AWS', iconKey: 'aws', color: '#232F3E', bg: '#FFF7ED' },
    ],
  },
  {
    category: 'DEVOPS, TRACING & EVALS',
    items: [
      { name: 'Docker', iconKey: 'docker', color: '#1D74C4', bg: '#EFF6FF' },
      { name: 'Git', iconKey: 'git', color: '#C83B1F', bg: '#FEF2F2' },
      { name: 'GitHub Actions', iconKey: 'githubactions', color: '#1D4ED8', bg: '#EFF6FF' },
      { name: 'CI/CD', iconKey: 'cicd', color: '#1D4ED8', bg: '#EFF6FF' },
      { name: 'OpenTelemetry', iconKey: 'opentelemetry', color: '#3449A8', bg: '#EEF2FF' },
      { name: 'Langfuse', iconKey: 'langfuse', color: '#111827', bg: '#F4F4F5' },
      { name: 'Promptfoo', iconKey: 'promptfoo', color: '#B91C1C', bg: '#FEF2F2' },
      { name: 'DeepEval', iconKey: 'deepeval', color: '#6D28D9', bg: '#F5F3FF' },
    ],
  },
];

export const STACK_JSON = JSON.stringify(
  {
    owner: 'Sandhya RJ',
    company: EXPERIENCE.company,
    role: EXPERIENCE.title,
    dates: EXPERIENCE.dates,
    education: `${EDUCATION.status} ${EDUCATION.degree}, ${EDUCATION.institution}`,
    stack: Object.fromEntries(TECH_STACK.map((g) => [g.category, g.items.map((item) => item.name)])),
    projects: PROJECTS.map((p) => `${p.order}. ${p.title}`),
    links: {
      github: LINKS.github,
      linkedin: LINKS.linkedin,
      email: LINKS.email,
      resume: LINKS.resume,
      roblox: LINKS.roblox,
    },
  },
  null,
  2
);
