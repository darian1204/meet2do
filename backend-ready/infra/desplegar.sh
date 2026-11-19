#!/usr/bin/env bash
# Despliega el backend de JuntaFlow en AWS. Se puede correr varias veces
# (crea lo que falta y actualiza el codigo de las Lambdas).
#
# Crea/actualiza:
#   - Bucket S3 privado juntaflow-audios-{cuenta} (CORS para subir desde el navegador,
#     borrado automatico a los 30 dias de audios, transcripciones y resumenes)
#   - Rol IAM juntaflow-transcripcion-rol (permisos minimos)
#   - Lambda juntaflow-iniciar-transcripcion  <- S3 audios/
#   - Lambda juntaflow-terminar-transcripcion <- S3 transcripciones/*.json y EventBridge (fallos)
#   - Lambda juntaflow-procesar-junta         <- la invocan terminar y la API (API de OpenAI)
#
# Requiere: aws cli configurado, node/npm, zip, y en .env:
#   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY (solo va a procesar-junta)
#   opcionales: N8N_WEBHOOK_URL, CORS_ORIGENES (separados por coma),
#     AWS_PROFILE (perfil de aws cli), AWS_REGION, JUNTAFLOW_BUCKET (usar un bucket existente),
#     ROL_LAMBDA y ROL_BOUNDARY (nombre y limite de permisos del rol, si la cuenta los exige)
#
# Uso: ./infra/desplegar.sh

set -euo pipefail
cd "$(dirname "$0")/.."

# Leer solo las variables que necesitamos (no hacer "source .env": las llaves
# de AWS vacias en .env taparian las de "aws configure").
leer() { grep -E "^$1=" .env 2>/dev/null | tail -1 | cut -d= -f2- || true; }

SUPA_URL="$(leer SUPABASE_URL)"
SUPA_KEY="$(leer SUPABASE_SERVICE_ROLE_KEY)"
N8N_URL="$(leer N8N_WEBHOOK_URL)"
IA_KEY="$(leer OPENAI_API_KEY)"
ORIGENES="$(leer CORS_ORIGENES)"
ORIGENES="${ORIGENES:-http://localhost:3000,http://localhost:5173}"
: "${SUPA_URL:?Falta SUPABASE_URL en .env}"
: "${SUPA_KEY:?Falta SUPABASE_SERVICE_ROLE_KEY en .env}"
[[ -n "$IA_KEY" ]] || echo "AVISO: falta OPENAI_API_KEY en .env; procesar-junta no podra generar resumenes"

PERFIL="$(leer AWS_PROFILE)"
[[ -n "$PERFIL" ]] && export AWS_PROFILE="$PERFIL"
REGION="$(leer AWS_REGION)"
export AWS_REGION="${REGION:-us-east-2}"
export AWS_DEFAULT_REGION="$AWS_REGION"
CUENTA="$(aws sts get-caller-identity --query Account --output text)"
BUCKET="$(leer JUNTAFLOW_BUCKET)"
BUCKET="${BUCKET:-juntaflow-audios-${CUENTA}}"
ROL="$(leer ROL_LAMBDA)"
ROL="${ROL:-juntaflow-transcripcion-rol}"
BOUNDARY="$(leer ROL_BOUNDARY)"
F_INICIAR="juntaflow-iniciar-transcripcion"
F_TERMINAR="juntaflow-terminar-transcripcion"
F_PROCESAR="juntaflow-procesar-junta"
REGLA="juntaflow-transcribe-fallo"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "== Cuenta $CUENTA, region $AWS_REGION"

# ---------------------------------------------------------------- Bucket S3
if ! aws s3api head-bucket --bucket "$BUCKET" >/dev/null 2>&1; then
  echo "== Creando bucket $BUCKET"
  if [[ "$AWS_REGION" == "us-east-1" ]]; then
    aws s3api create-bucket --bucket "$BUCKET" >/dev/null
  else
    aws s3api create-bucket --bucket "$BUCKET" \
      --create-bucket-configuration "LocationConstraint=$AWS_REGION" >/dev/null
  fi
fi
aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

node -e '
  const origenes = process.argv[1].split(",").map(s => s.trim()).filter(Boolean);
  console.log(JSON.stringify({ CORSRules: [{
    AllowedOrigins: origenes, AllowedMethods: ["PUT"], AllowedHeaders: ["*"], MaxAgeSeconds: 3000
  }]}));' "$ORIGENES" > "$TMP/cors.json"
aws s3api put-bucket-cors --bucket "$BUCKET" --cors-configuration "file://$TMP/cors.json"

cat > "$TMP/ciclo.json" <<EOF
{ "Rules": [
  { "ID": "borrar-audios", "Status": "Enabled", "Filter": { "Prefix": "audios/" }, "Expiration": { "Days": 30 } },
  { "ID": "borrar-transcripciones", "Status": "Enabled", "Filter": { "Prefix": "transcripciones/" }, "Expiration": { "Days": 30 } },
  { "ID": "borrar-resumenes", "Status": "Enabled", "Filter": { "Prefix": "resumenes/" }, "Expiration": { "Days": 30 } }
] }
EOF
aws s3api put-bucket-lifecycle-configuration --bucket "$BUCKET" --lifecycle-configuration "file://$TMP/ciclo.json" >/dev/null

# ---------------------------------------------------------------- Rol IAM
if ! aws iam get-role --role-name "$ROL" >/dev/null 2>&1; then
  echo "== Creando rol $ROL"
  aws iam create-role --role-name "$ROL" --assume-role-policy-document '{
    "Version": "2012-10-17",
    "Statement": [{ "Effect": "Allow", "Principal": { "Service": "lambda.amazonaws.com" }, "Action": "sts:AssumeRole" }]
  }' ${BOUNDARY:+--permissions-boundary "$BOUNDARY"} >/dev/null
  aws iam attach-role-policy --role-name "$ROL" \
    --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  ROL_NUEVO=1
fi
cat > "$TMP/permisos.json" <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": ["s3:GetObject", "s3:PutObject"], "Resource": "arn:aws:s3:::${BUCKET}/*" },
    { "Effect": "Allow", "Action": ["transcribe:StartTranscriptionJob", "transcribe:GetTranscriptionJob"], "Resource": "*" },
    { "Effect": "Allow", "Action": "lambda:InvokeFunction", "Resource": "arn:aws:lambda:${AWS_REGION}:${CUENTA}:function:juntaflow-*" }
  ]
}
EOF
aws iam put-role-policy --role-name "$ROL" --policy-name juntaflow-transcripcion \
  --policy-document "file://$TMP/permisos.json"
ROL_ARN="arn:aws:iam::${CUENTA}:role/${ROL}"
if [[ "${ROL_NUEVO:-}" == 1 ]]; then
  echo "== Esperando a que el rol nuevo se propague"
  sleep 12
fi

# ---------------------------------------------------------------- Paquete
echo "== Empaquetando codigo"
mkdir -p "$TMP/pkg"
cp -R backend/db backend/transcripcion backend/procesar backend/package.json backend/package-lock.json "$TMP/pkg/"
rm -f "$TMP/pkg"/transcripcion/*.test.js "$TMP/pkg"/procesar/*.test.js "$TMP/pkg/transcripcion/probar-real.js" "$TMP/pkg/db/probar-db.js"
(cd "$TMP/pkg" && npm ci --omit=dev --silent --no-audit --no-fund && zip -qr "$TMP/funcion.zip" .)

node -e '
  const [url, key, procesar, n8n, ia, archivo] = process.argv.slice(1);
  const base = { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, PROCESAR_FUNCION: procesar, TRANSCRIBE_IDIOMA: "es-US" };
  const fs = require("fs");
  fs.writeFileSync(archivo + "/env.json", JSON.stringify({ Variables: base }));
  // La llave de OpenAI y el webhook de n8n solo van a la Lambda que los usa
  fs.writeFileSync(archivo + "/env-procesar.json", JSON.stringify({ Variables: {
    ...base, OPENAI_API_KEY: ia || "", MODELO_OPENAI: "gpt-5.4", RAZONAMIENTO_OPENAI: "low", N8N_WEBHOOK_URL: n8n || ""
  }}));' "$SUPA_URL" "$SUPA_KEY" "$F_PROCESAR" "$N8N_URL" "$IA_KEY" "$TMP"

desplegar() {
  local nombre="$1" handler="$2" timeout="$3" entorno="${4:-$TMP/env.json}"
  if aws lambda get-function --function-name "$nombre" >/dev/null 2>&1; then
    echo "== Actualizando $nombre"
    aws lambda update-function-code --function-name "$nombre" --zip-file "fileb://$TMP/funcion.zip" >/dev/null
    aws lambda wait function-updated-v2 --function-name "$nombre"
    aws lambda update-function-configuration --function-name "$nombre" \
      --handler "$handler" --timeout "$timeout" --environment "file://$entorno" >/dev/null
    aws lambda wait function-updated-v2 --function-name "$nombre"
  else
    echo "== Creando $nombre"
    aws lambda create-function --function-name "$nombre" --runtime nodejs22.x \
      --role "$ROL_ARN" --handler "$handler" --timeout "$timeout" --memory-size 256 \
      --zip-file "fileb://$TMP/funcion.zip" --environment "file://$entorno" >/dev/null
    aws lambda wait function-active-v2 --function-name "$nombre"
  fi
}

desplegar "$F_INICIAR" transcripcion/iniciar.handler 30
desplegar "$F_TERMINAR" transcripcion/terminar.handler 60
desplegar "$F_PROCESAR" procesar/handler.handler 180 "$TMP/env-procesar.json"

ARN_INICIAR="arn:aws:lambda:${AWS_REGION}:${CUENTA}:function:${F_INICIAR}"
ARN_TERMINAR="arn:aws:lambda:${AWS_REGION}:${CUENTA}:function:${F_TERMINAR}"

# ---------------------------------------------------------------- Eventos de S3
permiso() { # funcion, id, principal, source-arn  (ignora si ya existe)
  aws lambda add-permission --function-name "$1" --statement-id "$2" --action lambda:InvokeFunction \
    --principal "$3" --source-arn "$4" --source-account "$CUENTA" >/dev/null 2>&1 || true
}
permiso "$F_INICIAR" s3-invoca s3.amazonaws.com "arn:aws:s3:::${BUCKET}"
permiso "$F_TERMINAR" s3-invoca s3.amazonaws.com "arn:aws:s3:::${BUCKET}"

cat > "$TMP/notificaciones.json" <<EOF
{ "LambdaFunctionConfigurations": [
  { "Id": "audio-subido", "LambdaFunctionArn": "${ARN_INICIAR}", "Events": ["s3:ObjectCreated:*"],
    "Filter": { "Key": { "FilterRules": [ { "Name": "prefix", "Value": "audios/" } ] } } },
  { "Id": "transcripcion-lista", "LambdaFunctionArn": "${ARN_TERMINAR}", "Events": ["s3:ObjectCreated:*"],
    "Filter": { "Key": { "FilterRules": [ { "Name": "prefix", "Value": "transcripciones/" }, { "Name": "suffix", "Value": ".json" } ] } } }
] }
EOF
aws s3api put-bucket-notification-configuration --bucket "$BUCKET" \
  --notification-configuration "file://$TMP/notificaciones.json"

# ---------------------------------------------------------------- Fallos de Transcribe
REGLA_ARN="$(aws events put-rule --name "$REGLA" --query RuleArn --output text --event-pattern '{
  "source": ["aws.transcribe"],
  "detail-type": ["Transcribe Job State Change"],
  "detail": { "TranscriptionJobStatus": ["FAILED"] }
}')"
permiso "$F_TERMINAR" eventbridge-invoca events.amazonaws.com "$REGLA_ARN"
aws events put-targets --rule "$REGLA" --targets "Id=terminar,Arn=${ARN_TERMINAR}" >/dev/null

echo
echo "Listo."
echo "  Bucket:   $BUCKET   (agrega JUNTAFLOW_BUCKET=$BUCKET a tu .env)"
echo "  Lambdas:  $F_INICIAR, $F_TERMINAR, $F_PROCESAR"
echo "  Probar:   cd backend && npm run probar:transcripcion -- ruta/al/audio.webm"
