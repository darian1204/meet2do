'use client';

import { useSyncExternalStore } from 'react';

const sinSuscripcion = () => () => {};

// Lee una capacidad del navegador sin romper el render del servidor (alli asume true).
export function useSoporte(revisar: () => boolean): boolean {
  return useSyncExternalStore(sinSuscripcion, revisar, () => true);
}
