import { ImageResponse } from "next/og"
import { site, sitePages } from "@/core/site"

export const dynamic = "force-static"
export const dynamicParams = false
const cards = new Map(Array.from(sitePages.values(), (p) => [p.image, p]))
export function generateStaticParams() {
  return Array.from(cards.keys(), (image) => ({ image }))
}
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ image: string }> },
) {
  const page = cards.get((await params).image)
  if (!page) return new Response(null, { status: 404 })
  const title = page.title.replace(/[⇄↔]/g, "to and from")
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#faf9f4",
        color: "#172f28",
        padding: "64px 76px",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontSize: 38,
          letterSpacing: -1,
        }}
      >
        <svg width="66" height="66" viewBox="0 0 48 48">
          <rect width="48" height="48" rx="13" fill="#195740" />
          <path
            d="m10 31 6-20h8l-5 16h10l-2 7H12a2 2 0 0 1-2-3Z"
            fill="#faf9f4"
          />
          <path d="m25 20 3-9h12l-2 7h-5l-5 19h-8l5-17Z" fill="#bcfc79" />
        </svg>
        <span style={{ marginLeft: 18 }}>Local Toolkit</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: 740 }}>
        <span
          style={{
            fontSize: 24,
            color: "#195740",
            textTransform: "uppercase",
            letterSpacing: 4,
            marginBottom: 18,
          }}
        >
          {page.section === "Local Toolkit" ? "On your device" : page.section}
        </span>
        <div
          style={{
            display: "flex",
            fontSize: title.length > 26 ? 72 : 82,
            lineHeight: 1.06,
            letterSpacing: -3,
            fontWeight: 700,
          }}
        >
          {title}
        </div>
      </div>
      <span style={{ fontSize: 28, color: "#50645b" }}>{site.host}</span>
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: 64,
          top: 151,
          width: 315,
          height: 330,
        }}
      >
        {["#b9d6ac", "#195740", "#bcfc79"].map((color, i) => (
          <div
            key={color}
            style={{
              display: "flex",
              position: "absolute",
              top: 20 + i * 35,
              left: 42,
              width: 220,
              height: 220,
              borderRadius: 50,
              background: color,
              transform: "rotate(" + (i * 14 - 16) + "deg)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {i === 2 && (
              <svg width="126" height="126" viewBox="0 0 100 100">
                <path
                  d="M20 80L80 20M21 20H80V79"
                  stroke="#172f28"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            )}
          </div>
        ))}
      </div>
    </div>,
    { width: 1200, height: 630 },
  )
}
