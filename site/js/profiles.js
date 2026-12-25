import {
  buildings,
  cleanName,
  defaultLook,
  normalizeLook,
} from "./rules.js?v=glint";

const count = (value) => Number.isSafeInteger(value) && value >= 0;

function restoreRounds(rounds) {
  const result = {};
  for (const { id, counts } of buildings) {
    const round = rounds?.[id];
    if (!counts || !round || typeof round !== "object") continue;
    const songs = Object.entries(round.songs ?? {}).filter(([, best]) =>
      count(best),
    );
    const hasPlays = count(round.plays) && round.plays > 0;
    if (!hasPlays && !songs.length) continue;
    const record = {
      plays: hasPlays ? round.plays : songs.length,
      best: count(round.best) ? round.best : 0,
    };
    if (songs.length) {
      record.songs = Object.fromEntries(songs);
      for (const [, best] of songs) record.best = Math.max(record.best, best);
    }
    result[id] = record;
  }
  return result;
}

// Recover valid recipients independently. Older cards may have just a look
// and a name, or one Ballet best from before the song picker.
export function restoreProfiles(value) {
  const people = [];
  const ids = new Set();
  for (const entry of Array.isArray(value?.people) ? value.people : []) {
    if (typeof entry?.name !== "string" || typeof entry.id !== "string")
      continue;
    const name = cleanName(entry.name);
    const id = entry.id;
    if (!name || !id || ids.has(id)) continue;
    ids.add(id);
    const rounds = restoreRounds(entry.rounds);
    const dressed = entry.dressed === true || Object.keys(rounds).length > 0;
    const look = normalizeLook(entry.look);
    // Naming a recipient persisted the former Honey default even before
    // their first Wardrobe visit. Keep all deliberately saved skin tones.
    if (
      !dressed &&
      look.skin === 0 &&
      !look.accessories.length &&
      ["eye", "hairColor", "hair", "top", "bottom", "feet"].every(
        (key) => look[key] === defaultLook[key],
      )
    )
      look.skin = defaultLook.skin;
    people.push({
      id,
      name,
      look,
      dressed,
      rounds,
    });
  }
  const active = ids.has(value?.active)
    ? value.active
    : (people[0]?.id ?? null);
  return { people, active, muted: value?.muted === true };
}
