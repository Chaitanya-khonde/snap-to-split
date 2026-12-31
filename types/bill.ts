export interface ParsedReceiptItem {
  name: string;
  quantity: number;
  totalPrice: number;
}

export interface ParsedReceipt {
  merchantName: string;
  items: ParsedReceiptItem[];
  subtotal: number;
  tax: number;
  discount: number;
  grandTotal: number;
  totalMismatch: boolean;
}

export interface SplitParticipant {
  id: string;
  name: string;
}

export interface ItemAssignmentInput {
  participantId: string;
  shareWeight: number;
}

export interface SplitBillItem {
  id: string;
  name: string;
  quantity: number;
  totalPrice: number;
  assignments: ItemAssignmentInput[];
}

export interface ParticipantBreakdown {
  participantId: string;
  name: string;
  subtotal: number;
  taxDiscountShare: number;
  amountOwed: number;
}

export interface SplitCalculationResult {
  breakdowns: ParticipantBreakdown[];
  unassignedItemIds: string[];
  unassignedTotal: number;
  calculatedTotal: number;
}