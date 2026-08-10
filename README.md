# 🧟 Zombie Survival Game

A fast-paced 2D zombie survival game built with HTML5 Canvas, React, and TypeScript. Survive endless waves of zombies, collect power-ups, and beat your high score!

![Zombie Survival Game](https://img.shields.io/badge/Game-Zombie%20Survival-red)
![Tech Stack](https://img.shields.io/badge/Tech-React%20%7C%20TypeScript%20%7C%20Canvas-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## 🎮 Features

- **WASD Movement**: Smooth player movement with keyboard controls
- **Mouse Aiming**: Aim and shoot in any direction
- **Zombie AI**: Zombies chase the player with different behaviors
- **Multiple Zombie Types**:
  - 🟢 **Normal**: Standard speed and health
  - 🟠 **Fast**: Quick but fragile
  - 🔴 **Tank**: Slow but tough with health bar
- **Shooting Mechanics**: Click or press Space to shoot
- **Health System**: 100 HP with visual health bar
- **Score System**: Earn points by eliminating zombies
- **Survival Timer**: Track how long you survive
- **Power-ups**:
  - 💚 **Health Pack**: Restore 30 HP
  - ⭐ **Invincibility**: Temporary invulnerability
  - ⚡ **Rapid Fire**: Double fire rate
  - 💙 **Speed Boost**: 50% faster movement
- **Particle Effects**: Explosions and visual feedback
- **High Score System**: Persistent high score using localStorage
- **Responsive UI**: Adapts to different screen sizes
- **Object-Oriented Design**: Clean, modular code structure

## 🚀 Setup & Installation

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation Steps

1. **Clone or navigate to the project directory**
   ```bash
   cd your-project-folder
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   - Navigate to `http://localhost:5173` (or the port shown in terminal)

### Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## 🎯 How to Play

### Controls

| Action | Control |
|--------|---------|
| Move Up | `W` or `↑` |
| Move Down | `S` or `↓` |
| Move Left | `A` or `←` |
| Move Right | `D` or `→` |
| Shoot | `Mouse Click` or `Space` |
| Aim | `Mouse Cursor` |

### Gameplay Tips

1. **Keep Moving**: Don't let zombies surround you
2. **Prioritize Power-ups**: Grab them when safe
3. **Manage Distance**: Keep zombies at bay
4. **Watch for Tanks**: They take more hits but give more points
5. **Use Rapid Fire Wisely**: Great for crowds

### Scoring

| Zombie Type | Points |
|-------------|--------|
| Normal | 10 |
| Fast | 20 |
| Tank | 50 |

## 🏗️ Project Structure

```
src/
├── App.tsx              # Main game component with all game logic
├── index.css            # Global styles
├── main.tsx             # React entry point
└── utils/
    └── cn.ts            # Utility functions

Game Classes (in App.tsx):
├── Vector2              # 2D vector mathematics
├── GameEntity           # Base class for all game objects
├── Player               # Player character
├── Zombie               # Enemy zombies (3 types)
├── Bullet               # Projectiles
├── PowerUp              # Collectible power-ups
├── Particle             # Visual effects
└── GameManager          # Main game loop and state management
```

## 🎨 Game Architecture

### Object-Oriented Design

The game uses a class-based architecture:

1. **GameEntity** (Abstract Base Class)
   - Common properties: position, velocity, size, color
   - Common methods: update(), draw(), collidesWith()

2. **Player**
   - Extends GameEntity
   - Health, score, power-up states
   - Movement and shooting logic

3. **Zombie**
   - Extends GameEntity
   - Three types with different stats
   - AI chasing behavior

4. **Bullet**
   - Extends GameEntity
   - Lifetime and damage properties
   - Trajectory movement

5. **PowerUp**
   - Extends GameEntity
   - Four types with different effects
   - Pulsing visual effect

6. **Particle**
   - Extends GameEntity
   - Explosion and effect particles
   - Fade-out animation

7. **GameManager**
   - Central game controller
   - Entity management
   - Collision detection
   - Game loop coordination

### Game Loop

```
1. Process Input (keyboard, mouse)
2. Update Game State (delta time based)
   - Player movement
   - Zombie AI
   - Bullet trajectories
   - Power-up timers
   - Particle physics
3. Collision Detection
   - Bullet vs Zombie
   - Zombie vs Player
   - PowerUp vs Player
4. Render
   - Clear canvas
   - Draw grid background
   - Draw all entities
   - Draw UI overlay
5. Repeat (60 FPS)
```

## ⚙️ Configuration

Game constants can be adjusted in the `GAME_CONFIG` object:

```typescript
const GAME_CONFIG = {
  PLAYER_SPEED: 5,           // Player movement speed
  PLAYER_SIZE: 30,           // Player radius
  PLAYER_MAX_HEALTH: 100,    // Maximum health
  BULLET_SPEED: 12,          // Bullet velocity
  BULLET_SIZE: 6,            // Bullet radius
  BULLET_DAMAGE: 25,         // Damage per bullet
  SHOOT_COOLDOWN: 150,       // ms between shots
  ZOMBIE_BASE_SPEED: 2,      // Normal zombie speed
  ZOMBIE_SIZE: 35,           // Zombie radius
  ZOMBIE_HEALTH: 50,         // Normal zombie HP
  ZOMBIE_DAMAGE: 10,         // Damage per zombie hit
  ZOMBIE_SPAWN_INTERVAL: 2000, // ms between spawns
  POWERUP_SIZE: 25,          // Power-up radius
  POWERUP_DURATION: 10000,   // Power-up effect duration
  POWERUP_SPAWN_INTERVAL: 15000, // ms between power-up spawns
};
```

## 🎨 Visual Features

- **Gradient Backgrounds**: Modern dark theme with purple accents
- **Glow Effects**: Neon-style entity glows
- **Particle Systems**: Explosions on zombie death
- **Health Bar**: Animated gradient health indicator
- **Power-up Indicators**: Active power-up badges
- **Aim Line**: Dashed line showing aim direction
- **Responsive Canvas**: Adapts to container size

## 📱 Browser Compatibility

- Chrome (recommended)
- Firefox
- Safari
- Edge

Requires HTML5 Canvas support.

## 🐛 Known Issues

- None currently reported

## 🤝 Contributing

Feel free to fork and modify! Some ideas for extensions:

- [ ] Add weapon types
- [ ] Add boss zombies
- [ ] Add achievements system
- [ ] Add sound effects
- [ ] Add multiplayer mode
- [ ] Add different maps/environments

## 📄 License

MIT License - feel free to use in your projects!

## 🙏 Acknowledgments

- Built with React + Vite + Tailwind CSS
- HTML5 Canvas for rendering
- TypeScript for type safety

---

**Enjoy the game! Survive as long as you can! 🧟‍♂️💀**
