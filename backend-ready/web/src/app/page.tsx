import Link from 'next/link';
import Tablero from '@/components/Tablero';
import { equipoActual } from '@/lib/servidor/equipo';

export default async function Inicio() {
  const sesion = await equipoActual();
  if (sesion) return <Tablero />;

  return (
    <section className="mx-auto max-w-2xl py-16 text-center">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Lo que se acuerda en la junta de turno, no se pierde en el cambio de turno.
      </h1>
      <p className="mt-4 text-suave">
        Graba la junta de arranque con el celular. JuntaFlow separa las voces, saca cada pendiente con su
        responsable, maquina y prioridad, y te avisa que equipo sigue fallando.
      </p>
      <Link href="/entrar" className="mt-8 inline-block rounded-lg bg-acento px-5 py-3 font-medium text-acento-texto">
        Entrar
      </Link>
    </section>
  );
}
