import { ImageResponse } from "next/og";

export const runtime = "edge";

// Maskable icons need safe zone (40% padding for content)
export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 192,
          height: 192,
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
            width: 18,
            height: 76,
            background: "white",
            borderRadius: 3,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 76,
            height: 18,
            background: "white",
            borderRadius: 3,
          }}
        />
      </div>
    ),
    {
      width: 192,
      height: 192,
    }
  );
}
