import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import {
  BLOCKS_TABLE_MISSING_MESSAGE,
  createBlock,
  deleteBlock,
  listBlocks,
} from "@/lib/db/block-store";
import { getResolvedLocation } from "@/lib/db/settings-store";
import { adminCreateBlockSchema } from "@/lib/validation/admin-block";

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const from = request.nextUrl.searchParams.get("from") ?? undefined;
    const blocks = await listBlocks({ from });
    return NextResponse.json({ blocks });
  } catch (error) {
    console.error("[admin/blocks:GET]", error);
    return NextResponse.json({ error: "Failed to load blocks" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = adminCreateBlockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid block" },
      { status: 400 },
    );
  }

  const data = parsed.data;
  try {
    if (data.startTime && data.endTime) {
      const location = await getResolvedLocation(data.locationSlug ?? "finchley-road");
      if (data.startTime < location.openTime || data.endTime > location.closeTime) {
        return NextResponse.json(
          {
            error: `Times must be within opening hours (${location.openTime}–${location.closeTime}).`,
          },
          { status: 400 },
        );
      }
    }

    const block = await createBlock(data);
    return NextResponse.json({ block });
  } catch (error) {
    console.error("[admin/blocks:POST]", error);
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      {
        error:
          message === BLOCKS_TABLE_MISSING_MESSAGE
            ? message
            : "Failed to create block",
      },
      { status: message === BLOCKS_TABLE_MISSING_MESSAGE ? 503 : 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  try {
    const ok = await deleteBlock(id);
    if (!ok) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/blocks:DELETE]", error);
    return NextResponse.json({ error: "Failed to delete block" }, { status: 500 });
  }
}
