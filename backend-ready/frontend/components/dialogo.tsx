"use client";

import { useRef, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

/** Mismo dialogo accesible que usa Meet2do (foco, Escape, overlay). */
export function Dialogo({
  abierto,
  cerrar,
  titulo,
  children,
  lang,
  ancho = false,
}: {
  abierto: boolean;
  cerrar(): void;
  titulo: string;
  children: ReactNode;
  lang: string;
  ancho?: boolean;
}) {
  const foco = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={abierto} onOpenChange={(v) => !v && cerrar()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className={`dialog ${ancho ? "wide" : ""}`}
          onOpenAutoFocus={() => {
            foco.current = document.activeElement as HTMLElement;
          }}
          onCloseAutoFocus={(e) => {
            if (foco.current?.isConnected) {
              e.preventDefault();
              foco.current.focus();
            }
          }}
        >
          <div className="dialog-head">
            <Dialog.Title>{titulo}</Dialog.Title>
            <Dialog.Close className="icon-btn" aria-label={lang === "es" ? "Cerrar" : "Close"}>
              <X size={20} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            {lang === "es" ? "Formulario" : "Form"}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
