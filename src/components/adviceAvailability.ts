// V3.246: the availability check lives in src/game/adviceAvailability
// so the advisor (preparing advice) and the app (executing a remedy)
// run the exact same unified check. This module only re-exports it.
export {
  adviceAvailability,
  type AdviceAvailability,
} from '../game/adviceAvailability';
