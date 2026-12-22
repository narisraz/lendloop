import type { Clock } from "../domain/clock";
import { toDay } from "../domain/day";

export const systemClock: Clock = { today: () => toDay(Date.now()) };
