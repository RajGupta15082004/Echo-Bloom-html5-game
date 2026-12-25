/* ==========================================================================
   ECHO BLOOM — Original HTML5 Canvas 2D Game
   100% Procedural Vector Art + WebAudio API Synthesizer (No External Assets)
   ========================================================================== */

(() => {
  'use strict';

  const TILE = 64;
  const STORAGE_KEY = 'echo_bloom_save_v1';

  /* ------------------------------------------------------------------------
     1. WEB AUDIO SYNTHESIZER (SFX + Generative Ambient Music)
     ------------------------------------------------------------------------ */
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicTimer = null;
      this.musicStep = 0;
      this.scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.musicTimer) {
        this.startMusicLoop();
      }
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
    }

    playTone(freq, duration, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    playPulse() {
      this.playTone(320, 0.45, 'sine', 0.14, 150);
      this.playTone(640, 0.35, 'triangle', 0.06, 480, 0.03);
    }

    playSilentPulse() {
      this.playTone(140, 0.16, 'sine', 0.08, 95);
    }

    playMirrorReflect() {
      this.playTone(880, 0.32, 'sine', 0.09, 1320);
      this.playTone(1320, 0.25, 'triangle', 0.05, 1760, 0.05);
    }

    playWakeFirefly() {
      this.playTone(523.25, 0.22, 'sine', 0.11);
      this.playTone(659.25, 0.25, 'sine', 0.11, null, 0.07);
      this.playTone(783.99, 0.35, 'triangle', 0.1, null, 0.14);
    }

    playNectar() {
      this.playTone(587.33, 0.18, 'sine', 0.1, 880);
      this.playTone(880, 0.22, 'triangle', 0.07, 1174.66, 0.06);
    }

    playThornHit() {
      this.playTone(155, 0.25, 'sawtooth', 0.1, 68);
      this.playTone(110, 0.22, 'triangle', 0.12, 55, 0.02);
    }

    playGateOpen() {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((n, i) => this.playTone(n, 0.45, 'sine', 0.09, null, i * 0.08));
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => this.playTone(n, 0.5, 'triangle', 0.11, null, i * 0.09));
    }

    playGameOver() {
      const notes = [392.0, 329.63, 261.63, 196.0];
      notes.forEach((n, i) => this.playTone(n, 0.4, 'sine', 0.09, null, i * 0.11));
    }

    playClick() {
      this.playTone(520, 0.08, 'sine', 0.06, 680);
    }

    startMusicLoop() {
      const pattern = [0, 2, 4, 5, 4, 2, 3, 1];
      this.musicTimer = window.setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const idx = pattern[this.musicStep % pattern.length];
        const freq = this.scale[idx] * 0.5;
        this.playTone(freq, 1.6, 'sine', 0.028);
        if (this.musicStep % 2 === 0) {
          const shimmer = this.scale[(idx + 3) % this.scale.length];
          this.playTone(shimmer, 0.9, 'triangle', 0.014, null, 0.25);
        }
        this.musicStep++;
      }, 1150);
    }
  }

  /* ------------------------------------------------------------------------
     2. 15 HAND-DESIGNED LEVELS ACROSS 3 GARDEN ZONES
     Legend:
       # Wall   . Path   P Spawn   F Firefly   N Nectar   T Thorn
       M Mirror S Silent G Moon Gate   X Shadow Moth
       H Horizontal Moving Vine   V Vertical Moving Vine
     ------------------------------------------------------------------------ */
  const ZONES = [
    { name: 'Whispering Glade', accent: '#7ef9ff', drain: 1.05 },
    { name: 'Mirror Hollow', accent: '#69f0ae', drain: 1.25 },
    { name: 'Shadow Sanctum', accent: '#c792ea', drain: 1.4 }
  ];

  const LEVELS = [
    // --- ZONE 1: WHISPERING GLADE (1-5) ---
    {
      zone: 0,
      name: 'First Spark',
      parTime: 22,
      hint: 'Move with WASD / Arrows — Press Space or Click to Pulse',
      map: [
        '###########',
        '#P...F...N#',
        '###.###.###',
        '#...#.....#',
        '#.F.#..G..#',
        '###########'
      ]
    },
    {
      zone: 0,
      name: 'Dewdrop Paths',
      parTime: 28,
      map: [
        '############',
        '#P..#...F..#',
        '#.#.#.####.#',
        '#.#N..#..N.#',
        '#.#####.##.#',
        '#F....#..F.#',
        '#####...##G#',
        '############'
      ]
    },
    {
      zone: 0,
      name: 'Bramble Turn',
      parTime: 32,
      hint: 'Avoid glowing red thorns — they drain your Light!',
      map: [
        '#############',
        '#P...T..F...#',
        '###.###.###.#',
        '#N..#...#N..#',
        '#.###.T.###.#',
        '#F....#...F.#',
        '#####.###.###',
        '#.....G.....#',
        '#############'
      ]
    },
    {
      zone: 0,
      name: 'Petal Labyrinth',
      parTime: 38,
      map: [
        '##############',
        '#P..#...N...F#',
        '#.#.#.######.#',
        '#.#...T..#...#',
        '#.######.#.###',
        '#F..N..#.#..F#',
        '###.##.#.###.#',
        '#...#F.T...#G#',
        '##############'
      ]
    },
    {
      zone: 0,
      name: 'Glade Finale',
      parTime: 44,
      map: [
        '###############',
        '#P...#..F..#N.#',
        '#.###.#.###.#.#',
        '#.#N..T...#.#.#',
        '#.#.#.###.#.#.#',
        '#F..#...#...F.#',
        '###.#.T.#####.#',
        '#N..#..F....#G#',
        '###############'
      ]
    },

    // --- ZONE 2: MIRROR HOLLOW (6-10) ---
    {
      zone: 1,
      name: 'Crystal Echo',
      parTime: 34,
      hint: 'Echo Mirrors reflect your pulse around corners for free!',
      map: [
        '#############',
        '#P...M.....F#',
        '####.#.####.#',
        '#N...#....#.#',
        '#.######.##.#',
        '#F..M....#G.#',
        '####.###.##.#',
        '#....N..F...#',
        '#############'
      ]
    },
    {
      zone: 1,
      name: 'Creeping Vines',
      parTime: 38,
      hint: 'Watch for moving thorn vines patrolling the corridors!',
      map: [
        '##############',
        '#P....H.....F#',
        '###.######.###',
        '#N..#....#..N#',
        '#.#.#.M..#.#.#',
        '#F#...H....#F#',
        '#.######.###.#',
        '#....T...#..G#',
        '##############'
      ]
    },
    {
      zone: 1,
      name: 'Prism Crossing',
      parTime: 42,
      map: [
        '###############',
        '#P..M..#..F..N#',
        '###.##.#.####.#',
        '#F..#..H....#.#',
        '#.###.#####.#.#',
        '#N..#..M..#V#.#',
        '###.#.###.#.#.#',
        '#F..T...#...#G#',
        '###############'
      ]
    },
    {
      zone: 1,
      name: 'Hushed Mist',
      parTime: 44,
      hint: 'Purple Silent Zones block your echo pulse while inside.',
      map: [
        '###############',
        '#P...#..S..#F.#',
        '#.##.#.SSS.#.##',
        '#N.#...S...#..#',
        '##.#######.##.#',
        '#F..M..#..H..N#',
        '#.####.#.####.#',
        '#....F.#....G.#',
        '###############'
      ]
    },
    {
      zone: 1,
      name: 'Hollow Heart',
      parTime: 52,
      map: [
        '################',
        '#P..M..#..F...N#',
        '###.##.#.#####.#',
        '#F..#..H.....#.#',
        '#.###.SSS.##.#.#',
        '#N..#.SFS.#V.#.#',
        '###.#.SSS.##.#.#',
        '#F..M..T..#..#G#',
        '################'
      ]
    },

    // --- ZONE 3: SHADOW SANCTUM (11-15) ---
    {
      zone: 2,
      name: 'The Shy Moth',
      parTime: 42,
      hint: 'Shadow Moths drift toward your last pulse — pulse wisely!',
      map: [
        '##############',
        '#P...#...F..N#',
        '#.##.#.#####.#',
        '#..#...X...#.#',
        '##.#######.#.#',
        '#F..N..#...#.#',
        '#.####.#.###.#',
        '#....F.#...G.#',
        '##############'
      ]
    },
    {
      zone: 2,
      name: 'Decoy Reflections',
      parTime: 46,
      map: [
        '###############',
        '#P..M..#..F..N#',
        '###.##.#.####.#',
        '#F..#..X....#.#',
        '#.###.#####.#.#',
        '#N..#..M..#F#.#',
        '###.#.###.#.#.#',
        '#...T...#...#G#',
        '###############'
      ]
    },
    {
      zone: 2,
      name: 'Veil of Silence',
      parTime: 48,
      map: [
        '###############',
        '#P...#..SSS..F#',
        '#.##.#..S.S.#.#',
        '#N.#...X....#.#',
        '##.#####.##.#.#',
        '#F..M..#..H..N#',
        '#.####.#.####.#',
        '#....F.#....G.#',
        '###############'
      ]
    },
    {
      zone: 2,
      name: 'Twin Shadows',
      parTime: 54,
      map: [
        '################',
        '#P...#..F...#N.#',
        '#.##.#.####.#.##',
        '#..#..X...#.#..#',
        '##.######.#.##.#',
        '#F..N..#..H..F.#',
        '#.####.#.#####.#',
        '#...X..#..F..#G#',
        '################'
      ]
    },
    {
      zone: 2,
      name: 'Sanctum Bloom',
      parTime: 65,
      map: [
        '#################',
        '#P..M..#..F..#N.#',
        '###.##.#.###.#.##',
        '#F..#..H...#.#..#',
        '#.###.SSS.##.##.#',
        '#N..#.SFS..X..F.#',
        '###.#.SSS.###.#.#',
        '#F..M..X..#..F#G#',
        '#################'
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     3. PERSISTENCE (localStorage)
     ------------------------------------------------------------------------ */
  function loadSave() {
    const fallback = { unlocked: 1, stars: {}, bestScores: {}, muted: false };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        unlocked: Math.max(1, Math.min(LEVELS.length, parsed.unlocked || 1)),
        stars: parsed.stars || {},
        bestScores: parsed.bestScores || {},
        muted: Boolean(parsed.muted)
      };
    } catch {
      return fallback;
    }
  }

  function writeSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  /* ------------------------------------------------------------------------
     4. MAIN GAME CONTROLLER
     ------------------------------------------------------------------------ */
  class EchoBloomGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.audio = new AudioEngine();
      this.save = loadSave();
      this.audio.setMuted(this.save.muted);

      this.state = 'title'; // title | playing | paused | complete | gameover
      this.currentLevelIdx = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      this.keys = new Set();
      this.joy = { active: false, dx: 0, dy: 0, touchId: null };
      this.isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

      // Level runtime state
      this.grid = [];
      this.rows = 0;
      this.cols = 0;
      this.tileReveal = [];
      this.flowers = [];
      this.pollen = [];
      this.particles = [];
      this.pulses = [];
      this.fireflies = [];
      this.nectars = [];
      this.thorns = [];
      this.movingVines = [];
      this.mirrors = [];
      this.silentTiles = [];
      this.moths = [];
      this.gate = null;
      this.player = null;
      this.camera = { x: 0, y: 0, shake: 0 };
      this.elapsed = 0;
      this.pulseCount = 0;
      this.promptTimer = 0;
      this.hasPulsedOnce = false;
      this.gateOpenedAnnounced = false;

      // Title demo state
      this.demoTime = 0;
      this.demoPulses = [];
      this.demoFlowers = [];
      this.initDemoScene();

      this.cacheDOM();
      this.bindEvents();
      this.resize();
      this.updateTitleProgress();
      this.updateMuteButtons();

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    cacheDOM() {
      this.dom = {
        hud: document.getElementById('hud'),
        hudZone: document.getElementById('hud-zone'),
        hudLevel: document.getElementById('hud-level'),
        hudLightFill: document.getElementById('hud-light-fill'),
        hudLightText: document.getElementById('hud-light-text'),
        hudFireflies: document.getElementById('hud-fireflies'),
        prompt: document.getElementById('prompt-banner'),
        touchControls: document.getElementById('touch-controls'),
        joyZone: document.getElementById('joystick-zone'),
        joyKnob: document.getElementById('joystick-knob'),
        btnTouchPulse: document.getElementById('btn-touch-pulse'),

        screenTitle: document.getElementById('screen-title'),
        screenHowto: document.getElementById('screen-howto'),
        screenLevels: document.getElementById('screen-levels'),
        screenPause: document.getElementById('screen-pause'),
        screenComplete: document.getElementById('screen-complete'),
        screenGameover: document.getElementById('screen-gameover'),

        titleProgress: document.getElementById('title-progress-summary'),
        btnTitleMute: document.getElementById('btn-title-mute'),
        btnMute: document.getElementById('btn-mute'),
        btnPause: document.getElementById('btn-pause'),

        levelZones: document.getElementById('level-zones-container'),
        levelsStarTotal: document.getElementById('levels-star-total'),
        pauseLevelLabel: document.getElementById('pause-level-label'),

        completeTitle: document.getElementById('complete-title'),
        completeStars: document.getElementById('complete-stars'),
        statScore: document.getElementById('stat-score'),
        statLight: document.getElementById('stat-light'),
        statTime: document.getElementById('stat-time'),
        btnNextLevel: document.getElementById('btn-next-level')
      };
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());

      // Keyboard
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
          e.preventDefault();
        }
        const k = e.key.toLowerCase();
        this.keys.add(k);

        if (k === 'm') {
          this.toggleMute();
          return;
        }
        if (k === 'escape' || k === 'p') {
          if (this.state === 'playing') this.pauseGame();
          else if (this.state === 'paused') this.resumeGame();
          return;
        }
        if (k === 'r' && (this.state === 'playing' || this.state === 'gameover')) {
          this.startLevel(this.currentLevelIdx);
          return;
        }
        if ((k === ' ' || e.code === 'Space') && this.state === 'playing') {
          this.audio.init();
          this.triggerPlayerPulse();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.key.toLowerCase());
      });

      // Mouse click on canvas -> Echo Pulse
      this.canvas.addEventListener('pointerdown', (e) => {
        if (this.state !== 'playing') return;
        if (e.pointerType === 'touch') return; // Touch uses dedicated controls
        this.audio.init();
        this.triggerPlayerPulse();
      });

      // Touch Joystick
      this.dom.joyZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.audio.init();
        const t = e.changedTouches[0];
        this.joy.active = true;
        this.joy.touchId = t.identifier;
        this.updateJoystick(t.clientX, t.clientY);
      }, { passive: false });

      this.dom.joyZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this.joy.touchId) {
            this.updateJoystick(t.clientX, t.clientY);
          }
        }
      }, { passive: false });

      const endJoy = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this.joy.touchId) {
            this.joy.active = false;
            this.joy.dx = 0;
            this.joy.dy = 0;
            this.joy.touchId = null;
            this.dom.joyKnob.style.transform = 'translate(0px, 0px)';
          }
        }
      };
      this.dom.joyZone.addEventListener('touchend', endJoy);
      this.dom.joyZone.addEventListener('touchcancel', endJoy);

      this.dom.btnTouchPulse.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.audio.init();
        if (this.state === 'playing') this.triggerPlayerPulse();
      }, { passive: false });

      // UI Buttons
      document.getElementById('btn-play').addEventListener('click', () => {
        this.audio.init();
        this.audio.playClick();
        this.startLevel(Math.min(this.save.unlocked - 1, LEVELS.length - 1));
      });

      document.getElementById('btn-levels').addEventListener('click', () => {
        this.audio.init();
        this.audio.playClick();
        this.openLevelSelect();
      });

      document.getElementById('btn-howto').addEventListener('click', () => {
        this.audio.init();
        this.audio.playClick();
        this.showOnlyScreen(this.dom.screenHowto);
      });

      document.getElementById('btn-howto-close').addEventListener('click', () => {
        this.audio.playClick();
        this.showOnlyScreen(this.dom.screenTitle);
      });

      document.getElementById('btn-levels-back').addEventListener('click', () => {
        this.audio.playClick();
        this.showOnlyScreen(this.dom.screenTitle);
      });

      this.dom.btnTitleMute.addEventListener('click', () => {
        this.audio.init();
        this.toggleMute();
      });

      this.dom.btnMute.addEventListener('click', () => {
        this.audio.init();
        this.toggleMute();
      });

      this.dom.btnPause.addEventListener('click', () => {
        this.audio.playClick();
        if (this.state === 'playing') this.pauseGame();
      });

      document.getElementById('btn-resume').addEventListener('click', () => {
        this.audio.playClick();
        this.resumeGame();
      });

      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.currentLevelIdx);
      });

      document.getElementById('btn-pause-levels').addEventListener('click', () => {
        this.audio.playClick();
        this.openLevelSelect();
      });

      document.getElementById('btn-pause-title').addEventListener('click', () => {
        this.audio.playClick();
        this.goToTitle();
      });

      this.dom.btnNextLevel.addEventListener('click', () => {
        this.audio.playClick();
        if (this.currentLevelIdx + 1 < LEVELS.length) {
          this.startLevel(this.currentLevelIdx + 1);
        } else {
          this.openLevelSelect();
        }
      });

      document.getElementById('btn-complete-replay').addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.currentLevelIdx);
      });

      document.getElementById('btn-complete-levels').addEventListener('click', () => {
        this.audio.playClick();
        this.openLevelSelect();
      });

      document.getElementById('btn-retry').addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.currentLevelIdx);
      });

      document.getElementById('btn-gameover-levels').addEventListener('click', () => {
        this.audio.playClick();
        this.openLevelSelect();
      });

      document.getElementById('btn-gameover-title').addEventListener('click', () => {
        this.audio.playClick();
        this.goToTitle();
      });
    }

    updateJoystick(clientX, clientY) {
      const rect = this.dom.joyZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = 42;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      this.joy.dx = dx / maxR;
      this.joy.dy = dy / maxR;
      this.dom.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    toggleMute() {
      this.save.muted = !this.save.muted;
      this.audio.setMuted(this.save.muted);
      writeSave(this.save);
      this.updateMuteButtons();
    }

    updateMuteButtons() {
      this.dom.btnMute.textContent = this.save.muted ? '🔇' : '🔊';
      this.dom.btnTitleMute.textContent = this.save.muted ? 'Sound: Off' : 'Sound: On';
    }

    getTotalStars() {
      return Object.values(this.save.stars).reduce((acc, v) => acc + (v || 0), 0);
    }

    updateTitleProgress() {
      const total = this.getTotalStars();
      this.dom.titleProgress.textContent = `${total} / ${LEVELS.length * 3} ★ Collected`;
    }

    showOnlyScreen(screenEl) {
      const all = [
        this.dom.screenTitle,
        this.dom.screenHowto,
        this.dom.screenLevels,
        this.dom.screenPause,
        this.dom.screenComplete,
        this.dom.screenGameover
      ];
      all.forEach((el) => el.classList.add('hidden'));
      if (screenEl) screenEl.classList.remove('hidden');
    }

    goToTitle() {
      this.state = 'title';
      this.dom.hud.classList.add('hidden');
      this.dom.touchControls.classList.add('hidden');
      this.dom.prompt.classList.add('hidden');
      this.updateTitleProgress();
      this.showOnlyScreen(this.dom.screenTitle);
    }

    openLevelSelect() {
      this.state = 'title';
      this.dom.hud.classList.add('hidden');
      this.dom.touchControls.classList.add('hidden');
      this.dom.prompt.classList.add('hidden');
      this.dom.levelsStarTotal.textContent = `${this.getTotalStars()} / ${LEVELS.length * 3} ★`;

      const container = this.dom.levelZones;
      container.innerHTML = '';

      ZONES.forEach((zone, zIdx) => {
        const block = document.createElement('div');
        block.className = 'zone-block';
        const heading = document.createElement('h3');
        heading.textContent = `Zone ${zIdx + 1} — ${zone.name}`;
        heading.style.color = zone.accent;
        block.appendChild(heading);

        const grid = document.createElement('div');
        grid.className = 'zone-grid';

        for (let i = 0; i < 5; i++) {
          const lvlIdx = zIdx * 5 + i;
          const lvlNum = lvlIdx + 1;
          const unlocked = lvlNum <= this.save.unlocked;
          const earned = this.save.stars[lvlNum] || 0;

          const btn = document.createElement('button');
          btn.className = 'level-btn';
          btn.disabled = !unlocked;
          btn.title = LEVELS[lvlIdx].name;

          const numSpan = document.createElement('span');
          numSpan.className = 'level-num';
          numSpan.textContent = unlocked ? String(lvlNum) : '🔒';

          const starSpan = document.createElement('span');
          starSpan.className = 'level-stars';
          starSpan.innerHTML = [1, 2, 3]
            .map((s) => `<span class="${s <= earned ? '' : 'dim'}">★</span>`)
            .join('');

          btn.appendChild(numSpan);
          btn.appendChild(starSpan);

          if (unlocked) {
            btn.addEventListener('click', () => {
              this.audio.init();
              this.audio.playClick();
              this.startLevel(lvlIdx);
            });
          }
          grid.appendChild(btn);
        }

        block.appendChild(grid);
        container.appendChild(block);
      });

      this.showOnlyScreen(this.dom.screenLevels);
    }

    showPrompt(text, duration = 4.2) {
      this.dom.prompt.textContent = text;
      this.dom.prompt.classList.remove('hidden');
      this.promptTimer = duration;
    }

    /* ----------------------------------------------------------------------
       5. LEVEL LOADING
       ---------------------------------------------------------------------- */
    startLevel(idx) {
      this.currentLevelIdx = idx;
      const def = LEVELS[idx];
      const zone = ZONES[def.zone];

      this.grid = def.map.map((row) => row.split(''));
      this.rows = this.grid.length;
      this.cols = this.grid[0].length;
      this.tileReveal = Array.from({ length: this.rows }, () => new Float32Array(this.cols));

      this.flowers = [];
      this.particles = [];
      this.pulses = [];
      this.fireflies = [];
      this.nectars = [];
      this.thorns = [];
      this.movingVines = [];
      this.mirrors = [];
      this.silentTiles = [];
      this.moths = [];
      this.gate = null;
      this.elapsed = 0;
      this.pulseCount = 0;
      this.hasPulsedOnce = false;
      this.gateOpenedAnnounced = false;

      let spawnX = TILE * 1.5;
      let spawnY = TILE * 1.5;

      const flowerColors = ['#7ef9ff', '#ff79c6', '#ffe27a', '#69f0ae', '#c792ea'];

      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const ch = this.grid[r][c];
          const cx = (c + 0.5) * TILE;
          const cy = (r + 0.5) * TILE;

          if (ch === 'P') {
            spawnX = cx;
            spawnY = cy;
            this.grid[r][c] = '.';
          } else if (ch === 'F') {
            this.fireflies.push({
              x: cx,
              y: cy,
              homeX: cx,
              homeY: cy,
              awake: false,
              reveal: 0,
              bobPhase: (r * 7 + c * 13) % 6.28
            });
            this.grid[r][c] = '.';
          } else if (ch === 'N') {
            this.nectars.push({
              x: cx,
              y: cy,
              collected: false,
              reveal: 0,
              phase: (r + c) * 0.9
            });
            this.grid[r][c] = '.';
          } else if (ch === 'T') {
            this.thorns.push({ x: cx, y: cy, r: 19, reveal: 0 });
            this.grid[r][c] = '.';
          } else if (ch === 'M') {
            this.mirrors.push({ x: cx, y: cy, r: 17, reveal: 0, glow: 0 });
            this.grid[r][c] = '.';
          } else if (ch === 'S') {
            this.silentTiles.push({ r, c, x: cx, y: cy, reveal: 0 });
            this.grid[r][c] = '.';
          } else if (ch === 'G') {
            this.gate = { x: cx, y: cy, r: 24, reveal: 0, open: false, openAnim: 0 };
            this.grid[r][c] = '.';
          } else if (ch === 'X') {
            this.moths.push({
              x: cx,
              y: cy,
              vx: 0,
              vy: 0,
              targetX: cx,
              targetY: cy,
              alertTimer: 0,
              reveal: 0,
              wingPhase: Math.random() * 6.28
            });
            this.grid[r][c] = '.';
          } else if (ch === 'H' || ch === 'V') {
            this.movingVines.push({
              x: cx,
              y: cy,
              axis: ch,
              dir: 1,
              speed: 78,
              r: 17,
              reveal: 0
            });
            this.grid[r][c] = '.';
          }

          // Deterministic decorative neon flowers along walls
          if (ch === '#') {
            const hash = (r * 31 + c * 17 + idx * 13) % 10;
            if (hash < 4) {
              this.flowers.push({
                r,
                c,
                x: cx + ((hash - 2) * 8),
                y: cy + (((r + c) % 3) - 1) * 9,
                size: 5 + (hash % 4) * 2,
                petals: 5 + (hash % 2),
                color: flowerColors[(r + c + idx) % flowerColors.length]
              });
            }
          }
        }
      }

      this.player = {
        x: spawnX,
        y: spawnY,
        vx: 0,
        vy: 0,
        r: 13,
        light: 100,
        maxLight: 100,
        pulseCooldown: 0,
        invuln: 0,
        trail: [],
        wingPhase: 0,
        facing: 0
      };

      // Ambient pollen particles
      this.pollen = [];
      const worldW = this.cols * TILE;
      const worldH = this.rows * TILE;
      for (let i = 0; i < 42; i++) {
        this.pollen.push({
          x: Math.random() * worldW,
          y: Math.random() * worldH,
          vx: (Math.random() - 0.5) * 12,
          vy: (Math.random() - 0.5) * 12,
          size: 1.2 + Math.random() * 2.2,
          phase: Math.random() * 6.28
        });
      }

      this.camera.x = spawnX;
      this.camera.y = spawnY;
      this.camera.shake = 0;

      // Reveal starting area gently so player isn't confused in frame 1
      this.spawnPulse(spawnX, spawnY, 175, 0, '#7ef9ff', true);

      // Update HUD
      this.dom.hudZone.textContent = zone.name;
      this.dom.hudLevel.textContent = `Level ${idx + 1} · ${def.name}`;
      this.dom.hud.classList.remove('hidden');
      if (this.isTouchDevice) {
        this.dom.touchControls.classList.remove('hidden');
      } else {
        this.dom.touchControls.classList.add('hidden');
      }

      this.showOnlyScreen(null);
      this.state = 'playing';
      this.updateHUD();

      if (def.hint) {
        this.showPrompt(def.hint, 5.5);
      } else {
        this.dom.prompt.classList.add('hidden');
      }
    }

    pauseGame() {
      this.state = 'paused';
      const def = LEVELS[this.currentLevelIdx];
      this.dom.pauseLevelLabel.textContent = `Level ${this.currentLevelIdx + 1} — ${def.name}`;
      this.showOnlyScreen(this.dom.screenPause);
    }

    resumeGame() {
      this.showOnlyScreen(null);
      this.state = 'playing';
    }

    /* ----------------------------------------------------------------------
       6. ECHO PULSE SYSTEM
       ---------------------------------------------------------------------- */
    isPlayerInSilentZone() {
      const pr = Math.floor(this.player.y / TILE);
      const pc = Math.floor(this.player.x / TILE);
      return this.silentTiles.some((s) => s.r === pr && s.c === pc);
    }

    triggerPlayerPulse() {
      const p = this.player;
      if (p.pulseCooldown > 0 || p.light <= 1) return;

      if (this.isPlayerInSilentZone()) {
        p.pulseCooldown = 0.25;
        this.audio.playSilentPulse();
        this.spawnParticles(p.x, p.y, '#c792ea', 8, 55);
        this.showPrompt('Silent Zone — echoes cannot travel here!', 2.2);
        return;
      }

      const cost = 8.5;
      p.light = Math.max(0, p.light - cost);
      p.pulseCooldown = 0.34;
      this.pulseCount++;

      this.audio.playPulse();
      this.spawnPulse(p.x, p.y, 370, 0, '#7ef9ff', false);
      this.spawnParticles(p.x, p.y, '#7ef9ff', 10, 85);

      // Alert Shadow Moths to the pulse origin
      for (const moth of this.moths) {
        moth.targetX = p.x;
        moth.targetY = p.y;
        moth.alertTimer = 5.5;
      }

      if (this.currentLevelIdx === 0 && !this.hasPulsedOnce) {
        this.hasPulsedOnce = true;
        this.showPrompt('Wake every sleeping firefly, then reach the Moon Gate!', 4.5);
      }
    }

    spawnPulse(x, y, maxR, bounces, color, silent) {
      this.pulses.push({
        x,
        y,
        r: 12,
        maxR,
        speed: 420,
        bounces,
        color,
        silent,
        hitMirrors: new Set()
      });
    }

    spawnParticles(x, y, color, count, speed = 110) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          size: 2 + Math.random() * 3,
          color
        });
      }
    }

    /* ----------------------------------------------------------------------
       7. UPDATE LOOP
       ---------------------------------------------------------------------- */
    loop(now) {
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;

      if (this.state === 'playing') {
        this.updatePlaying(dt);
        this.renderPlaying();
      } else if (this.state === 'paused' || this.state === 'complete' || this.state === 'gameover') {
        this.renderPlaying();
      } else {
        this.updateDemo(dt);
        this.renderDemo();
      }

      requestAnimationFrame((t) => this.loop(t));
    }

    updatePlaying(dt) {
      this.elapsed += dt;
      const p = this.player;
      const def = LEVELS[this.currentLevelIdx];
      const zone = ZONES[def.zone];

      if (this.promptTimer > 0) {
        this.promptTimer -= dt;
        if (this.promptTimer <= 0) {
          this.dom.prompt.classList.add('hidden');
        }
      }

      // Passive light drain
      p.light = Math.max(0, p.light - zone.drain * dt);
      if (p.pulseCooldown > 0) p.pulseCooldown -= dt;
      if (p.invuln > 0) p.invuln -= dt;

      if (p.light <= 0) {
        this.triggerGameOver();
        return;
      }

      // Input vector
      let ix = 0;
      let iy = 0;
      if (this.keys.has('w') || this.keys.has('arrowup')) iy -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) iy += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;

      if (this.joy.active) {
        ix += this.joy.dx;
        iy += this.joy.dy;
      }

      const mag = Math.hypot(ix, iy);
      if (mag > 1) {
        ix /= mag;
        iy /= mag;
      }

      const speed = 225;
      const accel = 11;
      p.vx += (ix * speed - p.vx) * Math.min(1, accel * dt);
      p.vy += (iy * speed - p.vy) * Math.min(1, accel * dt);

      if (Math.hypot(p.vx, p.vy) > 12) {
        p.facing = Math.atan2(p.vy, p.vx);
      }
      p.wingPhase += dt * (10 + Math.hypot(p.vx, p.vy) * 0.06);

      // Move with wall sliding collision
      this.moveCircleWithWalls(p, p.vx * dt, p.vy * dt);

      // Glow trail
      p.trail.push({ x: p.x, y: p.y, life: 0.35 });
      for (let i = p.trail.length - 1; i >= 0; i--) {
        p.trail[i].life -= dt;
        if (p.trail[i].life <= 0) p.trail.splice(i, 1);
      }

      // Camera follow with slight look-ahead
      const targetCamX = p.x + p.vx * 0.18;
      const targetCamY = p.y + p.vy * 0.18;
      this.camera.x += (targetCamX - this.camera.x) * Math.min(1, 6.5 * dt);
      this.camera.y += (targetCamY - this.camera.y) * Math.min(1, 6.5 * dt);
      if (this.camera.shake > 0) this.camera.shake = Math.max(0, this.camera.shake - dt * 28);

      // Decay tile reveal
      const decay = dt * 0.3;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          if (this.tileReveal[r][c] > 0) {
            this.tileReveal[r][c] = Math.max(0, this.tileReveal[r][c] - decay);
          }
        }
      }

      // Update pulses & reveal entities
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const pulse = this.pulses[i];
        pulse.r += pulse.speed * dt;
        this.applyPulseReveal(pulse);
        if (pulse.r >= pulse.maxR) {
          this.pulses.splice(i, 1);
        }
      }

      // Update Fireflies
      let awakeCount = 0;
      for (let i = 0; i < this.fireflies.length; i++) {
        const f = this.fireflies[i];
        f.bobPhase += dt * 3.2;
        if (f.reveal > 0) f.reveal = Math.max(0, f.reveal - decay);

        if (!f.awake) {
          if (Math.hypot(p.x - f.x, p.y - f.y) < p.r + 22) {
            f.awake = true;
            this.audio.playWakeFirefly();
            this.spawnParticles(f.x, f.y, '#ffe27a', 20, 140);
            this.spawnParticles(f.x, f.y, '#7ef9ff', 10, 95);
          }
        } else {
          awakeCount++;
          // Orbit gently behind player
          const orbitAngle = this.elapsed * 2.2 + i * 2.1;
          const ox = p.x - Math.cos(p.facing) * 26 + Math.cos(orbitAngle) * 18;
          const oy = p.y - Math.sin(p.facing) * 26 + Math.sin(orbitAngle) * 18;
          f.x += (ox - f.x) * Math.min(1, 5.5 * dt);
          f.y += (oy - f.y) * Math.min(1, 5.5 * dt);
        }
      }

      // Update Nectar drops
      for (const n of this.nectars) {
        if (n.collected) continue;
        n.phase += dt * 3.5;
        if (n.reveal > 0) n.reveal = Math.max(0, n.reveal - decay);
        if (Math.hypot(p.x - n.x, p.y - n.y) < p.r + 18) {
          n.collected = true;
          p.light = Math.min(p.maxLight, p.light + 28);
          this.audio.playNectar();
          this.spawnParticles(n.x, n.y, '#69f0ae', 16, 120);
        }
      }

      // Update Static Thorns
      for (const t of this.thorns) {
        if (t.reveal > 0) t.reveal = Math.max(0, t.reveal - decay);
        if (p.invuln <= 0 && Math.hypot(p.x - t.x, p.y - t.y) < p.r + t.r - 3) {
          this.damagePlayer(t.x, t.y, 18);
        }
      }

      // Update Moving Thorn Vines
      for (const v of this.movingVines) {
        if (v.reveal > 0) v.reveal = Math.max(0, v.reveal - decay);
        const step = v.speed * v.dir * dt;
        const nx = v.axis === 'H' ? v.x + step : v.x;
        const ny = v.axis === 'V' ? v.y + step : v.y;
        if (this.isWallAt(nx + (v.axis === 'H' ? Math.sign(v.dir) * v.r : 0), ny + (v.axis === 'V' ? Math.sign(v.dir) * v.r : 0))) {
          v.dir *= -1;
        } else {
          v.x = nx;
          v.y = ny;
        }
        if (p.invuln <= 0 && Math.hypot(p.x - v.x, p.y - v.y) < p.r + v.r - 2) {
          this.damagePlayer(v.x, v.y, 18);
        }
      }

      // Update Mirrors & Silent Tiles
      for (const m of this.mirrors) {
        if (m.reveal > 0) m.reveal = Math.max(0, m.reveal - decay);
        if (m.glow > 0) m.glow = Math.max(0, m.glow - dt * 1.6);
      }
      for (const s of this.silentTiles) {
        if (s.reveal > 0) s.reveal = Math.max(0, s.reveal - decay);
      }

      // Update Shadow Moths
      for (const moth of this.moths) {
        moth.wingPhase += dt * 14;
        if (moth.reveal > 0) moth.reveal = Math.max(0, moth.reveal - decay);
        if (moth.alertTimer > 0) {
          moth.alertTimer -= dt;
          const dx = moth.targetX - moth.x;
          const dy = moth.targetY - moth.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const spd = 92;
            moth.vx = (dx / dist) * spd;
            moth.vy = (dy / dist) * spd;
            this.moveCircleWithWalls({ x: moth.x, y: moth.y, r: 14 }, moth.vx * dt, moth.vy * dt, moth);
          }
        }
        if (p.invuln <= 0 && Math.hypot(p.x - moth.x, p.y - moth.y) < p.r + 15) {
          this.damagePlayer(moth.x, moth.y, 20);
        }
      }

      // Update Moon Gate
      if (this.gate) {
        if (this.gate.reveal > 0) this.gate.reveal = Math.max(0, this.gate.reveal - decay);
        const allAwake = awakeCount === this.fireflies.length;
        if (allAwake && !this.gate.open) {
          this.gate.open = true;
          this.audio.playGateOpen();
          this.spawnParticles(this.gate.x, this.gate.y, '#c792ea', 26, 150);
          if (!this.gateOpenedAnnounced) {
            this.gateOpenedAnnounced = true;
            this.showPrompt('All fireflies awake! Reach the glowing Moon Gate!', 4.2);
          }
        }
        if (this.gate.open) {
          this.gate.openAnim = Math.min(1, this.gate.openAnim + dt * 2.5);
          if (Math.hypot(p.x - this.gate.x, p.y - this.gate.y) < p.r + this.gate.r) {
            this.completeLevel();
            return;
          }
        }
      }

      // Update Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      // Update Pollen
      const worldW = this.cols * TILE;
      const worldH = this.rows * TILE;
      for (const pl of this.pollen) {
        pl.phase += dt * 1.8;
        pl.x = (pl.x + pl.vx * dt + worldW) % worldW;
        pl.y = (pl.y + pl.vy * dt + worldH) % worldH;
      }

      this.updateHUD(awakeCount);
    }

    damagePlayer(srcX, srcY, amount) {
      const p = this.player;
      p.light = Math.max(0, p.light - amount);
      p.invuln = 1.0;
      const ang = Math.atan2(p.y - srcY, p.x - srcX);
      p.vx = Math.cos(ang) * 280;
      p.vy = Math.sin(ang) * 280;
      this.camera.shake = 10;
      this.audio.playThornHit();
      this.spawnParticles(p.x, p.y, '#ff5252', 16, 130);
    }

    applyPulseReveal(pulse) {
      const band = 26;
      const minR = Math.max(0, pulse.r - band);
      const maxR = pulse.r + band;

      // Tiles
      const c0 = Math.max(0, Math.floor((pulse.x - maxR) / TILE));
      const c1 = Math.min(this.cols - 1, Math.floor((pulse.x + maxR) / TILE));
      const r0 = Math.max(0, Math.floor((pulse.y - maxR) / TILE));
      const r1 = Math.min(this.rows - 1, Math.floor((pulse.y + maxR) / TILE));

      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const cx = (c + 0.5) * TILE;
          const cy = (r + 0.5) * TILE;
          const d = Math.hypot(cx - pulse.x, cy - pulse.y);
          if (d >= minR && d <= maxR) {
            this.tileReveal[r][c] = 1;
          }
        }
      }

      const touchList = (list) => {
        for (const item of list) {
          const d = Math.hypot(item.x - pulse.x, item.y - pulse.y);
          if (d >= minR && d <= maxR) item.reveal = 1;
        }
      };

      touchList(this.fireflies);
      touchList(this.nectars);
      touchList(this.thorns);
      touchList(this.movingVines);
      touchList(this.silentTiles);
      touchList(this.moths);
      if (this.gate) {
        const d = Math.hypot(this.gate.x - pulse.x, this.gate.y - pulse.y);
        if (d >= minR && d <= maxR) this.gate.reveal = 1;
      }

      // Echo Mirrors reflect pulse!
      for (const m of this.mirrors) {
        const d = Math.hypot(m.x - pulse.x, m.y - pulse.y);
        if (d >= minR && d <= maxR) {
          m.reveal = 1;
          if (pulse.bounces < 2 && !pulse.hitMirrors.has(m)) {
            pulse.hitMirrors.add(m);
            m.glow = 1;
            this.audio.playMirrorReflect();
            this.spawnParticles(m.x, m.y, '#ffe27a', 12, 100);
            const reflected = {
              x: m.x,
              y: m.y,
              r: 14,
              maxR: 300,
              speed: 440,
              bounces: pulse.bounces + 1,
              color: '#ffe27a',
              silent: false,
              hitMirrors: new Set([m])
            };
            this.pulses.push(reflected);
          }
        }
      }
    }

    isWallAt(x, y) {
      const c = Math.floor(x / TILE);
      const r = Math.floor(y / TILE);
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return true;
      return this.grid[r][c] === '#';
    }

    moveCircleWithWalls(entity, dx, dy, writeTarget = entity) {
      const r = entity.r;
      const tryMove = (nx, ny) => {
        const pts = [
          [nx - r, ny - r],
          [nx + r, ny - r],
          [nx - r, ny + r],
          [nx + r, ny + r]
        ];
        return !pts.some(([px, py]) => this.isWallAt(px, py));
      };

      if (tryMove(entity.x + dx, entity.y)) {
        writeTarget.x = entity.x + dx;
      }
      if (tryMove(writeTarget.x, entity.y + dy)) {
        writeTarget.y = entity.y + dy;
      }
    }

    updateHUD(awakeCount = 0) {
      const pct = Math.round(this.player.light);
      this.dom.hudLightFill.style.width = `${pct}%`;
      this.dom.hudLightFill.classList.toggle('low', pct <= 25);
      this.dom.hudLightText.textContent = `${pct}%`;
      this.dom.hudFireflies.textContent = `${awakeCount} / ${this.fireflies.length}`;
    }

    completeLevel() {
      this.state = 'complete';
      this.audio.playLevelComplete();

      const def = LEVELS[this.currentLevelIdx];
      const lightPct = Math.round(this.player.light);
      const timeBonus = Math.max(0, Math.round((def.parTime - this.elapsed) * 25));
      const score = 500 + lightPct * 12 + timeBonus;

      let stars = 1;
      if (lightPct >= 35 && this.elapsed <= def.parTime * 1.45) stars = 2;
      if (lightPct >= 55 && this.elapsed <= def.parTime * 1.1) stars = 3;

      const lvlNum = this.currentLevelIdx + 1;
      this.save.stars[lvlNum] = Math.max(this.save.stars[lvlNum] || 0, stars);
      this.save.bestScores[lvlNum] = Math.max(this.save.bestScores[lvlNum] || 0, score);
      if (lvlNum >= this.save.unlocked && lvlNum < LEVELS.length) {
        this.save.unlocked = lvlNum + 1;
      }
      writeSave(this.save);

      this.dom.completeTitle.textContent =
        lvlNum === LEVELS.length ? 'Garden Mastered!' : `Level ${lvlNum} Complete!`;
      this.dom.statScore.textContent = String(score);
      this.dom.statLight.textContent = `${lightPct}%`;
      this.dom.statTime.textContent = `${this.elapsed.toFixed(1)}s`;

      const starEls = this.dom.completeStars.querySelectorAll('.star');
      starEls.forEach((el, idx) => {
        el.classList.toggle('earned', idx < stars);
      });

      this.dom.btnNextLevel.textContent =
        lvlNum === LEVELS.length ? 'All Levels' : 'Next Level';

      this.showOnlyScreen(this.dom.screenComplete);
    }

    triggerGameOver() {
      this.state = 'gameover';
      this.audio.playGameOver();
      this.showOnlyScreen(this.dom.screenGameover);
    }

    /* ----------------------------------------------------------------------
       8. RENDERING (PLAYING)
       ---------------------------------------------------------------------- */
    renderPlaying() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;

      // Pitch-black night garden background
      ctx.fillStyle = '#03050b';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const shakeX = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;
      const shakeY = this.camera.shake > 0 ? (Math.random() - 0.5) * this.camera.shake : 0;
      ctx.translate(Math.floor(w / 2 - this.camera.x + shakeX), Math.floor(h / 2 - this.camera.y + shakeY));

      const p = this.player;
      const zone = ZONES[LEVELS[this.currentLevelIdx].zone];

      // 1. Revealed Floor & Walls
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const cx = (c + 0.5) * TILE;
          const cy = (r + 0.5) * TILE;
          const distToPlayer = Math.hypot(cx - p.x, cy - p.y);
          const nearGlow = Math.max(0, 1 - distToPlayer / 115) * 0.42;
          const vis = Math.max(this.tileReveal[r][c], nearGlow);
          if (vis <= 0.01) continue;

          const x = c * TILE;
          const y = r * TILE;

          if (this.grid[r][c] === '#') {
            ctx.fillStyle = `rgba(14, 29, 52, ${vis * 0.92})`;
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.strokeStyle = `rgba(126, 249, 255, ${vis * 0.48})`;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
          } else {
            ctx.fillStyle = `rgba(10, 20, 36, ${vis * 0.35})`;
            ctx.fillRect(x, y, TILE, TILE);
          }
        }
      }

      // 2. Silent Zones
      for (const s of this.silentTiles) {
        const near = Math.max(0, 1 - Math.hypot(s.x - p.x, s.y - p.y) / 110) * 0.5;
        const vis = Math.max(s.reveal, near);
        if (vis <= 0.02) continue;
        const x = s.c * TILE;
        const y = s.r * TILE;
        ctx.fillStyle = `rgba(155, 89, 182, ${vis * 0.28})`;
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = `rgba(199, 146, 234, ${vis * 0.55})`;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
        ctx.setLineDash([]);
      }

      // 3. Decorative Neon Flowers
      for (const fl of this.flowers) {
        const vis = this.tileReveal[fl.r][fl.c];
        if (vis <= 0.03) continue;
        ctx.save();
        ctx.globalAlpha = vis * 0.9;
        ctx.translate(fl.x, fl.y);
        ctx.fillStyle = fl.color;
        for (let i = 0; i < fl.petals; i++) {
          const a = (i / fl.petals) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * fl.size * 0.65, Math.sin(a) * fl.size * 0.65, fl.size * 0.45, fl.size * 0.25, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fff9d6';
        ctx.beginPath();
        ctx.arc(0, 0, fl.size * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Echo Mirrors
      for (const m of this.mirrors) {
        const near = Math.max(0, 1 - Math.hypot(m.x - p.x, m.y - p.y) / 110) * 0.5;
        const vis = Math.max(m.reveal, near, m.glow);
        if (vis <= 0.02) continue;
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(Math.PI / 4);
        ctx.globalAlpha = vis;
        ctx.fillStyle = m.glow > 0.1 ? '#fff4b8' : '#7ef9ff';
        ctx.shadowColor = '#7ef9ff';
        ctx.shadowBlur = 14 + m.glow * 14;
        ctx.fillRect(-11, -11, 22, 22);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(-11, -11, 22, 22);
        ctx.restore();
      }

      // 5. Nectar Drops
      for (const n of this.nectars) {
        if (n.collected) continue;
        const near = Math.max(0, 1 - Math.hypot(n.x - p.x, n.y - p.y) / 110) * 0.6;
        const vis = Math.max(n.reveal, near);
        if (vis <= 0.02) continue;
        const bob = Math.sin(n.phase) * 3;
        ctx.save();
        ctx.globalAlpha = vis;
        ctx.translate(n.x, n.y + bob);
        ctx.fillStyle = '#69f0ae';
        ctx.shadowColor = '#69f0ae';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.quadraticCurveTo(10, 2, 0, 10);
        ctx.quadraticCurveTo(-10, 2, 0, -11);
        ctx.fill();
        ctx.restore();
      }

      // 6. Thorns & Moving Vines
      const drawThorn = (x, y, r, vis, moving) => {
        if (vis <= 0.02) return;
        ctx.save();
        ctx.globalAlpha = vis;
        ctx.translate(x, y);
        if (moving) ctx.rotate(this.elapsed * 2.4);
        ctx.fillStyle = moving ? '#ff6e40' : '#ff5252';
        ctx.shadowColor = '#ff5252';
        ctx.shadowBlur = 12;
        const spikes = 7;
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
          const rad = i % 2 === 0 ? r : r * 0.48;
          const a = (i / (spikes * 2)) * Math.PI * 2;
          const sx = Math.cos(a) * rad;
          const sy = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      for (const t of this.thorns) {
        const near = Math.max(0, 1 - Math.hypot(t.x - p.x, t.y - p.y) / 100) * 0.5;
        drawThorn(t.x, t.y, t.r, Math.max(t.reveal, near), false);
      }
      for (const v of this.movingVines) {
        const near = Math.max(0, 1 - Math.hypot(v.x - p.x, v.y - p.y) / 105) * 0.55;
        drawThorn(v.x, v.y, v.r, Math.max(v.reveal, near), true);
      }

      // 7. Shadow Moths
      for (const m of this.moths) {
        const near = Math.max(0, 1 - Math.hypot(m.x - p.x, m.y - p.y) / 115) * 0.6;
        const vis = Math.max(m.reveal, near, m.alertTimer > 0 ? 0.32 : 0);
        if (vis <= 0.02) continue;
        const flap = Math.sin(m.wingPhase) * 0.45;
        ctx.save();
        ctx.globalAlpha = vis;
        ctx.translate(m.x, m.y);
        ctx.fillStyle = '#3a1c5e';
        ctx.strokeStyle = '#c792ea';
        ctx.lineWidth = 1.6;
        ctx.shadowColor = '#c792ea';
        ctx.shadowBlur = 12;
        // Left & right wings
        ctx.beginPath();
        ctx.ellipse(-10, -2, 11, 7 + flap * 4, -0.35, 0, Math.PI * 2);
        ctx.ellipse(10, -2, 11, 7 + flap * 4, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glowing eyes
        ctx.fillStyle = m.alertTimer > 0 ? '#ff5252' : '#ffe27a';
        ctx.beginPath();
        ctx.arc(-3, -2, 2.2, 0, Math.PI * 2);
        ctx.arc(3, -2, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. Moon Gate
      if (this.gate) {
        const g = this.gate;
        const near = Math.max(0, 1 - Math.hypot(g.x - p.x, g.y - p.y) / 120) * 0.6;
        const vis = Math.max(g.reveal, near, g.open ? 0.85 : 0);
        if (vis > 0.02) {
          ctx.save();
          ctx.globalAlpha = vis;
          ctx.translate(g.x, g.y);
          ctx.strokeStyle = g.open ? '#ffe27a' : '#7ef9ff';
          ctx.lineWidth = 3;
          ctx.shadowColor = g.open ? '#ffe27a' : '#7ef9ff';
          ctx.shadowBlur = g.open ? 24 : 12;
          ctx.beginPath();
          ctx.arc(0, 0, g.r, 0, Math.PI * 2);
          ctx.stroke();

          if (g.open) {
            const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, g.r);
            grad.addColorStop(0, 'rgba(255, 244, 184, 0.9)');
            grad.addColorStop(0.6, 'rgba(199, 146, 234, 0.45)');
            grad.addColorStop(1, 'rgba(199, 146, 234, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, g.r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Crescent moon icon
          ctx.fillStyle = g.open ? '#ffffff' : '#9ed9ff';
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0.4, Math.PI * 2 - 0.4);
          ctx.arc(4, -2, 7, Math.PI * 2 - 0.5, 0.5, true);
          ctx.fill();
          ctx.restore();
        }
      }

      // 9. Sleeping & Woken Fireflies
      for (const f of this.fireflies) {
        const near = Math.max(0, 1 - Math.hypot(f.x - p.x, f.y - p.y) / 115) * 0.6;
        const vis = f.awake ? 1 : Math.max(f.reveal, near);
        if (vis <= 0.02) continue;
        const bob = Math.sin(f.bobPhase) * 3;
        ctx.save();
        ctx.globalAlpha = vis;
        ctx.translate(f.x, f.y + bob);
        ctx.fillStyle = f.awake ? '#ffe27a' : '#7ef9ff';
        ctx.shadowColor = f.awake ? '#ffe27a' : '#7ef9ff';
        ctx.shadowBlur = f.awake ? 18 : 12;
        ctx.beginPath();
        ctx.arc(0, 0, f.awake ? 7 : 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 10. Echo Pulse Rings
      for (const pulse of this.pulses) {
        const alpha = Math.max(0, 1 - pulse.r / pulse.maxR);
        ctx.save();
        ctx.strokeStyle = pulse.color;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = 3.2;
        ctx.shadowColor = pulse.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.25;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, Math.max(1, pulse.r - 5), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 11. Ambient Pollen (only visible near player or revealed tiles)
      for (const pl of this.pollen) {
        const d = Math.hypot(pl.x - p.x, pl.y - p.y);
        if (d > 220) continue;
        const alpha = (1 - d / 220) * (0.35 + 0.25 * Math.sin(pl.phase));
        ctx.fillStyle = `rgba(255, 244, 184, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 12. Particles
      for (const pt of this.particles) {
        const a = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 13. Player Firefly (with glow trail & squash-and-stretch)
      for (const tr of p.trail) {
        const a = (tr.life / 0.35) * 0.4;
        ctx.fillStyle = `rgba(126, 249, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 6 * (tr.life / 0.35), 0, Math.PI * 2);
        ctx.fill();
      }

      // Player local warm light halo
      const haloR = 54 + (p.light / 100) * 38;
      const halo = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, haloR);
      halo.addColorStop(0, 'rgba(255, 236, 153, 0.35)');
      halo.addColorStop(0.5, 'rgba(126, 249, 255, 0.12)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Player body
      ctx.save();
      ctx.translate(p.x, p.y);
      const spd = Math.hypot(p.vx, p.vy);
      const stretch = 1 + Math.min(0.22, spd / 1100);
      ctx.rotate(p.facing);
      ctx.scale(stretch, 1 / stretch);

      if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }

      // Fluttering wings
      const wing = Math.sin(p.wingPhase) * 0.35;
      ctx.fillStyle = 'rgba(210, 250, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-4, -9, 8, 4.5, -0.5 + wing, 0, Math.PI * 2);
      ctx.ellipse(-4, 9, 8, 4.5, 0.5 - wing, 0, Math.PI * 2);
      ctx.fill();

      // Glowing core
      ctx.fillStyle = '#ffe27a';
      ctx.shadowColor = zone.accent;
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.78, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(2, 0, p.r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // Screen-space vignette
      const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(2,4,10,0.68)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    /* ----------------------------------------------------------------------
       9. ANIMATED TITLE SCREEN BACKGROUND
       ---------------------------------------------------------------------- */
    initDemoScene() {
      const colors = ['#7ef9ff', '#ff79c6', '#ffe27a', '#69f0ae', '#c792ea'];
      this.demoFlowers = [];
      for (let i = 0; i < 36; i++) {
        this.demoFlowers.push({
          nx: Math.random(),
          ny: Math.random(),
          size: 7 + Math.random() * 10,
          petals: 5 + (i % 2),
          color: colors[i % colors.length],
          reveal: 0
        });
      }
      this.demoPulses = [];
    }

    updateDemo(dt) {
      this.demoTime += dt;
      const fx = this.width * (0.5 + Math.cos(this.demoTime * 0.45) * 0.26);
      const fy = this.height * (0.5 + Math.sin(this.demoTime * 0.65) * 0.2);

      if (Math.floor((this.demoTime - dt) / 2.2) < Math.floor(this.demoTime / 2.2)) {
        this.demoPulses.push({ x: fx, y: fy, r: 10, maxR: Math.max(this.width, this.height) * 0.48 });
      }

      for (const fl of this.demoFlowers) {
        fl.reveal = Math.max(0, fl.reveal - dt * 0.35);
      }

      for (let i = this.demoPulses.length - 1; i >= 0; i--) {
        const pl = this.demoPulses[i];
        pl.r += 280 * dt;
        for (const fl of this.demoFlowers) {
          const d = Math.hypot(fl.nx * this.width - pl.x, fl.ny * this.height - pl.y);
          if (Math.abs(d - pl.r) < 22) fl.reveal = 1;
        }
        if (pl.r >= pl.maxR) this.demoPulses.splice(i, 1);
      }
    }

    renderDemo() {
      const ctx = this.ctx;
      ctx.fillStyle = '#04060d';
      ctx.fillRect(0, 0, this.width, this.height);

      for (const fl of this.demoFlowers) {
        if (fl.reveal <= 0.02) continue;
        ctx.save();
        ctx.globalAlpha = fl.reveal * 0.85;
        ctx.translate(fl.nx * this.width, fl.ny * this.height);
        ctx.fillStyle = fl.color;
        ctx.shadowColor = fl.color;
        ctx.shadowBlur = 14;
        for (let i = 0; i < fl.petals; i++) {
          const a = (i / fl.petals) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * fl.size * 0.65, Math.sin(a) * fl.size * 0.65, fl.size * 0.45, fl.size * 0.25, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (const pl of this.demoPulses) {
        const a = Math.max(0, 1 - pl.r / pl.maxR);
        ctx.save();
        ctx.strokeStyle = '#7ef9ff';
        ctx.globalAlpha = a * 0.7;
        ctx.lineWidth = 3;
        ctx.shadowColor = '#7ef9ff';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const fx = this.width * (0.5 + Math.cos(this.demoTime * 0.45) * 0.26);
      const fy = this.height * (0.5 + Math.sin(this.demoTime * 0.65) * 0.2);
      ctx.save();
      ctx.fillStyle = '#ffe27a';
      ctx.shadowColor = '#7ef9ff';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(fx, fy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new EchoBloomGame();
  });
})();
