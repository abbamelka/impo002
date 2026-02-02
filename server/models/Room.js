// Add these properties in constructor:
export class Room {
  constructor(code) {
    this.code = code;
    this.status = 'WAITING'; // WAITING | ACTIVE | MEETING | ENDED
    this.players = [];
    this.imposters = 0;
    this.tasksCompleted = 0;
    this.totalTasks = 10; // placeholder
  }

  addPlayer(playerId) {
    if (this.isFull()) return false;
    this.players.push({
      id: playerId,
      role: null,     // 'imposter' or 'crewmate'
      alive: true,
      x: 0,
      y: 0
    });
    return true;
  }

  getPlayerCount() {
    return this.players.length;
  }

  isFull() {
    return this.players.length >= process.env.MAX_PLAYERS || this.players.length >= 10;
  }
}