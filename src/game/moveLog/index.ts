// Move Log — L1: Rule Registry + pure classifier (design §6, prompt L1).
// Pure module: nothing here imports the engine, and nothing in the
// engine imports this yet (live capture is L2).

export * from './types';
export * from './ruleRegistry';
export { REGISTRY_V1 } from './rules';
export { stateFingerprint, FingerprintRing, DEFAULT_RING_CAPACITY } from './fingerprint';
export { classifyAction, CLASSIFIER_VERSION, type ClassifyContext } from './classifier';
export { LogSession, type SessionOptions } from './session';
export { validateRecord, isExpectedRecord, isUnexpectedRecord, isUnknownRecord, type ValidationResult } from './validate';
