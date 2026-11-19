import type { MotionConfig, MotionEasing, MotionSpeed } from "./config";
import type { CubicBezierValue } from "./types";

/** Duration steps in ms at "default" speed. */
const DURATIONS = { fast: 150, base: 200, slow: 300 } as const;
export type DurationStep = keyof typeof DURATIONS;
export const DURATION_STEPS = Object.keys(DURATIONS) as DurationStep[];

const SPEED: Record<MotionSpeed, number> = { snappy: 0.75, default: 1, relaxed: 1.4 };

/** Easing curves. "out" for things arriving or answering a press; "in-out" for things moving across the screen. */
const EASINGS: Record<MotionEasing, Record<"out" | "in-out", CubicBezierValue>> = {
  crisp: { out: [0.23, 1, 0.32, 1], "in-out": [0.77, 0, 0.175, 1] },
  gentle: { out: [0, 0, 0.2, 1], "in-out": [0.4, 0, 0.2, 1] },
};
export type EasingName = "out" | "in-out";
export const EASING_NAMES: EasingName[] = ["out", "in-out"];

/**
 * Transition roles: what to use for each kind of motion. Each is a duration step and a curve.
 * Exits are quicker than entrances, so things get out of the way.
 */
export const MOTION_ROLES: Record<string, { duration: DurationStep; easing: EasingName; help: string }> = {
  feedback: { duration: "fast", easing: "out", help: "Hover and press: colour, scale" },
  enter: { duration: "base", easing: "out", help: "Menus, popovers and toasts arriving" },
  exit: { duration: "fast", easing: "out", help: "The same things leaving" },
  move: { duration: "base", easing: "in-out", help: "Something moving or resizing on screen" },
  modal: { duration: "slow", easing: "out", help: "Dialogs, sheets and drawers" },
};

export function durationMs(step: DurationStep, motion: MotionConfig): number {
  return Math.round((DURATIONS[step] * SPEED[motion.speed]) / 5) * 5;
}

export function easingCurve(name: EasingName, motion: MotionConfig): CubicBezierValue {
  return EASINGS[motion.easing][name];
}

export const DEFAULT_MOTION: MotionConfig = { speed: "default", easing: "crisp" };
