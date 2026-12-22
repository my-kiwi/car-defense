# Vesper Defense

A 3D tower defense game built with React, TypeScript, and Three.js where waves of procedurally modeled Vesper GT sports cars, buggies, racers, repair vans, and armored trucks race toward your garage. Build and upgrade five distinct turret types across five themed circuits, each with its own road layout, scenery, and live-synthesized Web Audio soundtrack.

**[▶ Play now](https://car-defense.ai.studio/)**

## Screenshots

### Circuit Select
![Vesper Defense circuit selection screen](docs/screenshots/level-select.png)

### Meadow Loop — Active Wave & Turret Inspector
![Meadow Loop gameplay showing Rapid and Frost turrets, range indicator, frosted Vesper GTs, and turret inspector](docs/screenshots/meadow-gameplay.png)

### Desert Run
![Desert Run circuit with sandstone terrain, cacti, and Vesper GT on the track](docs/screenshots/desert-run.png)

### Frozen Pass
![Frozen Pass winter circuit with snow-capped pines, falling snow, and crossover loop](docs/screenshots/frozen-pass.png)

### Night Sprint
![Night Sprint neon cityscape circuit with glowing skyscrapers and car headlight beams](docs/screenshots/night-sprint.png)

## Features

- **Five procedural 3D enemy vehicles**: Lofted Vesper GT sports cars (plus GT-S and Apex Boss variants), agile Buggies, frost-immune Racers, healing Repair Vans, and Armored Trucks.
- **Five animated turrets** with 3 upgrade levels, range previews, target priority (`First`, `Strong`, `Close`), and 70% sell refund:
  - **Rapid** (`$60`) — Fast rotary cannon
  - **Frost** (`$90`) — Slows vulnerable vehicles by 50%
  - **Cannon** (`$220`, `2×2` footprint) — Heavy splash damage shells
  - **Tesla** (`$170`) — Chain lightning across up to 4 cars
  - **Laser** (`$200`) — Ramping heat beam on locked targets
- **Five themed circuits** with custom lighting, horizon fog, instanced scenery, and live-synthesized music:
  1. **Meadow Loop** (Easy · 8 waves · `$240` start)
  2. **Switchback** (Normal · 10 waves · `$220` start)
  3. **Desert Run** (Hard · 12 waves · `$260` start)
  4. **Frozen Pass** (Expert · 12 waves · `$290` start)
  5. **Night Sprint** (Extreme · 15 waves · `$340` start)
- **Local progress tracking** saving best wave, high score, and completion status per circuit in `localStorage`.
- **Independent Music & SFX toggles**, pause/resume, and `1× / 2× / 3×` speed controls.

## Controls

| Input | Action |
| --- | --- |
| Click / tap empty tile | Build selected turret |
| Click / tap placed turret | Open inspector (upgrade, sell, targeting) |
| `1` – `5` | Select turret type |
| `Space` | Launch next wave |
| `P` | Pause / resume |
| `H` | Hide / show bottom control dock |
| `Esc` | Close turret inspector |

## Project Structure

```text
src/
  App.tsx                  # Root shell, isolated WebGL mount, keyboard shortcuts
  components/
    BuildDock.tsx          # Collapsible bottom turret selector & wave launcher
    LevelModal.tsx         # Circuit select, victory, and defeat overlay
    TopHud.tsx             # Cash, lives, wave counters, speed, audio, pause
    TowerInspector.tsx     # Selected turret stats, target priority, upgrade/sell
  game/
    VesperEngine.ts        # Three.js renderer, simulation loop, raycasting
    audio.ts               # Procedural Web Audio soundtracks & SFX
    constants.ts           # Levels, turret defs, enemy kinds, wave logic, songs
    materials.ts           # PBR materials & procedural asphalt/shadow textures
    storage.ts             # localStorage persistence for level progress
    turrets.ts             # Procedural animated 3D turret rigs
    types.ts               # Shared TypeScript interfaces
    vehicles.ts            # Lofted Vesper GT & enemy vehicle geometry
    world.ts               # Instanced biome scenery, road ribbons, garage
docs/
  screenshots/             # README screenshots
```

## Development

```bash
npm install
npm run dev      # Start Vite dev server on port 3000
npm run build    # Production build
npm run lint     # TypeScript type check
```
