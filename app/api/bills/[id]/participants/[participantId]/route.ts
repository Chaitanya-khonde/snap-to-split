import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const patchSchema = z.object({
  isPaid: z.boolean(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; participantId: string }> }
) {
  try {
    const { id, participantId } = await context.params;
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "isPaid must be a boolean." },
        { status: 400 }
      );
    }

    const existing = await prisma.participant.findFirst({
      where: { id: participantId, billId: id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Participant not found for this bill." },
        { status: 404 }
      );
    }

    const updated = await prisma.participant.update({
      where: { id: participantId },
      data: {
        isPaid: parsed.data.isPaid,
        paidAt: parsed.data.isPaid ? new Date() : null,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update payment status error:", error);
    return NextResponse.json(
      { error: "Failed to update payment status." },
      { status: 500 }
    );
  }
}
