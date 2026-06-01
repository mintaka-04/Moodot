import { type WeatherCondition } from "@/lib/memory-fields"

export type { WeatherCondition }

function mapWmoToWeather(code: number): WeatherCondition | null {
  if (code === 0 || code === 1) return "Clear"
  if (code === 2 || code === 3) return "Cloudy"
  if (code === 45 || code === 48) return "Foggy"
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    (code >= 95 && code <= 99)
  )
    return "Rainy"
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "Snowy"
  return null
}

function toDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function closestHourIndex(times: string[], targetMs: number): number {
  let best = 0
  let bestDiff = Infinity
  for (let i = 0; i < times.length; i++) {
    const diff = Math.abs(new Date(times[i]).getTime() - targetMs)
    if (diff < bestDiff) {
      bestDiff = diff
      best = i
    }
  }
  return best
}

/**
 * Fetches weather for the given coordinates at a specific point in time.
 *
 * Strategy:
 *   - Future (> 1 min ahead): returns null — no forecast used for memory context
 *   - Within last 6 days: Open-Meteo forecast API with past_days=7 (hourly)
 *   - Older than 6 days: Open-Meteo archive API (hourly)
 *   - Any failure: returns null → UI falls back to manual selection
 */
export async function fetchWeatherForMemory(
  lat: number,
  lng: number,
  memoryAt: Date,
): Promise<WeatherCondition | null> {
  try {
    const now = Date.now()
    const targetMs = memoryAt.getTime()

    if (targetMs > now + 60_000) return null

    const daysDiff = (now - targetMs) / (1000 * 60 * 60 * 24)

    if (daysDiff <= 6) {
      const params = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lng),
        hourly: "weathercode",
        past_days: "7",
        forecast_days: "1",
        timezone: "auto",
      })
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
      )
      if (!res.ok) return null
      const json = (await res.json()) as {
        hourly?: { time?: string[]; weathercode?: number[] }
      }
      const times = json.hourly?.time ?? []
      const codes = json.hourly?.weathercode ?? []
      if (!times.length || !codes.length) return null
      const idx = closestHourIndex(times, targetMs)
      return mapWmoToWeather(codes[idx])
    }

    // Historical archive (data available up to ~5 days before today)
    const dateStr = toDateString(memoryAt)
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      start_date: dateStr,
      end_date: dateStr,
      hourly: "weathercode",
      timezone: "auto",
    })
    const res = await fetch(
      `https://archive-api.open-meteo.com/v1/archive?${params.toString()}`,
    )
    if (!res.ok) return null
    const json = (await res.json()) as {
      hourly?: { time?: string[]; weathercode?: number[] }
    }
    const times = json.hourly?.time ?? []
    const codes = json.hourly?.weathercode ?? []
    if (!times.length || !codes.length) return null
    const idx = closestHourIndex(times, targetMs)
    return mapWmoToWeather(codes[idx])
  } catch {
    return null
  }
}
