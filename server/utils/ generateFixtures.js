function generateFixtures(teams) {
  const fixtures = [];
  const totalTeams = teams.length;

  for (let week = 0; week < totalTeams - 1; week++) {
    for (let i = 0; i < totalTeams / 2; i++) {
      const home = teams[i];
      const away = teams[totalTeams - 1 - i];

      fixtures.push({
        week: week + 1,
        homeTeam: home,
        awayTeam: away
      });
    }

    teams.splice(1, 0, teams.pop());
  }

  return fixtures;
}

module.exports = generateFixtures;