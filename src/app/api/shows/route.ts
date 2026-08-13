import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const shows = await prisma.show.findMany({
      orderBy: { date: "asc" },
      include: {
        seats: {
          where: { isTaken: false },
          select: { id: true, zone: true },
        },
      },
    });

    return NextResponse.json(shows);
  } catch {
    return NextResponse.json(
      { error: "Database not configured. Set DATABASE_URL in .env" },
      { status: 503 }
    );
  }
}
