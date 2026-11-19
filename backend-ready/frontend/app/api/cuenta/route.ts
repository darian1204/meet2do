import { supabaseSesion } from "@/lib/supabase/servidor";
// Uses normal Supabase signup; email confirmation follows the project's Auth policy.
export async function POST(request: Request) {
  const { email, password } = await request.json().catch(() => ({}));
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email))
    return Response.json({ error: "Correo no válido" }, { status: 400 });
  if (typeof password !== "string" || password.length < 8)
    return Response.json(
      { error: "La contraseña debe tener al menos 8 caracteres" },
      { status: 400 },
    );
  const supabase = await supabaseSesion();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) return Response.json({ error: error.message }, { status: 400 });
  return Response.json(
    { ok: true, needsConfirmation: !data.session },
    { status: 201 },
  );
}
