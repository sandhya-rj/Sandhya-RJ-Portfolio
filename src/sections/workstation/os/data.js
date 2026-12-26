export const VSCODE_GITHUB_REPO = 'sandhya-rj/Sandhya-RJ-Portfolio';
export const SPOTIFY_EMBED_URL = 'https://open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ?utm_source=generator&theme=0';

export const LINKS = {
  github: 'https://github.com/sandhya-rj',
  linkedin: 'https://www.linkedin.com/in/sandhya-rj/',
  portfolioRepo: 'https://github.com/sandhya-rj/Sandhya-RJ-Portfolio',
  email: 'sandhyarj777@gmail.com',
  roblox: '@sandythebrat',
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
  role: 'Software Engineer Intern at SNS Square',
  dates: 'Jan 2026 to Present',
  paragraphs: [
    'I work across AI systems, product engineering, and operational infrastructure, turning complex business workflows into functioning software.',
    'Much of my work starts with messy inputs: fragmented data sources, disconnected systems, and business requirements that have not yet been translated into engineering specifications. On the procurement side, I built data acquisition and ingestion pipelines, integrated external sources, and structured fragmented procurement data for downstream intelligence.',
    'On the AI engineering side, I designed and built tool-connected autonomous agent workflows using MCP, APIs, and orchestration systems, alongside reusable pipelines that convert natural language requirements into structured specifications, solution architectures, and deployable workflows.',
    'Across these projects, I have owned backend services, system design, integrations, data infrastructure, agent execution, and end-to-end validation, solving the engineering problems that surface when every component has to operate together reliably.',
  ],
};

export const EXPERIENCE_MARKDOWN = `# experience.md\n\n## ${EXPERIENCE.role}\n${EXPERIENCE.dates}\n\n${EXPERIENCE.paragraphs.join('\n\n')}\n`;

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
    subtitle: 'Independent Verification for AI Generated Software',
    preview:
      'Coding agents can claim completion while leaving broken API contracts, untested code paths or conflicting repository changes. Litmus independently traces software contracts, checks AST execution coverage and verifies implementation evidence before delivery.',
    logos: [
      { name: 'TypeScript', file: '/public/assets/logos/tech/typescript.svg' },
      { name: 'Node.js', file: '/public/assets/logos/tech/nodejs.svg' },
      { name: 'Tree-sitter', file: '/public/assets/logos/tech/treesitter.svg' },
      { name: 'SQLite', file: '/public/assets/logos/tech/sqlite.svg' },
      { name: 'MCP', file: '/public/assets/logos/tech/mcp.svg' },
    ],
    detailParagraphs: [
      'AI coding agents can produce code that compiles, pass mocked tests and still deliver broken features. A frontend can send a payload the backend does not accept, a generated function can remain completely untested, or multiple agents can introduce conflicting changes into the same codebase.',
      'Litmus acts as an independent verification gate between code generation and software delivery. It maps written requirements to source code, traces application contracts from frontend components through HTTP calls to backend handlers, intersects actual test execution coverage with abstract syntax tree boundaries, and monitors Git changes and agent activity for implementation drift. Deterministic checks evaluate the evidence before an optional language model judge is invoked. Each decision produces a machine readable verdict and a cryptographically linked audit record.',
    ],
    principle:
      'The core principle: coding agents can implement software, but they cannot certify their own work.',
    stack: 'TypeScript · Node.js · Tree-sitter WASM · SQLite · MCP',
    stackSymbols: [
      { key: 'typescript', name: 'TypeScript' },
      { key: 'nodejs', name: 'Node.js' },
      { key: 'wasm', name: 'Tree-sitter WASM' },
      { key: 'sqlite', name: 'SQLite' },
      { key: 'mcp', name: 'MCP' },
      { key: 'git', name: 'Git' },
    ],
  },
  {
    order: '02',
    id: 'tangled',
    file: 'tangled.md',
    title: 'TANGLED',
    banner: '/public/assets/projects/tangled.png',
    bannerTone: 'light',
    subtitle: 'Private Data Runtime and Bi Temporal Context for Enterprise Systems',
    preview:
      'Enterprise context breaks when vendor schemas drift, credentials expire or sync scripts fail silently. Tangled pairs a locally deployed encrypted data runtime and embedded DuckDB store with bi temporal knowledge graphs for enterprise context reconstruction and impact analysis.',
    logos: [
      { name: 'Rust', file: '/public/assets/logos/tech/rust.svg' },
      { name: 'Python', file: '/public/assets/logos/tech/python.svg' },
      { name: 'Tauri', file: '/public/assets/logos/tech/tauri.svg' },
      { name: 'DuckDB', file: '/public/assets/logos/tech/duckdb.svg' },
      { name: 'FastAPI', file: '/public/assets/logos/tech/fastapi.svg' },
    ],
    detailParagraphs: [
      'Enterprise data and operational context break at the boundaries between disconnected business systems. Vendor schemas change, authentication expires, synchronization scripts fail midway and teams lose visibility into both what was transferred and how upstream changes propagate across operations.',
      'Tangled replaces scattered integration scripts with a locally deployed data and context runtime. It executes structured connectors through dlt, Singer and protocol adapters, authenticates sources using OAuth2 PKCE, isolates connector processes and stores credentials in an operating system backed AES 256 GCM vault. Incremental ingestion resumes cleanly from cursor checkpoints with automatic schema drift detection, landing records in an embedded DuckDB analytical store without routing operational data through external cloud platforms.',
      'Built on top of this recoverable ingestion foundation is an enterprise context architecture centered on bi temporal knowledge graphs, ontology modelling, entity resolution and evidence lineage. By tracking both when events occurred and when systems recorded them, Tangled enables historical state reconstruction, downstream dependency tracing and evidence grounded impact reasoning across fragmented enterprise tools.',
    ],
    principle:
      'The core principle: enterprise integrations should be recoverable local infrastructure that preserves verifiable temporal context, not fragile scripts that teams constantly repair.',
    stack:
      'Rust · Python · Tauri · FastAPI · DuckDB · dlt · Singer SDK · Bi Temporal Knowledge Graphs',
    stackSymbols: [
      { key: 'rust', name: 'Rust' },
      { key: 'python', name: 'Python' },
      { key: 'tauri', name: 'Tauri' },
      { key: 'fastapi', name: 'FastAPI' },
      { key: 'duckdb', name: 'DuckDB' },
    ],
  },
  {
    order: '03',
    id: 'dictlo',
    file: 'dictlo.md',
    title: 'DICTLO',
    banner: '/public/assets/projects/dictlo.jpeg',
    bannerTone: 'dark',
    subtitle: 'Cross Platform On Device Voice, Meeting Intelligence and Local Knowledge',
    preview:
      'Dictation and meeting tools usually require streaming private audio to cloud servers or inviting bots into calls. Dictlo is a 100% offline, cross platform Rust and Tauri desktop engine combining on device transcription, bot free meetings, native OS context control and a local Markdown knowledge vault built for individual and enterprise use.',
    logos: [
      { name: 'Rust', file: '/public/assets/logos/tech/rust.svg' },
      { name: 'Swift', file: '/public/assets/logos/tech/swift.svg' },
      { name: 'Tauri', file: '/public/assets/logos/tech/tauri.svg' },
      { name: 'ONNX Runtime', file: '/public/assets/logos/tech/onnx.svg' },
      { name: 'WebRTC', file: '/public/assets/logos/tech/webrtc.svg' },
    ],
    detailParagraphs: [
      'Voice tools and meeting assistants usually force individuals and enterprises to choose between convenience and sending confidential audio to third party cloud relays. Dictlo eliminates that trade off by running 100% offline across macOS and Windows with zero cloud relays, zero telemetry and zero external dependencies, keeping every recording, transcript and derived note strictly on device.',
      'Engineered across 10 Rust workspace crates, Tauri v2, Swift and React, its real time audio pipeline combines Metal accelerated Whisper.cpp transcription, neural Silero VAD, bot free dual channel mic and system audio capture via ScreenCaptureKit and WASAPI Loopback, pure Rust WebRTC AEC3 echo cancellation and ONNX NeMo speaker diarization. A managed loopback llama.cpp runtime handles local rewriting, structured extraction and keyboard first Magic Reply grounded in native macOS AXUIElement and Windows UI Automation context without Screen Recording permissions.',
      'Every transcript, meeting summary and local folder source feeds into a pure Rust Markdown knowledge vault indexed with SQLite FTS5 and graph retrieval, protected by built in PII scanning, checkpointed ingestion and an overnight background analysis scheduler running completely locally.',
    ],
    principle:
      'The core principle: voice should work as a private, native computing interface and local knowledge engine that enterprises can trust on day one.',
    stack:
      'Rust · Tauri · Swift · Whisper.cpp · llama.cpp · ONNX Runtime · WebRTC AEC3 · SQLite FTS5',
    stackSymbols: [
      { key: 'rust', name: 'Rust' },
      { key: 'tauri', name: 'Tauri' },
      { key: 'swift', name: 'Swift' },
      { key: 'react', name: 'React' },
      { key: 'onnx', name: 'ONNX Runtime' },
      { key: 'webrtc', name: 'WebRTC AEC3' },
      { key: 'sqlite', name: 'SQLite FTS5' },
    ],
  },
  {
    order: '04',
    id: 'rover',
    file: 'rover.md',
    title: 'ROVER',
    banner: '/public/assets/projects/rover.jpeg',
    bannerTone: 'dark',
    subtitle: 'Stateful, Governed Browser Execution for AI Agents',
    preview:
      'Conventional browser automation breaks when layouts shift, logins interrupt execution or workflows cross multiple tabs. Rover gives AI agents a persistent Chromium runtime with DOM and visual grounding, governed execution controls, crash safe checkpoints and deterministic verification.',
    logos: [
      { name: 'Electron', file: '/public/assets/logos/tech/electron.svg' },
      { name: 'Python', file: '/public/assets/logos/tech/python.svg' },
      { name: 'FastAPI', file: '/public/assets/logos/tech/fastapi.svg' },
      { name: 'React', file: '/public/assets/logos/tech/react.svg' },
      { name: 'Chromium', file: '/public/assets/logos/tech/chromium.svg' },
    ],
    detailParagraphs: [
      'Enterprise work happens inside browser applications, but conventional automation becomes unreliable when interfaces change, workflows span multiple tabs, or authentication and permissions interrupt execution.',
      'Rover gives AI agents a persistent, governed browser execution environment. It coordinates Chromium through the Chrome DevTools Protocol, grounds interactions in DOM structure, accessibility trees and visual evidence, and handles complex interfaces involving cross origin frames and Shadow DOM. Stable element references, per task tab isolation, crash safe checkpoints and recovery mechanisms allow workflows to continue without repeating completed work.',
      'Governed execution enforces site level permission boundaries and human approval controls before sensitive actions run, while deterministic verification inspects live browser state after actions to prove outcomes instead of relying on model assumptions. A live desktop workspace exposes execution progress, approval gates, decisions and verified results.',
    ],
    principle:
      'The core principle: an agent should operate under governed execution and never report a browser task complete until deterministic verification confirms the browser state changed as intended.',
    stack:
      'Electron · Chromium · Python · FastAPI · TypeScript · React · LiteLLM · CDP · MCP',
    stackSymbols: [
      { key: 'electron', name: 'Electron' },
      { key: 'chromium', name: 'Chromium' },
      { key: 'python', name: 'Python' },
      { key: 'fastapi', name: 'FastAPI' },
      { key: 'typescript', name: 'TypeScript' },
      { key: 'react', name: 'React' },
      { key: 'mcp', name: 'MCP' },
    ],
  },
];

export const TECH_STACK = [
  {
    category: 'LANGUAGES & BACKEND',
    items: [
      { name: 'Python', iconKey: 'python', color: '#2B5B84', bg: '#EFF6FF' },
      { name: 'TypeScript', iconKey: 'typescript', color: '#3178C6', bg: '#EFF6FF' },
      { name: 'Rust', iconKey: 'rust', color: '#CE422B', bg: '#FDF2F0' },
      { name: 'FastAPI', iconKey: 'fastapi', color: '#00796B', bg: '#ECFDF5' },
      { name: 'Node.js', iconKey: 'nodejs', color: '#3D7E30', bg: '#F0FDF4' },
    ],
  },
  {
    category: 'AI, AGENTS & KNOWLEDGE GRAPHS',
    items: [
      { name: 'MCP', iconKey: 'mcp', color: '#18181B', bg: '#F4F4F5' },
      { name: 'A2A', iconKey: 'a2a', color: '#4338CA', bg: '#EEF2FF' },
      { name: 'LangGraph', iconKey: 'langgraph', color: '#1C3C3C', bg: '#F0FDFA' },
      { name: 'Graphiti', iconKey: 'graphiti', color: '#0369A1', bg: '#F0F9FF' },
      { name: 'Neo4j', iconKey: 'neo4j', color: '#0A5F8A', bg: '#F0F9FF' },
      { name: 'FalkorDB', iconKey: 'falkordb', color: '#BE123C', bg: '#FFF1F2' },
      { name: 'llama.cpp', iconKey: 'llamacpp', color: '#6D28D9', bg: '#F5F3FF' },
      { name: 'Vertex AI', iconKey: 'vertexai', color: '#1A5FCC', bg: '#EFF6FF' },
    ],
  },
  {
    category: 'DATA ENGINEERING & HYBRID STORAGE',
    items: [
      { name: 'PostgreSQL', iconKey: 'postgresql', color: '#336791', bg: '#F0F7FC' },
      { name: 'pgvector', iconKey: 'pgvector', color: '#336791', bg: '#F0F7FC' },
      { name: 'DuckDB', iconKey: 'duckdb', color: '#18181B', bg: '#FEFCE8' },
      { name: 'Databricks', iconKey: 'databricks', color: '#C82A1A', bg: '#FEF2F2' },
      { name: 'PySpark', iconKey: 'pyspark', color: '#B8430B', bg: '#FFF7ED' },
      { name: 'dbt', iconKey: 'dbt', color: '#C2410C', bg: '#FFF4ED' },
      { name: 'Apache Airflow', iconKey: 'airflow', color: '#0B6E8A', bg: '#F0F9FF' },
      { name: 'BigQuery', iconKey: 'bigquery', color: '#1A5FCC', bg: '#EFF6FF' },
      { name: 'Redis', iconKey: 'redis', color: '#B91C1C', bg: '#FEF2F2' },
    ],
  },
  {
    category: 'RUNTIMES & ANALYSIS',
    items: [
      { name: 'React', iconKey: 'react', color: '#0284C7', bg: '#F0F9FF' },
      { name: 'Tauri v2', iconKey: 'tauri', color: '#0E7490', bg: '#ECFEFF' },
      { name: 'Electron', iconKey: 'electron', color: '#3B6E78', bg: '#F0F9FA' },
      { name: 'Playwright', iconKey: 'playwright', color: '#1E7E22', bg: '#F0FDF4' },
      { name: 'CDP', title: 'Chrome DevTools Protocol', iconKey: 'cdp', color: '#1D4ED8', bg: '#EFF6FF' },
      { name: 'Tree-sitter', iconKey: 'treesitter', color: '#2F7A3E', bg: '#F0FDF4' },
    ],
  },
  {
    category: 'CLOUD & PRODUCTION DELIVERY',
    items: [
      { name: 'AWS', iconKey: 'aws', color: '#232F3E', bg: '#FFF7ED' },
      { name: 'GCP', title: 'Google Cloud Platform', iconKey: 'gcp', color: '#1A5FCC', bg: '#EFF6FF' },
      { name: 'Cloud Run', iconKey: 'cloudrun', color: '#1A5FCC', bg: '#EFF6FF' },
      { name: 'Docker', iconKey: 'docker', color: '#1D74C4', bg: '#EFF6FF' },
      { name: 'Kubernetes', iconKey: 'kubernetes', color: '#2759C4', bg: '#EFF6FF' },
      { name: 'Helm', iconKey: 'helm', color: '#0F1689', bg: '#EEF2FF' },
      { name: 'Terraform', iconKey: 'terraform', color: '#6B3FC4', bg: '#F5F3FF' },
      { name: 'GitHub Actions', iconKey: 'githubactions', color: '#1D4ED8', bg: '#EFF6FF' },
    ],
  },
  {
    category: 'ENTERPRISE HARDENING, EVALS & OBSERVABILITY',
    items: [
      { name: 'OIDC / SAML SSO', iconKey: 'sso', color: '#B45309', bg: '#FFF7ED' },
      { name: 'RBAC', title: 'Role-Based Access Control', iconKey: 'rbac', color: '#4338CA', bg: '#EEF2FF' },
      { name: 'LangSmith', iconKey: 'langsmith', color: '#1C3C3C', bg: '#F0FDFA' },
      { name: 'OpenTelemetry', iconKey: 'opentelemetry', color: '#3449A8', bg: '#EEF2FF' },
      { name: 'Promptfoo', iconKey: 'promptfoo', color: '#B91C1C', bg: '#FEF2F2' },
      { name: 'DeepEval', iconKey: 'deepeval', color: '#6D28D9', bg: '#F5F3FF' },
    ],
  },
];

export const STACK_JSON = JSON.stringify(
  {
    owner: 'Sandhya RJ',
    role: EXPERIENCE.role,
    dates: EXPERIENCE.dates,
    education: `${EDUCATION.status} ${EDUCATION.degree}, ${EDUCATION.institution}`,
    stack: Object.fromEntries(TECH_STACK.map((g) => [g.category, g.items.map((item) => item.name)])),
    projects: PROJECTS.map((p) => `${p.order}. ${p.title}`),
    links: {
      github: LINKS.github,
      linkedin: LINKS.linkedin,
      email: LINKS.email,
      roblox: LINKS.roblox,
    },
  },
  null,
  2
);
