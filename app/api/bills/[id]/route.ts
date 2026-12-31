import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const bill = await prisma.bill.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            assignments: true,
          },
        },
        participants: {
          orderBy: { name: "asc" },
        },
      },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill not found." }, { status: 404 });
    }

    return NextResponse.json(bill);
  } catch (error) {
    console.error("Fetch bill error:", error);
    return NextResponse.json(
      { error: "Failed to load bill." },
      { status: 500 }
    );
  }
}