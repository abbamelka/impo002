export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene'); // ← MUST match the string you use in config
  }
  preload() {}
  create() {
    this.scene.start('PreloadScene');
  }
}