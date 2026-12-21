import { demoFlagFromUrl, getRepository } from '@/lib/data'
import { handleRouteError } from '@/lib/services/api'

function escapeCsv(value: string | number) {
  const text = String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export async function GET(request: Request) {
  try {
    const rows = await getRepository(demoFlagFromUrl(request.url)).exportRows()
    const header = ['timestamp', 'beach', 'flag', 'ntu', 'temperature_c', 'battery_pct', 'occupancy']
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.timestamp,
          r.beach,
          r.flag,
          r.ntu,
          r.temperatureC,
          r.batteryPct,
          r.occupancy,
        ]
          .map(escapeCsv)
          .join(','),
      ),
    ]
    return new Response(lines.join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="c-help-readings.csv"',
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
