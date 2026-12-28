# Echo Bloom: The Complete A to Z Project Guide

This guide explains the whole project in simple words: what it is, how each part works, why it was built that way, what its limits are, and how to answer hard interview questions about it.

## Contents

1. [The project in one minute](#1-the-project-in-one-minute)
2. [What problem does it solve?](#2-what-problem-does-it-solve)
3. [Tech stack and why](#3-tech-stack-and-why)
4. [The big picture](#4-the-big-picture)
5. [Game states](#5-game-states)
6. [The game loop](#6-the-game-loop)
7. [Levels as data](#7-levels-as-data)
8. [Every game concept explained](#8-every-game-concept-explained)
9. [Movement and collision](#9-movement-and-collision)
10. [Rendering](#10-rendering)
11. [Sound](#11-sound)
12. [Input](#12-input)
13. [Scoring and saving](#13-scoring-and-saving)
14. [Level checks and numbers](#14-level-checks-and-numbers)
15. [Performance](#15-performance)
16. [System design view](#16-system-design-view)
17. [AI point of view](#17-ai-point-of-view)
18. [Known limitations](#18-known-limitations)
19. [Interview questions and answers](#19-interview-questions-and-answers)
20. [Glossary](#20-glossary)

---

## 1. The project in one minute

You are a firefly in a dark garden maze. You see only a small glow around you. You can send an **echo pulse**, a ring that briefly shows what is nearby. Every pulse costs **Light**, and Light also drops with time. Wake all the fireflies, then reach the **Moon Gate** before Light hits zero.

The main idea is one trade-off: **information costs energy**.

```mermaid
flowchart LR
    A[Dark maze] --> B{Pulse now?}
    B -->|Yes| C[See more, lose 8.5 Light]
    B -->|No| D[Save Light, move from memory]
    C --> E[Move]
    D --> E
    E --> F{All fireflies awake?}
    F -->|No| B
    F -->|Yes| G[Reach the Moon Gate]
```

| Fact | Value |
|---|---|
| Levels | 15, in 3 zones of 5 |
| Code | `game.js` about 1,950 lines, `index.html` about 220, `style.css` about 680 |
| Size of the three game files | About 84 KB, uncompressed |
| Libraries, images, audio files | None |
| Backend | None, it runs fully in the browser |

---

## 2. What problem does it solve?

**Honest answer:** it is an entertainment product. It does not claim to solve a medical, social or business problem. What it does address is practical:

| Problem | How the project handles it |
|---|---|
| Games can be slow to download | Three small files, no libraries or media |
| Players do not want to install things | It runs in a browser |
| Art and music can have licensing trouble | Everything is drawn or synthesised in code |
| Servers cost money and can fail | The game needs only static file hosting |
| Players have different devices | Keyboard, mouse and touch controls |

### Real-world ideas it resembles

These are **analogies for learning**, not uses of the game.

| In the game | Similar real idea |
|---|---|
| Pulse reveals the area | Sonar, radar, bat echolocation |
| Each pulse costs Light | A battery-powered sensor choosing when to scan |
| Moving from memory | A robot using an old map between scans |
| Pulsing attracts moths | Active sonar reveals the sender's position |

### Impact

There are no player numbers yet, so no user impact can be claimed. In an interview, say that directly, then explain what you would measure: Level 1 completion, retries per level, session length and next-day return.

---

## 3. Tech stack and why

| Choice | Reason | Cost of the choice |
|---|---|---|
| Vanilla JavaScript | No build step, small download | No type checking, more manual structure |
| Canvas 2D | Good for glowing shapes that change every frame | Canvas content is not accessible by default |
| HTML and CSS menus | Easy text, buttons and responsive layout | State must stay in sync with the canvas |
| Web Audio API | No audio files | Simple synthetic sound |
| `localStorage` | Easy, offline saving | One browser only, and players can edit it |

---

## 4. The big picture

```mermaid
flowchart TB
    subgraph Browser
        HTML[index.html: canvas, HUD, menus]
        CSS[style.css: look and layout]
        subgraph JS[game.js]
            GAME[EchoBloomGame: state, update, render, input]
            AUDIO[AudioEngine: effects and music]
            DATA[LEVELS and ZONES]
            SAVE[loadSave and writeSave]
        end
        LS[(localStorage)]
    end
    HTML --> GAME
    CSS --> HTML
    DATA --> GAME
    GAME --> AUDIO
    GAME --> SAVE
    SAVE --> LS
```

- `EchoBloomGame` controls almost everything.
- `AudioEngine` only makes sound.
- `LEVELS` and `ZONES` are plain data.
- All code sits inside an IIFE, a function that runs at once, so it adds no global variables.

---

## 5. Game states

The game is in exactly one state at a time. This is a simple **finite state machine**.

```mermaid
stateDiagram-v2
    [*] --> title
    title --> playing: Play or pick a level
    playing --> paused: Esc or P
    paused --> playing: Resume
    paused --> title: Leave
    playing --> complete: Gate reached
    playing --> gameover: Light is zero
    complete --> playing: Next or replay
    complete --> title: Levels
    gameover --> playing: Retry
    gameover --> title: Leave
```

How to Play and Level Select are overlay screens shown while the state is `title`. Only `playing` changes the game world. Paused, complete and game-over states still draw it but do not update it.

---

## 6. The game loop

```mermaid
flowchart TD
    A[requestAnimationFrame] --> B[dt = time since last frame]
    B --> C[Limit dt to 0.05 s]
    C --> D{State?}
    D -->|playing| E[Update world] --> F[Draw world]
    D -->|paused, complete, gameover| F
    D -->|title| G[Update and draw title scene]
    F --> A
    G --> A
```

**Delta time (`dt`)** is the time since the last frame. Movement is `speed x dt`, so speed is nearly the same on 60 Hz and 120 Hz screens.

**Why limit it?** After a freeze, `dt` could be very large and an object could jump through a wall. The limit of 0.05 s stops that. Below 20 FPS the game slows down instead.

### Order of work in one playing frame

```mermaid
flowchart LR
    A[Drain Light] --> B[Input and movement] --> C[Trail and camera]
    C --> D[Fade old reveals] --> E[Grow pulses]
    E --> F[Fireflies and nectar] --> G[Hazards and moths]
    G --> H[Gate check] --> I[Particles and HUD]
```

---

## 7. Levels as data

Each level is a small text map. One character is one 64 x 64 tile.

```text
###########
#P...F...N#
###.###.###
#...#.....#
#.F.#..G..#
###########
```

| Letter | Meaning | Letter | Meaning |
|---|---|---|---|
| `#` | Wall | `M` | Echo Mirror |
| `.` | Path | `S` | Silent Zone |
| `P` | Player start | `H` | Vine moving left and right |
| `F` | Firefly | `V` | Vine moving up and down |
| `N` | Nectar | `X` | Shadow Moth |
| `T` | Thorn | `G` | Moon Gate |

```mermaid
flowchart LR
    A[Text map] --> B[Split into a grid] --> C{Read each letter}
    C -->|Wall| D[Keep in grid]
    C -->|Object| E[Create object, make its tile a path]
    D --> F[Level ready]
    E --> F
```

**Benefit:** a new level that uses existing objects needs only data, not new engine code.

---

## 8. Every game concept explained

### 8.1 Light

Light is both health and currency. It starts at 100.

| Event | Change |
|---|---|
| Time in Zone 1, 2, 3 | -1.05, -1.25, -1.4 per second |
| Pulse | -8.5 |
| Thorn or vine | -18 |
| Shadow Moth | -20 |
| Nectar | +28, never above 100 |

```mermaid
flowchart TD
    T[Time] --> L[(Light)]
    P[Pulse] --> L
    H[Hazard hit] --> L
    N[Nectar adds] --> L
    L --> Z{Zero?}
    Z -->|Yes| O[Game over]
    Z -->|No| K[Keep playing]
```

Standing still with no pulses, a full tank lasts about 95 s in Zone 1, 80 s in Zone 2 and 71 s in Zone 3.

**Fireflies do not refill Light. Only nectar does.**

### 8.2 Echo pulse

```mermaid
sequenceDiagram
    participant U as Player
    participant G as Game
    participant W as World
    U->>G: Space, click or PULSE button
    G->>G: Check cooldown and Light
    alt Inside a Silent Zone
        G-->>U: Blocked, costs no Light
    else Allowed
        G->>G: Light minus 8.5
        G->>W: Start ring and alert moths
        loop Each frame until radius 370
            W->>W: Ring grows at 420 px per second
            W->>W: Reveal things near the ring edge
        end
        W-->>U: Reveals fade in about 3.3 s
    end
```

A thing is revealed when its centre is within 26 px of the ring edge:

```text
distance = hypot(object.x - pulse.x, object.y - pulse.y)
revealed = distance is between radius - 26 and radius + 26
```

The cooldown is 0.34 s. Every level begins with one free, smaller pulse.

> **Important:** the ring passes through walls. It is a distance check, not a physical wave simulation.

### 8.3 Reveal and fade

Each tile and object has a `reveal` value from 0 to 1. A ring sets it to 1, and it drops by 0.3 per second. Drawing uses it as opacity. This gives the player a short-lived memory of the map.

### 8.4 Fireflies and Moon Gate

```mermaid
flowchart LR
    A[Touch firefly] --> B[It wakes and follows you] --> C{All awake?}
    C -->|No| D[Find the next one]
    C -->|Yes| E[Gate opens] --> F[Touch gate] --> G[Level complete]
```

### 8.5 Thorns and vines

A hit costs Light, pushes the player away, shakes the camera and gives 1 second of protection. That protection prevents damage on every frame. Vines move at 78 px/s and turn around at walls.

**How to handle them:** scout, take another route, or wait in a side path for a vine to leave. A thorn cannot be squeezed past in a one-tile corridor. Taking one hit and passing during the protected second is sometimes the practical choice.

### 8.6 Echo Mirrors

```mermaid
flowchart LR
    A[Pulse touches mirror] --> B{Fewer than 2 bounces and mirror not used in this chain step?}
    B -->|Yes| C[New free ring from mirror, radius 300]
    B -->|No| D[No new ring]
    C --> E[Reveals farther areas]
```

A mirror is really a **repeater**: it starts a new circular ring. It does not calculate a reflection angle. Its benefit is extra range at no Light cost. The bounce limit prevents endless rings.

### 8.7 Silent Zones

Pulses are blocked only if the **player stands inside** the zone. A ring sent from outside still passes through. So pulse before entering.

### 8.8 Shadow Moth

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Alert: Player pulses
    Alert --> Alert: New pulse updates the target
    Alert --> Idle: 5.5 s pass
```

An alert moth moves straight toward the last pulse position at 92 px/s. The player moves at up to 225 px/s, so pulse and leave. The moth uses no pathfinding, so walls can stop it. Mirror rings do not alert it.

---

## 9. Movement and collision

```mermaid
flowchart LR
    A[Keys or joystick] --> B[Direction, length at most 1]
    B --> C[Velocity eases toward 225 px per second]
    C --> D[Try X move] --> E[Try Y move] --> F[New position]
```

- **Normalising direction** stops diagonal movement from being faster.
- **Easing velocity** makes movement feel smooth.
- **Checking X and Y separately** lets the player slide along walls.

Wall collision checks the four corners of a box around the player:

```text
column = floor(x / 64)
row    = floor(y / 64)
blocked = grid[row][column] is '#'
```

That is a constant-time lookup. Object collision uses circles: two things touch when the distance between centres is less than the allowed radius.

---

## 10. Rendering

The scene is redrawn every frame from back to front.

```mermaid
flowchart TD
    A[Black background] --> B[Camera shift] --> C[Floor and walls]
    C --> D[Silent Zones and flowers] --> E[Mirrors, nectar, hazards, moths]
    E --> F[Gate and fireflies] --> G[Rings, pollen, particles]
    G --> H[Player] --> I[Vignette]
```

- **Camera:** follows the player smoothly and looks slightly ahead.
- **Squash and stretch:** the firefly gets longer as it moves faster.
- **Glow:** made with `shadowBlur` and gradients.
- **Sharp screens:** canvas resolution follows device pixel ratio, limited to 2 to control cost.

---

## 11. Sound

```mermaid
flowchart LR
    A[Game event] --> B[playTone] --> C[Oscillator makes the wave] --> D[Gain shapes the volume] --> E[Speakers]
```

- A pulse is a falling tone. A firefly is a rising set of notes.
- Volume fades in and out to reduce clicks.
- Music plays from a small note pattern every 1.15 s.
- Browsers block sound before user interaction, so audio starts after a click, tap or pulse.

---

## 12. Input

```mermaid
flowchart TD
    K[WASD or arrows] --> M[Movement]
    J[Touch joystick] --> M
    S[Space] --> P[Pulse]
    C[Mouse click] --> P
    B[Touch PULSE button] --> P
```

Pressed keys are stored in a `Set`, which supports several keys at once. The joystick remembers its touch ID, so one finger can move while another pulses. On touch screens, only the PULSE button pulses; tapping elsewhere does not.

---

## 13. Scoring and saving

```text
timeBonus = max(0, round((parTime - time) x 25))
score     = 500 + light% x 12 + timeBonus
```

| Stars | Rule |
|---|---|
| 1 | Finish |
| 2 | Light at least 35% and time within 1.45 x par |
| 3 | Light at least 55% and time within 1.1 x par |

```mermaid
flowchart LR
    A[Level complete] --> B[Score and stars] --> C[Keep the best result] --> D[Unlock next level] --> E[Convert to JSON] --> F[(localStorage)]
```

The save holds unlocked level, stars, best scores and mute choice. Reading and writing use `try/catch`, so missing or broken storage falls back safely. Best scores are saved but not displayed yet.

---

## 14. Level checks and numbers

A **breadth-first search (BFS)** checked that every firefly and gate can be reached. This check found two broken levels during development, 5 and 15, and both were fixed.

```mermaid
flowchart TD
    A[Start at P] --> B[Visit open neighbours] --> C{New tiles left?}
    C -->|Yes| B
    C -->|No| D{All F and G visited?}
    D -->|Yes| E[Connected]
    D -->|No| F[Broken map]
```

A second search tracked `(position, fireflies collected)` to find the shortest complete route:

| Level | Shortest tiles | Ideal travel time | Par time |
|---|---:|---:|---:|
| 1 First Spark | 17 | 4.8 s | 22 s |
| 2 Dewdrop Paths | 28 | 8.0 s | 28 s |
| 3 Bramble Turn | 33 | 9.4 s | 32 s |
| 4 Petal Labyrinth | 41 | 11.7 s | 38 s |
| 5 Glade Finale | 40 | 11.4 s | 44 s |
| 6 Crystal Echo | 33 | 9.4 s | 34 s |
| 7 Creeping Vines | 33 | 9.4 s | 38 s |
| 8 Prism Crossing | 38 | 10.8 s | 42 s |
| 9 Hushed Mist | 53 | 15.1 s | 44 s |
| 10 Hollow Heart | 39 | 11.1 s | 52 s |
| 11 The Shy Moth | 46 | 13.1 s | 42 s |
| 12 Decoy Reflections | 40 | 11.4 s | 46 s |
| 13 Veil of Silence | 47 | 13.4 s | 48 s |
| 14 Twin Shadows | 49 | 13.9 s | 54 s |
| 15 Sanctum Bloom | 44 | 12.5 s | 65 s |

Ideal time assumes full speed and perfect knowledge. It ignores acceleration, knockback, vines and moths. These checks show that maps are connected and the Light budget is generous. They **do not prove** that difficulty feels fair; that needs playtesting.

---

## 15. Performance

Let `T` be tiles, `P` active pulses, `E` objects and `N` particles.

| Work | Cost per frame |
|---|---|
| Fade and draw tiles | `O(T)`, at most 153 tiles |
| Pulse reveal | About `O(P x (nearby tiles + E))` |
| Player wall check | `O(1)` |
| Particles | `O(N)`, plus the cost of removing items |

The likely heaviest work is `shadowBlur`, because blur is expensive to draw. 60 FPS is the target, but **no FPS measurements have been recorded**.

Improvements to try after profiling: pre-draw glowing sprites, skip off-screen tiles, and reuse particle objects.

---

## 16. System design view

### Today

```mermaid
flowchart LR
    U[Player browser] -->|Download once| H[Static host or CrazyGames]
    U --> G[Game runs on device] --> L[(Local save)]
```

There is no game server, so gameplay adds no server load.

### A possible future: accounts, cloud saves and leaderboards

**Nothing in this diagram exists today.**

```mermaid
flowchart TB
    U[Browser] --> CDN[CDN for game files]
    U --> API[API with login and rate limits]
    API --> S[Save service] --> DB[(Database)]
    API --> V[Score checker] --> R[(Sorted leaderboard)]
    V --> DB
    U --> E[Event collector] --> Q[Queue] --> W[(Analytics store)]
```

| Concern | Design |
|---|---|
| Offline play | Save locally first, sync later |
| Save conflict | Keep the maximum stars and score for each level |
| Fake scores | Replay recorded inputs on the server |
| Traffic spike | CDN for files, queue for events |
| Leaderboard failure | The game continues without it |

Replay checking would first need a fixed time step and seeded gameplay logic.

---

## 17. AI point of view

**The game contains no machine learning and makes no AI model calls.** The Shadow Moth is a simple rule-based agent. The project was built with an AI coding assistant, and you should say so if asked.

```mermaid
flowchart LR
    S[Sense: last pulse position] --> D[Decide: am I alert?] --> A[Act: move toward it]
```

The player's situation resembles a **partially observable decision problem**:

| Concept | In the game |
|---|---|
| Hidden state | Full maze and hazard positions |
| Observation | What a pulse reveals |
| Action | Move or pulse |
| Cost | Light and time |
| Goal | Wake all and reach the gate |

Possible future AI work:

1. A* pathfinding for smarter moths.
2. A test bot that plays every level and reports difficulty.
3. Generated maps, accepted only after automatic checks.
4. Difficulty adjustment based on retries, with clear limits.

---

## 18. Known limitations

| Limitation | Possible fix |
|---|---|
| Pulses pass through walls | Ray casting or flood-fill reveal |
| Mirrors act as repeaters, not true reflectors | Calculate angles, or rename them |
| Level 5 has no thorn-free route | Move one thorn if this feels unfair |
| Levels 4 and 8 need a longer path to avoid thorns | Keep as a choice or redesign |
| Moths can get stuck behind walls | A* or a flow field |
| A key can stay held after the window loses focus | Clear keys on `blur` |
| No automatic pause when the tab is hidden | Pause on `visibilitychange` |
| Space is blocked for focused menu buttons | Block it only while playing |
| No automated test suite in the repo | Add map, logic and browser tests |
| No recorded device or FPS testing | Test on real phones and profile |
| One large game class | Split into input, world and renderer |

---

## 19. Interview questions and answers

### A. Basics and product

**1. Explain the project in 30 seconds.**
It is a browser puzzle game about exploring a dark maze. A pulse reveals the area but costs Light. It uses plain JavaScript, Canvas 2D and Web Audio, with 15 data-driven levels and no backend.

**2. What real problem does it solve?**
It is entertainment. Technically, it shows how to deliver a small, installation-free game without media files or servers. I do not claim a larger social impact.

**3. What is the core design idea?**
Information costs energy. Every pulse is a choice between seeing more and surviving longer.

**4. What impact has it had?**
I have no usage data yet. I would measure Level 1 completion, retries, session length and return rate before claiming impact.

**5. Did you write all of this yourself?**
I used an AI coding assistant. My answer should separate what I directed, what it generated, and what I reviewed. I should be able to explain and change any part.

### B. Architecture

**6. Why no framework or game engine?**
The game is small, and plain JavaScript keeps the download small with no build step. For a larger game I would consider Phaser or PixiJS for scenes, assets and faster rendering.

**7. Why mix Canvas and HTML?**
Canvas suits a scene that changes every frame. HTML suits text and buttons. The cost is keeping both in sync.

**8. What is the biggest architecture weakness?**
`EchoBloomGame` does too much: input, rules, UI and drawing. I would first extract the game rules, because that makes them testable without a browser.

**9. Why use a state machine?**
It prevents contradictory situations such as paused and game over together. One state value decides what updates.

**10. Is your state machine strict?**
No. It is a string changed by methods, with no transition table. A central `transition()` function could reject invalid changes.

**11. Why put levels in text maps?**
They are easy to see, edit and check. For many levels I would use JSON files, a schema and an editor.

**12. Would you use an Entity Component System?**
Not at this size. It helps when many objects share mixed behaviours. Here it would add complexity with little gain.

### C. Game loop and maths

**13. Why `requestAnimationFrame` instead of `setInterval`?**
It matches screen refresh and normally pauses in hidden tabs. `setInterval` can drift and draw at the wrong time.

**14. Why use delta time?**
Movement then depends on time instead of frame count.

**15. Is the game fully frame-rate independent?**
No. Particle velocity is multiplied by 0.94 per frame, so particles slow faster at 120 Hz. `Math.pow(0.94, dt * 60)` would fix it. Velocity easing also varies slightly.

**16. Why limit `dt` to 0.05?**
It prevents huge jumps after a freeze. The trade-off is slow motion below 20 FPS.

**17. Can the player tunnel through a wall?**
At 225 px/s and 0.05 s, one step is about 11 px. Knockback at 280 px/s gives 14 px. Walls are 64 px, so not under these limits.

**18. Can the pulse skip a tile?**
At the maximum `dt`, a normal ring grows 21 px per frame. The reveal band is 52 px wide, so consecutive bands overlap.

**19. When would you choose a fixed time step?**
For replays, multiplayer or score checking. An accumulator runs equal simulation steps, and rendering interpolates between them.

**20. Why normalise movement?**
Right plus down has length about 1.41. Without normalising, diagonal movement would be 41% faster.

### D. Collision and algorithms

**21. How does wall collision work?**
I test four corners of the player's box against the grid. Each lookup is `O(1)`.

**22. Why move X and Y separately?**
If one direction is blocked, the other can still work. That creates wall sliding.

**23. What is imprecise about it?**
A circular player is treated as a square at walls. A blocked move is also rejected whole, which can leave a tiny gap. Circle-to-rectangle resolution would be more accurate.

**24. Why no quadtree?**
There are only a few objects per level. A simple loop is easier and likely fast enough. With thousands, I would use a spatial grid.

**25. How did you check that levels are possible?**
BFS checked that all targets are connected. Another BFS over `(position, collected set)` found the shortest route. This does not include hazard timing or human difficulty.

**26. What is the complexity of the second BFS?**
`O(T x 2^F)` states for T tiles and F fireflies. With at most 6 fireflies, that is only 64 collected sets.

**27. Can every level be finished without damage?**
No proof covers moving hazards. For fixed thorns, Level 5 has no thorn-free route. The other levels have one, though Levels 4 and 8 need a longer path.

**28. Why can't a player pass a thorn in a corridor?**
Contact happens within 29 px. In a 64 px corridor, a 13 px-radius player can move only 19 px from the centre. So contact is certain.

### E. Pulse, mirrors and moths

**29. Is this real sonar or ray tracing?**
No. It is an expanding circle with a distance check. It is cheap, but ignores walls.

**30. How would you make walls block it?**
For light-like behaviour, cast rays to walls. For sound-like behaviour, flood-fill open tiles and reveal by path distance. The second suits this theme better.

**31. How do you stop endless mirror rings?**
Each chain allows at most 2 bounces, and each ring remembers mirrors it has used. A new ring also ignores its source mirror.

**32. Can two mirrors still create repeated rings?**
Yes, within the limit. The second mirror can trigger the first again, because a new ring remembers only its source. The bounce cap ends it. Sharing the visited set would prevent repeats.

**33. You add pulses while looping over the array. Is that safe?**
The loop goes backward. New rings are added at the end, so they wait until the next frame. Removing the current item is safe because only already visited items shift.

**34. Why does the moth target the pulse, not the player?**
It makes pulsing risky and lets the player use it as a decoy. It is also easier to understand and escape.

**35. How would you improve the moth?**
Run A* when the target changes and follow the path. For many moths with one target, one BFS flow field could serve them all.

### F. Rendering, audio and browser

**36. What would you optimise first?**
I would profile first. My first suspect is `shadowBlur`; pre-rendered glow sprites could replace repeated blur.

**37. Why limit device pixel ratio to 2?**
Pixel count grows with its square. A ratio of 3 needs 2.25 times as many pixels as 2, for a small visual gain.

**38. Would WebGL be better?**
It is better for many sprites and shader effects. Canvas 2D is simpler and reasonable here. I would switch only if measurements showed a need.

**39. Why does audio wait for interaction?**
Browsers restrict autoplay. The audio context is created or resumed after a user action.

**40. Is `setInterval` good for music?**
It is acceptable for sparse ambient notes, but can drift. Precise music should schedule notes slightly ahead using `AudioContext.currentTime`.

**41. What happens if someone switches tabs while holding a key?**
The `keyup` may be missed, so the player may keep moving on return. I should clear keys on `blur` and pause when hidden.

**42. How accessible is it?**
Partly. Menus use real buttons, but Space activation is blocked, and canvas content has no text alternative. I would add focus handling, reduced motion, remappable keys and sound cues.

### G. Data, security and scale

**43. Can players cheat?**
Yes. They can edit `localStorage` or code. That matters little in a single-player game, but a leaderboard needs server checks.

**44. How would you secure a leaderboard?**
Never trust a submitted score. Send level version and timed inputs, replay them on the server, limit requests and flag unusual results.

**45. How would you handle save format changes?**
The key includes `v1`. I would add a version field and small migration functions, and test old saves.

**46. How would this scale to one million players?**
Game files are static, so a CDN handles delivery. Logic runs on devices. Only optional services such as saves and leaderboards need backend scaling.

**47. How would you resolve two offline saves?**
For each level, keep maximum stars and score, then the highest unlocked level. These values only increase, so merging is safe in any order.

### H. Testing and hard follow-ups

**48. How was it tested?**
JavaScript syntax and map connectivity were checked, and the local server returned the page successfully. There is no automated browser suite or recorded device test. I would add those before calling it production-ready.

**49. What tests would you add first?**
Map validation in CI, then unit tests for Light, scoring and collision. After that, a browser test that completes Level 1 and tests on real phones.

**50. What would you do differently?**
Separate rules from rendering, use a fixed time step, and playtest Level 1 earlier. I would also decide sooner whether echoes should respect walls, because that changes every level.

---

## 20. Glossary

| Word | Simple meaning |
|---|---|
| A* | A search that finds a short path using a distance estimate |
| BFS | A search that explores nearest places first |
| Canvas | A web page area that code can draw on |
| CDN | Servers that deliver files from places near users |
| Delta time | Time since the last frame |
| Finite state machine | A system in one named state at a time |
| HUD | On-screen information such as the Light bar |
| Invulnerability | A short time when damage is ignored |
| Oscillator | Code that creates a sound wave |
| Par time | Target time used for stars |
| Vignette | Darkening around the screen edges |

### Five things to remember

1. The core idea is **information costs energy**.
2. Pulses use **distance checks**, not physical wave simulation.
3. Levels are **data**, checked with BFS.
4. The game runs **entirely in the browser**.
5. State limits honestly: no usage data, no machine learning, and more testing needed.
