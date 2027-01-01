import { ImageResponse } from "next/og";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #06090f 0%, #0d261f 100%)",
        }}
      >
        <div
          style={{
            width: 340,
            height: 340,
            borderRadius: 88,
            background: "linear-gradient(135deg, #34d399 0%, #0d9488 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="196"
            height="196"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#06090f"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
            <path d="M8 7h8" />
            <path d="M8 11h8" />
            <path d="M8 15h5" />
          </svg>
        </div>
      </div>
    ),
    { width: 512, height: 512 }
  );
}