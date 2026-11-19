# Transcripcion (S3 + Amazon Transcribe)

No se carga ningun modelo: las Lambdas solo llaman a Amazon Transcribe, asi que arrancan rapido.

```
navegador sube audio ──► S3 audios/{equipo_id}/{junta_id}.webm
                              │ evento ObjectCreated
                              ▼
                  iniciar.js  (valida junta, estado -> transcribiendo,
                              │  arranca Amazon Transcribe es-US con hablantes)
                              ▼
            S3 transcripciones/{equipo_id}/{junta_id}.json
                              │ evento ObjectCreated
                              ▼
                 terminar.js  (JSON -> "Hablante 1: ...", guarda transcripcion,
                              │  estado -> procesando)
                              ▼
          juntaflow-procesar-junta  { "equipo_id", "junta_id" }  (OpenAI: resumen y pendientes)

Si Transcribe falla: EventBridge -> terminar.js -> estado error con el motivo.
```

## Contrato para los demas

- **Quien sube el audio (API / frontend):** primero `crearJunta({ fuente: 'audio', ... })`
  (queda en `esperando_audio`), despues sube a `audios/{equipo_id}/{junta_id}.{ext}` con una
  URL firmada de S3. Formatos: webm, mp3, mp4, m4a, wav, ogg, flac, amr. El `MediaRecorder`
  del navegador graba webm, sirve directo.
- **Lambda de extraccion:** `backend/procesar/` (ver su README).
- **Dashboard:** puede mostrar el avance con el campo `estado`.

## Desplegar y probar

```bash
./infra/desplegar.sh                        # desde la raiz del repo
cd backend && npm test                      # pruebas locales, sin AWS
npm run probar:transcripcion -- audio.webm  # prueba real de punta a punta
```

Los audios y transcripciones se borran solos del bucket a los 30 dias.
