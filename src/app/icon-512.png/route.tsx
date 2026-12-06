import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 512,
          height: 512,
          background: "#C8102E",
          borderRadius: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        {/* Cruz suiza blanca */}
        <div
          style={{
            position: "absolute",
            width: 64,
            height: 288,
            background: "white",
            borderRadius: 8,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 288,
            height: 64,
            background: "white",
            borderRadius: 8,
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
