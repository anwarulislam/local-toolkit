export function paintBackground(
  c: OffscreenCanvasRenderingContext2D,
  w: number,
  h: number,
  mode: string,
  colors: string[],
) {
  const [a, b] = colors,
    u = Math.max(8, Math.min(w, h) * 0.045)
  c.fillStyle = a
  c.fillRect(0, 0, w, h)
  if (mode === "Solid") return
  if (mode === "Linear gradient" || mode === "Radial gradient") {
    const g =
      mode === "Linear gradient"
        ? c.createLinearGradient(0, h, w, 0)
        : c.createRadialGradient(
            w / 2,
            h / 2,
            0,
            w / 2,
            h / 2,
            Math.hypot(w, h) / 2,
          )
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    return
  }
  if (mode === "Mesh gradient") {
    for (const [i, x, y] of [
      [1, 0.9, 0.12],
      [2, 0.15, 0.9],
      [3, 1, 1],
    ]) {
      const g = c.createRadialGradient(
        w * x,
        h * y,
        0,
        w * x,
        h * y,
        Math.max(w, h) * 0.93,
      )
      g.addColorStop(0, colors[i])
      g.addColorStop(1, colors[i] + "00")
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    }
    return
  }
  if (mode === "Noise / grain") {
    let seed = 127
    const rgba = (v: string) =>
        [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)),
      ca = rgba(a),
      cb = rgba(b),
      im = c.createImageData(w, h)
    for (let i = 0; i < im.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const f = seed / 4294967296
      for (let k = 0; k < 3; k++) im.data[i + k] = ca[k] * (1 - f) + cb[k] * f
      im.data[i + 3] = 255
    }
    c.putImageData(im, 0, 0)
    return
  }
  c.fillStyle = b
  c.strokeStyle = b
  c.lineWidth = Math.max(1, u * 0.065)
  if (mode === "Stripes" || mode === "Diagonal lines") {
    for (let x = -h; x < w; x += u) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(mode === "Stripes" ? x : x + h, h)
      c.lineWidth = mode === "Stripes" ? u * 0.45 : u * 0.13
      c.stroke()
    }
    return
  }
  if (mode === "Grid") {
    c.beginPath()
    for (let x = 0; x <= w; x += u) {
      c.moveTo(x, 0)
      c.lineTo(x, h)
    }
    for (let y = 0; y <= h; y += u) {
      c.moveTo(0, y)
      c.lineTo(w, y)
    }
    c.stroke()
    return
  }
  if (mode === "Waves" || mode === "Zigzag") {
    for (let y = -u; y < h + u; y += u) {
      c.beginPath()
      c.moveTo(-u, y)
      for (let x = -u; x <= w + u; x += u) {
        if (mode === "Waves") {
          c.quadraticCurveTo(x + u / 4, y - u / 3, x + u / 2, y)
          c.quadraticCurveTo(x + (3 * u) / 4, y + u / 3, x + u, y)
        } else {
          c.lineTo(x + u / 2, y - u / 3)
          c.lineTo(x + u, y)
        }
      }
      c.stroke()
    }
    return
  }
  for (let row = 0; row * u < h + u; row++)
    for (let col = 0; col * u < w + u; col++) {
      const x = col * u,
        y = row * u
      if (mode === "Checkerboard") {
        if ((col + row) % 2) c.fillRect(x, y, u + 0.5, u + 0.5)
      } else if (mode === "Triangles") {
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + u, y)
        c.lineTo(x + (row % 2 ? u : 0), y + u)
        c.fill()
      } else {
        c.beginPath()
        c.arc(x, y, mode === "Circles" ? u * 0.42 : u * 0.13, 0, Math.PI * 2)
        if (mode === "Circles") c.stroke()
        else c.fill()
      }
    }
}
