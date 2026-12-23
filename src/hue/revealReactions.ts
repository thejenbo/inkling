import { HUE_REACTIONS, type HueReactionPose } from './HueReaction';

/**
 * Hue's reaction for each of a reveal's `count` pages: in random order, with none repeated in the reveal. (A party has
 * at most four pages, one per seat, and there are four reactions. Past that they'd start over, in a new order that
 * doesn't repeat the one just shown.)
 */
export function revealReactions(count: number, random: () => number = Math.random): HueReactionPose[] {
  const order: HueReactionPose[] = [];
  while (order.length < count) {
    const round = shuffle([...HUE_REACTIONS], random);
    // Starting over: don't show the same reaction twice in a row.
    if (round.length > 1 && round[0] === order[order.length - 1]) round.push(round.shift()!);
    order.push(...round);
  }
  return order.slice(0, count);
}

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}
