async function simulateMatch(io, match) {
  match.status = "live";
  await match.save();

  for (let minute = 1; minute <= 90; minute += 5) {

    if (Math.random() > 0.7) {
      const isHome = Math.random() > 0.5;

      if (isHome) match.homeScore++;
      else match.awayScore++;

      const event = {
        minute,
        type: "goal",
        text: `گل برای ${isHome ? "میزبان" : "میهمان"} در دقیقه ${minute}`
      };

      match.events.push(event);
      await match.save();

      io.emit("match:event", event);
    }

    await new Promise(r => setTimeout(r, 2000));
  }

  match.status = "finished";
  await match.save();
}