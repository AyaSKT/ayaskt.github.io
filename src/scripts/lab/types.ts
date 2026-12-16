/**
 * `/lab` mount contract shared by every interactive station.
 *
 * A mount function receives the root element of its own section (never the
 * document) and an `AbortSignal` that fires before the next client-side page
 * swap. Every listener, observer, timer and animation must be tied to that
 * signal so a navigation leaves no detached DOM behind.
 */
export type LabMount = (root: HTMLElement, signal: AbortSignal) => void;
