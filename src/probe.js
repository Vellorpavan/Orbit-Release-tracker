import { frameEdition } from './edition.js'

// Compare real readbacks instead of trusting context creation or an FPS counter.
export function probe(obj, renderer, gl, width, height, d) {
  frameEdition(obj.camera, width, height, d)
  function render(angle = 0, flip = 0, slide = 1, x = 0, y = 0) {
    const v = { angle, flip, slide, x, y }
    obj.pose(Object.fromEntries(Object.entries(v).map(([k, n]) => [k, { get: () => n }])))
    renderer.render(obj.scene, obj.camera)
    const buf = new Uint8Array(width * height * 4)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, buf)
    if (gl.isContextLost?.() || gl.getError() !== gl.NO_ERROR) throw new Error('Frame failed')
    return buf
  }
  const base = render()
  function delta(pixels, right) {
    let count = 0
    for (let i = 0; i < base.length; i += 4) {
      if ((i / 4) % width >= width / 2 !== right) continue
      if (
        Math.abs(base[i] - pixels[i]) +
          Math.abs(base[i + 1] - pixels[i + 1]) +
          Math.abs(base[i + 2] - pixels[i + 2]) +
          Math.abs(base[i + 3] - pixels[i + 3]) >
        22
      )
        count++
    }
    return count
  }
  const metrics = {
    front: delta(new Uint8Array(base.length), false),
    disc: delta(new Uint8Array(base.length), true),
    spin: delta(render(87), true),
    flip: delta(render(0, 180), false),
    slide: delta(render(0, 0, 0), true),
    tilt: delta(render(0, 0, 1, -9, 11), false),
  }

  const passed =
    metrics.front > d * d * 0.85 &&
    metrics.disc > d * d * 0.55 &&
    Object.values(metrics).every((n) => n > d * d * 0.01)
  return { passed, metrics, base, render }
}
