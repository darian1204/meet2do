"use client";
export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeContent: "center",
        gap: 20,
        padding: 32,
        background: "#151817",
        color: "#e7ebe5",
        fontFamily: "system-ui",
      }}
    >
      <h1>No pudimos abrir esta vista</h1>
      <p>
        Los datos de demostración siguen en este navegador. Intenta de nuevo.
      </p>
      <button onClick={retry} style={{ padding: 12, cursor: "pointer" }}>
        Volver a intentar
      </button>
    </main>
  );
}
