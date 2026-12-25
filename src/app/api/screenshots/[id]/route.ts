import { readScreenshot } from "@/server/screenshots";
import { errorKey } from "@/i18n/errors";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const bytes = await readScreenshot(id);
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return Response.json({ error: errorKey("screenshotMissing") }, { status: 404 });
  }
}
