<p align="center">
  <img src="docs/assets/avatar-preview.gif" width="320" alt="Interactive 2.5D avatar preview" />
</p>

# Sandhya RJ — Portfolio

An interactive WebGL portfolio built with zero-build ES modules. It opens on a fluted glass hero with a 2.5D depth-displaced avatar, then pulls back in 3D through a 24-inch iMac display into a browser-based desktop workstation.

## Technical Architecture

- **2.5D Depth-Displaced Avatar (`src/sections/hero/avatarHead.js`):** High-density depth-displaced mesh with central-difference surface normals, studio clearcoat specular shading, and a dual-atlas composable facial expression shader supporting cursor gaze tracking, 3-stage blinking, and hover/click reactions.
- **Reactive WebGL Backdrops (`src/sections/hero/flutedBg.js`, `src/sections/workstation/scene/satinDome.js`, `src/sections/workstation/scene/satinFluid.js`):** Custom GLSL fluted glass shader with Studio Ice and Arctic Night theme interpolation, paired with a pointer- and touch-reactive icy satin fluid simulation (4-pass ping-pong FBO advection, bicubic height warp, finite-difference lighting, and temporal accumulation) surrounding the 3D workstation.
- **3D Workstation and CSS3D OS (`src/sections/workstation/scene/imacDesk.js`, `studioEnv.js`, `workstation.js`, `src/sections/workstation/os/blueMacOS.js`):** Procedural 24-inch iMac desk geometry lit by a `PMREMGenerator` studio softbox environment, cursor-driven camera choreography with hover-to-monitor focus, and `CSS3DRenderer` screen projection running a draggable window manager, dock, and desktop app suite (Finder, Code, Terminal, Safari, Calculator, Music, Settings, Notes, Messages, Launchpad).
- **Stage Lifecycle and Responsive Viewports (`src/core/stageDirector.js`, `src/core/lifecycle.js`):** Fixed `100vw x 100dvh` stage director driving the 3D camera pullback transition, pausing inactive WebGL render loops when settled, and switching to a touch-native OS overlay below `900px`.

## Featured Systems Inside the Workstation

- **Tangled:** Enterprise situational intelligence and operational digital twin platform.
- **Dictlo:** Native desktop voice engineering app with real-time audio processing and local-first AI.
- **Litmus:** Neuro-symbolic code intelligence and deterministic software verification platform.
- **Rover:** Autonomous browser and computer interaction system for multi-step web tasks.
- **Bid Base:** AI-powered public procurement intelligence platform.

## Project Structure

```text
.
├── index.html
├── docs/
│   └── assets/
│       └── avatar-preview.gif
├── public/
│   ├── assets/
│   │   └── head/
│   │       ├── my-head-cutout.png
│   │       ├── my-head-depth.png
│   │       └── expressions/
│   │           ├── expressions.json
│   │           ├── eyes-atlas.png
│   │           ├── eyes-mask.png
│   │           ├── mouth-atlas.png
│   │           └── mouth-mask.png
│   └── vendor/
│       ├── CSS3DRenderer.js
│       ├── RoundedBoxGeometry.js
│       ├── three.core.js
│       └── three.module.js
└── src/
    ├── core/
    │   ├── lifecycle.js
    │   └── stageDirector.js
    ├── styles/
    │   └── tokens.css
    └── sections/
        ├── hero/
        │   ├── avatarHead.js
        │   ├── flutedBg.js
        │   ├── hero.css
        │   └── hero.js
        └── workstation/
            ├── workstation.css
            ├── workstation.js
            ├── os/
            │   ├── blueMacOS.css
            │   ├── blueMacOS.js
            │   ├── data.js
            │   └── icons.js
            └── scene/
                ├── imacDesk.js
                ├── satinDome.js
                ├── satinFluid.js
                └── studioEnv.js
```

## Running Locally

There is no build step or package install required. Serve the repository root over HTTP so ES module imports resolve cleanly:

```bash
python3 -m http.server 4180
```

Then open `http://localhost:4180/` in a WebGL-capable browser.

## Contact

- GitHub: [github.com/sandhya-rj](https://github.com/sandhya-rj)
- LinkedIn: [linkedin.com/in/sandhya-rj](https://www.linkedin.com/in/sandhya-rj/)
- Email: [sandhyarj777@gmail.com](mailto:sandhyarj777@gmail.com)
