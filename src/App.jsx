
import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";

const PATH = [
  { x: 0, y: 0.35 },
  { x: 0.25, y: 0.35 },
  { x: 0.25, y: 0.68 },
  { x: 0.55, y: 0.68 },
  { x: 0.55, y: 0.25 },
  { x: 0.82, y: 0.25 },
  { x: 0.82, y: 0.53 },
  { x: 1, y: 0.53 },
];

const TOWER_TYPES = {
  pulse: {
    name: "Pulse",
    cost: 100,
    range: 135,
    damage: 24,
    rate: 0.7,
    color: "#54d6ff",
    icon: "◈",
  },
  cannon: {
    name: "Cannon",
    cost: 175,
    range: 105,
    damage: 75,
    rate: 1.4,
    color: "#ffad55",
    icon: "⬡",
  },
  frost: {
    name: "Frost",
    cost: 150,
    range: 120,
    damage: 10,
    rate: 0.9,
    color: "#a99aff",
    icon: "❄",
  },
};

const ENEMY_TYPES = [
  { name: "Scout", hp: 65, speed: 55, reward: 12, color: "#ff647c", radius: 9 },
  { name: "Runner", hp: 42, speed: 95, reward: 14, color: "#ffca68", radius: 7 },
  { name: "Brute", hp: 260, speed: 27, reward: 30, color: "#bd85ff", radius: 14 },
  { name: "Titan", hp: 850, speed: 19, reward: 75, color: "#ff7951", radius: 18 },
];

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function App() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);

  const [gold, setGold] = useState(450);
  const [health, setHealth] = useState(100);
  const [wave, setWave] = useState(0);
  const [score, setScore] = useState(0);
  const [towerCount, setTowerCount] = useState(0);
  const [enemyCount, setEnemyCount] = useState(0);
  const [projectileCount, setProjectileCount] = useState(0);
  const [fps, setFps] = useState(60);
  const [selectedType, setSelectedType] = useState("pulse");
  const [selectedTower, setSelectedTower] = useState(null);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [message, setMessage] = useState(
    "Build your defenses. The first wave is waiting."
  );
  const [gameState, setGameState] = useState("ready");
  const [stressMode, setStressMode] = useState(false);
  const settingsRef = useRef({});
  settingsRef.current = { paused, speed, selectedType };

  const startGame = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;

    g.enemies = [];
    g.towers = [];
    g.projectiles = [];
    g.wave = 0;
    g.score = 0;
    g.gold = 450;
    g.health = 100;
    g.spawnLeft = 0;
    g.spawnTimer = 0;
    g.waveActive = false;
    g.selected = null;
    g.over = false;
    g.stressTest = false;

    setGold(450);
    setHealth(100);
    setWave(0);
    setScore(0);
    setTowerCount(0);
    setEnemyCount(0);
    setProjectileCount(0);
    setSelectedTower(null);
    setGameState("ready");
    setPaused(false);
    setSpeed(1);
    setMessage("Defenses reset. Prepare for the next attack.");
  }, []);

  const startWave = useCallback(() => {

    const g = gameRef.current;

    if (!g || g.waveActive || g.over || g.wave >= 50) return;
    g.stressTest = false;
    setStressMode(false);

    g.wave += 1;
    g.spawnLeft = Math.min(8 + g.wave * 2, 120);
    g.spawnTimer = 0;
    g.waveActive = true;

    setWave(g.wave);
    setGameState("playing");
    setMessage(`Wave ${g.wave} incoming — hold the line!`);
  }, []);

  const startStressTest = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;

    g.enemies = [];
    g.towers = [];
    g.projectiles = [];

    g.wave = 50;
    g.stressTest = true;
    g.benchmarkLastFrame = null;
    g.benchmarkTotalFrames = 0;
    g.benchmark45Frames = 0;
    g.benchmarkOver33Frames = 0;
    g.benchmarkLogTime = 0;
    g.waveActive = true;
    g.spawnLeft = 0;
    g.spawnTimer = 0;
    g.health = 1000000;
    setHealth(100);

    for (let i = 0; i < 5000; i++) {
      const type = ENEMY_TYPES[i % ENEMY_TYPES.length];
      g.enemies.push({
        progress: Math.random() * 0.9,
        hp: type.hp * 10,
        maxHp: type.hp * 10,
        speed: type.speed,
        reward: type.reward,
        color: type.color,
        radius: type.radius,
        type: i % ENEMY_TYPES.length,
        slow: 0,
      });
    }
    for (let i = 0; i < 100; i++) {
      const typeNames = ["pulse", "cannon", "frost"];
      const type = typeNames[i % 3];
      const def = TOWER_TYPES[type];

      g.towers.push({
        x: 80 + (i % 10) * 60,
        y: 80 + Math.floor(i / 10) * 55,
        type,
        level: 1,
        damage: def.damage,
        range: def.range,
        rate: def.rate,
        cooldown: 0,
      });
    }
    setTowerCount(g.towers.length);
    for (let i = 0; i < 1000; i++) {
      const target = g.enemies[i % g.enemies.length];
      const tower = g.towers[i % g.towers.length];

      g.projectiles.push({
        x: tower.x,
        y: tower.y,
        target,
        speed: 250,
        damage: 1,
        color: "#38bdf8",
        type: "pulse",
        slow: false,
      });
    }

    setStressMode(true);
    setGameState("playing");
    setMessage("Stress test running: 5,000 enemies");
  }, []);

  const upgradeTower = () => {
    const g = gameRef.current;
    const t = g?.selected;

    if (!t || t.level >= 5 || g.gold < t.cost * 0.65) return;

    const price = Math.round(t.cost * 0.65);

    g.gold -= price;
    t.level += 1;
    t.damage = Math.round(t.damage * 1.45);
    t.range *= 1.08;
    t.cost = Math.round(t.cost * 1.2);

    setGold(g.gold);
    setSelectedTower({ ...t });
    setMessage(`${TOWER_TYPES[t.type].name} upgraded to level ${t.level}.`);
  };

  const sellTower = () => {
    const g = gameRef.current;
    const t = g?.selected;

    if (!t) return;

    g.gold += Math.round(t.invested * 0.65);
    g.towers = g.towers.filter((item) => item !== t);
    g.selected = null;

    setSelectedTower(null);
    setGold(g.gold);
    setTowerCount(g.towers.length);
    setMessage("Tower sold. 65% of its investment returned.");
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });

    const g = {
      enemies: [],
      towers: [],
      projectiles: [],
      selected: null,
      gold: 450,
      health: 100,
      wave: 0,
      score: 0,
      spawnLeft: 0,
      spawnTimer: 0,
      waveActive: false,
      over: false,
      last: 0,
      frame: 0,
      fpsTime: 0,
      fpsFrames: 0,
      width: 900,
      height: 520,
    };

    gameRef.current = g;

    // Cached path calculations
    let cachedPoints = [];
    let cachedSegments = [];
    let cachedPathLength = 0;

    const rebuildPathCache = () => {
      cachedPoints = PATH.map((p) => ({
        x: p.x * g.width,
        y: p.y * g.height,
      }));

      cachedSegments = [];
      cachedPathLength = 0;

      for (let i = 1; i < cachedPoints.length; i++) {
        const a = cachedPoints[i - 1];
        const b = cachedPoints[i];
        const length = distance(a, b);

        cachedSegments.push({
          a,
          b,
          length,
          start: cachedPathLength,
        });

        cachedPathLength += length;
      }
    };

    // Canvas resizing
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      g.width = rect.width;
      g.height = rect.height;

      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);

      rebuildPathCache();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // Find position along the path
    const pointAt = (progress) => {
      const target =
        Math.max(0, Math.min(1, progress)) * cachedPathLength;

      for (const segment of cachedSegments) {
        if (target <= segment.start + segment.length) {
          const ratio = segment.length
            ? (target - segment.start) / segment.length
            : 0;

          return {
            x: segment.a.x + (segment.b.x - segment.a.x) * ratio,
            y: segment.a.y + (segment.b.y - segment.a.y) * ratio,
          };
        }
      }

      return cachedPoints[cachedPoints.length - 1];
    };

    // Place towers
    const addTower = (x, y, type) => {
      const def = TOWER_TYPES[type];

      if (g.gold < def.cost || g.towers.length >= 100) {
        setMessage("Not enough gold or tower limit reached.");
        return;
      }

      const tower = {
        x,
        y,
        type,
        level: 1,
        damage: def.damage,
        range: def.range,
        rate: def.rate,
        cooldown: 0,
        cost: def.cost,
        invested: def.cost,
      };

      g.towers.push(tower);
      g.gold -= def.cost;
      g.selected = tower;

      setGold(g.gold);
      setTowerCount(g.towers.length);
      setSelectedTower({ ...tower });
      setMessage(`${def.name} tower deployed.`);
    };

    // Canvas click handling
    const onClick = (event) => {
      const rect = canvas.getBoundingClientRect();

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      const existing = g.towers.find(
        (t) => distance(t, { x, y }) < 23
      );

      if (existing) {
        g.selected = existing;
        setSelectedTower({ ...existing });
        setMessage(`${TOWER_TYPES[existing.type].name} tower selected.`);
        return;
      }

      const points = cachedPoints;

      const onPath = points.slice(1).some((p, i) => {
        const a = points[i];
        const b = p;

        const ab = distance(a, b);

        const projection = Math.max(
          0,
          Math.min(
            1,
            ((x - a.x) * (b.x - a.x) +
              (y - a.y) * (b.y - a.y)) /
            (ab * ab)
          )
        );

        const nearest = {
          x: a.x + projection * (b.x - a.x),
          y: a.y + projection * (b.y - a.y),
        };

        return distance(nearest, { x, y }) < 28;
      });

      if (
        onPath ||
        x < 18 ||
        y < 18 ||
        x > g.width - 18 ||
        y > g.height - 18
      ) {
        setMessage("Place towers beside the road, not on it.");
        return;
      }

      addTower(x, y, settingsRef.current.selectedType);
    };

    canvas.addEventListener("click", onClick);

    // Draw battlefield
    const draw = () => {
      const w = g.width;
      const h = g.height;

      ctx.fillStyle = "#101a22";
      ctx.fillRect(0, 0, w, h);

      // Terrain grid
      ctx.strokeStyle = "rgba(130,180,190,.055)";
      ctx.lineWidth = 1;

      for (let x = 0; x < w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      for (let y = 0; y < h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Road
      const points = cachedPoints;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#273b43";
      ctx.lineWidth = 43;

      ctx.beginPath();

      points.forEach((p, i) => {
        if (i) ctx.lineTo(p.x, p.y);
        else ctx.moveTo(p.x, p.y);
      });

      ctx.stroke();

      ctx.strokeStyle = "#435a5d";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 12]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Base
      const base = points[points.length - 1];

      ctx.fillStyle = "#e8b66b";
      ctx.beginPath();
      ctx.arc(base.x - 17, base.y, 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#18252a";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BASE", base.x - 17, base.y + 4);

      // Towers
      for (const t of g.towers) {
        const def = TOWER_TYPES[t.type];

        if (g.selected === t) {
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(84,214,255,.055)";
          ctx.fill();

          ctx.strokeStyle = "rgba(84,214,255,.35)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.fillStyle = "#091219";
        ctx.beginPath();
        ctx.arc(t.x, t.y, 17, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = def.color;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 7 + t.level, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#e8f4f4";
        ctx.font = "10px sans-serif";
        ctx.fillText(`L${t.level}`, t.x, t.y + 29);
      }

      // Enemies
      // Enemies - optimized drawing
      for (let type = 0; type < ENEMY_TYPES.length; type++) {
        ctx.beginPath();

        for (const e of g.enemies) {
          if (e.hp <= 0 || e.type !== type) continue;

          ctx.moveTo(e.x + e.radius, e.y);
          ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        }

        ctx.fillStyle = ENEMY_TYPES[type].color;
        ctx.fill();
      }

      // Health bars only when enemy count is manageable
      if (g.enemies.length < 500) {
        for (const e of g.enemies) {
          if (e.hp <= 0) continue;

          ctx.fillStyle = "#263139";
          ctx.fillRect(e.x - 13, e.y - e.radius - 9, 26, 4);

          ctx.fillStyle = "#70e0a0";
          ctx.fillRect(
            e.x - 13,
            e.y - e.radius - 9,
            26 * Math.max(0, e.hp / e.maxHp),
            4
          );
        }
      }

      // Projectiles
      for (const p of g.projectiles) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(
          p.x,
          p.y,
          p.type === "cannon" ? 5 : 3,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      ctx.fillStyle = "rgba(220,240,240,.55)";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("DEFENSE SECTOR 01  /  FRONTIER", 15, 22);
    };

    // Main game loop
    let animationId;

    const loop = (now) => {
      const rawDt = g.last
        ? Math.min((now - g.last) / 1000, 0.05)
        : 0;

      g.last = now;

      const dt =
        rawDt *
        (settingsRef.current.paused
          ? 0
          : settingsRef.current.speed);

      g.frame++;
      // Stress test performance measurement
      if (g.stressTest) {
        const frameTime = now - g.benchmarkLastFrame;
        g.benchmarkLastFrame = now;

        if (frameTime > 0) {
          g.benchmarkTotalFrames++;

          if (frameTime <= 1000 / 45) {
            g.benchmark45Frames++;
          }

          if (frameTime > 33) {
            g.benchmarkOver33Frames++;
          }
        }

        if (now - g.benchmarkLogTime >= 5000) {
          const total = g.benchmarkTotalFrames;

          console.log("STRESS TEST RESULTS", {
            framesMeasured: total,
            framesAt45FPS: total
              ? ((g.benchmark45Frames / total) * 100).toFixed(2) + "%"
              : "0%",
            framesOver33ms: total
              ? ((g.benchmarkOver33Frames / total) * 100).toFixed(2) + "%"
              : "0%",
          });

          g.benchmarkTotalFrames = 0;
          g.benchmark45Frames = 0;
          g.benchmarkOver33Frames = 0;
          g.benchmarkLogTime = now;
        }
      }

      if (!g.over && dt > 0) {
        // Spawn enemies
        if (g.waveActive) {
          g.spawnTimer -= dt;

          if (
            g.spawnLeft > 0 &&
            g.spawnTimer <= 0 &&
            g.enemies.length < 5000
          ) {
            const typeIndex =
              g.wave >= 10 && Math.random() < 0.12
                ? 3
                : g.wave >= 5 && Math.random() < 0.2
                  ? 2
                  : Math.random() < 0.25
                    ? 1
                    : 0;

            const type = ENEMY_TYPES[typeIndex];
            const scale = 1 + g.wave * 0.12;

            g.enemies.push({
              progress: 0,
              hp: type.hp * scale,
              maxHp: type.hp * scale,
              speed: type.speed,
              reward: type.reward,
              color: type.color,
              radius: type.radius,
              type: typeIndex,
              slow: 0,
            });

            g.spawnLeft--;
            g.spawnTimer = Math.max(0.12, 0.65 - g.wave * 0.006);
          }
        }
        if (!g.stressTest) {
          // Move enemies
          for (let i = g.enemies.length - 1; i >= 0; i--) {
            const e = g.enemies[i];

            if (e.hp <= 0) {
              g.enemies.splice(i, 1);
              continue;
            }

            if (e.slow > 0) {
              e.slow -= dt;
            } else {
              e.progress += e.speed * dt / cachedPathLength;
            }
            const position = pointAt(e.progress);
            e.x = position.x;
            e.y = position.y;



            if (e.progress >= 1) {
              g.enemies.splice(i, 1);

              g.health -=
                e.type === 3 ? 12 : e.type === 2 ? 5 : 2;

              setHealth(Math.max(0, g.health));

              if (g.health <= 0) {
                g.over = true;
                setGameState("over");
                setMessage(
                  "Your base has fallen. Restart to try again."
                );
              }
            }
          }

          // Tower targeting
          if (!g.stressTest) {
            for (const t of g.towers) {
              t.cooldown -= dt;

              if (t.cooldown > 0) continue;

              let target = null;
              let best = -1;

              for (const e of g.enemies) {
                if (e.hp <= 0) continue;

                const d = distance(t, e);

                if (d <= t.range && e.progress > best) {
                  target = e;
                  best = e.progress;
                }
              }

              if (target) {
                g.projectiles.push({
                  x: t.x,
                  y: t.y,
                  target,
                  speed: t.type === "cannon" ? 250 : 370,
                  damage: t.damage,
                  color: TOWER_TYPES[t.type].color,
                  type: t.type,
                  slow: t.type === "frost",
                });

                t.cooldown = t.rate;
              }
            }
          }

          // Projectile movement and damage
          if (!g.stressTest) {
            for (let i = g.projectiles.length - 1; i >= 0; i--) {
              const p = g.projectiles[i];

              if (p.target.hp <= 0 || p.target.progress >= 1) {
                g.projectiles.splice(i, 1);
                continue;
              }

              const target = p.target;

              const dx = target.x - p.x;
              const dy = target.y - p.y;
              const d = Math.hypot(dx, dy);

              if (d < 9) {
                p.target.hp -= p.damage;

                if (p.slow) {
                  p.target.slow = 1.2;
                }

                if (p.target.hp <= 0) {
                  g.gold += p.target.reward;
                  g.score += Math.round(p.target.reward * 10);

                  setGold(g.gold);
                  setScore(g.score);
                }

                g.projectiles.splice(i, 1);
              } else {
                p.x += (dx / d) * p.speed * dt;
                p.y += (dy / d) * p.speed * dt;
              }
            }
          }


          // Check wave completion
          if (
            g.waveActive &&
            g.spawnLeft === 0 &&
            g.enemies.length === 0
          ) {
            g.waveActive = false;

            if (!g.stressTest) {
              g.gold += 35 + g.wave * 5;
              setGold(g.gold);
            }

            setMessage(
              g.stressTest
                ? "Stress test completed."
                : g.wave >= 50
                  ? "Victory! You defended all 50 waves."
                  : `Wave ${g.wave} cleared. Bonus credits awarded.`
            );

            if (g.wave >= 50 && !g.stressTest) {
              setGameState("won");
            }

            if (g.stressTest) {
              setGameState("ready");
            }
          }
        }
      }

      // Render battlefield
      draw();

      // Update statistics
      if (g.frame % 10 === 0) {
        setEnemyCount(g.enemies.length);
        setProjectileCount(g.projectiles.length);

        g.fpsFrames += 10;

        if (now - g.fpsTime >= 500) {
          setFps(
            Math.round(
              (g.fpsFrames * 1000) / (now - g.fpsTime)
            )
          );

          g.fpsFrames = 0;
          g.fpsTime = now;
        }
      }

      animationId = requestAnimationFrame(loop);
    };

    animationId = requestAnimationFrame(loop);

    // Cleanup
    return () => {
      cancelAnimationFrame(animationId);
      observer.disconnect();
      canvas.removeEventListener("click", onClick);
    };
  }, []);

  const selectedDef =
    selectedTower && TOWER_TYPES[selectedTower.type];

  return (
    <main className="game-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">✦</span>
          <div>
            <strong>FORTRESS</strong>
            <small>LAST STAND / DEFENSE COMMAND</small>
          </div>
        </div>

        <div className="top-stats">
          <div className="stat">
            <small>BASE INTEGRITY</small>
            <strong className="health">{health}%</strong>
          </div>

          <div className="stat">
            <small>CREDITS</small>
            <strong className="gold">◈ {gold}</strong>
          </div>

          <div className="stat">
            <small>WAVE</small>
            <strong>
              {wave}
              <span className="muted"> / 50</span>
            </strong>
          </div>

          <div className="stat">
            <small>SCORE</small>
            <strong>{score.toLocaleString()}</strong>
          </div>
        </div>
      </header>

      <section className="intro-row">
        <div>
          <div className="eyebrow">
            TACTICAL DEFENSE SYSTEM <span>● ONLINE</span>
          </div>

          <h1>
            Defend the <em>frontier.</em>
          </h1>

          <p>
            Deploy your defenses. Survive the assault. Protect the last stronghold.
          </p>
        </div>

        <div className="wave-box">
          <small>CURRENT OPERATION</small>

          <strong>
            {String(wave).padStart(2, "0")} <span>/ 50</span>
          </strong>

          <div className="progress">
            <i style={{ width: `${(wave / 50) * 100}%` }} />
          </div>
        </div>
      </section>

      <section className="game-layout">
        <div className="battle-panel">
          <div className="panel-heading">
            <div>
              <span className="live-dot" /> BATTLEFIELD{" "}
              <small>SECTOR 01</small>
            </div>

            <span className="panel-coords">GRID 04 / 09</span>
          </div>

          <div className="canvas-wrap">
            <canvas ref={canvasRef} />

            {gameState === "ready" && (
              <div className="canvas-hint">
                SELECT A TOWER · CLICK AN OPEN TILE TO DEPLOY
              </div>
            )}

            {gameState === "over" && (
              <div className="game-overlay">
                <strong>MISSION FAILED</strong>
                <span>Your stronghold has fallen.</span>
              </div>
            )}

            {gameState === "won" && (
              <div className="game-overlay">
                <strong>SECTOR SECURED</strong>
                <span>All 50 waves defeated. Victory!</span>
              </div>
            )}
          </div>

          <div className="battle-footer">
            <span>
              ENEMIES <b>{enemyCount.toLocaleString()}</b>
            </span>

            <span>
              TOWERS <b>{towerCount} / 100</b>
            </span>

            <span>
              PROJECTILES <b>{projectileCount.toLocaleString()}</b>
            </span>

            <span>
              FPS{" "}
              <b className={fps < 45 ? "warning" : "good"}>
                {fps}
              </b>
            </span>
          </div>

          <div className="message-bar">
            ✦ <span>{message}</span>
          </div>

          <div className="controls-row">
            <button
              className="primary-btn"
              onClick={startWave}
              disabled={gameState === "over" || gameState === "won"}
            >
              ▶ {wave === 0 ? "START FIRST WAVE" : "LAUNCH NEXT WAVE"}
            </button>
            <button
              className="secondary-btn"
              onClick={startStressTest}
            >
              ⚡ RUN STRESS TEST
            </button>

            <button onClick={() => setPaused(!paused)}>
              {paused ? "▶ Resume" : "Ⅱ Pause"}
            </button>

            <button
              onClick={() =>
                setSpeed(speed === 1 ? 2 : speed === 2 ? 3 : 1)
              }
            >
              Speed {speed}×
            </button>

            <button onClick={startGame}>↻ Restart</button>
          </div>
        </div>

        <aside className="side-panel">
          <div className="panel-heading">
            ARSENAL <small>DEFENSE UNITS</small>
          </div>

          <div className="tower-list">
            {Object.entries(TOWER_TYPES).map(([key, t]) => (
              <button
                key={key}
                className={`tower-option ${selectedType === key ? "active" : ""
                  }`}
                onClick={() => {
                  setSelectedType(key);
                  setSelectedTower(null);
                  if (gameRef.current) {
                    gameRef.current.selected = null;
                  }
                }}
              >
                <span
                  className="tower-icon"
                  style={{ color: t.color }}
                >
                  {t.icon}
                </span>

                <span className="tower-info">
                  <strong>{t.name}</strong>
                  <small>
                    {key === "pulse"
                      ? "Balanced rapid-fire"
                      : key === "cannon"
                        ? "Heavy burst damage"
                        : "Slows enemy movement"}
                  </small>
                </span>

                <b>◈ {t.cost}</b>
              </button>
            ))}
          </div>

          <div className="panel-heading section-heading">
            UNIT DETAILS
          </div>

          {selectedTower && selectedDef ? (
            <div className="unit-details">
              <strong>
                {selectedDef.name} · LEVEL {selectedTower.level}
              </strong>

              <span>Damage: {selectedTower.damage}</span>
              <span>Range: {Math.round(selectedTower.range)}</span>
              <span>
                Upgrade: ◈ {Math.round(selectedTower.cost * 0.65)}
              </span>

              <button
                className="primary-btn"
                onClick={upgradeTower}
                disabled={
                  selectedTower.level >= 5 ||
                  gold < selectedTower.cost * 0.65
                }
              >
                ⬆ UPGRADE UNIT
              </button>

              <button className="sell-btn" onClick={sellTower}>
                SELL UNIT · 65% REFUND
              </button>
            </div>
          ) : (
            <div className="empty-details">
              Select a deployed tower on the battlefield to inspect,
              upgrade or sell it.
            </div>
          )}

          <div className="intel-card">
            <div className="intel-title">
              COMMAND INTEL <span>● LIVE</span>
            </div>

            <p>
              Enemies grow stronger with every wave. Build a balanced
              defense and upgrade strategically.
            </p>

            <div className="intel-row">
              <span>Scout / Runner</span>
              <b>Light units</b>
            </div>

            <div className="intel-row">
              <span>Brute / Titan</span>
              <b>Heavy units</b>
            </div>
          </div>
        </aside>
      </section>

      <footer className="footer">
        <span>FORTRESS COMMAND SYSTEM v1.0</span>
        <span>ALL SYSTEMS NOMINAL · DEFEND THE FRONTIER</span>
      </footer>
    </main>
  );
}

export default App;
