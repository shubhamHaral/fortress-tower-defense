# FORTRESS: LAST STAND

A browser-based Tower Defense game built with React, JavaScript, HTML Canvas, and CSS.

## Features

- 50 waves of increasingly difficult enemies.
- Three tower types: Pulse, Cannon, and Frost.
- Four enemy types with different health and speed.
- Automatic tower targeting and projectile attacks.
- Tower placement, upgrades, and selling.
- Enemy path movement and base health system.
- Gold, score, and wave progression.
- Pause, restart, and game speed controls.
- Victory and game-over states.
- Stress testing with 5,000 enemies, 100 towers, and 1,000 projectiles.

## Technologies Used

- React
- JavaScript
- HTML5 Canvas
- CSS
- Vite

## Installation

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Go to the project folder:

```bash
cd tower-defense
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL shown in your terminal.

## Performance Testing

The stress test was observed with:

- 5,000 enemies
- 100 towers
- 1,000 projectiles
- 60 FPS observed
- 100% of 301 measured frames at 45 FPS or better
- 0% of measured frames over 33 ms
- Approximately 17–23 MB memory while running

See [NUMBERS.md](./NUMBERS.md) for the recorded measurements.

## Project Structure

```text
tower-defense/
├── src/
│   ├── App.jsx
│   ├── App.css
│   └── index.css
├── public/
├── index.html
├── package.json
└── README.md
```

## Author

Developed as a frontend game development project.
