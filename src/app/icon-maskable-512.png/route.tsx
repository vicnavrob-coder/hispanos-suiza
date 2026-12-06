import { ImageResponse } from "next/og";

export const runtime = "edge";

// Maskable icons need safe zone (40% padding for content)
export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 512,
          height: 512,
          background: "#C8102E",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        {/* Cruz suiza centrada con safe zone */}
        <div
          style={{
            position: "absolute",
            width: 48,
            height: 200,
            background: "white",
            borderRadius: 6,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 200,
            height: 48,
            background: "white",
            borderRadius: 6,
          }}
        />
      </div>
    ),
    {
      width: 512,
      height: 512,
    }
  );
}
