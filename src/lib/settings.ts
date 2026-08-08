import { db } from './db'

export const CALORIE_GOAL_KEY = 'dailyCalorieGoal'
export const DEFAULT_CALORIE_GOAL = 2000

export async function getSetting(key: string): Promise<string | number | undefined> {
  return (await db.settings.get(key))?.value
}

export async function setSetting(key: string, value: string | number) {
  await db.settings.put({ key, value })
}

export async function getCalorieGoal(): Promise<number> {
  const v = await getSetting(CALORIE_GOAL_KEY)
  return typeof v === 'number' && v > 0 ? v : DEFAULT_CALORIE_GOAL
}

export type Sex = 'male' | 'female'

export const ACTIVITY_LEVELS = [
  { label: 'Sedentary (little or no exercise)', factor: 1.2 },
  { label: 'Light (exercise 1–3 days/week)', factor: 1.375 },
  { label: 'Moderate (exercise 3–5 days/week)', factor: 1.55 },
  { label: 'Active (exercise 6–7 days/week)', factor: 1.725 },
  { label: 'Very active (hard exercise + physical job)', factor: 1.9 },
] as const

/** Mifflin–St Jeor BMR × activity factor → estimated TDEE (kcal/day). */
export function mifflinStJeor(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  age: number,
  activityFactor: number,
): number {
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161)
  return Math.round(bmr * activityFactor)
}
