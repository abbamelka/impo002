import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import LobbyScene from './scenes/LobbyScene.js';
import RoleRevealScene from './scenes/RoleRevealScene.js';
import GameScene from './scenes/GameScene.js';

const config = {
  type: Phaser.AUTO,
  width: window.innerWidth,
  height: window.innerHeight,
  parent: 'game-container',
  scene: [BootScene, PreloadScene, LobbyScene, RoleRevealScene, GameScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  dom: { createContainer: true },
  input: { activePointers: 2 },
  physics: {
    default: 'arcade',
    arcade: { debug: false }
  }
};

window.addEventListener('load', () => {
  window.game = new Phaser.Game(config);
});
