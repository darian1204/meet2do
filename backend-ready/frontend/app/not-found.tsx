import Link from "next/link";
export default function NotFound() {
  return (
    <main style={{ padding: 48, fontFamily: "system-ui" }}>
      <h1>Esta página no existe</h1>
      <Link href="/">Volver a Meet2do</Link>
    </main>
  );
}
