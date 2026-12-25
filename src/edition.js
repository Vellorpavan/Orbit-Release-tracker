// Imported only when the full artwork viewer is opened.
import * as T from 'three'
import { mediumFor } from './physical.js'

function print(surface) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  surface(canvas.getContext('2d'))
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function label(ctx, r) {
  ctx.fillStyle = '#e6dfcd'
  ctx.fillRect(0, 0, 1024, 1024)
  ctx.fillStyle = '#221d19'
  ctx.font = 'bold 38px sans-serif'
  ctx.fillText('Orbit', 65, 95)
  ctx.textAlign = 'right'
  ctx.font = '32px sans-serif'
  ctx.fillText(r.type, 958, 95)
  ctx.textAlign = 'left'
  ctx.fillRect(65, 145, 894, 6)
  ctx.font = 'bold 82px sans-serif'
  let line = '',
    y = 295
  for (const word of r.title.split(' ')) {
    if (line && ctx.measureText(line + ' ' + word).width > 875 && y < 485) {
      ctx.fillText(line, 65, y, 887)
      line = ''
      y += 94
    }
    line += (line ? ' ' : '') + word
  }
  ctx.fillText(line, 65, y, 887)
  ctx.font = '48px sans-serif'
  ctx.fillText(r.artist, 65, y + 88, 875)
  ctx.fillRect(65, 752, 894, 6)
  ctx.font = '40px monospace'
  ctx.fillText(r.date + '   ' + r.time, 65, 830)
  ctx.fillText(r.platforms.join('  /  '), 65, 900, 760)
  ctx.beginPath()
  ctx.arc(910, 876, 46, 0, 2 * Math.PI)
  ctx.fillStyle = '#fd5728'
  ctx.fill()
}

export function makeScene(image, r, paintTexture = print) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(22, 1, 0.1, 40)
  const pair = new T.Group(),
    disc = new T.Group(),
    sleeve = new T.Group()
  scene.add(pair)
  pair.add(disc, sleeve)
  const targets = new Set()
  const matte = (color, extra = {}) => new T.MeshStandardMaterial({ color, ...extra })
  // Brushed radial finish. Use view-space coordinates so that reflections stay
  // with the light while the machined holes rotate beneath them.
  const steel = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 normalV;
      varying vec2 radial;
      varying vec3 axis;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        normalV=normalize(normalMatrix*normal);
        axis=normalize(normalMatrix*vec3(0.,0.,1.));
        radial=p.xy-modelViewMatrix[3].xy;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 normalV;
      varying vec2 radial;
      varying vec3 axis;
      void main(){
        vec3 n=normalize(normalV);
        float a=atan(radial.y,radial.x)+axis.x*1.6+axis.y*.9;
        float f=.52+.24*cos(2.*a+.2)+.14*sin(5.*a-.8)+.20*pow(abs(cos(3.*a+.8)),10.);
        float brush=sin(382.*length(radial))*.017;
        float rim=pow(max(0.,dot(n,normalize(vec3(-.4,.4,.7)))),16.);
        vec3 tint=mix(vec3(.79,.85,.94),vec3(1.,.97,.91),.5+.5*cos(a));
        gl_FragColor=vec4(tint*(.22+f*.82+brush)*(.38+.62*abs(n.z))+rim*.72,1.);
      }`,
  })
  const dark = matte(0x151516, { roughness: 0.56, metalness: 0.26 })
  const black = matte(0x101011, { roughness: 0.26, metalness: 0.4 })
  function mesh(parent, geo, mat, z = 0) {
    const o = new T.Mesh(geo, mat)
    parent.add(o)
    o.position.z = z
    targets.add(geo)
    for (const m of [mat].flat()) {
      targets.add(m)
      if (m.map) targets.add(m.map)
    }
    return o
  }
  function ring(parent, radius, tube, z, material = steel) {
    return mesh(parent, new T.TorusGeometry(radius, tube, 8, 128), material, z)
  }
  function slab(parent, outer, inner, height, z, material, holes = []) {
    const shape = new T.Shape()
    shape.absarc(0, 0, outer, 0, Math.PI * 2, false)
    for (const [x, y, rad] of [[0, 0, inner], ...holes]) {
      const hole = new T.Path()
      hole.absarc(x, y, rad, 0, Math.PI * 2, true)
      shape.holes.push(hole)
    }
    const geo = new T.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.004,
      bevelThickness: 0.004,
      curveSegments: 36,
    })
    return mesh(parent, geo, material, z)
  }
  function texture(ctx) {
    const size = Math.min(image.naturalWidth, image.naturalHeight)
    ctx.drawImage(
      image,
      (image.naturalWidth - size) * 0.7,
      (image.naturalHeight - size) * 0.5,
      size,
      size,
      0,
      0,
      1024,
      1024,
    )
  }
  const cover = paintTexture(texture),
    back = paintTexture((ctx) => label(ctx, r))
  const coverMat = (map) => new T.MeshBasicMaterial({ map })
  const edge = matte(0x39342f)
  mesh(sleeve, new T.BoxGeometry(2, 2, 0.078), [
    edge,
    edge,
    edge,
    edge,
    coverMat(cover),
    coverMat(back),
  ])
  const vinyl = mediumFor(r.type) === 'vinyl'
  let highlight
  if (vinyl) {
    slab(disc, 0.985, 0.024, 0.026, -0.016, black)
    ring(disc, 0.977, 0.009, 0.013, dark)
    const tex = paintTexture((ctx) => {
      ctx.fillStyle = '#0a0a0d'
      ctx.fillRect(0, 0, 1024, 1024)
      for (let i = 176; i < 500; i += 2) {
        ctx.beginPath()
        ctx.arc(512, 512, i, 0, Math.PI * 2)
        ctx.strokeStyle = i % 70 < 4 ? '#000' : '#2b2b31'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    })
    const face = new T.RingGeometry(0.34, 0.96, 160)
    const uv = face.attributes.uv,
      pos = face.attributes.position
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + pos.getX(i) / 1.92, 0.5 + pos.getY(i) / 1.92)
    mesh(disc, face, matte(0xffffff, { map: tex, roughness: 0.36, metalness: 0.48 }), 0.018)
    const center = new T.RingGeometry(0.025, 0.328, 100)
    for (let i = 0; i < center.attributes.uv.count; i++)
      center.attributes.uv.setXY(
        i,
        0.5 + center.attributes.position.getX(i) / 0.656,
        0.5 + center.attributes.position.getY(i) / 0.656,
      )
    mesh(disc, center, coverMat(cover), 0.025)
    ring(disc, 0.335, 0.006, 0.022, black)
    // A highlight stays with the studio lights while the label turns.
    const shine = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { tilt: { value: 0 } },
      vertexShader:
        'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 p;uniform float tilt;void main(){float a=atan(p.y,p.x)-tilt;float v=pow(abs(cos(a-.56)),24.)*.32+pow(abs(cos(a-.56)),350.)*.25+pow(abs(sin(a)),9.)*.08;float g=.63+.37*sin(length(p)*361.);gl_FragColor=vec4(.94,.95,1.,v*g);}',
    })
    highlight = mesh(disc, new T.RingGeometry(0.345, 0.963, 140), shine, 0.024)
  } else {
    const holes = Array.from({ length: 5 }, (_, i) => [
      0.622 * Math.sin((i * 2 * Math.PI) / 5),
      0.622 * Math.cos((i * 2 * Math.PI) / 5),
      0.24,
    ])
    slab(disc, 0.972, 0.078, 0.024, -0.112, steel, holes)
    slab(disc, 0.84, 0.076, 0.12, -0.071, matte(0x221c19, { roughness: 0.6 }))
    slab(disc, 0.972, 0.078, 0.028, 0.086, steel, holes)
    for (const [x, y, rad] of holes) ring(disc, rad + 0.006, 0.009, 0.117).position.set(x, y, 0.117)
    for (const [rad, width] of [
      [0.935, 0.012],
      [0.892, 0.004],
      [0.32, 0.009],
      [0.083, 0.01],
    ])
      ring(disc, rad, width, 0.122)
    slab(disc, 0.255, 0.082, 0.038, 0.118, steel)
    for (let i = 0; i < 3; i++) {
      const b = mesh(disc, new T.SphereGeometry(0.026, 16, 10), dark)
      b.position.set(
        0.176 * Math.cos((i * 2 * Math.PI) / 3),
        0.176 * Math.sin((i * 2 * Math.PI) / 3),
        0.151,
      )
    }
  }
  const white = new T.HemisphereLight(0xfffdf9, 0xb2a9a5, 1.65)
  scene.add(white)
  for (const [x, y, z, intensity, color] of [
    [-3, 4, 5, 1.45, 0xfffcf7],
    [4, 1, 3, 1, 0xe9eeff],
    [0, 4, -2, 1.5, 0xffffff],
  ]) {
    const lamp = new T.DirectionalLight(color, intensity)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  // An equirectangular studio rig gives the bevels and brushed metal soft reflections.
  const env = paintTexture((ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 1024)
    for (const [t, c] of [
      [0, '#66666a'],
      [0.25, '#fcfafa'],
      [0.48, '#4e5058'],
      [0.54, '#ecebe9'],
      [1, '#29262a'],
    ])
      g.addColorStop(t, c)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1024, 1024)
    ctx.fillStyle = '#fff'
    ctx.fillRect(155, 80, 160, 760)
    ctx.fillRect(675, 160, 70, 690)
    ctx.fillStyle = '#17191e'
    ctx.fillRect(358, 180, 66, 640)
  })
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  targets.add(env)
  const rad = Math.PI / 180
  function pose(values) {
    const { x, y, angle, flip, slide } = values
    pair.rotation.set(-x.get() * rad, y.get() * rad, 0)
    sleeve.position.set(-1.07, 0, 0.12)
    sleeve.rotation.set(0.035, flip.get() * rad - 0.082, 0.068, 'ZYX')
    disc.position.set(1.06 - (1 - slide.get()) * 1.91, 0, -0.18 - 0.3 * (1 - slide.get()))
    disc.rotation.set(0.065, -0.125, -angle.get() * rad)
    if (highlight) {
      highlight.rotation.z = -disc.rotation.z
      highlight.material.uniforms.tilt.value = pair.rotation.y
    }
  }
  return { scene, camera, disc, sleeve, pose, dispose: () => targets.forEach((t) => t.dispose()) }
}
export function frameEdition(camera, width, height, diameter) {
  const halfAngle = T.MathUtils.degToRad(camera.fov / 2)
  camera.aspect = width / height
  camera.position.z = height / diameter / Math.tan(halfAngle)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export function getContext(canvas) {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  return context || canvas.getContext('webgl2', { alpha: true, antialias: false })
}

export function createEdition(canvas, image, r, values, onFailure) {
  const context = getContext(canvas)
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.debug.onShaderError = () => {
    throw new Error('Artwork shader could not be compiled')
  }
  let edition
  try {
    edition = makeScene(image, r)
  } catch (error) {
    renderer.dispose()
    throw error
  }
  const { scene, camera, pose, dispose } = edition
  let frame = 0
  function paint() {
    frame = 0
    pose(values)
    renderer.render(scene, camera)
  }
  function safePaint() {
    try {
      paint()
    } catch (error) {
      onFailure?.(error)
    }
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(safePaint)
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(w, h, false)
    const pair = canvas.parentElement.querySelector('.perspectiveSet')
    if (!pair) return
    frameEdition(camera, w, h, Math.max(1, pair.offsetHeight))
    request()
  }
  try {
    resize()
    cancelAnimationFrame(frame)
    paint()
  } catch (error) {
    dispose()
    renderer.dispose()
    throw error
  }
  const obs = new ResizeObserver(resize)
  obs.observe(canvas)
  const listeners = Object.values(values).map((v) => v.on('change', request))
  function stop() {
    obs.disconnect()
    listeners.forEach((f) => f())
    cancelAnimationFrame(frame)
    dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return stop
}
