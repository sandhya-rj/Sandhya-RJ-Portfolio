export const LINKS = {
  github: 'https://github.com/sandhya-rj',
  linkedin: 'https://www.linkedin.com/in/sandhya-rj/',
  email: 'sandhyarj777@gmail.com',
};

export const BIO =
  "I wonder if I can build that. That's usually how it starts. One interesting idea, a few too many browser tabs, and suddenly I'm deep into building something. I explore AI, engineer software and turn my curiosities into actual projects.";

export const PROJECTS = [
  {
    id: 'tangled',
    file: 'tangled.md',
    title: 'TANGLED',
    subtitle: 'Enterprise Situational Intelligence & Operational Digital Twin',
    description:
      'An enterprise intelligence platform that transforms fragmented operational data into a continuously evolving temporal knowledge graph. Tangled connects evidence across systems such as Jira, Slack, Gmail and external data sources to reconstruct operational relationships, detect changes, trace downstream dependencies and assess their impact across the enterprise. Built around temporal graph intelligence, LangGraph orchestration, evidence lineage and impact reasoning, it enables organisations to move from disconnected information to context-aware, evidence-grounded operational decisions.',
    tags: ['Temporal Graph', 'LangGraph', 'Evidence Lineage', 'Impact Reasoning'],
  },
  {
    id: 'dictlo',
    file: 'dictlo.md',
    title: 'DICTLO',
    subtitle: 'Native Voice Engineering & Local-First AI',
    description:
      'A native desktop voice application engineered around real-time audio processing, local-first intelligence and seamless voice interaction. Built with Rust, Swift, Tauri and React, Dictlo integrates native audio capture, system audio processing, acoustic echo cancellation and Opus encoding into a cohesive desktop experience. Its architecture combines low-level systems programming with native operating-system integration to deliver responsive voice workflows.',
    tags: ['Rust', 'Swift', 'Tauri', 'React', 'Opus', 'AEC'],
  },
  {
    id: 'litmus',
    file: 'litmus.md',
    title: 'LITMUS',
    subtitle: 'Neuro-Symbolic Code Intelligence & Software Verification',
    description:
      'A code intelligence and verification platform combining structural program analysis, graph algorithms and AI-assisted reasoning. Litmus analyses codebases through AST extraction, dependency graphs, change-impact analysis and contract tracing, while deterministic verification mechanisms evaluate changes against coverage, security and policy constraints. Its architecture combines compiler-inspired analysis with auditable evidence to make software changes more explainable, traceable and verifiable.',
    tags: ['AST Analysis', 'Dependency Graphs', 'Contract Tracing', 'Verification'],
  },
  {
    id: 'rover',
    file: 'rover.md',
    title: 'ROVER',
    subtitle: 'Autonomous Browser & Computer Interaction System',
    description:
      'An autonomous browser platform that translates natural-language objectives into structured, multi-step interactions with web applications. Rover combines Chromium automation, agent orchestration, browser-state awareness and tool integration to coordinate complex web tasks. Its execution architecture brings together browser control, persistent task context and governed automation to enable AI agents to interact with software environments beyond conventional conversational interfaces.',
    tags: ['Chromium Automation', 'Agent Orchestration', 'Tool Integration'],
  },
  {
    id: 'bidbase',
    file: 'bid-base.md',
    title: 'BID BASE',
    subtitle: 'AI-Powered Public Procurement Intelligence Platform',
    description:
      'An intelligent procurement platform that transforms fragmented public-sector tender information into actionable business intelligence. Bid Base combines opportunity discovery, automated data ingestion, document intelligence and company-to-opportunity matching to identify relevant contracts and assess organisational eligibility. Its reusable company knowledge and bid intelligence workflows connect procurement discovery with qualification, document reuse and opportunity pursuit.',
    tags: ['Document Intelligence', 'Data Ingestion', 'Matching Engine'],
  },
];

export const STACK_JSON = `{
  "owner": "Sandhya RJ",
  "workstation": "Workstation 01",
  "focus": [
    "Applied AI Systems",
    "Local-First Native Apps",
    "Temporal Knowledge Graphs",
    "Agentic Browser Automation"
  ],
  "languages": ["Rust", "Swift", "Python", "TypeScript", "GLSL"],
  "frameworks": ["Tauri", "React", "LangGraph", "Three.js", "PyTorch"],
  "links": {
    "github": "${LINKS.github}",
    "linkedin": "${LINKS.linkedin}",
    "email": "${LINKS.email}"
  }
}`;
