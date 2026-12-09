/**
 * Generate default squad for new team
 * 1 Coach + 11 Players (standard formation)
 */

const generateDefaultCoach = () => {
  return {
    name: 'مربی تیم',
    quality: 1, // شروع از کیفیت 1
    contract: {
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 سال
      originalCost: 0 // مجانی برای شروع
    }
  };
};

const generateDefaultPlayers = () => {
  // استاندارد فوتبال: 1 دروازه‌بان + 4 مدافع + 4 میانی + 2 مهاجم
  const positions = [
    { position: 'GK', count: 1, name: 'دروازه‌بان' },
    { position: 'DF', count: 4, name: 'مدافع' },
    { position: 'MF', count: 4, name: 'میانی' },
    { position: 'FW', count: 2, name: 'مهاجم' }
  ];

  const players = [];
  let playerNumber = 1;

  positions.forEach(({ position, count, name }) => {
    for (let i = 1; i <= count; i++) {
      players.push({
        name: `${name} ${playerNumber}`,
        age: 25,
        overall: 60, // مقدار شروع پیش‌فرض
        position: position,
        skills: {
          speed: 60,
          shot: 60,
          pass: 60,
          stamina: 60,
          defense: 60,
          dribble: 60,
          physical: 60
        },
        contract: {
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 سال
          originalCost: 0, // مجانی برای شروع
          isBasePlayer: true
        },
        isInjured: false,
        injuryEndTime: null
      });
      playerNumber++;
    }
  });

  return players;
};

module.exports = {
  generateDefaultCoach,
  generateDefaultPlayers
};
