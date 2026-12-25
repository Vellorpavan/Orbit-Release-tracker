import { WebGLRenderer } from 'three'
import { sample } from './model.js'
import { makeScene, getContext } from './edition.js'
import { probe } from './probe.js'

export async function checkGraphics(signal) {
  const canvas = document.createElement('canvas')
  const gl = getContext(canvas)
  if (!gl)
    return 'WebGL 2 is unavailable here. Orbit uses the interactive CSS viewer on this device.'
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true })
  renderer.debug.onShaderError = () => {
    throw Error('Shader compilation failed')
  }
  try {
    for (const release of sample().slice(0, 2)) {
      const image = new Image()
      image.src = release.cover
      await image.decode()
      if (signal.aborted) return
      const object = makeScene(image, release)
      try {
        for (const [w, h, d] of [
          [760, 408, 274],
          [350, 260, 140],
        ]) {
          await new Promise((resolve) => requestAnimationFrame(resolve))
          if (signal.aborted) return
          renderer.setSize(w, h, false)
          if (!probe(object, renderer, gl, w, h, d).passed)
            return 'Frame check failed for ' + release.type + ' at ' + w + ' px.'
        }
      } finally {
        object.dispose()
      }
    }
    return 'WebGL 2 passed. Vinyl and reel rendered at 760 and 350 px. Spin, flip, tilt and slide changed the expected pixels.'
  } finally {
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
