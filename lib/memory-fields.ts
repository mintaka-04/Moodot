export const DAY_SEGMENTS = [
  "Late Night",
  "Dawn",
  "Morning",
  "Afternoon",
  "Dusk",
  "Night",
] as const

export type DaySegment = (typeof DAY_SEGMENTS)[number]

export const WEATHER_CONDITIONS = [
  "Clear",
  "Cloudy",
  "Foggy",
  "Rainy",
  "Snowy",
] as const

export type WeatherCondition = (typeof WEATHER_CONDITIONS)[number]
