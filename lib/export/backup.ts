"use client"

import JSZip from "jszip"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { getMemories, type MemoryRow } from "@/lib/services/memory"
import { memoryToMarkdown } from "@/lib/export/memory-to-markdown"

const IMAGE_BUCKET = "memory-images"

export type BackupProgress =
  | { stage: "loading" }
  | { stage: "images"; done: number; total: number }
  | { stage: "zipping" }
  | { stage: "done" }

async function downloadImageBlob(path: string): Promise<Blob | null> {
  try {
    const supabase = getSupabaseBrowserClient()
    const { data, error } = await supabase.storage.from(IMAGE_BUCKET).download(path)
    if (error || !data) return null
    return data
  } catch {
    return null
  }
}

function imageFilenameFromPath(path: string): string {
  const parts = path.split("/")
  return parts[parts.length - 1] ?? path.replace(/[^\w.-]/g, "_")
}

function memoryZipFilename(memory: MemoryRow): string {
  const date = memory.memory_at
    ? new Date(memory.memory_at).toISOString().slice(0, 10)
    : "unknown"
  const slug = (memory.title?.trim() || "untitled")
    .replace(/[^\w가-힣\s]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40)
  return `${date}_${slug}_${memory.id}.md`
}

function buildReadme(memories: MemoryRow[], hasImages: boolean, today: string): string {
  const lines: string[] = []
  lines.push("# Moodot 백업")
  lines.push("")
  lines.push(`백업 생성일: ${today}`)
  lines.push(`총 기록 수: ${memories.length}건`)
  lines.push(`이미지 포함: ${hasImages ? "예 (assets/ 폴더 참조)" : "없음"}`)
  lines.push("")
  lines.push("## 파일 구조")
  lines.push("")
  lines.push("```")
  lines.push("moodot-backup-YYYY-MM-DD.zip")
  lines.push("├── README.md          ← 이 파일")
  lines.push("├── memories/          ← 기록 목록 (기록별 .md)")
  if (hasImages) {
    lines.push("└── assets/            ← 이미지 파일")
    lines.push("    └── {memory-id}/")
    lines.push("        └── *.{ext}")
  } else {
    lines.push("└── assets/            (이미지 없음)")
  }
  lines.push("```")
  lines.push("")
  lines.push("## 주의사항")
  lines.push("")
  lines.push("> ⚠️ **이 백업 파일은 평문(plain text)으로 저장됩니다.**")
  lines.push(">")
  lines.push("> 기록 내용, 위치 정보, 동행자 이름 등 개인 정보가 포함될 수 있습니다.")
  lines.push("> 이 파일은 암호화되어 있지 않으므로, 민감한 내용이 있는 경우")
  lines.push("> 안전한 장소에 보관하고 타인과 공유하지 않도록 주의하세요.")
  lines.push("")
  lines.push("---")
  lines.push("")
  lines.push("_Exported from [Moodot](https://moodot.app)_")
  return lines.join("\n")
}

export async function buildBackupZip(
  onProgress?: (progress: BackupProgress) => void,
): Promise<Blob> {
  onProgress?.({ stage: "loading" })
  const memories = await getMemories()

  const supabase = getSupabaseBrowserClient()
  const { data: { user } } = await supabase.auth.getUser()
  const hasImages = memories.some((m) => !!m.image_url)

  const today = new Date().toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  const zip = new JSZip()
  const memoriesFolder = zip.folder("memories")!
  const assetsFolder = zip.folder("assets")!

  const imageMemories = memories.filter((m) => !!m.image_url && !!user)
  onProgress?.({ stage: "images", done: 0, total: imageMemories.length })

  const imageResults = new Map<number, { filename: string; blob: Blob } | "failed">()

  for (let i = 0; i < imageMemories.length; i++) {
    const memory = imageMemories[i]!
    const path = memory.image_url!
    const blob = await downloadImageBlob(path)
    if (blob) {
      const filename = imageFilenameFromPath(path)
      imageResults.set(memory.id, { filename, blob })
      assetsFolder.folder(String(memory.id))!.file(filename, blob)
    } else {
      imageResults.set(memory.id, "failed")
    }
    onProgress?.({ stage: "images", done: i + 1, total: imageMemories.length })
  }

  onProgress?.({ stage: "zipping" })

  for (const memory of memories) {
    let imageRelativePath: string | null = null
    let imageDownloadFailed = false

    if (memory.image_url) {
      const result = imageResults.get(memory.id)
      if (result === "failed") {
        imageDownloadFailed = true
      } else if (result) {
        imageRelativePath = `../assets/${memory.id}/${result.filename}`
      }
    }

    const md = memoryToMarkdown(memory, { imageRelativePath, imageDownloadFailed })
    memoriesFolder.file(memoryZipFilename(memory), md)
  }

  zip.file("README.md", buildReadme(memories, hasImages, today))

  onProgress?.({ stage: "zipping" })
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } })
  onProgress?.({ stage: "done" })
  return blob
}

export function backupZipFilename(): string {
  const date = new Date().toISOString().slice(0, 10)
  return `moodot-backup-${date}.zip`
}
