import { createWebGLRenderingContext } from 'node-gles-webgl2'
import { createCanvas, loadImage } from '@napi-rs/canvas'
import * as T from 'three'
import { probe } from '../src/probe.js'
import { makeScene } from '../src/edition.js'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

globalThis.self = { cancelAnimationFrame() {} }
function print(draw) {
  const c = createCanvas(1024, 1024),
    ctx = c.getContext('2d')
  draw(ctx)
  const data = ctx.getImageData(0, 0, 1024, 1024).data
  const bytes = new Uint8Array(data.length)
  for (let row = 0; row < 1024; row++)
    bytes.set(data.subarray(row * 4096, (row + 1) * 4096), (1023 - row) * 4096)
  const tex = new T.DataTexture(bytes, 1024, 1024)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.needsUpdate = true
  return tex
}
for (const [width, height, d] of [
  [760, 408, 274],
  [350, 260, 140],
]) {
  const gl = createWebGLRenderingContext({ width, height, majorVersion: 3, minorVersion: 0 })
  console.log(gl.getParameter(gl.VERSION), gl.getParameter(gl.RENDERER))
  // ANGLE exposes integer framebuffer names. Three indexes these by object identity.
  const create = gl.createFramebuffer.bind(gl)
  Object.defineProperty(gl, 'createFramebuffer', { value: () => ({ handle: create() }) })
  for (const [name, i] of [
    ['bindFramebuffer', 1],
    ['deleteFramebuffer', 0],
  ]) {
    const orig = gl[name].bind(gl)
    Object.defineProperty(gl, name, {
      value: (...args) => {
        args[i] = args[i]?.handle ?? args[i]
        return orig(...args)
      },
    })
  }
  const canvas = {
    width,
    height,
    style: {},
    addEventListener() {},
    removeEventListener() {},
    getContext() {
      return gl
    },
  }
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true })
  renderer.debug.onShaderError = (_, p, v, f) => {
    throw Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(v) + gl.getShaderInfoLog(f))
  }
  for (const [type, title, cover] of [
    ['Single', 'Midnight Tides', 'cover-0'],
    ['Short film', 'The Last Horizon', 'horizon'],
  ]) {
    const img = await loadImage(new URL('../public/' + cover + '.webp', import.meta.url))
    const obj = makeScene(
      img,
      {
        type,
        title,
        artist: type === 'Single' ? 'Arlo Hayes' : 'Mira Sen',
        date: '2026-12-30',
        time: '18:00',
        platforms: type === 'Single' ? ['Spotify', 'Apple Music', 'YouTube'] : ['YouTube', 'Vimeo'],
      },
      print,
    )
    const { passed, metrics, base, render } = probe(obj, renderer, gl, width, height, d)
    assert(passed)
    console.log(width, type, metrics)
    assert(metrics.front > d * d * 0.85 && metrics.disc > d * d * 0.55)
    for (const n of Object.values(metrics)) assert(n > d * d * 0.01)
    if (process.env.FRAMES) {
      function save(pixels, name) {
        const c = createCanvas(width, height),
          ctx = c.getContext('2d'),
          out = ctx.createImageData(width, height)
        for (let i = 0; i < height; i++)
          out.data.set(
            pixels.subarray(i * width * 4, (i + 1) * width * 4),
            (height - i - 1) * width * 4,
          )
        ctx.putImageData(out, 0, 0)
        ctx.globalCompositeOperation = 'destination-over'
        ctx.fillStyle = '#e9e4de'
        ctx.fillRect(0, 0, width, height)
        writeFileSync(
          process.env.FRAMES + '/' + type.split(' ')[0] + width + name + '.png',
          c.toBuffer('image/png'),
        )
      }
      save(base, 'front')
      save(render(0, 180), 'back')
    }
    obj.dispose()
  }
  renderer.dispose()
  gl.destroy()
}
