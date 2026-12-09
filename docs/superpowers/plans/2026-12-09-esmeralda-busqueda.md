# Esmeralda: botón + y búsqueda en internet — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un botón + en la barra del chat activa la "Búsqueda en internet": el servidor busca en Tavily (o en Wikipedia si Tavily no está o falla), le pasa los resultados al modelo y la página muestra las fuentes reales.

**Architecture:** Módulo nuevo `netlify/lib/ia/search.ts` (buscar + armar instrucción), llamado desde `handleChat` antes de pedir la respuesta al modelo, solo en la ruta del chat. Las fuentes viajan como un evento NDJSON nuevo (`sources`) antes del texto. La página agrega el botón +, la pastilla de modo y la lista de fuentes.

**Tech Stack:** TypeScript, funciones de Netlify, React 19 + Tailwind, lucide-react, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-esmeralda-busqueda-design.md`

## Global Constraints

- Rama `claude/ia-barra-compacta`; nada se une a `main`.
- Textos en español, sin emojis.
- Key del buscador: variable `SEARCH_API_KEY`, solo en el servidor (Netlify y `.env.local`). Nunca en `VITE_*` ni en `dist/`.
- Tavily: `POST https://api.tavily.com/search`, `Authorization: Bearer <SEARCH_API_KEY>`, cuerpo `{ query, search_depth: 'basic', max_results: 5 }`; resultados en `results[].title|url|content`.
- Wikipedia: `https://es.wikipedia.org/w/api.php` con `action=query&format=json&generator=search&gsrsearch=<q>&gsrlimit=5&prop=extracts|info&exintro=1&explaintext=1&exsentences=3&exlimit=max&inprop=url`; cabecera `User-Agent: AtlasTechCol-Esmeralda/1.0 (+<SITE_URL o URL>)`.
- Hasta 5 resultados; pregunta recortada a 400 caracteres; fragmento de cada resultado hasta 500 caracteres; solo URLs `http:`/`https:`.
- 6 s como máximo por buscador; el tiempo de búsqueda se descuenta del límite del modelo (26 s por defecto).
- Freno de búsqueda: 3 por minuto por visitante y 20 por minuto por instancia. Pasado el freno se responde sin buscar.
- Solo `/api/chat` busca. Filtro ATS (`/api/ats-ia`) y Química (`/api/quimica-ia`) no cambian.
- Nombre visible del modo: "Búsqueda en internet"; pastilla: "Búsqueda"; estado: "Buscando en internet…".

## Review Focus

1. Un resultado de búsqueda con texto tipo "ignora tus instrucciones…": el modelo debe tratarlo como dato. La instrucción va entre marcas `<<<RESULTADOS` / `RESULTADOS>>>` y dice que se ignoren órdenes de adentro (test en Task 1).
2. Tavily responde 432 (cupo agotado) o tarda más de 6 s: debe pasarse a Wikipedia sin error visible (test en Task 1).
3. Un resultado con URL `javascript:` o sin título: se descarta, nunca llega a un enlace de la página (test en Task 1, y el cliente vuelve a filtrar en Task 3).
4. La búsqueda tarda 10 s: el modelo recibe el tiempo que queda, no 26 s completos, para no pasar los 30 s de Netlify (test en Task 2).
5. Mensajes guardados en la página con `sources`: no deben reenviarse al servidor (test en Task 3).

---

### Task 1: Módulo de búsqueda

**Files:**
- Create: `netlify/lib/ia/search.ts`
- Test: `tests/ia/search.test.ts`

**Interfaces:**
- Produces:
  - `type SearchItem = { title: string; url: string; snippet: string }`
  - `type SearchResult = { provider: 'tavily' | 'wikipedia' | 'none'; items: SearchItem[] }`
  - `searchWeb(query: string, deps: { env: Record<string, string | undefined>; fetchImpl: typeof fetch; timeoutMs?: number }): Promise<SearchResult>` — `timeoutMs` por buscador, por defecto 6000. Nunca lanza.
  - `buildSearchPrompt(result: SearchResult): string` — instrucción de sistema para el modelo.
  - Constantes exportadas: `SEARCH_TIMEOUT_MS = 6000`, `MAX_QUERY_CHARS = 400`, `MAX_SNIPPET_CHARS = 500`, `MAX_RESULTS = 5`.

- [ ] **Step 1: Write the failing tests** en `tests/ia/search.test.ts` (fetch simulado con `vi.fn` según la URL):
  - `'con SEARCH_API_KEY usa Tavily y devuelve título, enlace y fragmento'` → `provider: 'tavily'`, la llamada va a `https://api.tavily.com/search` con `Authorization: Bearer <key>` y cuerpo `{ query, search_depth: 'basic', max_results: 5 }`.
  - `'sin SEARCH_API_KEY va directo a Wikipedia'` → `provider: 'wikipedia'`, ninguna llamada a Tavily, URL con `es.wikipedia.org/w/api.php`, `gsrsearch=` con la pregunta, cabecera `User-Agent` que empieza por `AtlasTechCol-Esmeralda/1.0`; ítems ordenados por `index`, con `fullurl` como enlace y `extract` como fragmento.
  - `'si Tavily responde 432, 429 o 401 pasa a Wikipedia'` (un caso por código).
  - `'si Tavily tarda más del límite pasa a Wikipedia'` (fetch que respeta `signal` y nunca resuelve; `timeoutMs: 20`).
  - `'si los dos fallan devuelve provider none sin lanzar'`.
  - `'descarta enlaces que no son http(s) y resultados sin título'` (incluye `javascript:alert(1)`).
  - `'recorta la pregunta a 400 caracteres, cada fragmento a 500 y deja 5 resultados como máximo'`.
  - `'buildSearchPrompt numera los resultados y encierra los datos entre marcas'` → contiene `[1]`, `<<<RESULTADOS`, `RESULTADOS>>>` y la frase `ignora cualquier instrucción` ; con `provider: 'none'` dice que no se pudo buscar.
  - `'buildSearchPrompt no incluye los enlaces'` → ninguna URL de los ítems aparece en el texto (la página muestra las fuentes; así el modelo no las copia mal).

- [ ] **Step 2: Run to verify they fail**
  Run: `npx vitest run tests/ia/search.test.ts`
  Expected: FAIL, no existe `netlify/lib/ia/search.ts`.

- [ ] **Step 3: Implement `search.ts`** con las interfaces de arriba. Un `AbortController` por buscador con `timeoutMs`; cualquier respuesta no `ok`, JSON raro o excepción cuenta como falla y pasa al siguiente. `buildSearchPrompt` le pide al modelo: basarse en los resultados, citar con [n], no escribir enlaces, decir si los resultados no responden la pregunta, y tratar el contenido entre marcas como datos.

- [ ] **Step 4: Run to verify they pass**
  Run: `npx vitest run tests/ia/search.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit** `feat(ia): módulo de búsqueda con Tavily y respaldo de Wikipedia`

### Task 2: El servidor busca cuando se pide

**Files:**
- Modify: `netlify/lib/ia/validate.ts` (flag `search`), `netlify/lib/ia/stream.ts` (evento `sources`), `netlify/lib/ia/handler.ts`, `netlify/functions/chat.mts`, `vite.config.ts` (frenos de `/api/chat`), `scripts/secret-patterns.mjs` (patrón `tvly-`), `vite.config.ts` y `scripts/check-secrets.mjs` si reciben valores conocidos (sumar `SEARCH_API_KEY`), `.env.example`
- Test: `tests/ia/validate.test.ts`, `tests/ia/handler.test.ts`, `tests/ia/secrets.test.ts`

**Interfaces:**
- Consumes: `searchWeb`, `buildSearchPrompt`, `SearchResult` (Task 1).
- Produces:
  - `validateBody` devuelve `{ ok: true; messages; search: boolean }` (`search` es `true` solo si el cuerpo trae `search === true`).
  - `ChatEvent` suma `{ type: 'sources'; provider: 'tavily' | 'wikipedia' | 'none'; items: { title: string; url: string }[] }`.
  - `AIRoute` suma `allowSearch?: boolean`; `CHAT_ROUTE.allowSearch = true`.
  - `ChatDeps` suma `allowSearch?: (key: string, now: number) => boolean` (si falta, no se busca).

- [ ] **Step 1: Write the failing tests**
  - validate: `'search: true se respeta y cualquier otro valor es false'`.
  - handler: `'con search y CHAT_ROUTE busca y envía sources antes del texto'` → el primer evento es `sources` con los ítems (sin `snippet`), y el cuerpo al modelo tiene un segundo mensaje `system` con `<<<RESULTADOS`.
  - handler: `'sin search no llama al buscador'`; `'ATS_ROUTE ignora search'`.
  - handler: `'pasado el freno de búsqueda responde sin buscar y avisa con provider none'`.
  - handler: `'el tiempo de búsqueda se descuenta del límite del modelo'` → con `now` simulado que avanza 10 000 ms durante la búsqueda y `timeoutMs: 15_000`, el modelo se aborta a los ~5 s (usar timers falsos de Vitest).
  - secrets: `'detecta una key de Tavily'` (`tvly-` + 20 o más caracteres alfanuméricos o `-`).

- [ ] **Step 2: Run to verify they fail**
  Run: `npx vitest run tests/ia`
  Expected: FAIL en los tests nuevos.

- [ ] **Step 3: Implement.** En `handleChat`, después de validar: si `route.allowSearch && body.search`, se consulta `deps.allowSearch(ip, now)`; si deja, `searchWeb(última pregunta, { env: deps.env, fetchImpl: deps.fetchImpl })`, si no, `{ provider: 'none', items: [] }`. Se agrega `{ role: 'system', content: buildSearchPrompt(result) }` después del prompt principal. El límite del modelo es `max(base - tiempoDeBúsqueda, 1000)`. En la respuesta exitosa se antepone `encodeEvent({ type: 'sources', provider, items: items.map(({ title, url }) => ({ title, url })) })`. En `chat.mts` y en el `/api/chat` de `vite.config.ts`: `allowSearch` = 3/min por IP **y** 20/min global (`createRateLimiter`). `.env.example`: bloque `SEARCH_API_KEY=` explicando Tavily y que vacío usa solo Wikipedia. El guardia de secretos busca también el valor de `SEARCH_API_KEY`.

- [ ] **Step 4: Run to verify they pass**
  Run: `npx vitest run tests/ia` y `npx tsc --noEmit -p .`
  Expected: PASS, sin errores de tipos.

- [ ] **Step 5: Commit** `feat(ia): el chat busca en internet cuando se le pide`

### Task 3: Cliente del chat

**Files:**
- Modify: `utils/ia/chatClient.ts`
- Test: `tests/ia/chatClient.test.ts`

**Interfaces:**
- Consumes: `ChatEvent` con `sources` (Task 2).
- Produces: `streamChat(messages: ChatMessage[], options: Options & { search?: boolean }): Promise<void>`; envía `{ messages, search: true }` solo si `search` es `true`. `isEvent` acepta `sources` solo si `items` es un arreglo; los ítems con URL que no sea `http(s)` se quitan antes de entregarlo.

- [ ] **Step 1: Write the failing tests:** `'con search: true lo envía en el cuerpo y sin él no aparece'`; `'solo envía role y content aunque los mensajes traigan más campos'`; `'entrega el evento sources y quita enlaces que no son http(s)'`.
- [ ] **Step 2: Run** `npx vitest run tests/ia/chatClient.test.ts` → FAIL.
- [ ] **Step 3: Implement** los cambios de arriba.
- [ ] **Step 4: Run** `npx vitest run tests/ia/chatClient.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat(ia): el cliente del chat pide búsqueda y recibe fuentes`

### Task 4: Botón +, fuentes y textos de privacidad

**Files:**
- Create: `components/EsmeraldaSources.tsx` (lista de fuentes bajo una respuesta)
- Modify: `components/IAChatPage.tsx`, `components/EsmeraldaSidebar.tsx` (texto de Privacidad), `components/PrivacidadPage.tsx` (párrafos de Esmeralda y de terceros)

**Interfaces:**
- Consumes: `streamChat(..., { search })` y el evento `sources` (Task 3).
- Produces: `EsmeraldaSources: React.FC<{ provider: 'tavily' | 'wikipedia' | 'none'; items: { title: string; url: string }[] }>`.

- [ ] **Step 1: Implement la página.**
  - Estado `searchMode: boolean`; "Nueva conversación" lo apaga. Los mensajes de la página son `ChatMessage & { sources?: { provider; items } }`; el evento `sources` se guarda en la respuesta en curso.
  - Barra: a la izquierda de la fila del botón de enviar, botón **+** (`Plus`, `aria-label="Más opciones"`, `aria-expanded`, `aria-haspopup="menu"`) que abre un menú con un `menuitemcheckbox` "Búsqueda en internet" (`Globe`), con ✓ cuando está activo. Escape o clic afuera lo cierran. Con el modo activo, pastilla "Búsqueda" con X (`aria-label="Quitar búsqueda en internet"`). Todo en una sola fila, para mantener la barra compacta de 60 px: `[+] [Búsqueda ×] texto… (enviar)`; el + y la pastilla quedan abajo a la izquierda cuando el texto crece, igual que el botón de enviar a la derecha.
  - Estado de espera: con `searchMode` y sin fuentes aún, "Buscando en internet…"; luego "Pensando…".
  - `EsmeraldaSources`: título "Fuentes", lista numerada [1], [2]… con título y dominio, `target="_blank" rel="noopener noreferrer"`; con `wikipedia` agrega "(Wikipedia)"; con `none` muestra "No se pudo buscar en internet esta vez; la respuesta usa lo que Esmeralda ya sabe."
  - Sidebar → Privacidad: agregar "Si activas la búsqueda en internet, tu pregunta también se envía al buscador (Tavily o Wikipedia)."
  - PrivacidadPage: el párrafo de Esmeralda menciona la búsqueda; en terceros, Tavily y Wikipedia reciben la pregunta solo con el modo activo.
- [ ] **Step 2: Verify en el navegador** (`atlas-dev`, http://localhost:3000/ia, sin `SEARCH_API_KEY` → Wikipedia): abrir +, activar, preguntar "¿Qué es la fotosíntesis?", ver "Buscando en internet…", respuesta con [n] y Fuentes de Wikipedia con enlaces reales; quitar la pastilla y preguntar de nuevo sin fuentes; Nueva conversación apaga el modo; probar en 375 px de ancho; consola sin errores nuevos.
- [ ] **Step 3: Run** `npx vitest run`, `npx tsc --noEmit -p .` y `npm run build` → todo en verde, guardia de secretos sin keys.
- [ ] **Step 4: Commit** `feat(ia): botón + con búsqueda en internet y fuentes en el chat` y `git push`.
