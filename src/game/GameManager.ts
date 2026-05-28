import Phaser from 'phaser';
import GameScene from './scenes/GameScene';

export type GameCallbacks = {
  onScore: (score: number) => void;
  onGameOver: (score: number) => void;
};

export class GameManager {
  private game: Phaser.Game;
  private scene: GameScene;

  constructor(containerId: string, callbacks: GameCallbacks) {
    this.scene = new GameScene(callbacks);

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerId,
      width: 900,
      height: 520,
      backgroundColor: '#87cefa',
      scene: [this.scene],
      physics: {
        default: 'matter',
        matter: {
          gravity: { x: 0, y: 1.2 },
          debug: false,
        },
      },
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    });
  }

  startGame() {
    this.scene.startRun();
  }

  destroy() {
    this.game.destroy(true);
  }
}
