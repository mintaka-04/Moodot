import SunCalc from "suncalc"

import { type DaySegment } from "@/lib/memory-fields"

export type { DaySegment }

/**
 * Calculates the time-of-day segment using SunCalc (no network required).
 * Returns null when lat/lng are not available.
 *
 * Boundaries (in local time):
 *   Late Night: 00:00 ~ sunrise
 *   Dawn:       sunrise ~ sunrise + 60 min
 *   Morning:    sunrise + 60 min ~ 12:00
 *   Afternoon:  12:00 ~ sunset − 120 min
 *   Dusk:       sunset − 120 min ~ sunset
 *   Night:      sunset ~ 24:00
 */
export function calcDaySegment(
  date: Date,
  lat: number,
  lng: number,
): DaySegment {
  const times = SunCalc.getTimes(date, lat, lng)
  const { sunrise, sunset } = times

  if (
    !sunrise ||
    !sunset ||
    isNaN(sunrise.getTime()) ||
    isNaN(sunset.getTime())
  ) {
    // Polar-region fallback: rough hour-based estimate
    const h = date.getHours()
    if (h < 5) return "Late Night"
    if (h < 7) return "Dawn"
    if (h < 12) return "Morning"
    if (h < 17) return "Afternoon"
    if (h < 20) return "Dusk"
    return "Night"
  }

  const t = date.getTime()
  const rise = sunrise.getTime()
  const set = sunset.getTime()

  const noon = new Date(date)
  noon.setHours(12, 0, 0, 0)
  const noonMs = noon.getTime()

  const dawnEnd = rise + 60 * 60 * 1000
  const duskStart = set - 2 * 60 * 60 * 1000

  if (t < rise) return "Late Night"
  if (t < dawnEnd) return "Dawn"
  if (t < noonMs) return "Morning"
  if (t < duskStart) return "Afternoon"
  if (t < set) return "Dusk"
  return "Night"
}
