// Micro-animations shared by the components: Svelte transitions that respect
// `prefers-reduced-motion` (duration 0), and which Scopes changed between two
// loads of a Projekt (live updates glide; new Scopes are born).
import type { TransitionConfig } from "svelte/transition";

/** Exponential ease-out: quick start, soft landing. No bounce (DESIGN.md). */
export const utEase = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));

export function minskadRörelse(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Fades in or out; nothing under reduced motion. */
export function tona(_node: Element, { duration = 200 }: { duration?: number } = {}): TransitionConfig {
  return { duration: minskadRörelse() ? 0 : duration, easing: utEase, css: (t) => `opacity: ${t}` };
}

/** A star is born: fades in while it grows from 40%, about its own centre. */
export function födas(_node: Element, { duration = 450 }: { duration?: number } = {}): TransitionConfig {
  return {
    duration: minskadRörelse() ? 0 : duration,
    easing: utEase,
    css: (t) =>
      `opacity: ${t}; transform: scale(${0.4 + 0.6 * t}); transform-box: fill-box; transform-origin: center`,
  };
}

/** A floating layer (menu, popover) drops 4px into place as it fades in. */
export function sjunka(_node: Element, { duration = 140 }: { duration?: number } = {}): TransitionConfig {
  return {
    duration: minskadRörelse() ? 0 : duration,
    easing: utEase,
    css: (t, u) => `opacity: ${t}; transform: translateY(${-4 * u}px)`,
  };
}

/** The theme icon turns a quarter as it swaps (moon for sun). */
export function vrid(_node: Element, { duration = 300 }: { duration?: number } = {}): TransitionConfig {
  return {
    duration: minskadRörelse() ? 0 : duration,
    easing: utEase,
    css: (t, u) => `opacity: ${t}; transform: rotate(${-90 * u}deg)`,
  };
}

/** A bottom layer (toast, Signatur strip) rises 8px into place as it fades in. */
export function stiga(_node: Element, { duration = 220 }: { duration?: number } = {}): TransitionConfig {
  return {
    duration: minskadRörelse() ? 0 : duration,
    easing: utEase,
    css: (t, u) => `opacity: ${t}; translate: 0 ${8 * u}px`,
  };
}

/**
 * Between two loads of the same Projekt: the Scopes whose Läge changed other
 * than by this page's own drag (`egen`), and the Scopes that are new.
 * Nothing on the first load.
 */
export function scopeÄndringar(
  före: readonly { id: string; läge: number }[] | undefined,
  efter: readonly { id: string; läge: number }[],
  egen: string | null = null,
): { rörda: string[]; nya: string[] } {
  if (!före) return { rörda: [], nya: [] };
  const förra = new Map(före.map((s) => [s.id, s.läge]));
  const rörda: string[] = [];
  const nya: string[] = [];
  for (const s of efter) {
    const läge = förra.get(s.id);
    if (läge === undefined) nya.push(s.id);
    else if (läge !== s.läge && s.id !== egen) rörda.push(s.id);
  }
  return { rörda, nya };
}
