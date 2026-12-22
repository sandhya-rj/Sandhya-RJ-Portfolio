<p align="center">
  <img src="./public/assets/head/my-head-cutout.png" width="320" alt="Sandhya RJ" />
</p>

# Sandhya RJ

Zero-build WebGL portfolio. No bundler, no framework, just plain ES modules and custom shaders.

Opens on a fluted glass hero with a cursor-tracking 2.5D head, then pulls straight back into a 3D 24-inch iMac running a small browser desktop.

## Inside

- `src/sections/hero/avatarHead.js`: depth-displaced portrait mesh, gaze tracking, blinking, hover and click reactions
- `src/sections/hero/flutedBg.js`: fluted glass shader interpolated between Studio Ice and Arctic Night
- `src/sections/workstation/scene/`: procedural iMac desk, studio softboxes, fluid satin backdrop
- `src/sections/workstation/os/blueMacOS.js`: window manager, dock, VS Code, Chrome, Spotify, projects viewer
- `src/core/stageDirector.js`: hero-to-workstation camera pullback and loop handoff

## Projects inside the OS

- **Litmus**: independent verification for AI-generated software
- **Tangled**: local encrypted data runtime and bi-temporal knowledge graphs
- **Dictlo**: offline Rust and Tauri voice, meeting, and local knowledge engine
- **Rover**: governed persistent Chromium execution for AI agents

## Run locally

```bash
python3 -m http.server 4180
```

Open `http://localhost:4180`. Plain static files, nothing to install.
