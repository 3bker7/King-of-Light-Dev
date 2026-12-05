/**
 * Closeness.ts - how well two people know each other, kept as its own axis.
 *
 * Why its own axis. Closeness is not trust and not respect: a man trusts his king and does not know him, respects a stranger's
 * learning and has never shared a meal with him, and jokes with a brother he does not trust with money. Speech.ts used to derive
 * distance from trust (distance = 1 - trust), which made a trusted stranger talk like an old friend and an old friend talk like a
 * stranger the moment trust dipped. This file keeps closeness separately: it is built from contact and shared history, and it fades
 * when people stop meeting.
 *
 * Research:
 *  - Social penetration: closeness grows with the breadth and depth of what people exchange, and it grows in steps, not linearly
 *    (Altman and Taylor, Social Penetration, 1973).
 *  - Relationship maintenance and decay: closeness tracks how often two people communicate and decays without contact
 *    (Roberts and Dunbar 2011, "The costs of family and friends", Proc. R. Soc. B, https://doi.org/10.1098/rspb.2010.1579).
 *  - Register follows the listener: colloquial speech belongs to close listeners, plain formal Arabic to distant or senior ones
 *    (owner instruction; and Brown and Levinson 1987 on distance as one of the three weights of an act).
 *
 * AUTHORED (design choice, not a measured result): every step size and the decay rate below. They are chosen so that a hundred
 * conversations make a friend and two years apart undo most of it; no data measures that for this game's people.
 */
import type { Mind } from './Dialogue';

/** step sizes, authored */
export const CLOSE_TALK = 0.06, CLOSE_FAVOUR = 0.12, CLOSE_KIN = 0.3, CLOSE_QUARREL = 0.05;
export const CLOSE_DECAY_PER_MONTH = 0.98;

/** 0..1. 0 is a stranger, 1 is someone he has shared everything with. Missing means: no history yet. */
export const closenessOf = (m: Mind, who: number): number => Math.max(0, Math.min(1, m.closeness?.[who] ?? 0));

export type Contact = 'talk' | 'favour' | 'kin' | 'quarrel';
const STEP: Record<Contact, number> = { talk: CLOSE_TALK, favour: CLOSE_FAVOUR, kin: CLOSE_KIN, quarrel: -CLOSE_QUARREL };

/** One meeting. Closeness rises by less the closer they already are, and a quarrel pulls back but does not erase. */
export function meet(m: Mind, who: number, contact: Contact): number {
  const c = closenessOf(m, who);
  const step = STEP[contact];
  const next = step >= 0 ? c + step * (1 - c) : Math.max(0, c + step * c); // a quarrel takes a share of what there is, never more
  (m.closeness ??= {})[who] = Math.max(0, Math.min(1, next));
  return m.closeness[who];
}

/** Time apart. Called once per month for every person he knows. */
export function passMonth(m: Mind, who: number, months = 1): number {
  const c = closenessOf(m, who);
  const next = c * Math.pow(CLOSE_DECAY_PER_MONTH, months);
  (m.closeness ??= {})[who] = next < 0.01 ? 0 : next;
  return m.closeness[who];
}

/** Distance for politeness (1 = far). This is what Speech.ts should weigh, not trust. */
export const distanceOf = (m: Mind, who: number): number => 1 - closenessOf(m, who);

/** Which Arabic a man reaches for: everyday speech for a close listener of no higher rank, plain formal otherwise. */
export function registerFor(m: Mind, who: number, listenerStanding: number): 'colloquial' | 'plain' | 'formal' {
  const c = closenessOf(m, who);
  const rank = Math.max(0, Math.min(1, (listenerStanding - m.standing) * 0.5 + 0.5));
  if (who === 0 || listenerStanding > 0.75 || rank > 0.65) return 'formal'; // the king and the high-standing are addressed formally, however well he knows them
  if (c > 0.6) return 'colloquial';
  return 'plain';
}
