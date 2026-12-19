// Petit "bus d'événements" partagé : permet aux parties du jeu de se parler
// sans se connaître. Exemple : events.emit('player:damaged', { amount: 10 })
const listeners = new Map();

export const events = {
  on(name, callback) {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(callback);
  },
  off(name, callback) {
    listeners.get(name)?.delete(callback);
  },
  emit(name, data) {
    listeners.get(name)?.forEach((cb) => cb(data));
  },
};
