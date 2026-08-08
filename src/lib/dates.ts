import { endOfDay, startOfDay } from 'date-fns'

/** [startOfDay, endOfDay] as Unix-ms bounds (inclusive) for a given day. */
export function dayRange(day: Date): [number, number] {
  return [startOfDay(day).getTime(), endOfDay(day).getTime()]
}
