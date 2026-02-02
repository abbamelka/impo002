// client/src/scenes/LobbyScene.js
export default class LobbyScene extends Phaser.Scene {
  constructor() {
    super('LobbyScene');
    this.socket = null;
    this.isSocketConnected = false;
    this.startButton = null;
    this.roomCodeText = null;
    this.playerList = null;
    this.statusText = null;
    this.roomInput = null;
  }

  async create() {
    this.add.rectangle(400, 300, 800, 600, 0x121212).setOrigin(0.5);

    try {
      const res = await fetch('/api/user/me');
      if (res.ok) {
        this.setupGameUI();
      } else {
        this.showLoginPrompt();
      }
    } catch (err) {
      console.error('Auth check failed:', err);
      this.showLoginPrompt();
    }
  }

  showLoginPrompt() {
    this.add.text(400, 180, 'IMPOSTER GAME', {
      fontSize: '42px',
      fill: '#ff4444'
    }).setOrigin(0.5);

    this.add.text(400, 250, 'Sign in to play', {
      fontSize: '24px',
      fill: '#aaa'
    }).setOrigin(0.5);

    const telebirrBtn = this.add.rectangle(400, 310, 240, 50, 0x007bff).setOrigin(0.5).setInteractive();
    this.add.text(400, 310, 'Login with TeleBirr', { fill: '#fff', fontSize: '20px' }).setOrigin(0.5);
    telebirrBtn.on('pointerdown', () => {
      window.location.href = '/api/auth/telebirr';
    });

    const googleBtn = this.add.rectangle(400, 380, 240, 50, 0xdb4437).setOrigin(0.5).setInteractive();
    this.add.text(400, 380, 'Login with Google', { fill: '#fff', fontSize: '20px' }).setOrigin(0.5);
    googleBtn.on('pointerdown', () => {
      window.location.href = '/api/auth/google';
    });
  }

  setupGameUI() {
    this.add.rectangle(400, 300, 800, 600, 0x121212).setOrigin(0.5);

    this.add.text(400, 80, 'IMPOSTER GAME', {
      fontSize: '42px',
      fill: '#ff4444',
      fontFamily: 'Arial',
      stroke: '#000',
      strokeThickness: 3
    }).setOrigin(0.5);

    this.roomCodeText = this.add.text(400, 140, 'Room: ???', {
      fill: '#00ccff',
      fontSize: '24px'
    }).setOrigin(0.5);

    this.playerList = this.add.text(400, 180, 'Players: ...', {
      fill: '#fff',
      fontSize: '18px',
      align: 'center'
    }).setOrigin(0.5);

    this.statusText = this.add.text(400, 450, '', {
      fill: '#ffcc00',
      fontSize: '18px'
    }).setOrigin(0.5);

    const createBtn = this.add.rectangle(400, 250, 220, 50, 0x3366cc).setOrigin(0.5).setInteractive();
    this.add.text(400, 250, 'Create Room', { fill: '#fff', fontSize: '22px' }).setOrigin(0.5);
    createBtn.on('pointerdown', () => this.createRoom());

    this.add.text(400, 310, 'Or join with code:', { fill: '#ccc', fontSize: '18px' }).setOrigin(0.5);
    this.roomInput = this.add.dom(400, 350).createFromHTML(
      '<input type="text" id="roomCode" placeholder="ABCD" maxlength="4" style="width:120px; font-size:18px; text-align:center;">'
    );

    const joinBtn = this.add.rectangle(400, 400, 180, 40, 0x22aa22).setOrigin(0.5).setInteractive();
    this.add.text(400, 400, 'Join Room', { fill: '#fff', fontSize: '20px' }).setOrigin(0.5);
    joinBtn.on('pointerdown', () => this.joinRoom());

    this.connectToServer();
  }

  connectToServer() {
    this.socket = new WebSocket(`ws://${window.location.host}/game`);
    
    this.socket.onopen = () => {
      console.log('✅ WebSocket connected');
      this.isSocketConnected = true;
    };
    
    this.socket.onmessage = (event) => this.handleMessage(JSON.parse(event.data));
    
    this.socket.onclose = () => {
      console.log('WebSocket closed');
      this.isSocketConnected = false;
    };
    
    this.socket.onerror = (err) => {
      console.error('WebSocket error:', err);
      this.isSocketConnected = false;
    };
  }

  createRoom() {
    if (!this.isSocketConnected) {
      this.statusText.setText('Connecting to server...');
      return;
    }
    this.socket.send(JSON.stringify({ type: 'CREATE_ROOM' }));
  }

  joinRoom() {
    const code = document.getElementById('roomCode')?.value?.toUpperCase().trim();
    if (!code || code.length !== 4) {
      this.statusText.setText('Enter a 4-letter code!');
      return;
    }
    
    if (!this.isSocketConnected) {
      this.statusText.setText('Connecting to server...');
      return;
    }
    
    this.socket.send(JSON.stringify({ type: 'JOIN_ROOM', roomCode: code }));
  }

updateLobbyUI(roomData) {
  // 🔒 Safety check for missing players
  const players = roomData.players || [];
  
  this.roomCodeText.setText(`Room: ${roomData.roomCode}`);
  const playerNames = players.map(p => p.id).join(', ');
  this.playerList.setText(`Players (${players.length}): ${playerNames}`);

  if (!this.startButton && roomData.isHost && players.length >= 4) {
    this.startButton = this.add.rectangle(400, 550, 200, 50, 0xff3333).setOrigin(0.5).setInteractive();
    this.add.text(400, 550, 'Start Game', { fill: '#fff', fontSize: '22px' }).setOrigin(0.5);
    this.startButton.on('pointerdown', () => {
      this.socket.send(JSON.stringify({ type: 'START_GAME', roomCode: roomData.roomCode }));
    });
  }
}

  handleMessage(msg) {
    switch (msg.type) {
      case 'ROOM_CREATED':
      case 'ROOM_JOINED':
        this.updateLobbyUI(msg);
        break;
      case 'GAME_STARTED':
        this.scene.start('GameScene', {
          roomCode: msg.roomCode,
          playerId: msg.playerId,
          role: msg.yourRole
        });
        break;
      case 'ERROR':
        this.statusText.setText(msg.message);
        break;
    }
  }

  shutdown() {
    if (this.socket) this.socket.close();
  }
}