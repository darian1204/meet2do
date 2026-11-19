import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  supabaseConfigured,
} from "@/lib/supabase/config";

// Refresca la sesion de Supabase en cada peticion. La autorizacion vive en cada
// recurso: las rutas de /api responden 401 sin sesion y filtran por equipo.
export async function proxy(request: NextRequest) {
  if (!supabaseConfigured()) {
    return request.nextUrl.pathname.startsWith("/api/")
      ? NextResponse.json(
          {
            error: "Configura Supabase antes de usar la API",
            code: "CONFIG_REQUIRED",
          },
          { status: 503 },
        )
      : NextResponse.next({ request });
  }
  if (
    request.nextUrl.pathname.startsWith("/api/") &&
    !["/api/sesion", "/api/cuenta"].includes(request.nextUrl.pathname) &&
    (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
  ) {
    return NextResponse.json(
      {
        error: "La conexión de datos del servidor no está configurada",
        code: "CONFIG_REQUIRED",
      },
      { status: 503 },
    );
  }
  let respuesta = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista, encabezados) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) =>
          respuesta.cookies.set(name, value, options),
        );
        Object.entries(encabezados ?? {}).forEach(([k, v]) =>
          respuesta.headers.set(k, v),
        );
      },
    },
  });
  await supabase.auth.getClaims();
  return respuesta;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
