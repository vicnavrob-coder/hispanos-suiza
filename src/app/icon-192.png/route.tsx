import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 192,
          height: 192,
          background: "#C8102E",
          borderRadius: 24,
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
            width: 24,
            height: 108,
            background: "white",
            borderRadius: 4,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 108,
            height: 24,
            background: "white",
            borderRadius: 4,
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
