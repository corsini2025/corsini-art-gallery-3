"use client";

import { useEffect, useState } from "react";

const galleries = [
  ["artists", "Artists"],
  ["visual-arts", "Visual Arts"],
  ["architecture", "Architecture"],
  ["wearable-art", "Wearable Art"],
  ["music", "Music & Sound"],
  ["dance", "Dance & Performance"],
  ["cinema", "Cinema & Video Art"],
  ["library", "Library"],
  ["archives", "Archives & Publications"],
];

export default function Atrium() {
  const [selected, setSelected] = useState("");

  useEffect(() => {
    const update = () => {
      setSelected(window.location.hash.slice(1));
    };

    update();

    window.addEventListener("hashchange", update);

    return () => {
      window.removeEventListener("hashchange", update);
    };
  }, []);

  const gallery = galleries.find(
    ([id]) => id === selected
  );

  return (
    <main style={{
      height: "100dvh",
      overflowY: "auto",
      background: "#071426",
      color: "#f5dfb2",
      textAlign: "center",
    }}>
      {gallery ? (
        <section style={{ padding: "60px 20px" }}>
          <h1>{gallery[1]}</h1>
          <p>Gallery coming soon</p>
          <a href="#atrium">
            Return to Atrium
          </a>
        </section>
      ) : (
        <div style={{
          position: "relative",
          width: "100%",
          maxWidth: "760px",
          margin: "auto",
        }}>
          <img
            src="/ATRIUM.PNG"
            alt="Corsini Art Museum Atrium"
            style={{
              width: "100%",
              height: "auto",
              display: "block",
            }}
          />

          {galleries.map(([id, name], i) => (
            <a
              key={id}
              href={"#" + id}
              aria-label={name}
              title={name}
              style={{
                position: "absolute",
                left: `${6 + (i % 3) * 31}%`,
                top: `${58 + Math.floor(i / 3) * 10.7}%`,
                width: "29%",
                height: "10%",
                cursor: "pointer",
                borderRadius: "20px",
                border: "1px solid rgba(255,215,140,0.25)",
              }}
            />
          ))}
        </div>
      )}
    </main>
  );
}
