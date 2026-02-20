// Supabase Edge Function: calculate-elo
// Called after a ranked match finishes to update ELO ratings

const K_FACTOR = 32;

interface MatchPayload {
  matchId: string;
  player1Id: string;
  player2Id: string;
  player1Wpm: number;
  player2Wpm: number;
  player1Accuracy: number;
  player2Accuracy: number;
  textContent: string;
}

function calcElo(ratingA: number, ratingB: number, scoreA: number) {
  const expected = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  return Math.round(K_FACTOR * (scoreA - expected));
}

Deno.serve(async (req) => {
  const payload: MatchPayload = await req.json();
  const {
    matchId,
    player1Id,
    player2Id,
    player1Wpm,
    player2Wpm,
    player1Accuracy,
    player2Accuracy,
    textContent,
  } = payload;

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
    "Content-Type": "application/json",
  };

  // Fetch both players' current ratings
  const [p1Res, p2Res] = await Promise.all([
    fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${player1Id}&select=elo_rating,games_played,games_won`, { headers }),
    fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${player2Id}&select=elo_rating,games_played,games_won`, { headers }),
  ]);

  const [p1] = await p1Res.json();
  const [p2] = await p2Res.json();

  const winnerId = player1Wpm > player2Wpm ? player1Id : player2Wpm > player1Wpm ? player2Id : null;
  const scoreA = player1Wpm > player2Wpm ? 1 : player1Wpm < player2Wpm ? 0 : 0.5;
  const eloChange = calcElo(p1.elo_rating, p2.elo_rating, scoreA);

  const newElo1 = Math.max(0, p1.elo_rating + eloChange);
  const newElo2 = Math.max(0, p2.elo_rating - eloChange);

  // Get active season
  const seasonRes = await fetch(`${supabaseUrl}/rest/v1/seasons?is_active=eq.true&limit=1`, { headers });
  const seasons = await seasonRes.json();
  const seasonId = seasons.length > 0 ? seasons[0].id : null;

  // Insert match record
  await fetch(`${supabaseUrl}/rest/v1/ranked_matches`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      id: matchId,
      player1_id: player1Id,
      player2_id: player2Id,
      winner_id: winnerId,
      text_content: textContent,
      player1_wpm: player1Wpm,
      player2_wpm: player2Wpm,
      player1_accuracy: player1Accuracy,
      player2_accuracy: player2Accuracy,
      elo_change: Math.abs(eloChange),
      season_id: seasonId,
    }),
  });

  // Update player ratings
  await Promise.all([
    fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${player1Id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        elo_rating: newElo1,
        games_played: p1.games_played + 1,
        games_won: winnerId === player1Id ? p1.games_won + 1 : p1.games_won,
      }),
    }),
    fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${player2Id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        elo_rating: newElo2,
        games_played: p2.games_played + 1,
        games_won: winnerId === player2Id ? p2.games_won + 1 : p2.games_won,
      }),
    }),
  ]);

  return new Response(
    JSON.stringify({
      matchId,
      winnerId,
      eloChange: Math.abs(eloChange),
      newElo1,
      newElo2,
    }),
    { headers: { "Content-Type": "application/json" } }
  );
});
