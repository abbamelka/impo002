// server/repositories/RoomRepository.js
const rooms = new Map(); // In-memory store

export class RoomRepository {
  create(room) {
    rooms.set(room.code, room);
    return room;
  }

  findByCode(code) {
    return rooms.get(code.toUpperCase());
  }

  delete(code) {
    rooms.delete(code);
  }

getAll() {
  return Array.from(rooms.values());
}
}