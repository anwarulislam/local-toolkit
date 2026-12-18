// Coordinates are in desk units, with the keyboard centred at the origin.
import * as T from "three"

export type Trick = "Walk" | "Portal" | "Levitate"
const smooth = (t: number) => T.MathUtils.smoothstep(t, 0, 1)
const pi = Math.PI
export function createRoom(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
  })
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-9, 9, 5, -5, 0.1, 100)
  const sun = new T.DirectionalLight(0xffedcb, 2.32)
  sun.position.set(-7, 9, 4)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -12,
    right: 12,
    top: 12,
    bottom: -12,
    near: 0.5,
    far: 36,
  })
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.00035
  scene.add(sun, new T.HemisphereLight(0xfff5f1, 0xb8a0db, 1.56))
  const materials = new Map<string, T.MeshStandardMaterial>()
  const cube = new T.BoxGeometry(),
    gem = new T.IcosahedronGeometry(1, 1),
    slab = new T.CylinderGeometry(1, 1, 1, 24)
  function mesh(
    parent: T.Object3D,
    shape: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    let mat = materials.get(color)
    if (!mat) {
      mat = new T.MeshStandardMaterial({
        color,
        flatShading: true,
        roughness: 0.84,
      })
      materials.set(color, mat)
    }
    const m = new T.Mesh(shape, mat)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  const box = (
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => mesh(scene, cube, color, x, y, z, w, h, d)
  const wood = "#aa654b",
    cream = "#ffe5be",
    ink = "#2a202b"
  const wall = box("#cc9e8d", 0, 6, -4.85, 26, 46, 0.25)
  wall.castShadow = false
  const desk = box("#edc9a2", 0, -0.23, 0, 23, 0.46, 9.5)
  // Diffuse oak grain and the soft, angled light cast by the window blinds.
  desk.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 board;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n board=position.xz;",
      )
    shader.fragmentShader =
      "varying vec2 board;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 float grain = sin(680.*board.y+4.*sin(16.*board.x+60.*board.y));
 float light = smoothstep(-0.62,-0.45,sin(14.*board.y-9.*board.x+1.));
 vec2 p=board*vec2(23.,9.5);
 float shade=length(max(abs(p-vec2(0.,.36))-vec2(3.2,1.),0.));
 shade=min(shade,length((p+vec2(5.75,0.))*vec2(.63,1.))-1.);
 shade=min(shade,length(p-vec2(5.13,.18))-.47);
 shade=min(shade,length(p-vec2(7.63,-1.3))-.53);
 diffuseColor.rgb *= mix(vec3(.68,.68,.82),vec3(1.08,1.04,.99),light)+grain*.018;
 diffuseColor.rgb *= .44+.56*smoothstep(-.1,.48,shade);

 `,
      )
  }
  // Window, bookshelves and desk accessories.
  const glass = box("#fff0b0", -8.2, 5, -4.53, 4, 12, 0.12)
  glass.material.emissive.set("#ffca80")
  for (const x of [-8.6, -6.3]) box(wood, x, 5, -4.4, 0.16, 12, 0.3)
  for (const y of [0.55, 3.6, 6.65, 9.7]) box(wood, -8.2, y, -4.4, 4, 0.17, 0.4)
  box("#8c5144", 8.1, 3, -4.28, 3.5, 12, 0.4)
  for (const x of [6.45, 8.96]) box(wood, x, 3.8, -3.87, 0.2, 9, 0.9)
  for (let i = 0; i < 5; i++) {
    const y = 0.4 + i * 1.9
    box("#d68d57", 7.7, y, -3.8, 2.6, 0.16, 1.15)
    for (let j = 0; j < 5; j++) {
      const h = 0.86 + 0.52 * Math.abs(Math.sin(5 * i + j))
      const book = box(
        ["#3a625e", "#913940", "#ffcd86", "#5d4653", "#789989"][(i + j) % 5],
        6.8 + 0.34 * j,
        y + h / 2 + 0.08,
        -3.71,
        0.27,
        h,
        0.65,
      )
      if (j === 4) book.rotation.z = 0.32
    }
  }
  const stand = box("#916553", 0, 0.9, -2.67, 0.62, 1.8, 0.52)
  const foot = box("#b68565", 0, 0.11, -2.56, 3.45, 0.22, 1.36)
  mesh(scene, slab, "#638b8a", -5.75, 0.14, 0, 1.95, 0.28, 1.2)
  mesh(scene, slab, "#98b7ab", -5.75, 0.29, 0, 1.77, 0.12, 1.1)
  mesh(
    scene,
    new T.TorusGeometry(1, 0.13, 8, 36),
    "#7ba7a0",
    -5.75,
    0.31,
    0,
    1.77,
    1.06,
    1.32,
  ).rotation.x = pi / 2
  mesh(scene, slab, "#47656a", 5.13, 0.58, 0.18, 0.56, 1.16, 0.56)
  mesh(scene, slab, "#482932", 5.13, 1.17, 0.18, 0.5, 0.015, 0.5)
  mesh(
    scene,
    new T.TorusGeometry(0.35, 0.085, 8, 22),
    "#47656a",
    5.7,
    0.63,
    0.18,
    1,
    1,
    1,
  )
  mesh(
    scene,
    new T.CylinderGeometry(0.7, 0.47, 1.1, 12),
    "#c36240",
    7.63,
    0.55,
    -1.3,
    1,
    1,
    1,
  )
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4
    const leaf = mesh(
      scene,
      gem,
      i % 2 ? "#376552" : "#759747",
      7.63 + Math.cos(a) * 0.42,
      1.36 + i * 0.06,
      -1.3 + Math.sin(a) * 0.47,
      0.31,
      0.96,
      0.2,
    )
    leaf.rotation.set(Math.sin(a) * 0.93, 0, -Math.cos(a) * 0.93)
  }
  box("#463b42", 0, 0.115, 0.36, 6.65, 0.23, 2.1)
  const keys: T.Mesh[] = []
  const cap = new T.BoxGeometry()
  const pos = cap.attributes.position
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0)
      pos.setXYZ(i, pos.getX(i) * 0.86, pos.getY(i), pos.getZ(i) * 0.78)
  }
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 15; col++) {
      const space = row === 4 && col === 7
      if (row === 4 && col >= 4 && col <= 10 && !space) continue
      const color =
        (!row && !col) || (row === 2 && col === 14)
          ? "#e17545"
          : row === 0 || col === 0 || col === 14
            ? "#756377"
            : space
              ? "#ddb591"
              : "#ffe4c0"
      keys.push(
        mesh(
          scene,
          cap,
          color,
          (col - 7) * 0.428,
          0.325,
          (row - 2) * 0.39 + 0.36,
          space ? 2.94 : 0.383,
          0.19,
          0.35,
        ),
      )
    }
  }
  const cat = new T.Group(),
    body = new T.Group(),
    head = new T.Group()
  scene.add(cat)
  cat.add(body)
  body.add(head)
  const fur = "#ed8332",
    stripe = "#9a4023",
    white = "#fff2d5"
  const oval = (
    p: T.Object3D,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => mesh(p, gem, c, x, y, z, w, h, d)
  oval(body, fur, 0, 0, 0, 1.03, 0.58, 0.55)
  oval(body, white, 0.54, -0.14, 0, 0.5, 0.46, 0.47)
  for (let i = -1; i <= 1; i++)
    oval(body, stripe, i * 0.28 - 0.17, 0.23, 0, 0.083, 0.362, 0.49)
  // A rounded muzzle, white socks, striped tail and articulated ears.
  oval(head, fur, 0, 0, 0, 0.64, 0.57, 0.6)
  for (const s of [-1, 1]) {
    const ear = mesh(
      head,
      new T.ConeGeometry(0.295, 0.56, 4),
      fur,
      0.4 * s,
      0.44,
      0,
      1,
      1,
      1,
    )
    ear.rotation.z = -s * 0.32
    mesh(
      head,
      new T.ConeGeometry(0.17, 0.35, 4),
      "#d46554",
      0.4 * s,
      0.47,
      0.14,
      1,
      1,
      0.75,
    ).rotation.z = -s * 0.32
    oval(head, white, s * 0.12, -0.15, 0.52, 0.19, 0.165, 0.095)
    for (let i = 0; i < 3; i++)
      mesh(
        head,
        cube,
        cream,
        s * 0.43,
        -0.13 - i * 0.074,
        0.55,
        0.45,
        0.012,
        0.012,
      ).rotation.z = s * (0.13 - i * 0.14)
    oval(head, stripe, 0.16 * s, 0.36, 0.383, 0.045, 0.162, 0.067)
  }
  oval(head, "#713638", 0, -0.075, 0.622, 0.073, 0.052, 0.046)
  const eyes = [-1, 1].map((s) => {
    const eye = new T.Group()
    eye.position.set(0.273 * s, 0.048, 0.524)
    head.add(eye)
    oval(eye, ink, 0, 0, 0, 0.086, 0.119, 0.052)
    oval(eye, "#ffffff", -0.022, 0.037, 0.043, 0.024, 0.025, 0.015)
    return eye
  })
  const legs = Array.from({ length: 4 }, (_, i) => {
    const joint = new T.Group()
    cat.add(joint)
    joint.position.set(i < 2 ? -0.57 : 0.58, 0.75, i % 2 ? 0.28 : -0.28)
    oval(joint, fur, 0, -0.24, 0, 0.2, 0.4, 0.189)
    oval(joint, white, 0.05, -0.63, 0, 0.214, 0.143, 0.184)
    return joint
  })
  const tail = Array.from({ length: 14 }, (_, i) =>
    oval(
      body,
      i >= 12 ? white : i % 4 < 2 ? fur : stripe,
      0,
      0,
      0,
      0.132,
      0.132,
      0.132,
    ),
  )
  const halo = mesh(
    scene,
    new T.TorusGeometry(1, 0.058, 8, 48),
    "#75ffca",
    0,
    1,
    0,
    1,
    1,
    1,
  )
  halo.material.emissive.set("#45f5c2")
  const glow = new T.PointLight(0x88ffca, 0, 4)
  scene.add(glow)
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  let start = -10000,
    trick: Trick = "Walk",
    frame = 0,
    last = -10000,
    visible = true
  function draw(now: number) {
    const t = motion.matches ? 10 : Math.min(10, (now - start) / 1000),
      walk = smooth((t - 0.28) / 2.08) - smooth((t - 2.45) / 0.84),
      awake = smooth(t / 0.36) - smooth((t - 3.2) / 0.42),
      moving = t < 3.65,
      phase = t * 20,
      x = -5.75 + walk * 9.6,
      jump = t > 2.45 && t < 3.29 ? Math.sin(((t - 2.45) * pi) / 0.84) : 0,
      portal =
        trick === "Portal" && moving
          ? Math.max(0, 1 - Math.abs(t - 2.88) * 3.2)
          : 0,
      floating = trick === "Levitate" ? Math.sin(walk * pi) : 0,
      breath = motion.matches ? 0 : Math.sin(now * 0.0027)
    cat.position.set(
      x,
      0.34 + awake * 0.08 + jump * 0.38 + floating * 0.27,
      0.15 + awake * 0.4 + jump * 0.98 + floating * 0.36,
    )
    cat.scale.setScalar((1 - portal * 0.98) * (1 - 0.08 * awake))
    cat.rotation.y =
      -0.15 - 2.84 * (smooth((t - 2.24) / 0.36) - smooth((t - 3.15) / 0.42))
    body.position.y =
      0.39 +
      0.51 * awake +
      0.026 * breath +
      0.045 * awake * Math.abs(Math.sin(phase))
    body.scale.y = 0.84 + 0.16 * awake + 0.027 * breath
    head.position.set(0.74, 0.03 + 0.41 * awake, 0.16)
    head.rotation.set(
      -0.2,
      0.32 +
        0.44 * awake -
        1.55 * smooth((t - 2.24) / 0.36) * (1 - smooth((t - 3.15) / 0.42)),
      -0.16 + 0.2 * awake,
    )
    for (const eye of eyes) eye.scale.y = 0.13 + 0.87 * awake
    legs.forEach((leg, i) => {
      const a = phase + (i === 0 || i === 3 ? 0 : pi)
      leg.scale.y = 0.36 + 0.64 * awake
      leg.position.y =
        0.27 + 0.48 * awake + 0.15 * awake * Math.max(0, Math.cos(a))
      leg.rotation.z = awake * 0.48 * Math.sin(a)
    })
    tail.forEach((piece, i) => {
      const a = i * 0.162
      piece.position.set(
        -0.76 - Math.sin(a) * 0.73 + awake * 0.28 * a,
        -0.07 + awake * a * 0.69,
        0.48 * (1 - Math.cos(a)) + awake * 0.22 * Math.sin(a + t * 4),
      )
    })
    halo.visible = portal > 0
    halo.position.set(x, 1, 0.16)
    halo.scale.setScalar(0.4 + portal)
    glow.position.set(x, 1.4, 1.25)
    glow.intensity = portal * 5 + floating * 4
    keys.forEach((key, i) => {
      const contact =
        Math.max(0, 1 - Math.abs(x - key.position.x) * 1.4) * awake
      key.position.y =
        0.325 +
        contact *
          (trick === "Levitate"
            ? 0.38 + 0.18 * Math.sin(i + phase)
            : -0.09 * Math.abs(Math.sin(phase + i)))
    })
    renderer.render(scene, camera)
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    const width = 18 - 5.4 * smooth((h / w - 0.72) * 2.5),
      height = (width * h) / w,
      center = (width - 18) * 0.31,
      angle = 0.39
    camera.left = center - width / 2
    camera.right = center + width / 2
    stand.position.x = foot.position.x = center
    stand.scale.y = Math.max(1.8, height * 0.28 - 1)
    stand.position.y = stand.scale.y / 2
    camera.top = height * 0.85
    camera.bottom = -height * 0.15
    camera.position.set(0, 30 * Math.sin(angle), 30 * Math.cos(angle))
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    draw(performance.now())
  }
  function loop(now: number) {
    if (!visible || motion.matches) return
    if (now - start < 3700 || now - last > 100) {
      draw(now)
      last = now
    }
    frame = requestAnimationFrame(loop)
  }
  function resume() {
    cancelAnimationFrame(frame)
    resize()
    if (visible && !motion.matches) frame = requestAnimationFrame(loop)
  }
  const size = new ResizeObserver(resize),
    view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      resume()
    })
  view.observe(canvas)
  size.observe(canvas)
  motion.addEventListener("change", resume)
  resume()
  return {
    play(action: Trick) {
      start = performance.now()
      trick = action
    },
    dispose() {
      cancelAnimationFrame(frame)
      size.disconnect()
      view.disconnect()
      motion.removeEventListener("change", resume)
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) obj.geometry.dispose()
      })
      materials.forEach((m) => m.dispose())
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
