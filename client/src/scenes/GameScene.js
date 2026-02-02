// client/src/scenes/GameScene.js
export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
    this.socket = null;
    this.role = null;
    this.myPlayer = null;
    this.otherPlayers = {};
    this.cursors = null;
  }

  init(data) {
    this.role = data.role;
  }

  create() {
    // Connect to WebSocket server
    this.socket = new WebSocket('ws://localhost:3000/game');
    this.socket.onmessage = (event) => this.handleMessage(JSON.parse(event.data));
    this.socket.onclose = () => console.log('WebSocket disconnected');

    // Background
    this.add.rectangle(400, 300, 800, 600, 0x222233).setOrigin(0.5);
    this.add.text(400, 50, 'GAME IN PROGRESS', {
      fontSize: '24px',
      fill: '#fff'
    }).setOrigin(0.5);

    // Create local player avatar
    const color = this.role === 'imposter' ? 0xff0000 : 0x00ccff;
    this.myPlayer = this.add.circle(400, 300, 15, color);
    this.myPlayer.setDepth(10);

    // Input setup
    this.cursors = this.input.keyboard.createCursorKeys();
    this.input.on('pointermove', (pointer) => {
      if (pointer.isDown) {
        this.movePlayer(pointer.x, pointer.y);
      }
    });

    // Send initial position
    this.sendPosition(400, 300);
  }

  update() {
    if (!this.myPlayer) return;

    let moved = false;
    let x = this.myPlayer.x;
    let y = this.myPlayer.y;

    if (this.cursors.left.isDown) { x -= 5; moved = true; }
    if (this.cursors.right.isDown) { x += 5; moved = true; }
    if (this.cursors.up.isDown) { y -= 5; moved = true; }
    if (this.cursors.down.isDown) { y += 5; moved = true; }

    if (moved) {
      this.movePlayer(x, y);
    }
  }

  movePlayer(x, y) {
    // Clamp to screen bounds
    x = Phaser.Math.Clamp(x, 50, 750);
    y = Phaser.Math.Clamp(y, 50, 550);
    this.myPlayer.setPosition(x, y);
    this.sendPosition(Math.floor(x), Math.floor(y));
  }

  sendPosition(x, y) {
  if (this.socket?.readyState === WebSocket.OPEN) {
    this.socket.send(JSON.stringify({
      type: 'PLAYER_MOVE',
      x,
      y
    }));
  }
}


  handleMessage(msg) {
    switch (msg.type) {
      case 'PLAYER_CONNECTED':
        this.addOtherPlayer(msg.playerId, msg.x, msg.y, msg.role);
        break;
      case 'PLAYER_MOVED':
        this.updateOtherPlayer(msg.playerId, msg.x, msg.y);
        break;
      case 'PLAYER_DISCONNECTED':
        this.removeOtherPlayer(msg.playerId);
        break;
    }
  }

  addOtherPlayer(id, x, y, role) {
    if (this.otherPlayers[id]) return;
    const color = role === 'imposter' ? 0xff0000 : 0x00ccff;
    const circle = this.add.circle(x, y, 12, color, 0.7);
    this.otherPlayers[id] = circle;
  }

  updateOtherPlayer(id, x, y) {
    const player = this.otherPlayers[id];
    if (player) {
      player.setPosition(x, y);
    }
  }

  removeOtherPlayer(id) {
    const player = this.otherPlayers[id];
    if (player) {
      player.destroy();
      delete this.otherPlayers[id];
    }
  }

  shutdown() {
    if (this.socket) {
      this.socket.close();
    }
  }
}