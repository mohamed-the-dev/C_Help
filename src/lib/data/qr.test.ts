import QRCode from 'qrcode'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import { describe, expect, it } from 'vitest'
import { LocalDemoRepository } from './local'

function decodeDataUrl(dataUrl: string) {
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '')
  const png = PNG.sync.read(Buffer.from(base64, 'base64'))
  const result = jsQR(new Uint8ClampedArray(png.data), png.width, png.height)
  return result?.data ?? null
}

describe('ticket QR codes', () => {
  it('encodes the booking payload and decodes back to the same value', async () => {
    const repo = new LocalDemoRepository()
    await repo.reset()

    const result = await repo.createBooking({
      beachId: 'beach-02',
      spotCode: 'beach-02-R1',
      spotType: 'ROW',
      visitorName: 'QR Check',
    })
    if (!result.ok) throw new Error(result.message)

    expect(result.booking.qrPayload).toMatch(/^CHELP:/)

    const dataUrl = await QRCode.toDataURL(result.booking.qrPayload, {
      width: 220,
      margin: 1,
      color: { dark: '#032b3a', light: '#ffffff' },
    })
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true)
    expect(decodeDataUrl(dataUrl)).toBe(result.booking.qrPayload)
  })
})
