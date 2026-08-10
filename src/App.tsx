import { useEffect, useRef, useState, useCallback } from 'react';

// ==================== GAME CONSTANTS ====================
const GAME_CONFIG = {
  PLAYER_SPEED: 6,
  PLAYER_SIZE: 30,
  PLAYER_MAX_HEALTH: 100,
  BULLET_SPEED: 15,
  BULLET_SIZE: 8,
  BULLET_DAMAGE: 35,
  SHOOT_COOLDOWN: 120,
  ZOMBIE_BASE_SPEED: 1.5,
  ZOMBIE_SIZE: 35,
  ZOMBIE_HEALTH: 40,
  ZOMBIE_DAMAGE: 8,
  ZOMBIE_SPAWN_INTERVAL: 3000,
  POWERUP_SIZE: 25,
  POWERUP_DURATION: 12000,
  POWERUP_SPAWN_INTERVAL: 12000,
};

// ==================== VECTOR2 CLASS ====================
class Vector2 {
  x: number;
  y: number;

  constructor(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
  }

  add(v: Vector2): Vector2 {
    return new Vector2(this.x + v.x, this.y + v.y);
  }

  subtract(v: Vector2): Vector2 {
    return new Vector2(this.x - v.x, this.y - v.y);
  }

  multiply(scalar: number): Vector2 {
    return new Vector2(this.x * scalar, this.y * scalar);
  }

  magnitude(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  normalize(): Vector2 {
    const mag = this.magnitude();
    if (mag === 0) return new Vector2(0, 0);
    return new Vector2(this.x / mag, this.y / mag);
  }

  distance(v: Vector2): number {
    return this.subtract(v).magnitude();
  }

  clone(): Vector2 {
    return new Vector2(this.x, this.y);
  }
}

// ==================== GAME ENTITY BASE CLASS ====================
abstract class GameEntity {
  position: Vector2;
  velocity: Vector2;
  size: number;
  color: string;
  markedForDeletion: boolean = false;

  constructor(x: number, y: number, size: number, color: string) {
    this.position = new Vector2(x, y);
    this.velocity = new Vector2(0, 0);
    this.size = size;
    this.color = color;
  }

  abstract update(deltaTime: number, canvasWidth: number, canvasHeight: number, player?: Player): void;
  abstract draw(ctx: CanvasRenderingContext2D): void;

  getBounds(): { x: number; y: number; width: number; height: number } {
    return {
      x: this.position.x - this.size / 2,
      y: this.position.y - this.size / 2,
      width: this.size,
      height: this.size,
    };
  }

  collidesWith(other: GameEntity): boolean {
    const a = this.getBounds();
    const b = other.getBounds();
    return a.x < b.x + b.width &&
           a.x + a.width > b.x &&
           a.y < b.y + b.height &&
           a.y + a.height > b.y;
  }
}

// ==================== PLAYER CLASS ====================
class Player extends GameEntity {
  health: number;
  maxHealth: number;
  score: number;
  isInvincible: boolean = false;
  invincibleTimer: number = 0;
  fireRateBoost: boolean = false;
  fireRateTimer: number = 0;
  speedBoost: boolean = false;
  speedBoostTimer: number = 0;

  constructor(x: number, y: number) {
    super(x, y, GAME_CONFIG.PLAYER_SIZE, '#4ade80');
    this.health = GAME_CONFIG.PLAYER_MAX_HEALTH;
    this.maxHealth = GAME_CONFIG.PLAYER_MAX_HEALTH;
    this.score = 0;
  }

  update(deltaTime: number, canvasWidth: number, canvasHeight: number): void {
    // Update power-up timers
    if (this.invincible) {
      this.invincibleTimer -= deltaTime;
      if (this.invincibleTimer <= 0) this.invincible = false;
    }
    if (this.fireRateBoost) {
      this.fireRateTimer -= deltaTime;
      if (this.fireRateTimer <= 0) this.fireRateBoost = false;
    }
    if (this.speedBoost) {
      this.speedBoostTimer -= deltaTime;
      if (this.speedBoostTimer <= 0) this.speedBoost = false;
    }

    // Apply velocity
    this.position = this.position.add(this.velocity);

    // Boundary collision
    this.position.x = Math.max(this.size / 2, Math.min(canvasWidth - this.size / 2, this.position.x));
    this.position.y = Math.max(this.size / 2, Math.min(canvasHeight - this.size / 2, this.position.y));

    // Reset velocity
    this.velocity = new Vector2(0, 0);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.position.x, this.position.y);

    // Draw player body
    ctx.beginPath();
    ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
    
    if (this.invincible) {
      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 20;
    } else if (this.speedBoost) {
      ctx.fillStyle = '#60a5fa';
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 15;
    } else {
      ctx.fillStyle = this.color;
    }
    
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw direction indicator
    if (this.velocity.magnitude() > 0) {
      const dir = this.velocity.normalize();
      ctx.beginPath();
      ctx.moveTo(dir.x * 10, dir.y * 10);
      ctx.lineTo(dir.x * 20, dir.y * 20);
      ctx.strokeStyle = '#166534';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.restore();
  }

  get invincible(): boolean {
    return this.isInvincible;
  }

  set invincible(value: boolean) {
    this.isInvincible = value;
    if (value) {
      this.invincibleTimer = GAME_CONFIG.POWERUP_DURATION;
    }
  }

  takeDamage(amount: number): boolean {
    if (this.invincible) return false;
    this.health -= amount;
    return this.health <= 0;
  }

  heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  addScore(points: number): void {
    this.score += points;
  }

  getSpeed(): number {
    let speed = GAME_CONFIG.PLAYER_SPEED;
    if (this.speedBoost) speed *= 1.5;
    return speed;
  }

  getShootCooldown(): number {
    if (this.fireRateBoost) return GAME_CONFIG.SHOOT_COOLDOWN / 2;
    return GAME_CONFIG.SHOOT_COOLDOWN;
  }
}

// ==================== ZOMBIE CLASS ====================
class Zombie extends GameEntity {
  health: number;
  speed: number;
  damage: number;
  type: 'normal' | 'fast' | 'tank';

  constructor(x: number, y: number, type: 'normal' | 'fast' | 'tank' = 'normal') {
    super(x, y, GAME_CONFIG.ZOMBIE_SIZE, '#dc2626');
    this.type = type;
    this.damage = GAME_CONFIG.ZOMBIE_DAMAGE;
    
    switch (type) {
      case 'fast':
        this.speed = GAME_CONFIG.ZOMBIE_BASE_SPEED * 1.5;
        this.health = GAME_CONFIG.ZOMBIE_HEALTH * 0.6;
        this.color = '#f97316';
        this.size = GAME_CONFIG.ZOMBIE_SIZE * 0.8;
        break;
      case 'tank':
        this.speed = GAME_CONFIG.ZOMBIE_BASE_SPEED * 0.6;
        this.health = GAME_CONFIG.ZOMBIE_HEALTH * 2;
        this.color = '#7f1d1d';
        this.size = GAME_CONFIG.ZOMBIE_SIZE * 1.4;
        break;
      default:
        this.speed = GAME_CONFIG.ZOMBIE_BASE_SPEED;
        this.health = GAME_CONFIG.ZOMBIE_HEALTH;
    }
  }

  update(_deltaTime: number, _canvasWidth: number, _canvasHeight: number, player: Player): void {
    // Chase player
    const direction = player.position.subtract(this.position).normalize();
    this.velocity = direction.multiply(this.speed);
    this.position = this.position.add(this.velocity);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.position.x, this.position.y);

    // Draw zombie body
    ctx.beginPath();
    ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // Draw zombie eyes
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-this.size / 6, -this.size / 8, this.size / 8, 0, Math.PI * 2);
    ctx.arc(this.size / 6, -this.size / 8, this.size / 8, 0, Math.PI * 2);
    ctx.fill();

    // Draw angry eyebrows
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-this.size / 4, -this.size / 4);
    ctx.lineTo(-this.size / 8, -this.size / 6);
    ctx.moveTo(this.size / 4, -this.size / 4);
    ctx.lineTo(this.size / 8, -this.size / 6);
    ctx.stroke();

    // Health bar for tanks
    if (this.type === 'tank') {
      const healthPercent = this.health / (GAME_CONFIG.ZOMBIE_HEALTH * 2);
      ctx.fillStyle = '#333';
      ctx.fillRect(-this.size / 2, -this.size / 2 - 10, this.size, 5);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-this.size / 2, -this.size / 2 - 10, this.size * healthPercent, 5);
    }

    ctx.restore();
  }

  takeDamage(amount: number): boolean {
    this.health -= amount;
    return this.health <= 0;
  }

  getScoreValue(): number {
    switch (this.type) {
      case 'fast': return 20;
      case 'tank': return 50;
      default: return 10;
    }
  }
}

// ==================== BULLET CLASS ====================
class Bullet extends GameEntity {
  damage: number;
  lifetime: number = 2000;

  constructor(x: number, y: number, direction: Vector2) {
    super(x, y, GAME_CONFIG.BULLET_SIZE, '#fbbf24');
    this.velocity = direction.normalize().multiply(GAME_CONFIG.BULLET_SPEED);
    this.damage = GAME_CONFIG.BULLET_DAMAGE;
  }

  update(deltaTime: number, canvasWidth: number, canvasHeight: number): void {
    this.position = this.position.add(this.velocity);
    this.lifetime -= deltaTime;

    // Remove if out of bounds or expired
    if (
      this.position.x < 0 ||
      this.position.x > canvasWidth ||
      this.position.y < 0 ||
      this.position.y > canvasHeight ||
      this.lifetime <= 0
    ) {
      this.markedForDeletion = true;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.position.x, this.position.y);

    // Draw bullet with trail effect
    ctx.beginPath();
    ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // Glow effect
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, this.size / 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();

    ctx.restore();
  }
}

// ==================== POWERUP CLASS ====================
type PowerUpType = 'health' | 'invincibility' | 'fireRate' | 'speed';

class PowerUp extends GameEntity {
  type: PowerUpType;
  lifetime: number = 15000;

  constructor(x: number, y: number, type: PowerUpType) {
    super(x, y, GAME_CONFIG.POWERUP_SIZE, '#a855f7');
    this.type = type;
    
    switch (type) {
      case 'health':
        this.color = '#22c55e';
        break;
      case 'invincibility':
        this.color = '#fbbf24';
        break;
      case 'fireRate':
        this.color = '#f97316';
        break;
      case 'speed':
        this.color = '#60a5fa';
        break;
    }
  }

  update(deltaTime: number, _canvasWidth: number, _canvasHeight: number): void {
    this.lifetime -= deltaTime;
    if (this.lifetime <= 0) {
      this.markedForDeletion = true;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.position.x, this.position.y);

    // Pulsing effect
    const pulse = 1 + Math.sin(Date.now() / 200) * 0.2;
    ctx.scale(pulse, pulse);

    // Draw power-up background
    ctx.beginPath();
    ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // Draw icon based on type
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let icon = '';
    switch (this.type) {
      case 'health': icon = '+'; break;
      case 'invincibility': icon = '★'; break;
      case 'fireRate': icon = '⚡'; break;
      case 'speed': icon = '»'; break;
    }
    ctx.fillText(icon, 0, 0);

    ctx.restore();
  }

  applyToPlayer(player: Player): void {
    switch (this.type) {
      case 'health':
        player.heal(30);
        break;
      case 'invincibility':
        player.invincible = true;
        break;
      case 'fireRate':
        player.fireRateBoost = true;
        player.fireRateTimer = GAME_CONFIG.POWERUP_DURATION;
        break;
      case 'speed':
        player.speedBoost = true;
        player.speedBoostTimer = GAME_CONFIG.POWERUP_DURATION;
        break;
    }
  }
}

// ==================== PARTICLE CLASS ====================
class Particle extends GameEntity {
  lifetime: number;
  maxLifetime: number;

  constructor(x: number, y: number, color: string, velocity: Vector2, lifetime: number) {
    super(x, y, Math.random() * 4 + 2, color);
    this.velocity = velocity;
    this.lifetime = lifetime;
    this.maxLifetime = lifetime;
  }

  update(deltaTime: number, _canvasWidth: number, _canvasHeight: number): void {
    this.position = this.position.add(this.velocity);
    this.velocity = this.velocity.multiply(0.98); // Friction
    this.lifetime -= deltaTime;
    if (this.lifetime <= 0) {
      this.markedForDeletion = true;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.position.x, this.position.y);
    const alpha = this.lifetime / this.maxLifetime;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.restore();
  }
}

// ==================== GAME MANAGER CLASS ====================
class GameManager {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  player: Player;
  zombies: Zombie[] = [];
  bullets: Bullet[] = [];
  powerUps: PowerUp[] = [];
  particles: Particle[] = [];
  keys: Set<string> = new Set();
  mousePosition: Vector2 = new Vector2(0, 0);
  lastShootTime: number = 0;
  lastZombieSpawn: number = 0;
  lastPowerUpSpawn: number = 0;
  gameTime: number = 0;
  isRunning: boolean = false;
  isGameOver: boolean = false;
  zombieSpawnInterval: number = GAME_CONFIG.ZOMBIE_SPAWN_INTERVAL;
  difficultyMultiplier: number = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.player = new Player(canvas.width / 2, canvas.height / 2);
    this.setupEventListeners();
  }

  setupEventListeners(): void {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.key.toLowerCase());
      if (e.key === ' ' && this.isRunning && !this.isGameOver) {
        this.shoot();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mousePosition = new Vector2(
        e.clientX - rect.left,
        e.clientY - rect.top
      );
    });

    this.canvas.addEventListener('click', () => {
      if (this.isRunning && !this.isGameOver) {
        this.shoot();
      }
    });
  }

  start(): void {
    this.player = new Player(this.canvas.width / 2, this.canvas.height / 2);
    this.zombies = [];
    this.bullets = [];
    this.powerUps = [];
    this.particles = [];
    this.gameTime = 0;
    this.isRunning = true;
    this.isGameOver = false;
    this.zombieSpawnInterval = GAME_CONFIG.ZOMBIE_SPAWN_INTERVAL;
    this.difficultyMultiplier = 1;
    this.lastZombieSpawn = 0;
    this.lastPowerUpSpawn = 0;
  }

  stop(): void {
    this.isRunning = false;
    this.isGameOver = true;
  }

  shoot(): void {
    const now = Date.now();
    if (now - this.lastShootTime < this.player.getShootCooldown()) return;

    const direction = this.mousePosition.subtract(this.player.position);
    if (direction.magnitude() > 0) {
      this.bullets.push(new Bullet(
        this.player.position.x,
        this.player.position.y,
        direction
      ));
      this.lastShootTime = now;
    }
  }

  spawnZombie(): void {
    const edge = Math.floor(Math.random() * 4);
    let x: number, y: number;

    switch (edge) {
      case 0: // Top
        x = Math.random() * this.canvas.width;
        y = -GAME_CONFIG.ZOMBIE_SIZE;
        break;
      case 1: // Right
        x = this.canvas.width + GAME_CONFIG.ZOMBIE_SIZE;
        y = Math.random() * this.canvas.height;
        break;
      case 2: // Bottom
        x = Math.random() * this.canvas.width;
        y = this.canvas.height + GAME_CONFIG.ZOMBIE_SIZE;
        break;
      default: // Left
        x = -GAME_CONFIG.ZOMBIE_SIZE;
        y = Math.random() * this.canvas.height;
    }

    // Determine zombie type based on difficulty (reduced special zombie spawn rates)
    const rand = Math.random();
    let type: 'normal' | 'fast' | 'tank' = 'normal';
    if (rand < 0.05 * this.difficultyMultiplier) {
      type = 'tank';
    } else if (rand < 0.15 * this.difficultyMultiplier) {
      type = 'fast';
    }

    this.zombies.push(new Zombie(x, y, type));
  }

  spawnPowerUp(): void {
    const x = Math.random() * (this.canvas.width - 100) + 50;
    const y = Math.random() * (this.canvas.height - 100) + 50;
    
    const types: PowerUpType[] = ['health', 'invincibility', 'fireRate', 'speed'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    this.powerUps.push(new PowerUp(x, y, type));
  }

  createExplosion(x: number, y: number, color: string, count: number = 10): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = Math.random() * 3 + 2;
      const velocity = new Vector2(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed
      );
      this.particles.push(new Particle(x, y, color, velocity, 500));
    }
  }

  update(deltaTime: number): void {
    if (!this.isRunning || this.isGameOver) return;

    this.gameTime += deltaTime;
    this.difficultyMultiplier = 1 + this.gameTime / 120000; // Increase difficulty every 2 minutes (capped at 2x)
    if (this.difficultyMultiplier > 2) this.difficultyMultiplier = 2;

    // Spawn zombies
    if (this.gameTime - this.lastZombieSpawn > this.zombieSpawnInterval / this.difficultyMultiplier) {
      this.spawnZombie();
      this.lastZombieSpawn = this.gameTime;
    }

    // Spawn power-ups
    if (this.gameTime - this.lastPowerUpSpawn > GAME_CONFIG.POWERUP_SPAWN_INTERVAL) {
      this.spawnPowerUp();
      this.lastPowerUpSpawn = this.gameTime;
    }

    // Update player movement
    const speed = this.player.getSpeed();
    if (this.keys.has('w') || this.keys.has('arrowup')) {
      this.player.velocity.y = -speed;
    }
    if (this.keys.has('s') || this.keys.has('arrowdown')) {
      this.player.velocity.y = speed;
    }
    if (this.keys.has('a') || this.keys.has('arrowleft')) {
      this.player.velocity.x = -speed;
    }
    if (this.keys.has('d') || this.keys.has('arrowright')) {
      this.player.velocity.x = speed;
    }

    // Update entities
    this.player.update(deltaTime, this.canvas.width, this.canvas.height);

    this.zombies.forEach(zombie => {
      zombie.update(deltaTime, this.canvas.width, this.canvas.height, this.player);
    });

    this.bullets.forEach(bullet => {
      bullet.update(deltaTime, this.canvas.width, this.canvas.height);
    });

    this.powerUps.forEach(powerUp => {
      powerUp.update(deltaTime, this.canvas.width, this.canvas.height);
    });

    this.particles.forEach(particle => {
      particle.update(deltaTime, this.canvas.width, this.canvas.height);
    });

    // Check collisions
    this.checkCollisions();

    // Clean up deleted entities
    this.zombies = this.zombies.filter(z => !z.markedForDeletion);
    this.bullets = this.bullets.filter(b => !b.markedForDeletion);
    this.powerUps = this.powerUps.filter(p => !p.markedForDeletion);
    this.particles = this.particles.filter(p => !p.markedForDeletion);

    // Check game over
    if (this.player.health <= 0) {
      this.stop();
    }
  }

  checkCollisions(): void {
    // Bullets vs Zombies
    this.bullets.forEach(bullet => {
      this.zombies.forEach(zombie => {
        if (bullet.collidesWith(zombie)) {
          bullet.markedForDeletion = true;
          if (zombie.takeDamage(bullet.damage)) {
            zombie.markedForDeletion = true;
            this.player.addScore(zombie.getScoreValue());
            this.createExplosion(zombie.position.x, zombie.position.y, zombie.color, 15);
          } else {
            this.createExplosion(bullet.position.x, bullet.position.y, '#fbbf24', 5);
          }
        }
      });
    });

    // Zombies vs Player
    this.zombies.forEach(zombie => {
      if (zombie.collidesWith(this.player)) {
        if (this.player.takeDamage(zombie.damage)) {
          this.createExplosion(this.player.position.x, this.player.position.y, '#ef4444', 20);
        }
      }
    });

    // Power-ups vs Player
    this.powerUps.forEach(powerUp => {
      if (powerUp.collidesWith(this.player)) {
        powerUp.applyToPlayer(this.player);
        powerUp.markedForDeletion = true;
        this.createExplosion(powerUp.position.x, powerUp.position.y, powerUp.color, 10);
      }
    });
  }

  draw(): void {
    // Clear canvas
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw grid pattern
    this.ctx.strokeStyle = '#2a2a4e';
    this.ctx.lineWidth = 1;
    const gridSize = 50;
    for (let x = 0; x < this.canvas.width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.canvas.height);
      this.ctx.stroke();
    }
    for (let y = 0; y < this.canvas.height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.canvas.width, y);
      this.ctx.stroke();
    }

    // Draw entities
    this.powerUps.forEach(p => p.draw(this.ctx));
    this.particles.forEach(p => p.draw(this.ctx));
    this.zombies.forEach(z => z.draw(this.ctx));
    this.bullets.forEach(b => b.draw(this.ctx));
    this.player.draw(this.ctx);

    // Draw aim line
    if (this.isRunning && !this.isGameOver) {
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([5, 5]);
      this.ctx.beginPath();
      this.ctx.moveTo(this.player.position.x, this.player.position.y);
      this.ctx.lineTo(this.mousePosition.x, this.mousePosition.y);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
    }
  }

  getPlayer(): Player {
    return this.player;
  }

  getGameTime(): number {
    return this.gameTime;
  }
}

// ==================== REACT COMPONENT ====================
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameManagerRef = useRef<GameManager | null>(null);
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'gameover'>('menu');
  const [score, setScore] = useState(0);
  const [health, setHealth] = useState(100);
  const [time, setTime] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [finalTime, setFinalTime] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('zombieSurvivalHighScore');
    return saved ? parseInt(saved, 10) : 0;
  });

  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const startGame = useCallback(() => {
    if (gameManagerRef.current) {
      gameManagerRef.current.start();
      setGameState('playing');
      setScore(0);
      setHealth(100);
      setTime(0);
      setFinalScore(0);
      setFinalTime(0);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      const container = canvas.parentElement;
      if (container) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    gameManagerRef.current = new GameManager(canvas);

    let animationId: number;
    let lastTime = Date.now();

    const gameLoop = () => {
      const now = Date.now();
      const deltaTime = now - lastTime;
      lastTime = now;

      if (gameManagerRef.current) {
        gameManagerRef.current.update(deltaTime);
        gameManagerRef.current.draw();

        const player = gameManagerRef.current.getPlayer();
        setScore(player.score);
        setHealth(player.health);
        setTime(gameManagerRef.current.getGameTime());

        if (gameManagerRef.current.isGameOver) {
          setFinalScore(player.score);
          setFinalTime(gameManagerRef.current.getGameTime());
          setGameState('gameover');
          if (player.score > highScore) {
            setHighScore(player.score);
            localStorage.setItem('zombieSurvivalHighScore', player.score.toString());
          }
        }
      }

      animationId = requestAnimationFrame(gameLoop);
    };

    animationId = requestAnimationFrame(gameLoop);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-4">
      {/* Game Container */}
      <div className="relative w-full max-w-6xl aspect-video bg-slate-800 rounded-xl overflow-hidden shadow-2xl border border-slate-700">
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-crosshair"
        />

        {/* HUD */}
        {gameState === 'playing' && (
          <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start pointer-events-none">
            {/* Health Bar */}
            <div className="flex items-center gap-3">
              <div className="w-48 h-6 bg-slate-800/80 rounded-full border border-slate-600 overflow-hidden backdrop-blur-sm">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-green-500 transition-all duration-300"
                  style={{ width: `${health}%` }}
                />
              </div>
              <span className="text-white font-bold text-lg drop-shadow-lg">{health}/100</span>
              <svg className="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
            </div>

            {/* Score and Time */}
            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-slate-400 text-xs uppercase tracking-wider">Score</p>
                <p className="text-yellow-400 font-bold text-2xl drop-shadow-lg">{score.toLocaleString()}</p>
              </div>
              <div className="text-center">
                <p className="text-slate-400 text-xs uppercase tracking-wider">Time</p>
                <p className="text-cyan-400 font-bold text-2xl drop-shadow-lg">{formatTime(time)}</p>
              </div>
            </div>

            {/* Power-up Indicators */}
            <div className="flex gap-2">
              {gameManagerRef.current?.getPlayer().invincible && (
                <div className="px-3 py-1 bg-yellow-500/80 rounded-full text-white text-sm font-bold animate-pulse backdrop-blur-sm">
                  ★ INVINCIBLE
                </div>
              )}
              {gameManagerRef.current?.getPlayer().fireRateBoost && (
                <div className="px-3 py-1 bg-orange-500/80 rounded-full text-white text-sm font-bold animate-pulse backdrop-blur-sm">
                  ⚡ RAPID FIRE
                </div>
              )}
              {gameManagerRef.current?.getPlayer().speedBoost && (
                <div className="px-3 py-1 bg-blue-500/80 rounded-full text-white text-sm font-bold animate-pulse backdrop-blur-sm">
                  » SPEED BOOST
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Menu */}
        {gameState === 'menu' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="text-center space-y-8">
              <div className="space-y-2">
                <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 drop-shadow-lg">
                  ZOMBIE SURVIVAL
                </h1>
                <p className="text-slate-400 text-lg">Survive the endless horde!</p>
              </div>

              <div className="flex gap-4 justify-center">
                <button
                  onClick={startGame}
                  className="px-8 py-4 bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold text-xl rounded-lg hover:from-red-500 hover:to-orange-500 transform hover:scale-105 transition-all shadow-lg hover:shadow-red-500/50"
                >
                  🎮 START GAME
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-left max-w-md mx-auto bg-slate-800/50 p-6 rounded-lg">
                <div>
                  <h3 className="text-yellow-400 font-bold mb-2">Controls</h3>
                  <ul className="text-slate-300 text-sm space-y-1">
                    <li>🎯 <strong>WASD</strong> - Move</li>
                    <li>🔫 <strong>Mouse Click / Space</strong> - Shoot</li>
                    <li>🎯 <strong>Mouse</strong> - Aim</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-green-400 font-bold mb-2">Power-ups</h3>
                  <ul className="text-slate-300 text-sm space-y-1">
                    <li>💚 <strong>Green</strong> - Health</li>
                    <li>⭐ <strong>Yellow</strong> - Invincibility</li>
                    <li>⚡ <strong>Orange</strong> - Rapid Fire</li>
                    <li>💙 <strong>Blue</strong> - Speed Boost</li>
                  </ul>
                </div>
              </div>

              {highScore > 0 && (
                <div className="text-yellow-400">
                  <p className="text-sm uppercase tracking-wider">High Score</p>
                  <p className="text-3xl font-bold">{highScore.toLocaleString()}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Game Over Screen */}
        {gameState === 'gameover' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="text-center space-y-6">
              <h2 className="text-6xl font-black text-red-500 drop-shadow-lg">GAME OVER</h2>
              
              <div className="grid grid-cols-2 gap-8 bg-slate-800/50 p-8 rounded-lg">
                <div>
                  <p className="text-slate-400 text-sm uppercase tracking-wider">Final Score</p>
                  <p className="text-yellow-400 font-bold text-4xl">{finalScore.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm uppercase tracking-wider">Survival Time</p>
                  <p className="text-cyan-400 font-bold text-4xl">{formatTime(finalTime)}</p>
                </div>
              </div>

              {finalScore >= highScore && finalScore > 0 && (
                <div className="text-green-400 animate-pulse">
                  <p className="text-2xl font-bold">🏆 NEW HIGH SCORE! 🏆</p>
                </div>
              )}

              <div className="flex gap-4 justify-center">
                <button
                  onClick={startGame}
                  className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold text-xl rounded-lg hover:from-green-500 hover:to-emerald-500 transform hover:scale-105 transition-all shadow-lg hover:shadow-green-500/50"
                >
                  🔄 PLAY AGAIN
                </button>
                <button
                  onClick={() => setGameState('menu')}
                  className="px-8 py-4 bg-slate-700 text-white font-bold text-xl rounded-lg hover:bg-slate-600 transform hover:scale-105 transition-all"
                >
                  📋 MAIN MENU
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Instructions Footer */}
      <div className="mt-4 text-slate-400 text-sm text-center">
        <p>Use <strong className="text-white">WASD</strong> to move • <strong className="text-white">Mouse</strong> to aim • <strong className="text-white">Click/Space</strong> to shoot</p>
      </div>
    </div>
  );
}
