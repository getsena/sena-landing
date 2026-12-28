# Chat del sitio (widget Nino)

El widget (`public/nino/landing.js`, cargado por `src/ui/shared/NinoChatInit.tsx`) no llama al
proveedor del modelo desde el navegador. Envía la conversación a `POST /api/nino`
(`src/app/api/nino/route.ts`), que guarda la clave, fija el modelo, el límite de tokens y el prompt
de sistema (`src/lib/nino/systemPrompt.ts`), y devuelve solo `{ text }`.

## Variables de entorno (por proyecto de Vercel)

| Variable               | Tipo            | Nota                                                                                                                                                          |
| ---------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NINO_API_KEY`         | sensitive       | Solo servidor. **Nunca** con prefijo `NEXT_PUBLIC_` ni mapeada en `next.config.ts`. Sin ella, `/api/nino` responde 503 y el widget usa sus respuestas locales |
| `NINO_ALLOWED_ORIGINS` | texto, opcional | Orígenes extra permitidos, separados por coma (por ejemplo, un dominio de preview propio)                                                                     |

Ejemplo para `.env.local` (no se commitea):

```
NINO_API_KEY=replace-with-server-side-key
```

## Controles de `/api/nino`

| Control                                  | Comportamiento                                                                                                                                                                                                                                                                   |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Origen                                   | Solo `www.somossena.com`, `somossena.com`, `recupera.somossena.com`, `agente.somossena.com`, la URL del propio deployment de Vercel y `localhost` en desarrollo. Otro origen o sin `Origin`: 403                                                                                 |
| Validación                               | Cuerpo ≤ 32.000 bytes (413); 1 a 12 mensajes `user`/`assistant`, que empiecen y terminen en `user`, cada uno de 1 a 500 caracteres (400). De `state` solo pasan valores de listas fijas (los que produce el widget); el resto se descarta, porque se agrega al prompt de sistema |
| Límite                                   | 20 requests por IP cada 10 minutos y 600 por instancia (429 con `Retry-After`). Es en memoria y por instancia: el tope real de gasto es el límite configurado en el workspace del proveedor                                                                                      |
| Error del proveedor o rechazo del modelo | 502 `{ "error": "chat_unavailable" }`, sin reenviar el detalle                                                                                                                                                                                                                   |

Ante 429 o 5xx, el widget responde con su clasificador local en vez de mostrar un error.
