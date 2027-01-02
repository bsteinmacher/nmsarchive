import os from "node:os";
import { GameFolderError, isLocalRequest, pickDirectoryDialog } from "@/server/game-folder";
import { errorKey } from "@/i18n/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isLocalRequest(req)) {
    return Response.json({ error: errorKey("localOnly") }, { status: 403 });
  }
  try {
    const picked = await pickDirectoryDialog(os.homedir());
    if (!picked) return Response.json({ cancelled: true });
    return Response.json({ path: picked });
  } catch (err) {
    if (err instanceof GameFolderError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : errorKey("pickerFailed");
    return Response.json({ error: message }, { status: 500 });
  }
}
