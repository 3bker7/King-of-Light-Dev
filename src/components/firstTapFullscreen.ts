/**
 * Compatibility shim: the one-shot trigger was replaced by the fullscreen
 * state machine in ./fullscreen (defect 4 of 4, 2026-12-07). Kept so any
 * older import path keeps resolving to the new behaviour.
 */
export {
  installFirstTapFullscreen,
  createFullscreenController,
  getFullscreenController,
  type FullscreenController,
  type FullscreenSnapshot,
  type FullscreenStatus,
} from './fullscreen';
