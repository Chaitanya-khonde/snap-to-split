import type {
  SplitBillItem,
  SplitCalculationResult,
  SplitParticipant,
} from "@/types/bill";

interface CalculateSplitInput {
  items: SplitBillItem[];
  participants: SplitParticipant[];
  tax: number;
  discount: number;
  remainderParticipantId?: string;
}

const toPaise = (rupees: number) => Math.round(rupees * 100);
const toRupees = (paise: number) => paise / 100;

export function calculateSplit({
  items,
  participants,
  tax,
  discount,
  remainderParticipantId,
}: CalculateSplitInput): SplitCalculationResult {
  const subtotalPaiseByPerson = new Map<string, number>();
  for (const p of participants) {
    subtotalPaiseByPerson.set(p.id, 0);
  }

  const unassignedItemIds: string[] = [];
  let unassignedPaise = 0;
  let billSubtotalPaise = 0;

  for (const item of items) {
    const itemPaise = toPaise(item.totalPrice);
    billSubtotalPaise += itemPaise;

    const validAssignments = item.assignments.filter(
      (a) => a.shareWeight > 0 && subtotalPaiseByPerson.has(a.participantId)
    );

    if (validAssignments.length === 0) {
      unassignedItemIds.push(item.id);
      unassignedPaise += itemPaise;
      continue;
    }

    const totalWeight = validAssignments.reduce(
      (sum, a) => sum + a.shareWeight,
      0
    );

    let distributedPaise = 0;
    validAssignments.forEach((assignment, index) => {
      const isLast = index === validAssignments.length - 1;
      const share = isLast
        ? itemPaise - distributedPaise
        : Math.round((itemPaise * assignment.shareWeight) / totalWeight);

      distributedPaise += share;
      subtotalPaiseByPerson.set(
        assignment.participantId,
        (subtotalPaiseByPerson.get(assignment.participantId) ?? 0) + share
      );
    });
  }

  const netAdjustmentPaise = toPaise(tax) - toPaise(discount);
  const grandTotalPaise = Math.max(0, billSubtotalPaise + netAdjustmentPaise);

  const adjustmentByPerson = new Map<string, number>();
  for (const p of participants) {
    const subPaise = subtotalPaiseByPerson.get(p.id) ?? 0;
    const adjPaise =
      billSubtotalPaise > 0
        ? Math.round((subPaise / billSubtotalPaise) * netAdjustmentPaise)
        : 0;
    adjustmentByPerson.set(p.id, adjPaise);
  }

  // Reconcile any +/- 1 paisa rounding drift once every item is assigned
  if (unassignedItemIds.length === 0 && participants.length > 0) {
    const currentTotalPaise = participants.reduce((sum, p) => {
      const sub = subtotalPaiseByPerson.get(p.id) ?? 0;
      const adj = adjustmentByPerson.get(p.id) ?? 0;
      return sum + Math.max(0, sub + adj);
    }, 0);

    const diff = grandTotalPaise - currentTotalPaise;
    if (diff !== 0) {
      const targetId =
        remainderParticipantId &&
        subtotalPaiseByPerson.has(remainderParticipantId)
          ? remainderParticipantId
          : participants[0].id;
      adjustmentByPerson.set(
        targetId,
        (adjustmentByPerson.get(targetId) ?? 0) + diff
      );
    }
  }

  const breakdowns = participants.map((p) => {
    const subPaise = subtotalPaiseByPerson.get(p.id) ?? 0;
    const adjPaise = adjustmentByPerson.get(p.id) ?? 0;
    const totalPaise = Math.max(0, subPaise + adjPaise);
    return {
      participantId: p.id,
      name: p.name,
      subtotal: toRupees(subPaise),
      taxDiscountShare: toRupees(adjPaise),
      amountOwed: toRupees(totalPaise),
    };
  });

  const calculatedTotalPaise = breakdowns.reduce(
    (sum, b) => sum + toPaise(b.amountOwed),
    0
  );

  return {
    breakdowns,
    unassignedItemIds,
    unassignedTotal: toRupees(unassignedPaise),
    calculatedTotal: toRupees(calculatedTotalPaise),
  };
}