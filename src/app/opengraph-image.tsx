import { ImageResponse } from "next/og";

export const alt = "ArisanKuy — Pencatatan Arisan Digital Transparan & Praktis";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #064e3b 0%, #059669 55%, #0d9488 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <div
            style={{
              width: "68px",
              height: "68px",
              borderRadius: "20px",
              background: "#ffffff",
              color: "#059669",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "34px",
              fontWeight: 900,
            }}
          >
            AK
          </div>
          <div style={{ display: "flex", fontSize: "40px", fontWeight: 800 }}>
            <span>Arisan</span>
            <span style={{ color: "#fde68a" }}>Kuy</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 800,
              lineHeight: 1.15,
              maxWidth: "960px",
            }}
          >
            Catat Arisan Lebih Rapi, Transparan, & Seru!
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#d1fae5",
              maxWidth: "900px",
              lineHeight: 1.4,
            }}
          >
            Pencatatan arisan digital tanpa transaksi — Multi-Grup, Spin Wheel
            Adil, Pengingat WA, Link Publik Tanpa Login, & Export PDF/Excel.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "22px",
            color: "#a7f3d0",
          }}
        >
          <div>arisankuy.vercel.app</div>
          <div
            style={{
              background: "rgba(255,255,255,0.16)",
              padding: "10px 22px",
              borderRadius: "999px",
              color: "#ffffff",
              fontWeight: 700,
            }}
          >
            100% Pencatatan & Transparansi
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
