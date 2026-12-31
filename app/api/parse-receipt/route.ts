import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";

const receiptSchema = z.object({
  merchantName: z.string().min(1).default("Unknown Merchant"),
  items: z
    .array(
      z.object({
        name: z.string().min(1),
        quantity: z.number().int().positive().default(1),
        totalPrice: z.number().nonnegative(),
      })
    )
    .min(1),
  subtotal: z.number().nonnegative(),
  tax: z.number().nonnegative().default(0),
  discount: z.number().nonnegative().default(0),
  grandTotal: z.number().nonnegative(),
});

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in .env" },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload an image using the 'file' field." },
        { status: 400 }
      );
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Uploaded file must be an image (JPG, PNG, or WebP)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Image is too large. Keep it under 5 MB." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64Image = Buffer.from(bytes).toString("base64");

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          inlineData: {
            mimeType: file.type,
            data: base64Image,
          },
        },
        {
          text: [
            "Extract structured billing data from this receipt image.",
            "Combine CGST, SGST, IGST, VAT, service charge, and packing fees into 'tax'.",
            "Use positive numbers for 'discount' (0 if none).",
            "For each line item, return the line total in 'totalPrice' (quantity * unit price).",
            "If the subtotal is not printed, sum the line items.",
          ].join(" "),
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            merchantName: { type: Type.STRING },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  quantity: { type: Type.INTEGER },
                  totalPrice: { type: Type.NUMBER },
                },
                required: ["name", "quantity", "totalPrice"],
              },
            },
            subtotal: { type: Type.NUMBER },
            tax: { type: Type.NUMBER },
            discount: { type: Type.NUMBER },
            grandTotal: { type: Type.NUMBER },
          },
          required: [
            "merchantName",
            "items",
            "subtotal",
            "tax",
            "discount",
            "grandTotal",
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        { error: "No structured output returned by Gemini." },
        { status: 502 }
      );
    }

    const parsed = receiptSchema.parse(JSON.parse(rawText));

    const itemsSum = parsed.items.reduce((sum, item) => sum + item.totalPrice, 0);
    const expectedTotal = Math.round((itemsSum + parsed.tax - parsed.discount) * 100) / 100;
    const totalMismatch = Math.abs(expectedTotal - parsed.grandTotal) > 0.5;

    return NextResponse.json({
      ...parsed,
      totalMismatch,
    });
  } catch (error) {
    console.error("Receipt parsing error:", error);
    return NextResponse.json(
      { error: "Failed to parse receipt image." },
      { status: 500 }
    );
  }
}