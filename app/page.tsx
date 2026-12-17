export default function Page() {
  return (
    <main style={{ background: "#020b20", height: "100dvh" }}>
      <video
        src="/CAM_Entree_Harmonies_de_l_Ombre.mp4"
        autoPlay
        loop
        muted
        playsInline
        controls
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain"
        }}
      />
    </main>
  );
}
