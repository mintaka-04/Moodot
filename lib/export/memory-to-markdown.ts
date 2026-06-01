import type { MemoryRow } from "@/lib/services/memory"

const EMOTION_LABEL: Record<number, string> = {
  1: "😊 행복",
  2: "😢 슬픔",
  3: "🌧 우울",
  4: "🌿 평온",
}

function formatExportDate(value: string | null): string {
  if (!value) return "날짜 없음"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "날짜 없음"
  return date.toLocaleString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

function yamlEscape(value: string): string {
  if (/[:#\[\]{}|>&*!,?'"]/.test(value) || value.includes("\n")) {
    return `"${value.replace(/"/g, '\\"')}"`
  }
  return value
}

export type MemoryMarkdownOptions = {
  imageRelativePath?: string | null
  imageDownloadFailed?: boolean
}

export function memoryToMarkdown(
  memory: MemoryRow,
  opts: MemoryMarkdownOptions = {},
): string {
  const title = memory.title?.trim() || "제목 없음"
  const emotion = EMOTION_LABEL[memory.emotion_id ?? 1] ?? EMOTION_LABEL[1]
  const isTogether = (memory.with_whom ?? "").toLowerCase() === "together"
  const place = memory.place_name?.trim() || memory.location_label?.trim() || null

  const lines: string[] = []

  // YAML frontmatter
  lines.push("---")
  lines.push(`id: ${memory.id}`)
  lines.push(`title: ${yamlEscape(title)}`)
  lines.push(`date: ${memory.memory_at ?? ""}`)
  lines.push(`mood: ${yamlEscape(emotion)}`)
  lines.push(`with_whom: ${isTogether ? "Together" : "Solo"}`)
  if (memory.with_whom_text?.trim()) {
    lines.push(`with_whom_text: ${yamlEscape(memory.with_whom_text.trim())}`)
  }
  if (memory.day_segment) lines.push(`day_segment: ${memory.day_segment}`)
  if (memory.weather)     lines.push(`weather: ${memory.weather}`)
  if (place)              lines.push(`place: ${yamlEscape(place)}`)
  if (memory.location_lat != null && memory.location_lng != null) {
    lines.push(`location: "${memory.location_lat}, ${memory.location_lng}"`)
  }
  lines.push("---")
  lines.push("")

  lines.push(`# ${title}`)
  lines.push("")
  lines.push(`📅 ${formatExportDate(memory.memory_at)}  ${emotion}  ${isTogether ? "👥 함께" : "👤 혼자"}`)
  if (memory.with_whom_text?.trim()) lines.push(`👥 ${memory.with_whom_text.trim()}`)
  if (memory.day_segment || memory.weather) {
    const ctx = [memory.day_segment, memory.weather].filter(Boolean).join(" · ")
    lines.push(`🕐 ${ctx}`)
  }
  if (place) lines.push(`📍 ${place}`)
  lines.push("")
  lines.push("---")
  lines.push("")

  if (memory.text?.trim()) {
    lines.push(memory.text.trim().replace(/\n/g, "  \n"))
  } else {
    lines.push("_(본문 없음)_")
  }

  lines.push("")
  lines.push("---")
  lines.push("")

  // Image section
  if (memory.image_url) {
    if (opts.imageDownloadFailed) {
      lines.push(`이미지 백업 실패: ${memory.image_url}`)
      lines.push(`원본 storage path: ${memory.image_url}`)
    } else if (opts.imageRelativePath) {
      lines.push(`![사진](${opts.imageRelativePath})`)
    } else {
      lines.push(`원본 storage path: ${memory.image_url}`)
    }
  } else {
    lines.push("사진: 없음")
  }

  lines.push("")
  const today = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
  lines.push(`_Exported from Moodot · ${today}_`)

  return lines.join("\n")
}

export function memoryToFilename(memory: MemoryRow): string {
  const title = (memory.title?.trim() || "기록")
    .replace(/[^\w가-힣\s]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40)
  const date = memory.memory_at
    ? new Date(memory.memory_at).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10)
  return `moodot-${title}-${date}.md`
}
