export const mediumFor = (type) => (['Single', 'Album', 'EP'].includes(type) ? 'vinyl' : 'reel')

// Unwrap the -180°/180° seam so the object follows the shortest pointer path.
export function angleChange(start, end) {
  return ((end - start + 540) % 360) - 180
}

export function pointerAngle(x, y, rect) {
  const nx = (x - rect.left) / rect.width - 0.5
  const ny = (y - rect.top) / rect.height - 0.5
  // Very close to the spindle, a one-pixel move can otherwise produce a half turn.
  if (Math.hypot(nx, ny) < 0.075) return null
  return (Math.atan2(ny, nx) * 180) / Math.PI
}

export function coast(velocity) {
  const speed = Math.min(850, Math.abs(velocity))
  const duration = Math.min(1.95, speed / 380)
  return { duration, degrees: (Math.sign(velocity) * speed * duration) / 2 }
}
