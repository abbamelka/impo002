// server/services/GameService.js
import { Room } from '../models/Room.js';
import { generateRoomCode } from '../utils/roomCodeGenerator.js';
import { RoomRepository } from '../repositories/RoomRepository.js';
import { MIN_PLAYERS, MAX_PLAYERS } from '../config/gameConfig.js';

const roomRepo = new RoomRepository();

export class GameService {
  /**
   * Creates a new room with a unique code
   * @returns {{ roomCode: string, room: Room }}
   */
  createRoom() {
    let code;
    do {
      code = generateRoomCode();
    } while (roomRepo.findByCode(code));

    const room = new Room(code);
    roomRepo.create(room);
    return { roomCode: code };
  }

  /**
   * Adds an authenticated player to a room
   * @param {string} roomCode
   * @param {string} playerId - From session (telebirr user ID)
   * @returns {Room}
   */
 joinRoom(roomCode, playerId) {
  const room = roomRepo.findByCode(roomCode);
  if (!room) throw new Error('Room not found');
  if (room.status !== 'WAITING') throw new Error('Game already started');
  if (room.isFull()) throw new Error('Room is full');

  const existing = room.players.find(p => p.id === playerId);
  if (!existing) {
    room.addPlayer(playerId);
  }
  
  // Determine if this player is the host (first player)
  const isHost = room.players[0]?.id === playerId;

  return {
    roomCode: room.code,
    players: room.players.map(p => ({ id: p.id })),
    isHost
  };
}
// Find room by player ID
getRoomByPlayer(playerId) {
  for (const room of roomRepo.getAll()) {
    if (room.players.some(p => p.id === playerId)) {
      return room;
    }
  }
  return null;
}
  /**
   * Retrieves a room by code
   * @param {string} roomCode
   * @returns {Room | undefined}
   */
  getRoom(roomCode) {
    return roomRepo.findByCode(roomCode);
  }

  /**
   * Assigns roles (Imposter/Crewmate) and starts the game
   * Follows algorithm step #2
   * @param {string} roomCode
   * @returns {Array<{ id: string, role: 'imposter' | 'crewmate' }>}
   */
  assignRoles(roomCode) {
    const room = this.getRoom(roomCode);
    if (!room) throw new Error('Room not found');
    if (room.status !== 'WAITING') throw new Error('Game already started');
    if (room.getPlayerCount() < MIN_PLAYERS) {
      throw new Error(`At least ${MIN_PLAYERS} players required to start`);
    }

    // Determine imposter count (per Among Us logic)
    const playerCount = room.getPlayerCount();
    const imposterCount = playerCount <= 6 ? 1 : playerCount <= 9 ? 2 : 3;

    // Shuffle players
    const shuffledPlayers = [...room.players].sort(() => Math.random() - 0.5);

    // Assign roles
    room.players.forEach(player => {
      player.role = 'crewmate';
      player.alive = true;
    });

    for (let i = 0; i < imposterCount; i++) {
      shuffledPlayers[i].role = 'imposter';
    }

    room.imposters = imposterCount;
    room.status = 'ACTIVE';

    // Return private role info for each player
    return room.players.map(p => ({
      id: p.id,
      role: p.role
    }));
  }

  /**
   * Starts emergency meeting or body report
   * @param {string} roomCode
   * @param {string} reporterId
   * @param {string} [bodyId] - Optional: dead player ID
   */
  startMeeting(roomCode, reporterId, bodyId = null) {
    const room = this.getRoom(roomCode);
    if (!room || room.status !== 'ACTIVE') throw new Error('Invalid game state');

    // Validate reporter is alive
    const reporter = room.players.find(p => p.id === reporterId);
    if (!reporter || !reporter.alive) throw new Error('Reporter is not alive');

    room.status = 'MEETING';
    return { reporterId, bodyId };
  }

  /**
   * Ends meeting and processes vote result
   * @param {string} roomCode
   * @param {string | null} votedOutId - null if no elimination (tie/skip)
   */
  endMeeting(roomCode, votedOutId) {
    const room = this.getRoom(roomCode);
    if (!room || room.status !== 'MEETING') throw new Error('No active meeting');

    if (votedOutId) {
      const player = room.players.find(p => p.id === votedOutId);
      if (player) {
        player.alive = false;
      }
    }

    room.status = 'ACTIVE';
    return this.checkWinCondition(roomCode);
  }

  /**
   * Checks win conditions (step #8)
   * @param {string} roomCode
   * @returns {{ winner: 'crewmates' | 'imposters' | null, reason: string }}
   */
  checkWinCondition(roomCode) {
    const room = this.getRoom(roomCode);
    if (!room || room.status === 'ENDED') return { winner: null, reason: '' };

    const alivePlayers = room.players.filter(p => p.alive);
    const aliveImposters = alivePlayers.filter(p => p.role === 'imposter').length;
    const aliveCrewmates = alivePlayers.length - aliveImposters;

    // Crewmates win: all imposters eliminated OR all tasks done
    if (aliveImposters === 0) {
      room.status = 'ENDED';
      return { winner: 'crewmates', reason: 'All imposters eliminated' };
    }

    // Imposters win: imposters >= crewmates
    if (aliveImposters >= aliveCrewmates) {
      room.status = 'ENDED';
      return { winner: 'imposters', reason: 'Imposters equal or outnumber crewmates' };
    }

    // Optional: add task completion logic later
    // if (room.tasksCompleted >= room.totalTasks) {
    //   room.status = 'ENDED';
    //   return { winner: 'crewmates', reason: 'All tasks completed' };
    // }

    return { winner: null, reason: '' };
  }
}