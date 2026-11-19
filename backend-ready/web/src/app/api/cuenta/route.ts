import { crearUsuario } from '@/lib/servidor/datos';

// Registro: crea la cuenta ya confirmada (sin correo de verificacion, para la demo).
// El navegador inicia sesion justo despues con correo y contrasena.
export async function POST(request: Request) {
  const { email, password } = await request.json().catch(() => ({}));
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) {
    return Response.json({ error: 'Correo no valido' }, { status: 400 });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return Response.json({ error: 'La contrasena debe tener al menos 8 caracteres' }, { status: 400 });
  }
  const error = await crearUsuario(email.trim().toLowerCase(), password);
  if (error) return Response.json({ error }, { status: 400 });
  return Response.json({ ok: true }, { status: 201 });
}
