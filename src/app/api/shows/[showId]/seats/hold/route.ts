import { NextResponse } from "next/server";
import { holdSeat } from "@/lib/seat-holds";

export async function POST(
  req: Request,
  { params }: { params: { showId: string } }
) {
  const { showId } = params;

  try {
    const body = (await req.json()) as { seatId?: string; sessionId?: string };
    const { seatId, sessionId } = body;

    if (!seatId || !sessionId) {
      return NextResponse.json(
        { error: "seatId and sessionId are required" },
        { status: 400 }
      );
    }

    const result = await holdSeat(showId, seatId, sessionId);
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, expiresAt: result.expiresAt },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, expiresAt: result.expiresAt });
  } catch {
    return NextResponse.json({ error: "Failed to hold seat" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { showId: string } }
) {
  const { showId } = params;

  try {
    const body = (await req.json()) as { seatId?: string; sessionId?: string };
    const { seatId, sessionId } = body;

    if (!seatId || !sessionId) {
      return NextResponse.json(
        { error: "seatId and sessionId are required" },
        { status: 400 }
      );
    }

    const { releaseSeatHold } = await import("@/lib/seat-holds");
    await releaseSeatHold(showId, seatId, sessionId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to release seat hold" },
      { status: 500 }
    );
  }
}
