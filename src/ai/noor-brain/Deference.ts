/**
 * Deference.ts - who the player is to the people who speak to him. NEW FILE.
 *
 * The owner's rule: the king is the player. Everyone who speaks to the player is speaking to the highest standing in the world, so
 * the register to him is formal whatever his standing and however close the two are; closeness warms what a man dares to say, it does
 * not drop the register. And contempt for a king who is failing comes out of what a character dares to say, never out of the register.
 *
 * What was measured before this file existed, and is the reason for it:
 *  - register to the king, by closeness: 92 of 100 lines formal when he barely knew him, 70 when moderately close, 52 when old
 *    friends. Closeness cancelled the register, which is the opposite of the rule.
 *  - fear of the player read the kingdom's standing, not who he is: 0.19 at standing 0.4 against 0.47 at 1.0; respect 0.45 against
 *    0.74. So a weak king was spoken to like an ordinary man.
 *  - the rule that stops a character insulting or threatening a ruler tested standing >= 0.8, not identity, so a king reading 0.79
 *    could be threatened by his own court.
 *
 * Research behind the shape of it: deference as a register that follows the role and not the affection is the politeness-theory
 * position (Brown and Levinson 1987, already used for the speech layer), and the finding that a speaker's willingness to disagree
 * upward tracks how much he expects his disagreement to be heard, not how much he likes the listener (the voice and futility terms
 * already in Morals.ts, from Hirschman's exit-voice account, 1970).
 */
import type { Mind } from './Dialogue';
import { KING } from './Dialogue';

/** The standing the player is spoken to with, whatever the kingdom's own standing reads. */
export const PLAYER_STANDING = 1;

/** Is this listener the player? */
export const isPlayer = (listenerId: number): boolean => listenerId === KING;

/** The standing to use for this listener: the top of the world for the player, his own otherwise. */
export function standingTo(listenerId: number, standing: number): number {
  return isPlayer(listenerId) ? PLAYER_STANDING : standing;
}

/**
 * How much deference this character actually gives the king, 0..1. Full when the king is doing well; it falls as the kingdom's standing
 * falls, and it falls further for a man who already holds a grudge against him and for a bold one. This is the number that carries
 * contempt: it scales the fear he feels (so a failing king is answered more frankly, refused more often and complained to more), and
 * it shortens what he says to him. It never touches the register.
 */
export function deferenceOf(m: Mind, kingStanding: number): number {
  const grudge = Math.max(0, m.grudge[KING] ?? 0);
  const bold = Math.max(0, m.boldness);
  return clamp01(0.45 + 0.55 * clamp01(kingStanding) - 0.35 * clamp01(grudge) - 0.2 * clamp01(bold - 0.5) * 2);
}

/** 1 = full deference, 0 = none. Convenience for the speech layer. */
export const contemptOf = (m: Mind, kingStanding: number): number => 1 - deferenceOf(m, kingStanding);

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
