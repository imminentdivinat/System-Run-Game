import Phaser from 'phaser';
import { GameCallbacks } from '../GameManager';

const LANE_POSITIONS = [280, 320, 360];

export default class GameScene extends Phaser.Scene {
  private callbacks: GameCallbacks;
  private player!: Phaser.Physics.Matter.Image;
  private obstacles: Phaser.Physics.Matter.Image[] = [];
  private collectibles: Phaser.Physics.Matter.Image[] = [];
  private ground!: Phaser.Physics.Matter.Image;
  private score = 0;
  private speed = 5;
  private spawnEvent?: Phaser.Time.TimerEvent;
  private collectibleEvent?: Phaser.Time.TimerEvent;
  private difficultyEvent?: Phaser.Time.TimerEvent;
  private dead = false;
  private isDucking = false;
  private activeLane = 1;
  private targetLane = 1;
  private jumpReady = true;

  constructor(callbacks: GameCallbacks) {
    super({ key: 'GameScene' });
    this.callbacks = callbacks;
  }

  preload() {
    this.createTextures();
  }

  create() {
    this.createBackground();
    this.createGround();
    this.createPlayer();
    this.createInput();
    this.createCollisionHandlers();
    this.resetRun();
  }

  startRun() {
    this.resetRun();
  }

  update() {
    if (this.dead) {
      return;
    }

    this.updatePlayerLane();
    this.moveWorldObjects();
  }

  private createTextures() {
    const playerGraphics = this.add.graphics();
    playerGraphics.fillStyle(0xffffff, 1).fillRoundedRect(0, 0, 60, 92, 16);
    playerGraphics.fillStyle(0x202020, 1).fillEllipse(30, 26, 40, 40);
    playerGraphics.fillStyle(0x111111, 1).fillCircle(20, 24, 5).fillCircle(40, 24, 5);
    playerGraphics.fillStyle(0x111111, 1).fillRect(22, 42, 16, 4);
    playerGraphics.fillStyle(0x3c6eff, 1).fillRect(10, 54, 40, 28);
    playerGraphics.fillTriangle(30, 54, 16, 96, 44, 96);
    playerGraphics.fillStyle(0xffcc00, 1).fillRect(28, 58, 8, 32);
    playerGraphics.lineStyle(6, 0x111111, 1).strokeRoundedRect(0, 0, 60, 92, 16);
    playerGraphics.generateTexture('playerSprite', 60, 92);
    playerGraphics.destroy();

    const moneyGraphics = this.add.graphics();
    moneyGraphics.fillStyle(0xffd700, 1).fillCircle(24, 24, 22);
    moneyGraphics.fillStyle(0x1b5e20, 1).fillRect(18, 14, 12, 20);
    moneyGraphics.fillStyle(0xffffff, 1).fillCircle(24, 24, 8);
    moneyGraphics.generateTexture('moneySprite', 48, 48);
    moneyGraphics.destroy();

    const obstacleGraphics = this.add.graphics();
    obstacleGraphics.fillStyle(0xd62828, 1).fillCircle(18, 18, 18);
    obstacleGraphics.fillStyle(0xffffff, 1).fillCircle(12, 14, 4).fillCircle(24, 14, 4);
    obstacleGraphics.fillStyle(0x222222, 1).fillRect(14, 24, 8, 10);
    obstacleGraphics.generateTexture('obstacleSprite', 36, 36);
    obstacleGraphics.destroy();
  }

  private createBackground() {
    this.add.rectangle(450, 260, 900, 520, 0x92dfff);
    this.add.rectangle(450, 450, 900, 140, 0x5c4b51);
    const road = this.add.rectangle(450, 420, 900, 120, 0x2b2b2b);
    road.setStrokeStyle(8, 0x4b4b4b);
    for (let x = 80; x < 900; x += 120) {
      this.add.rectangle(x, 420, 80, 8, 0xffe066);
    }
  }

  private createGround() {
    this.ground = this.matter.add.rectangle(450, 472, 900, 96, {
      isStatic: true,
      friction: 0.8,
      label: 'ground',
    }) as unknown as Phaser.Physics.Matter.Image;
  }

  private createPlayer() {
    this.player = this.matter.add.image(140, LANE_POSITIONS[1], 'playerSprite', undefined, {
      shape: { type: 'rectangle', width: 60, height: 92 },
      friction: 0.05,
      restitution: 0,
      label: 'player',
    });
    this.player.setFixedRotation();
    this.player.setMass(1.4);
  }

  private createInput() {
    this.input.keyboard?.on('keydown-UP', () => this.jump());
    this.input.keyboard?.on('keydown-DOWN', () => this.duck());
    this.input.keyboard?.on('keyup-DOWN', () => this.standUp());
    this.input.keyboard?.on('keydown-LEFT', () => this.changeLane(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.changeLane(1));
    this.input.on('pointerdown', () => this.jump());
  }

  private createCollisionHandlers() {
    this.matter.world.on('collisionstart', (event: Phaser.Physics.Matter.Events.CollisionStartEvent) => {
      event.pairs.forEach((pair: any) => {
        const bodyA = pair.bodyA.gameObject as Phaser.GameObjects.GameObject | undefined;
        const bodyB = pair.bodyB.gameObject as Phaser.GameObjects.GameObject | undefined;
        if (!bodyA || !bodyB) {
          return;
        }

        const objects = [bodyA, bodyB];
        const playerHit = objects.find((obj) => obj === this.player);
        const collectible = objects.find((obj) => obj instanceof Phaser.Physics.Matter.Image && obj.texture.key === 'moneySprite') as Phaser.Physics.Matter.Image | undefined;
        const obstacle = objects.find((obj) => obj instanceof Phaser.Physics.Matter.Image && obj.texture.key === 'obstacleSprite') as Phaser.Physics.Matter.Image | undefined;

        if (playerHit && collectible && !this.dead) {
          collectible.destroy();
          this.collectibles = this.collectibles.filter((item) => item !== collectible);
          this.changeScore(10);
        }

        if (playerHit && obstacle && !this.dead) {
          this.finishRun();
        }
      });
    });
  }

  private resetRun() {
    this.dead = false;
    this.isDucking = false;
    this.score = 0;
    this.speed = 5;
    this.activeLane = 1;
    this.targetLane = 1;
    this.jumpReady = true;
    this.player.setPosition(140, LANE_POSITIONS[1]);
    this.player.setVelocity(0, 0);
    this.player.setAngle(0);
    this.player.setScale(1);
    this.player.setIgnoreGravity(false);
    this.clearWorldObjects();
    this.callbacks.onScore(this.score);

    this.spawnEvent?.destroy();
    this.collectibleEvent?.destroy();
    this.difficultyEvent?.destroy();

    this.spawnEvent = this.time.addEvent({
      delay: 1300,
      callback: this.spawnObstacle,
      callbackScope: this,
      loop: true,
    });

    this.collectibleEvent = this.time.addEvent({
      delay: 1700,
      callback: this.spawnCollectible,
      callbackScope: this,
      loop: true,
    });

    this.difficultyEvent = this.time.addEvent({
      delay: 8000,
      callback: this.increaseChallenge,
      callbackScope: this,
      loop: true,
    });
  }

  private clearWorldObjects() {
    this.obstacles.forEach((item) => item.destroy());
    this.collectibles.forEach((item) => item.destroy());
    this.obstacles = [];
    this.collectibles = [];
  }

  private changeScore(amount: number) {
    this.score += amount;
    this.callbacks.onScore(this.score);
  }

  private finishRun() {
    this.dead = true;
    if (this.spawnEvent) {
      this.spawnEvent.paused = true;
    }
    if (this.collectibleEvent) {
      this.collectibleEvent.paused = true;
    }
    if (this.difficultyEvent) {
      this.difficultyEvent.paused = true;
    }
    this.obstacles.forEach((item) => item.setVelocityX(0));
    this.collectibles.forEach((item) => item.setVelocityX(0));
    this.player.setTint(0xff9999);
    this.callbacks.onGameOver(this.score);
  }

  private spawnObstacle() {
    const spawnLane = Phaser.Math.RND.pick(LANE_POSITIONS);
    const y = spawnLane;
    const obstacle = this.matter.add.image(940, y, 'obstacleSprite', undefined, {
      shape: { type: 'circle', radius: 18 },
      isSensor: false,
      ignoreGravity: true,
      frictionAir: 0.02,
      label: 'obstacle',
    });
    obstacle.setVelocity(-this.speed, 0);
    obstacle.setFixedRotation();
    obstacle.setDepth(2);
    this.obstacles.push(obstacle);
  }

  private spawnCollectible() {
    const y = Phaser.Math.RND.pick(LANE_POSITIONS);
    const collectible = this.matter.add.image(940, y - 40, 'moneySprite', undefined, {
      isSensor: true,
      ignoreGravity: true,
      label: 'collectible',
    });
    collectible.setVelocity(-this.speed * 0.9, 0);
    collectible.setDepth(2);
    this.collectibles.push(collectible);
  }

  private increaseChallenge() {
    this.speed = Math.min(this.speed + 0.6, 12);
    if (this.spawnEvent) {
      const newDelay = Math.max(700, this.spawnEvent.delay - 120);
      this.spawnEvent.reset({
        delay: newDelay,
        callback: this.spawnObstacle,
        callbackScope: this,
        loop: true,
      });
    }
  }

  private jump() {
    if (this.dead) {
      return;
    }
    if (!this.jumpReady) {
      return;
    }
    this.player.setVelocityY(-13);
    this.jumpReady = false;
    this.time.delayedCall(550, () => {
      this.jumpReady = true;
    });
  }

  private duck() {
    if (this.dead || this.isDucking) {
      return;
    }
    this.isDucking = true;
    this.player.setScale(1, 0.65);
    this.player.setBody({ type: 'rectangle', width: 60, height: 60 }, { ignoreGravity: false });
  }

  private standUp() {
    if (!this.isDucking) {
      return;
    }
    this.isDucking = false;
    this.player.setScale(1, 1);
    this.player.setBody({ type: 'rectangle', width: 60, height: 92 }, { ignoreGravity: false });
  }

  private changeLane(direction: number) {
    if (this.dead) {
      return;
    }
    this.targetLane = Phaser.Math.Clamp(this.targetLane + direction, 0, LANE_POSITIONS.length - 1);
  }

  private updatePlayerLane() {
    const targetY = LANE_POSITIONS[this.targetLane];
    const currentY = this.player.y;
    const delta = targetY - currentY;
    if (Math.abs(delta) > 2) {
      this.player.setVelocityY(Phaser.Math.Clamp(delta * 0.35, -4, 4));
    } else {
      this.player.setVelocityY(0);
      this.player.setY(targetY);
    }
  }

  private moveWorldObjects() {
    const offscreenX = -100;
    this.obstacles = this.obstacles.filter((item) => {
      if (item.x < offscreenX) {
        item.destroy();
        return false;
      }
      item.setVelocityX(-this.speed);
      return true;
    });
    this.collectibles = this.collectibles.filter((item) => {
      if (item.x < offscreenX) {
        item.destroy();
        return false;
      }
      item.setVelocityX(-this.speed * 0.85);
      return true;
    });
  }
}
