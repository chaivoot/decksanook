export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown };

/** Calls the DeckSanook API. Throws ApiError with a Thai message the UI can show. */
export async function api<T>(path: string, { method = 'GET', body }: Options = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // Not JSON: the API is not deployed (e.g. static hosting answered instead).
    throw new ApiError(res.ok ? 0 : res.status, 'ระบบหลังบ้านยังไม่พร้อมใช้งาน');
  }
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string })?.error ?? 'เกิดข้อผิดพลาด');
  return data as T;
}

/** Shrinks a photo in the browser, then stores it on Vercel Blob via the API. */
export async function uploadImage(file: File, maxSide = 1600): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ApiError(400, 'เปิดไฟล์รูปนี้ไม่ได้');
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new ApiError(400, 'แปลงรูปไม่สำเร็จ');
  const res = await fetch('/api/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/octet-stream', 'X-File-Type': 'image/jpeg' },
    body: blob,
  });
  const data = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!res.ok || !data?.url) throw new ApiError(res.status, data?.error ?? 'อัปโหลดรูปไม่สำเร็จ');
  return data.url;
}

const TZ = 'Asia/Bangkok';
const dayFmt = new Intl.DateTimeFormat('th-TH', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ });
const timeFmt = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ });
const dateFmt = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });

export const formatDay = (iso: string) => dayFmt.format(new Date(iso));
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
export const formatDate = (iso: string) => dateFmt.format(new Date(iso));

/** ISO timestamp -> value for <input type="datetime-local"> in the browser's zone. */
// Event times are always entered and shown in Thai time, whatever the device's time zone.
export function toLocalInput(iso: string) {
  return new Date(new Date(iso).getTime() + 7 * 3600_000).toISOString().slice(0, 16);
}

export function fromLocalInput(value: string) {
  return new Date(`${value}:00+07:00`).toISOString();
}
