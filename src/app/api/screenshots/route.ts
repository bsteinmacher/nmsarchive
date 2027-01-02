import { saveScreenshot } from "@/server/screenshots";
import { errorKey } from "@/i18n/errors";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) {
    return Response.json({ error: errorKey("screenshotMultipart") }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: errorKey("screenshotFileMissing") }, { status: 400 });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    const path = await saveScreenshot(bytes);
    return Response.json({ path });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : errorKey("screenshotWriteFailed");
    return Response.json({ error: message }, { status: 400 });
  }
}
