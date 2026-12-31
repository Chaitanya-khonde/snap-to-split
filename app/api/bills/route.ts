import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { calculateSplit } from "@/lib/split-math";
import { isValidUpiId } from "@/lib/upi";

const createBillSchema = z.object({
  merchantName: z.string().trim().min(1, "Merchant name is required"),
  payerName: z.string().trim().min(1, "Payer name is required"),
  payerUpiId: z
    .string()
    .trim()
    .refine(isValidUpiId, "Enter a valid UPI ID (e.g., name@okaxis)"),
  tax: z.number().nonnegative().default(0),
  discount: z.number().nonnegative().default(0),
  participants: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1),
      })
    )
    .min(1, "Add at least one participant"),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1),
        quantity: z.number().int().positive().default(1),
        totalPrice: z.number().nonnegative(),
        assignments: z.array(
          z.object({
            participantId: z.string().min(1),
            shareWeight: z.number().positive().default(1),
          })
        ),
      })
    )
    .min(1, "Add at least one item"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createBillSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid bill data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { merchantName, payerName, payerUpiId, tax, discount, participants, items } =
      parsed.data;

    const split = calculateSplit({ items, participants, tax, discount });

    if (split.unassignedItemIds.length > 0) {
      return NextResponse.json(
        { error: "Assign every item to at least one person before saving." },
        { status: 400 }
      );
    }

    const subtotal =
      Math.round(items.reduce((sum, item) => sum + item.totalPrice, 0) * 100) /
      100;
    const grandTotal =
      Math.round(Math.max(0, subtotal + tax - discount) * 100) / 100;

    const amountByTempId = new Map(
      split.breakdowns.map((b) => [b.participantId, b.amountOwed])
    );

    const createdBill = await prisma.$transaction(async (tx) => {
      const bill = await tx.bill.create({
        data: {
          merchantName,
          payerName,
          payerUpiId,
          subtotal,
          tax,
          discount,
          grandTotal,
        },
      });

      const participantIdMap = new Map<string, string>();
      for (const p of participants) {
        const created = await tx.participant.create({
          data: {
            billId: bill.id,
            name: p.name,
            amountOwed: amountByTempId.get(p.id) ?? 0,
          },
        });
        participantIdMap.set(p.id, created.id);
      }

      const assignmentRows: {
        billItemId: string;
        participantId: string;
        shareWeight: number;
      }[] = [];

      for (const item of items) {
        const createdItem = await tx.billItem.create({
          data: {
            billId: bill.id,
            name: item.name,
            quantity: item.quantity,
            totalPrice: item.totalPrice,
          },
        });

        for (const a of item.assignments) {
          const dbParticipantId = participantIdMap.get(a.participantId);
          if (dbParticipantId) {
            assignmentRows.push({
              billItemId: createdItem.id,
              participantId: dbParticipantId,
              shareWeight: a.shareWeight,
            });
          }
        }
      }

      if (assignmentRows.length > 0) {
        await tx.itemAssignment.createMany({ data: assignmentRows });
      }

      return bill;
    });

    return NextResponse.json({ id: createdBill.id }, { status: 201 });
  } catch (error) {
    console.error("Create bill error:", error);
    return NextResponse.json(
      { error: "Failed to save bill." },
      { status: 500 }
    );
  }
}