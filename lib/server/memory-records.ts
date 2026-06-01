import "server-only"

import {
  decryptMemoryText,
  decryptWithWhomText,
  type MemoryTextRecord,
  type WithWhomTextRecord,
} from "@/lib/server/memory-text-crypto"

export const MEMORY_SELECT_COLUMNS =
  "id,title,text,text_ciphertext,text_iv,text_key_version,image_url,emotion_id,with_whom,with_whom_text_ciphertext,with_whom_text_iv,with_whom_text_key_version,memory_at,place_name,location_label,location_lat,location_lng,processed,day_segment,weather"

export type MemoryDbRow = MemoryTextRecord &
  WithWhomTextRecord & {
    id: number
    title: string | null
    image_url: string | null
    emotion_id: number | null
    with_whom: string | null
    memory_at: string | null
    place_name: string | null
    location_label: string | null
    location_lat: number | null
    location_lng: number | null
    processed: boolean | null
    day_segment: string | null
    weather: string | null
  }

export type MemoryTextDbRow = MemoryTextRecord & {
  id: number
}

export function toPublicMemoryRow(row: MemoryDbRow) {
  return {
    id: row.id,
    title: row.title,
    text: decryptMemoryText(row),
    image_url: row.image_url,
    emotion_id: row.emotion_id,
    with_whom: row.with_whom,
    with_whom_text: decryptWithWhomText(row),
    memory_at: row.memory_at,
    place_name: row.place_name,
    location_label: row.location_label,
    location_lat: row.location_lat,
    location_lng: row.location_lng,
    processed: row.processed ?? null,
    day_segment: row.day_segment,
    weather: row.weather,
  }
}

export function buildMemoryTextMap(rows: MemoryTextDbRow[]): Record<number, string | null> {
  const textMap: Record<number, string | null> = {}

  rows.forEach((row) => {
    textMap[row.id] = decryptMemoryText(row)
  })

  return textMap
}
