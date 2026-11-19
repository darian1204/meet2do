#!/usr/bin/env bash
# Genera web/.env.local a partir del .env de la raiz (solo lo que la app necesita).
# Uso: ./infra/env-web.sh
set -euo pipefail
cd "$(dirname "$0")/.."
leer() { grep -E "^$1=" .env 2>/dev/null | tail -1 | cut -d= -f2- || true; }
linea() { local v; v="$(leer "$2")"; if [[ -n "$v" ]]; then echo "$1=$v"; else echo "# $1="; fi; }
{
  echo "# Generado por infra/env-web.sh desde ../.env (no se sube a git)."
  echo "# Todo es solo de servidor salvo las NEXT_PUBLIC_*."
  linea SUPABASE_URL SUPABASE_URL
  linea SUPABASE_SERVICE_ROLE_KEY SUPABASE_SERVICE_ROLE_KEY
  linea JUNTAFLOW_BUCKET JUNTAFLOW_BUCKET
  linea JF_AWS_ACCESS_KEY_ID JF_AWS_ACCESS_KEY_ID
  linea JF_AWS_SECRET_ACCESS_KEY JF_AWS_SECRET_ACCESS_KEY
  linea JF_AWS_REGION JF_AWS_REGION
  echo "PROCESAR_FUNCION=juntaflow-procesar-junta"
  linea NEXT_PUBLIC_SUPABASE_URL SUPABASE_URL
  linea NEXT_PUBLIC_SUPABASE_ANON_KEY SUPABASE_ANON_KEY
} > web/.env.local
cp web/.env.local frontend/.env.local
echo "web/.env.local y frontend/.env.local actualizados"
