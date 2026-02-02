// server/utils/roomCodeGenerator.js
import { ROOM_CODE_LENGTH } from '../config/gameConfig.js';

export function generateRoomCode() {
  let result = '';
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}