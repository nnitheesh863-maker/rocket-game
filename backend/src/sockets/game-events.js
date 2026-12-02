import { Leaderboard } from '../models/Leaderboard.js';

export function registerGameSocketEvents(io, socket, activeEngineers) {
  socket.on('mission:status', (payload) => {
    io.emit('mission:event', {
      engineer: socket.user?.username || 'Guest Engineer',
      missionId: payload?.missionId,
      status: payload?.status,
      timestamp: Date.now()
    });
  });

  socket.on('leaderboard:subscribe', async () => {
    try {
      const top = await Leaderboard.find().sort({ totalScore: -1 }).limit(15).lean();
      socket.emit('leaderboard:update', top);
    } catch { /* ignore if DB unavailable */ }
  });

  socket.on('disconnect', () => {
    activeEngineers.delete(socket.id);
    io.emit('presence:update', { onlineEngineers: activeEngineers.size });
  });
}
