// client/src/scenes/RoleRevealScene.js
export default class RoleRevealScene extends Phaser.Scene {
  constructor() {
    super('RoleRevealScene');
  }

  init(data) {
    this.role = data.role;
  }

  create() {
    this.add.rectangle(400, 300, 800, 600, 0x0f0f1a).setOrigin(0.5);

    const color = this.role === 'imposter' ? '#ff0000' : '#00ccff';
    const text = this.role === 'imposter' ? 'YOU ARE THE IMPOSTER!' : 'YOU ARE A CREWMATE!';

    this.add.text(400, 250, text, {
      fontSize: '36px',
      fill: color,
      fontFamily: 'Arial',
      stroke: '#000',
      strokeThickness: 4
    }).setOrigin(0.5);

    this.add.text(400, 320, 'Complete tasks or eliminate crewmates', {
      fontSize: '20px',
      fill: '#fff'
    }).setOrigin(0.5);

    // Auto-proceed to game after 3 seconds
    this.time.delayedCall(3000, () => {
      this.scene.start('GameScene', { role: this.role });
    });
  }
}