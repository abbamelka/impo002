// server/config/gameConfig.js
export const MIN_PLAYERS = parseInt(process.env.MIN_PLAYERS) || 4;
export const MAX_PLAYERS = parseInt(process.env.MAX_PLAYERS) || 10;
export const ROOM_CODE_LENGTH = 4;