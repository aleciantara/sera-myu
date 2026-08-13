import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSeatHoldMap } from "@/lib/seat-holds";

export async function GET(
  req: Request,
  { params }: { params: { showId: string } }
) {
  const { showId } = params;
  const sessionId = new URL(req.url).searchParams.get("sessionId");

  try {
    const seats = await prisma.seat.findMany({
      where: { showId },
      select: {
        id: true,
        row: true,
        number: true,
        zone: true,
        price: true,
        isTaken: true,
      },
      orderBy: [{ zone: "asc" }, { row: "asc" }, { number: "asc" }],
    });

    const holdMap = await getSeatHoldMap(showId);
    const seatsWithHolds = seats.map((seat) => {
      if (seat.isTaken) return seat;
      const holder = holdMap.get(seat.id);
      if (holder && holder !== sessionId) {
        return { ...seat, isHeld: true };
      }
      return seat;
    });

    return NextResponse.json({ seats: seatsWithHolds });
  } catch (err) {
    return NextResponse.json(
      { error: "Database not configured. Set DATABASE_URL in .env" },
      { status: 503 }
    );
  }
}

