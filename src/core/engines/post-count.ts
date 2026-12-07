import twitter from "twitter-text"
import type { Engine } from "../types"
const platforms: [string, number, string?][] = [
  [
    "X / Twitter post",
    280,
    "Links count as 23. Most emoji and CJK characters count as 2.",
  ],
  ["Threads post", 500],
  ["Bluesky post", 300],
  ["Mastodon (default)", 500],
  ["Instagram caption", 2200, "Only about 125 characters show before “more”."],
  ["Instagram bio", 150],
  ["LinkedIn post", 3000, "About 210 characters show before “see more”."],
  ["LinkedIn headline", 220],
  ["Facebook post", 63206],
  ["TikTok caption", 4000],
  ["YouTube title", 100],
  ["YouTube description", 5000],
  ["Pinterest description", 500],
  [
    "SEO title tag",
    60,
    "Search engines may truncate titles around 50–60 characters.",
  ],
  ["SEO meta description", 160],
  ["SMS (one segment)", 160, "70 if the message contains non-GSM characters."],
]
const gsm = new Set(
  Array.from(
    "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà^{}\\[~]|€\f",
  ),
)
export function postCount(text: string) {
  const chars = Array.from(text),
    characters = chars.length,
    words = text.trim() ? text.trim().split(/\s+/u).length : 0,
    graphemes = Array.from(
      new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text),
    ).length,
    weighted = twitter.parseTweet(text).weightedLength,
    sms = chars.every((c) => gsm.has(c))
      ? characters
      : Math.ceil((characters * 160) / 70)
  const rows = platforms.map(([label, limit, hint], i) => ({
    label,
    limit,
    hint: hint ?? "",
    used: i === 0 ? weighted : i === platforms.length - 1 ? sms : graphemes,
  }))
  const over = rows.filter((r) => r.used > r.limit).length
  return {
    characters,
    words,
    graphemes,
    rows,
    status: over
      ? "Too long for " + over + (over === 1 ? " platform" : " platforms")
      : "Fits every platform listed",
  }
}
export const runPostCount: Engine = (input) => {
  const r = postCount(String(input))
  return {
    value: JSON.stringify(r, null, 2),
    mime: "application/json",
    filename: "post-counts.json",
    metrics: { characters: r.characters, words: r.words, status: r.status },
  }
}
