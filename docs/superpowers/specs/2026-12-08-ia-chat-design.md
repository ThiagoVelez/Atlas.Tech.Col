# IA de AtlasTechCol — Fase 1: chat

Fecha: 2026-12-08 · Rama: `feat/ia-chat-openrouter` · Estado: aprobado

## Intención

Atlas Tech Col quiere su propia IA. Se empieza con un chat sobre modelos gratis y luego se le
irán sumando herramientas, conocimiento de Atlas y más capacidades, escalándola poco a poco. A
futuro se alojará en un servidor propio de Atlas, para no depender de que un proveedor (Nvidia,
OpenRouter) cambie o retire los modelos.

Esta fase solo construye el chat. Debe funcionar en el sitio público apenas la rama se una a
`main`, sin rehacer nada.

## Metas

- Chat en español en `/ia` (hoy una página "Próximamente"), con la marca de Atlas.
- Respuestas que aparecen mientras se escriben (streaming) y un indicador "pensando…" mientras el
  modelo razona.
- El proveedor del modelo se cambia solo con configuración: dirección del servidor, key y modelo.
  Hoy OpenRouter; mañana un servidor de Atlas con Ollama (o vLLM, LM Studio), sin tocar el código.
- La API key nunca llega al navegador ni a Git.
- Funciona igual en `npm run dev` (tu computador) y en Netlify.

## Fuera de esta fase

- El modelo de embeddings (`nvidia/nemotron-3.5-embed-1b:free`): queda para la fase 2, cuando la
  IA aprenda el contenido de Atlas.
- Herramientas (function calling), cuentas de usuario, historial guardado, subir archivos.
- Alojar el modelo en un servidor propio.

## Lo que la haría un fracaso aunque funcione

- Que la key quede expuesta (en el código del navegador, en Git o en los registros).
- Que cualquiera pueda agotar el cupo del día en minutos sin ningún freno.
- Que el chat se quede colgado o en blanco cuando el modelo falla o se acaba el cupo, en vez de
  avisar con un mensaje claro.
- Que cambiar de proveedor obligue a reescribir la página o la función.

## Restricciones encontradas

- El sitio está en Netlify como páginas estáticas: no hay servidor. El backend FastAPI solo corre
  en local (`npm run dev` lo levanta en el puerto 3001), así que no sirve para producción.
- Netlify Functions con respuesta en streaming: límite documentado de 60 s por respuesta (hay
  reportes de cortes a los 30 s). Nemotron 3 Ultra razona antes de responder, así que la respuesta
  debe enviarse por partes desde el primer token y con un tope de tokens.
- OpenRouter, modelos `:free`: 20 solicitudes por minuto y 50 al día (1.000 al día si la cuenta
  compró al menos 10 créditos). Los intentos fallidos también cuentan. El cupo se reinicia a la
  medianoche UTC. Los modelos `:free` no generan cobros.
- Los proveedores gratuitos pueden registrar lo que se les envía: la página lo dirá en una línea.
- CSP del sitio: `connect-src 'self'`. La página solo llama a su propio dominio, así que no hay que
  cambiarla.
- `/ia` ya está en `NOINDEX_ROUTES` (fuera de Google) y en el menú "Más" como "Próximamente".

## Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **Función de Netlify como puerta segura (elegido)** | Funciona en la web apenas se une a `main`; guarda la key; el proveedor es configuración y más adelante puede apuntar a un servidor propio de Atlas por un túnel | Límite de tiempo por respuesta; el freno por visitante es solo por instancia |
| Endpoint en el backend FastAPI | Es donde vivirían el modelo local y herramientas en Python | El backend no está publicado: no funcionaría en la web sin contratar otro servicio |
| Netlify ahora y FastAPI después | Cubre los dos casos | Dos versiones del mismo chat que mantener |

El usuario eligió la función de Netlify porque el requisito es que funcione en la web al unir a
`main`.

## Diseño

### Función `netlify/functions/chat.mts` → `POST /api/chat`

- Netlify Functions v2: `export default async (req: Request) => Response` y
  `export const config = { path: '/api/chat' }`.
- Lee de las variables de entorno:
  - `AI_BASE_URL` (por defecto `https://openrouter.ai/api/v1`)
  - `AI_API_KEY` (obligatoria; si falta, responde 503 "La IA no está configurada")
  - `AI_MODEL` (por defecto `nvidia/nemotron-3-ultra-550b-a55b:free`)
- Llama a `${AI_BASE_URL}/chat/completions` con `fetch` y el formato de la API de OpenAI, que es
  el que hablan OpenRouter, Ollama, vLLM y LM Studio. No usa ningún SDK de proveedor.
  `stream: true`, `reasoning: { enabled: true }`, un `max_tokens` razonable y las cabeceras
  `HTTP-Referer` / `X-OpenRouter-Title` (se ignoran fuera de OpenRouter).
- Antepone las instrucciones de sistema: es "la IA de AtlasTechCol", responde en español, es breve
  y clara, y no inventa precios ni promesas de Atlas (para eso, remite a `/contacto`).
- Validación: solo POST; cuerpo JSON `{ messages: [{ role: 'user' | 'assistant', content }] }`; se
  conservan los últimos 20 mensajes; máximo 4.000 caracteres por mensaje; se descarta cualquier rol
  `system` que llegue del navegador.
- Freno por visitante: unos pocos mensajes por minuto por IP, en memoria de la instancia. Es
  imperfecto en serverless, pero corta el abuso obvio; el tope real es el cupo de OpenRouter.
- Responde con un stream propio y simple hacia la página (eventos `reasoning`, `content`, `error`,
  `done`), traducido del stream del proveedor. Así la página no depende del formato de OpenRouter.
- Errores del proveedor traducidos a mensajes en español: cupo agotado (429), modelo no disponible,
  tiempo agotado. La key y el cuerpo de los mensajes nunca se escriben en los registros.

### Desarrollo local

- Un plugin pequeño en `vite.config.ts` monta la misma función en `/api/chat` dentro del servidor de
  desarrollo, antes del proxy `/api` que va a FastAPI. Así `npm run dev` prueba exactamente el
  código que corre en Netlify, sin instalar el CLI de Netlify.
- La key local va en `.env.local` (ya ignorado por Git). `.env.example` documenta las tres variables
  sin valores.

### Página `/ia`

- Reemplaza el "Próximamente" de `IAPage` por un componente de chat (lazy, como las demás páginas).
- Conversación solo en memoria (se borra al recargar o cerrar). Nada se guarda en el navegador ni en
  el servidor.
- Burbujas de usuario y de la IA, campo de texto que crece, enviar con Enter (Shift+Enter = nueva
  línea), botón para detener la respuesta y botón para empezar de nuevo.
- Indicador "pensando…" mientras llegan eventos `reasoning`; el razonamiento no se muestra.
- La respuesta de la IA se muestra como texto con saltos de línea, listas y negritas básicas, sin
  insertar HTML del modelo.
- Errores como mensaje amable dentro del chat, con la opción de reintentar.
- Una línea bajo el campo: es una versión de prueba que usa modelos gratuitos de terceros; no
  escribas datos personales.
- Accesible: región `aria-live` para la respuesta, foco en el campo y contraste suficiente.
- El menú "Más" deja de decir "Próximamente". `/ia` sigue fuera de Google mientras sea de prueba.

### Protección de la key (nivel banco, pedido por el usuario)

Amenazas reales: que la key se filtre (en el código de la página, en Git, en registros o en mensajes
de error) y que alguien use `/api/chat` como IA gratis desde fuera del sitio. Defensa en capas:

1. **Dónde vive la key:** solo en `.env.local` (este computador, ignorado por Git) y en Netlify, con
   alcance solo "Functions" y marcada como secreta. Así no existe durante el build: es imposible que
   termine en el JavaScript de la página, y Netlify escanea el build buscando su valor.
2. **Guardia en el build:** si `dist/` contiene algo con forma de key (`sk-or-v1-…`, `sk-…` de 32+
   caracteres) o el valor de `AI_API_KEY`, o si alguna variable `VITE_*` contiene una key, el build
   falla y no se publica.
3. **Guardia en el repositorio:** antes de cada build (`prebuild`, también en Netlify), un script
   revisa los archivos que Git sigue y falla si encuentra una key. Además, se recomienda activar en
   GitHub el secret scanning con push protection.
4. **Puerta de la función:**
   - Solo POST, solo `Content-Type: application/json` y un cuerpo de 64 KB como máximo, medido
     leyendo el cuerpo y no confiando en `Content-Length`.
   - Solo orígenes permitidos: el dominio del sitio (`SITE_URL`, y `URL` / `DEPLOY_PRIME_URL` de
     Netlify) y `localhost` en desarrollo. Una petición sin `Origin` o de otro origen recibe 403.
   - Freno por IP (6 por minuto) y freno global por instancia (60 por minuto).
   - `AI_BASE_URL` debe ser `https://`, salvo `localhost` o `127.0.0.1`, para no enviar nunca la key
     sin cifrar.
   - La key solo viaja en la cabecera `Authorization` hacia `AI_BASE_URL`. Nunca se registra, nunca
     se devuelve y el cuerpo de error del proveedor no se reenvía.
   - Cabeceras de respuesta: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`.
   - Si el proveedor responde 401 o 403, se registra solo "key inválida o revocada", sin la key.
5. **Operación (lo hace el usuario):**
   - La key pegada en el chat queda solo para pruebas locales; para Netlify se crea una nueva, solo
     de producción.
   - En OpenRouter, límite de crédito 0 en esa key.
   - Procedimiento si se sospecha una filtración: revocar en OpenRouter, crear otra y actualizar
     Netlify.

Límite honesto: nada impide que alguien use el chat desde la propia página como un visitante normal.
Los frenos limitan ese uso y, con modelos gratis, no hay dinero en riesgo.

### Despliegue (lo hace el usuario al unir a `main`)

En Netlify, en Site configuration › Environment variables: `AI_API_KEY` (la key de OpenRouter) y,
si se quiere cambiar algo, `AI_BASE_URL` y `AI_MODEL`. Se recomienda poner en OpenRouter un límite
de gasto de 0 para esa key.

## Lo que queda a criterio de quien lo construya

- El texto exacto de las instrucciones de sistema y de los mensajes de error.
- El `max_tokens` y el número exacto del freno por minuto.
- No reenviar el razonamiento (`reasoning_details`) en los turnos siguientes. Es opcional según
  OpenRouter, y reconstruirlo desde el stream complica la función.
- Las pruebas: lógica de la función (validación, traducción del stream, errores) con pruebas
  unitarias, y el flujo completo en el navegador con el modelo real.

## Para medir primero

Antes de pulir la interfaz, una prueba real con la key: cuánto tarda Nemotron 3 Ultra en dar el
primer token y en terminar. Si se acerca a 30 s, se baja `max_tokens` o se apaga el razonamiento con
una variable.
