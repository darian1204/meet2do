import type { Metadata } from 'next';
import Link from 'next/link';
import { Geist, Geist_Mono } from 'next/font/google';
import { equipoActual } from '@/lib/servidor/equipo';
import Salir from '@/components/Salir';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'JuntaFlow',
  description: 'Juntas de arranque de turno convertidas en pendientes asignados.',
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const sesion = await equipoActual();
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-borde bg-tarjeta">
          <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
            <Link href="/" className="text-lg font-semibold tracking-tight">
              Junta<span className="text-acento">Flow</span>
            </Link>
            <span className="hidden text-sm text-suave sm:inline">Juntas de turno → pendientes</span>
            <div className="ml-auto flex items-center gap-3">
              {sesion ? (
                <>
                  <span className="hidden text-sm text-suave sm:inline">{sesion.email}</span>
                  <Salir />
                </>
              ) : (
                <Link href="/entrar" className="text-sm font-medium text-acento">
                  Entrar
                </Link>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
