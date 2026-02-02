// server/controllers/WebSocketController.js
import { GameService } from '../services/GameService.js';

const gameService = new GameService();
const connections = new Map();

export class WebSocketController {
  static handleConnection(ws, req) {
    const userId = req.session.userId;
    console.log(`🟢 Authenticated player connected: ${userId}`);
    connections.set(userId, ws);

    ws.on('message', async (data) => {
      try {
        const msg = JSON.parse(data);
        switch (msg.type) {
          case 'CREATE_ROOM': {
              const { roomCode } = gameService.createRoom();
              const roomState = gameService.joinRoom(roomCode, userId);
              ws.send(JSON.stringify({
                type: 'ROOM_CREATED',
                ...roomState,
                playerId: userId
              }));
              break;
            }
          case 'JOIN_ROOM': {
            const roomState = gameService.joinRoom(msg.roomCode, userId);
            ws.send(JSON.stringify({
              type: 'ROOM_JOINED',
              ...roomState,
              playerId: userId
            }));
            break;
          }
          case 'START_GAME': {
            const { roomCode } = msg;
            const room = gameService.getRoom(roomCode);
            if (!room || room.players[0]?.id !== userId) {
              throw new Error('Only host can start the game');
            }
            const roleAssignments = gameService.assignRoles(roomCode);
            roleAssignments.forEach(({ id, role }) => {
              WebSocketController.sendToPlayer(id, {
                type: 'GAME_STARTED',
                yourRole: role,
                roomCode
              });
            });
            WebSocketController.broadcastToRoom(roomCode, {
              type: 'GAME_STARTED_PUBLIC',
              startedBy: userId
            });
            break;
          }
          default:
            ws.send(JSON.stringify({ type: 'ERROR', message: 'Unknown message type' }));
        }
      } catch (err) {
        ws.send(JSON.stringify({ type: 'ERROR', message: err.message }));
      }
    });

    ws.on('close', () => {
      console.log(`🔴 Player disconnected: ${userId}`);
      connections.delete(userId);
    });
  }

  static sendToPlayer(playerId, message) {
    const ws = connections.get(playerId);
    if (ws?.readyState === ws.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  static broadcastToRoom(roomCode, message, excludePlayerId = null) {
    const room = gameService.getRoom(roomCode);
    if (!room) return;
    room.players.forEach(player => {
      if (player.id === excludePlayerId) return;
      this.sendToPlayer(player.id, message);
    });
  }
}