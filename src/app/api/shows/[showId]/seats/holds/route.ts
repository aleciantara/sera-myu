import { NextResponse } from "next/server";
import {
  getSessionHoldStatus,
  refreshSessionHolds,
  releaseSessionHolds,
  getBlockedSeatIds,
} from "@/lib/seat-holds";

export async function GET(
  req: Request,
  { params }: { params: { showId: string } }
) {
  const { showId } = params;
  const url = new URL(req.url);
  const sessionId = url.searchParams.get("sessionId");
  const includeBlocked = url.searchParams.get("blocked") === "1";

  if (!sessionId) {
    return NextResponse.json(
      { error: "sessionId is required" },
      { status: 400 }
    );
  }

  try {
    const status = await getSessionHoldStatus(showId, sessionId);
    if (includeBlocked) {
      const blockedSeatIds = await getBlockedSeatIds(showId, sessionId);
      return NextResponse.json({ ...status, blockedSeatIds });
    }
    return NextResponse.json(status);
  } catch {
    return NextResponse.json(
      { error: "Failed to read hold status" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: { showId: string } }
) {
  const { showId } = params;

  try {
    const body = (await req.json()) as {
      sessionId?: string;
      seatIds?: string[];
    };
    const { sessionId, seatIds } = body;

    if (!sessionId || !Array.isArray(seatIds)) {
      return NextResponse.json(
        { error: "sessionId and seatIds are required" },
        { status: 400 }
      );
    }

    const result = await refreshSessionHolds(showId, sessionId, seatIds);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to refresh holds" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { showId: string } }
) {
  const { showId } = params;

  try {
    const body = (await req.json()) as { sessionId?: string };
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 }
      );
    }

    await releaseSessionHolds(showId, sessionId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to release holds" },
      { status: 500 }
    );
  }
}
