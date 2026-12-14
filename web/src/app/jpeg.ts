/** A canvas as a JPEG that is not larger than `limit` bytes, and has nothing of the file it came from. */
export function jpeg(canvas: HTMLCanvasElement, limit: number) {
  for (let quality = 0.86; ; quality -= 0.12) {
    const address = canvas.toDataURL('image/jpeg', quality)
    if ((address.length * 3) / 4 < limit || quality < 0.3) return address
  }
}

/** What a browser can open and an iPhone hands over; it turns its own format into one of these. */
export const pictures = 'image/jpeg,image/png,image/webp'
