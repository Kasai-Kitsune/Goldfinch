// Tracker badges: earned at mission end from the run's stats and kept in the save file.
export const BADGES = [
  { id: 'merciful', name: 'MERCIFUL', desc: 'Spared every soldier who surrendered', test: (s) => s.surrenders > 0 && s.surrenderedKills === 0 },
  { id: 'warcriminal', name: 'WAR CRIMINAL', desc: 'Killed every soldier who surrendered', test: (s) => s.surrenders > 0 && s.surrenderedKills >= s.surrenders },
  { id: 'ghost', name: 'GHOST', desc: 'Finished without raising the alarm', test: (s) => (s.alarms || 0) === 0 },
  { id: 'pacifist', name: 'PACIFIST', desc: 'Finished with no kills', test: (s) => s.kills === 0 },
  { id: 'untouchable', name: 'UNTOUCHABLE', desc: 'Finished without taking damage', test: (s) => s.damageTaken <= 0 },
  { id: 'deadeye', name: 'DEADEYE', desc: '60% accuracy or better over 10+ shots', test: (s) => s.shots >= 10 && s.hits / s.shots >= 0.6 },
  { id: 'headhunter', name: 'HEADHUNTER', desc: 'Three or more kills, all headshots', test: (s) => s.kills >= 3 && s.headshots >= s.kills },
];

export function earnedBadges(stats) {
  return BADGES.filter((b) => b.test(stats)).map((b) => b.id);
}
