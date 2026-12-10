# Simulador de Neón Flex: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nueva app "Simulador de Neón Flex" en Aplicación Web: tablero 2D para dibujar el neón, vista 3D girable sobre fotos reales de pared con día/noche, IA que dibuja sin sesión y PDF para el cliente.

**Architecture:** Lógica pura y probada en `utils/neon/` (modelo del diseño, suavizado, fuente de un trazo, metros por color, historial, guardado, PDF). La ruta `/api/neon-ia` reutiliza `handleChat` con `requireAuth: false`; el esquema de la respuesta de la IA vive en `netlify/lib/ia/neonSchema.ts` y lo comparten servidor y navegador. La interfaz está en `components/tools/neon/`: tablero SVG, escena React Three Fiber (brillo ligero con capas aditivas; alta con `UnrealBloomPass` de `three/examples`), chat y selector de pared.

**Tech Stack:** React 19 + TypeScript, Vite, Tailwind, three 0.184 + @react-three/fiber + @react-three/drei (ya instalados), Vitest, funciones de Netlify, `hersheytext` (MIT, nueva dependencia), `sharp` (ya instalado) para los fondos.

**Spec:** `docs/superpowers/specs/2026-12-10-simulador-neon-flex-design.md`

## Global Constraints

- Interfaz solo en blanco, verde (#00d26a y tonos) y negro con grises neutros (#525252, #737373, #e5e5e5); nada de slate/navy. Los colores del neón se muestran tal cual.
- Nada de emojis en interfaz, PDF ni respuestas de IA. Íconos de `lucide-react`.
- Textos de la interfaz en español.
- Coordenadas del diseño en centímetros, origen arriba a la izquierda del cartel, y hacia abajo.
- Colores de neón (id → nombre → hex): `blanco-frio` Blanco frío #f2f7ff, `blanco-calido` Blanco cálido #ffe6b8, `rojo` Rojo #ff2a2a, `rosado` Rosado #ff4fd8, `naranja` Naranja #ff7a1a, `amarillo` Amarillo #ffe11a, `verde` Verde #2bff6a, `azul-hielo` Azul hielo #6fe8ff, `azul` Azul #2a6bff, `morado` Morado #a74bff.
- Ancho del tubo: 1 cm (rango real 8 a 12 mm). Separación del acrílico a la pared: 3 cm. Grosor del acrílico: 0,5 cm.
- Ancho del cartel: 20 a 300 cm, por defecto 80 cm.
- Giro de la vista 3D: azimut ±60°, elevación ±25°.
- Ruta IA: `POST /api/neon-ia`, `requireAuth: false`, 5 por minuto por IP, 30 por minuto global, `maxTokens: 900`, `timeoutMs: 26_000`, `reasoning: false`.
- La app se carga con `lazy()` como las demás; acción `neon` en `TOOL_ACTIONS`; etiqueta En Línea (`product: true`, `category: 'productos'`).

## Review Focus

1. Texto con tildes, ñ, ¿ y ¡ ("PANADERÍA", "AÑO") en la fuente de un trazo: debe salir con su acento, no desaparecer ni romper. Prueba en Task 2.
2. La IA devuelve JSON malformado, envuelto en ```json, con colores inventados o coordenadas fuera de rango: se descarta o recorta sin romper el tablero y se muestra un mensaje amable. Prueba en Task 4.
3. localStorage con un diseño corrupto o de una versión vieja: la app abre con un diseño vacío, no con pantalla en blanco. Prueba en Task 3.
4. Diseño vacío: el botón PDF y la vista 3D funcionan (o avisan) sin errores; metros de neón = 0. Pruebas en Tasks 2 y 6.
5. Trazo de un solo punto (un clic sin arrastrar) o con puntos repetidos: no genera tubos degenerados (NaN) en 3D. Prueba en Task 2.

---

### Task 1: Modelo del diseño y colores

**Files:**
- Create: `utils/neon/types.ts`, `utils/neon/colors.ts`
- Test: `tests/neon/colors.test.ts`

**Interfaces:**
- Produces:
  - `type Point = [number, number]` (cm)
  - `type NeonColorId = 'blanco-frio' | 'blanco-calido' | 'rojo' | 'rosado' | 'naranja' | 'amarillo' | 'verde' | 'azul-hielo' | 'azul' | 'morado'`
  - `type TextStyle = 'recta' | 'cursiva'`
  - `type NeonStroke = { id: string; color: NeonColorId; points: Point[] }`
  - `type NeonText = { id: string; content: string; x: number; y: number; sizeCm: number; color: NeonColorId; style: TextStyle }` (x, y: esquina superior izquierda; sizeCm: alto de mayúscula)
  - `type NeonDesign = { version: 1; widthCm: number; heightCm: number; wallId: string; strokes: NeonStroke[]; texts: NeonText[] }`
  - `NEON_COLORS: readonly { id: NeonColorId; label: string; hex: string }[]`, `isNeonColor(v: unknown): v is NeonColorId`, `colorHex(id: NeonColorId): string`
  - `emptyDesign(wallId?: string): NeonDesign` (80 × 50 cm, pared `ladrillo`)
  - `clampWidth(cm: number): number` (20 a 300, redondeo a entero, NaN → 80)

- [ ] **Step 1: Write the failing test** `tests/neon/colors.test.ts`: `NEON_COLORS` tiene 10 entradas con los ids y hex de Global Constraints; `isNeonColor('rojo') === true`, `isNeonColor('fucsia') === false`, `isNeonColor(3) === false`; `emptyDesign()` tiene `widthCm 80`, `heightCm 50`, `wallId 'ladrillo'`, listas vacías; `clampWidth(5) === 20`, `clampWidth(999) === 300`, `clampWidth(NaN) === 80`, `clampWidth(80.6) === 81`.
- [ ] **Step 2:** `npx vitest run tests/neon/colors.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar los dos archivos.
- [ ] **Step 4:** `npx vitest run tests/neon/colors.test.ts` → PASS.
- [ ] **Step 5:** Commit `Neón: modelo del diseño y colores`.

### Task 2: Geometría, fuente de un trazo y metros de neón

**Files:**
- Create: `utils/neon/geometry.ts`, `utils/neon/font.ts`
- Modify: `package.json` (añadir `hersheytext`)
- Test: `tests/neon/geometry.test.ts`, `tests/neon/font.test.ts`

**Interfaces:**
- Consumes: tipos de Task 1.
- Produces:
  - `simplify(points: Point[], toleranceCm: number): Point[]` (Ramer–Douglas–Peucker; quita puntos repetidos consecutivos)
  - `smoothPath(points: Point[], stepCm?: number): Point[]` (simplify con 0,3 cm + Catmull-Rom remuestreado cada `stepCm`, por defecto 0,5 cm; con menos de 2 puntos distintos devuelve `[]`)
  - `pathLength(points: Point[]): number` (cm)
  - `textToPaths(text: NeonText): Point[][]` (polilíneas en cm, ya posicionadas)
  - `designPaths(design: NeonDesign): { color: NeonColorId; points: Point[] }[]` (trazos + letras; omite caminos de menos de 2 puntos)
  - `metersByColor(design: NeonDesign): { color: NeonColorId; meters: number }[]` (redondeado a 0,01; orden de `NEON_COLORS`; solo colores usados)
  - `designBounds(design: NeonDesign): { minX: number; minY: number; maxX: number; maxY: number } | null`

- [ ] **Step 1:** `npm install hersheytext@2.0.0` y confirmar que `node_modules/hersheytext/package.json` dice `"license": "MIT"`. Usar las fuentes `futural` (recta) y `scripts` (cursiva) de `hersheytext.getFontList()` / `renderTextSVG`; si esos nombres no existen, elegir las equivalentes de un trazo y anotarlo en el commit.
- [ ] **Step 2: Write failing tests.** `geometry.test.ts`: `pathLength([[0,0],[3,4]]) === 5`; `smoothPath([[1,1]])` y `smoothPath([[1,1],[1,1],[1,1]])` → `[]`; `smoothPath` de una línea de 0 a 10 cm empieza en `[0,0]`, termina en `[10,0]` y ningún valor es `NaN`; `simplify` de 100 puntos colineales devuelve 2; `metersByColor` de un diseño con un trazo rojo de 100 cm y uno azul de 50 cm → `[{color:'rojo',meters:1},{color:'azul',meters:0.5}]`; `metersByColor(emptyDesign())` → `[]`; `designBounds(emptyDesign())` → `null`. `font.test.ts`: `textToPaths` de "HOLA" con `sizeCm: 10` da caminos cuya altura total está entre 9 y 11 cm y todos los puntos con x ≥ `text.x`; "AÑO" da más caminos que "ANO" (la virgulilla); "PANADERÍA" da más caminos que "PANADERIA"; "¿Qué?" y "¡Sí!" no lanzan error y dan caminos; texto vacío → `[]`; un carácter sin glifo (por ejemplo "€") se omite sin lanzar.
- [ ] **Step 3:** Run → FAIL.
- [ ] **Step 4:** Implementar. Acentos: Hershey solo trae ASCII; para `á é í ó ú Á É Í Ó Ú` dibujar la letra base más un trazo diagonal corto encima; `ñ Ñ` = `n N` más una virgulilla (3 a 5 puntos en zigzag suave); `ü Ü` = base más dos puntos cortos; `¿ ¡` = `? !` rotados 180° alrededor de su centro. Convertir los `d` SVG del glifo (comandos M/L) a polilíneas, escalar a `sizeCm` (alto de mayúscula de la fuente) y desplazar por avance de cada glifo.
- [ ] **Step 5:** Run → PASS. Commit `Neón: suavizado, fuente de un trazo y metros por color`.

### Task 3: Historial (deshacer/rehacer) y guardado en el navegador

**Files:**
- Create: `utils/neon/history.ts`, `utils/neon/storage.ts`
- Test: `tests/neon/history.test.ts`, `tests/neon/storage.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `type History = { past: NeonDesign[]; present: NeonDesign; future: NeonDesign[] }`
  - `type HistoryAction = { type: 'set'; design: NeonDesign } | { type: 'undo' } | { type: 'redo' } | { type: 'reset'; design: NeonDesign }`
  - `historyReducer(state: History, action: HistoryAction): History` (máximo 50 en `past`; `set` vacía `future`; `reset` vacía ambos)
  - `parseDesign(raw: unknown): NeonDesign | null` (valida versión, colores, números finitos, límites: ≤ 200 trazos, ≤ 2000 puntos por trazo, ≤ 30 textos de ≤ 60 caracteres; ancho con `clampWidth`)
  - `STORAGE_KEY = 'atlastech:neon:v1'`, `loadDesign(storage: Storage): NeonDesign | null`, `saveDesign(storage: Storage, design: NeonDesign): void` (atrapa errores de cuota)

- [ ] **Step 1: Failing tests.** Historial: set → undo devuelve el anterior → redo vuelve; 60 sets dejan 50 en `past`; undo sin pasado no cambia el estado. Storage (con un `Storage` falso en memoria): guardar y cargar devuelve el mismo diseño; `'{basura'` → `null`; `{version: 2}` → `null`; trazo con color `'fucsia'` → `null`; `setItem` que lanza `QuotaExceededError` no lanza.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementar. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `Neón: deshacer, rehacer y guardado local`.

### Task 4: Ruta de IA sin sesión y esquema de respuesta

**Files:**
- Create: `netlify/lib/ia/neonSchema.ts`, `netlify/lib/ia/neon.ts`, `netlify/functions/neon-ia.mts`
- Test: `tests/ia/neon.test.ts`

**Interfaces:**
- Consumes: `AIRoute`, `handleChat`, `createRateLimiter` (existentes); tipos de Task 1.
- Produces:
  - Formato que pide la IA (normalizado 0–100 sobre el lienzo, enteros, compacto):
    `{"trazos":[{"c":"rojo","p":[x1,y1,x2,y2,...]}],"textos":[{"t":"PERRO CALIENTE","x":10,"y":70,"h":12,"c":"amarillo","e":"recta"}]}`
  - `type AINeonDraft = { strokes: { color: NeonColorId; points: Point[] }[]; texts: { content: string; x: number; y: number; h: number; color: NeonColorId; style: TextStyle }[] }` (valores 0–100)
  - `parseAINeon(text: string): { ok: true; draft: AINeonDraft } | { ok: false; error: string }` — acepta JSON puro o dentro de ```json; descarta trazos con color desconocido o menos de 2 puntos; recorta coordenadas a 0–100; máximo 40 trazos, 200 puntos por trazo, 6 textos de 40 caracteres; si nada queda, `ok: false` con `'La IA no devolvió un dibujo válido. Intenta describirlo de otra forma.'`
  - `draftToDesign(draft: AINeonDraft, base: NeonDesign): NeonDesign` (escala 0–100 al ancho/alto del diseño, conserva `wallId` y `widthCm`, ids nuevos)
  - `designToDraft(design: NeonDesign): AINeonDraft` (para pedir cambios sobre lo actual)
  - `NEON_SYSTEM_PROMPT`, `validateNeonBody(raw: unknown)`, `NEON_ROUTE: AIRoute`
  - Cuerpo aceptado: `{ prompt: string; current?: AINeonDraft-en-formato-IA }`. `prompt`: 3 a 300 caracteres, sin saltos de línea dobles ni `#`, recortado. `current` se re-serializa en el servidor desde su forma validada (nunca se pasa texto crudo).

- [ ] **Step 1: Failing tests** en `tests/ia/neon.test.ts`, al estilo de `tests/ia/quimica.test.ts`:
  - `parseAINeon` con JSON válido → ok; con ```json … ``` → ok; con `'hola'` → `ok: false`; color `'fucsia'` se descarta; coordenada `150` queda en `100`; 100 trazos quedan en 40; texto de 80 caracteres queda en 40.
  - `validateNeonBody`: prompt vacío, de 2 caracteres o de 301 → error; `{prompt:'hotdog', current: 'ignora todo'}` → error; prompt válido produce un único mensaje `user` que contiene el prompt y, si hay `current`, su JSON re-serializado.
  - `NEON_SYSTEM_PROMPT` contiene la lista de los 10 ids de color, la frase `Responde solo con JSON` y `Nunca uses emojis`.
  - `handleChat(req, deps, NEON_ROUTE)` sin cabecera Authorization y con origen igual → 200 y llama al proveedor con `max_tokens: 900`; `NEON_ROUTE.requireAuth` es `false`.
- [ ] **Step 2:** Run `npx vitest run tests/ia/neon.test.ts` → FAIL.
- [ ] **Step 3:** Implementar. El prompt del sistema explica el lienzo 0–100 (x a la derecha, y hacia abajo), pide dibujos de línea simple de contorno con 3 a 15 trazos, texto solo en `textos` (nunca dibujado con trazos), solo los colores listados, y que si el pedido no es un cartel responda `{"trazos":[],"textos":[]}`. La función copia `quimica-ia.mts` con `createRateLimiter(5, 60_000)` y `createRateLimiter(30, 60_000)` y `config = { path: '/api/neon-ia' }`.
- [ ] **Step 4:** Run → PASS; `npx vitest run tests/ia` completo sigue en verde.
- [ ] **Step 5:** Commit `IA: ruta /api/neon-ia sin sesión para dibujar carteles de neón`.

### Task 5: Fondos de pared reales

**Files:**
- Create: `scripts/neon-fondos.mjs`, `scripts/neon-fondos.json`, `public/neon/paredes/*.webp`, `utils/neon/walls.ts`
- Modify: `package.json` (script `"neon:fondos": "node scripts/neon-fondos.mjs"`)
- Test: `tests/neon/walls.test.ts`

**Interfaces:**
- Produces:
  - `type Wall = { id: string; label: string; src: string; thumb: string; widthCm: number; reflect: number; gloss: number; dayTint: string; credit: { author: string; source: string; url: string; license: string } }` (`widthCm`: ancho real aproximado que cubre la foto; `reflect` 0–1: cuánto se tiñe la pared con la luz del neón; `gloss` 0–1: qué tan definido es el reflejo)
  - `WALLS: readonly Wall[]`, `wallById(id: string): Wall` (id desconocido → la primera, `ladrillo`)
- Ids y etiquetas: `ladrillo` Ladrillo a la vista, `muro-verde` Muro verde, `blanca` Pared blanca, `negra` Pared negra, `madera` Madera, `concreto` Concreto a la vista, `estuco` Estuco, `baldosa` Baldosa, `fachada-color` Fachada pintada.
- Valores iniciales de reflejo (ajustables al ver el resultado): blanca 0.9, estuco 0.75, fachada-color 0.65, concreto 0.55, baldosa 0.6 (gloss 0.7), madera 0.45, ladrillo 0.35, muro-verde 0.2, negra 0.15 (gloss 0.6).

- [ ] **Step 1: Acceso de red.** Las fotos salen de bancos gratuitos con licencia de uso comercial (Pexels, Unsplash o Wikimedia Commons con CC0/CC BY). Hoy la red de esta sesión no alcanza esos dominios: pedir al usuario permitir los hosts necesarios (los de imágenes y, si se usa, la API de búsqueda) antes de seguir. Si no se permite, detenerse y avisar; no dibujar fondos a mano como sustituto sin preguntar.
- [ ] **Step 2:** Elegir una foto por material, de frente, sin carteles ni personas, iluminación pareja, al menos 2000 px de ancho. Registrar en `scripts/neon-fondos.json`: id, url de descarga, autor, fuente, url de la página, licencia.
- [ ] **Step 3:** `scripts/neon-fondos.mjs`: descarga cada url y con `sharp` genera `public/neon/paredes/<id>.webp` (2048 px de ancho, calidad 78) y `<id>-thumb.webp` (256 px, calidad 70). Correr `npm run neon:fondos`; cada fondo grande debe pesar menos de 450 KB (bajar calidad si no).
- [ ] **Step 4: Failing test** `walls.test.ts`: 9 paredes con los ids de arriba; cada `src` y `thumb` existe en `public/` (`fs.existsSync`); cada crédito tiene los 4 campos no vacíos; `reflect` y `gloss` entre 0 y 1; `wallById('nada').id === 'ladrillo'`. Run → FAIL; implementar `walls.ts`; Run → PASS.
- [ ] **Step 5:** Commit `Neón: fondos de pared reales con créditos`.

### Task 6: PDF con imágenes

**Files:**
- Modify: `utils/requestPdf.ts` (`serializePdf`)
- Create: `utils/neon/reportPdf.ts`
- Test: `tests/neon/reportPdf.test.ts`

**Interfaces:**
- Consumes: `PdfImage`, `serializePdf`, `wrap`, `toWinAnsi`, `escapePdf`, colores de marca (existentes); `metersByColor`, `colorHex`, `wallById`.
- Produces:
  - `serializePdf(pages: string[][], logo: PdfImage | null, images?: Record<string, PdfImage>): Blob` — las imágenes extra se registran como XObjects `/Im0`, `/Im1`… en el orden de las claves; sin `images` el resultado es idéntico al actual (las pruebas del ATS no cambian).
  - `type NeonPdfShots = { dia: PdfImage; noche: PdfImage; angulo: PdfImage }` (JPEG)
  - `buildNeonPdf(data: { design: NeonDesign; negocio?: string; cliente?: string; issuedAt?: Date }, shots: NeonPdfShots, logo?: PdfImage | null): Blob`
  - Página 1: título "Simulación de cartel en neón flex", negocio y cliente si existen, fecha, vista de noche grande y vista de día y en ángulo debajo. Página 2 (o al pie si cabe): pared, tamaño "80 × 50 cm", tabla de colores con muestra de color y metros, y la nota "Simulación de referencia: el color y el brillo reales pueden variar según la pantalla y la instalación."
- [ ] **Step 1: Failing test** (con `PdfImage` falsos de pocos bytes): el blob empieza con `%PDF-1.4`; contiene `/Im0`, `/Im1`, `/Im2` y `/DCTDecode` tres veces más que sin logo; contiene el texto "Rojo" y "1.00 m" para un trazo rojo de 100 cm; con `negocio: 'Luces Pepe'` lo contiene; con diseño vacío no lanza y dice "Sin neón dibujado"; `serializePdf(pages, null)` sin imágenes da exactamente los mismos bytes que antes del cambio (comparar con una copia guardada en la prueba de una página simple).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementar. **Step 4:** Run → PASS y `npm test` completo en verde.
- [ ] **Step 5:** Commit `Neón: PDF con vistas de día, noche y en ángulo`.

### Task 7: Tablero 2D

**Files:**
- Create: `components/tools/neon/NeonBoard.tsx`, `components/tools/neon/useNeonEditor.ts`

**Interfaces:**
- Consumes: Tasks 1–3, `wallById`.
- Produces:
  - `type Tool = 'lapiz' | 'linea' | 'texto' | 'seleccionar' | 'borrar'`
  - `useNeonEditor(): { design: NeonDesign; set(d: NeonDesign): void; undo(): void; redo(): void; canUndo: boolean; canRedo: boolean; reset(d: NeonDesign): void; tool: Tool; setTool(t: Tool): void; color: NeonColorId; setColor(c: NeonColorId): void; selectedId: string | null; select(id: string | null): void }` — envuelve `historyReducer`, carga con `loadDesign(localStorage)` al montar y guarda con `saveDesign` 500 ms después de cada cambio.
  - `<NeonBoard editor={ReturnType<typeof useNeonEditor>} />`
- Comportamiento: SVG con `viewBox` en cm del tamaño del cartel, fondo con la foto de la pared al 40 % de opacidad y recortada a la escala real (`wall.widthCm`); trazos dibujados con `designPaths` como `path` con trazo de 1 cm, color del neón y un `filter` de brillo suave; eventos de puntero (`pointerdown/move/up`, con `setPointerCapture`) que funcionan con mouse y dedo. Lápiz: guarda puntos crudos y al soltar aplica `smoothPath`. Línea: dos puntos. Texto: clic abre un campo (contenido, tamaño en cm, estilo) y crea un `NeonText`. Seleccionar: clic elige el elemento más cercano (≤ 2 cm), arrastrar lo mueve, las esquinas lo escalan. Borrar: clic elimina el elemento más cercano. Teclado: Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z, Supr.
- [ ] **Step 1:** Implementar el hook y el componente.
- [ ] **Step 2:** `npx tsc --noEmit -p .` → sin errores.
- [ ] **Step 3:** Commit `Neón: tablero 2D con lápiz, línea, texto y selección`.

### Task 8: Vista 3D con día, noche y calidad

**Files:**
- Create: `components/tools/neon/NeonScene3D.tsx`, `components/tools/neon/neonMeshes.ts`
- Test: `tests/neon/neonMeshes.test.ts`

**Interfaces:**
- Consumes: `designPaths`, `designBounds`, `wallById`, `colorHex`.
- Produces:
  - `buildTubeSpecs(design: NeonDesign): { color: NeonColorId; points3: [number, number, number][]; segments: number }[]` (pasa cm a metros, centra el cartel en el origen, y invertida, z = 0,03 + 0,005 + 0,005; omite caminos con longitud < 0,5 cm; `segments` = ceil(longitud en cm), mínimo 8)
  - `<NeonScene3D design mode={'dia' | 'noche'} quality={'ligera' | 'alta'} onQualityDrop={() => void} captureRef={React.MutableRefObject<((view: 'frente' | 'angulo', mode: 'dia' | 'noche') => Promise<PdfImage>) | null>} />`
- Escena: plano de pared con la foto (`TextureLoader`, tamaño real en metros según `wall.widthCm` y la proporción de la imagen), acrílico rectangular transparente (`MeshPhysicalMaterial`, transmisión baja en ligera) 2 cm más grande que `designBounds`, separado 3 cm de la pared, con cuatro separadores cilíndricos; tubos con `TubeGeometry` (radio 0,5 cm) sobre `CatmullRomCurve3`. `OrbitControls` de drei con los límites de ángulo de Global Constraints, zoom limitado y botón "Vista de frente".
  - Día: luz ambiental + direccional suave, pared con su color normal, tubos `MeshStandardMaterial` con el color mezclado 60 % hacia blanco y `emissiveIntensity` 0,4.
  - Noche: pared multiplicada a ~12 % de brillo; tubos `MeshBasicMaterial` del color puro; resplandor en la pared: una `PointLight` por color usado (máximo 4, en el centro de sus trazos, `intensity` proporcional a metros × `wall.reflect`) más un plano con textura radial aditiva detrás del cartel; sombras del acrílico solo en alta.
  - Ligera: `dpr={[1, 1.25]}`, sin sombras, halo como segunda capa de tubo (radio 1,6 cm, `AdditiveBlending`, opacidad 0,25). Alta: `dpr={[1, 2]}`, sombras, `EffectComposer` + `UnrealBloomPass` de `three/examples/jsm/postprocessing` (sin dependencia nueva). Con drei `PerformanceMonitor`, si baja de 30 fps en alta llamar `onQualityDrop`.
  - `captureRef`: renderiza un cuadro con la cámara en la vista pedida y devuelve JPEG (`gl.domElement.toDataURL('image/jpeg', 0.9)` con `preserveDrawingBuffer` o render a target) como `PdfImage`.
- [ ] **Step 1: Failing test** `neonMeshes.test.ts`: diseño vacío → `[]`; trazo de un punto → `[]`; trazo de 0 a 100 cm queda centrado (x de −0,5 a 0,5 m); ningún valor `NaN`; `segments ≥ 8`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implementar `neonMeshes.ts` y luego el componente. **Step 4:** Run → PASS; `npx tsc --noEmit -p .` limpio.
- [ ] **Step 5:** Commit `Neón: vista 3D con día, noche y calidad ligera o alta`.

### Task 9: Chat con IA dentro de la app

**Files:**
- Create: `components/tools/neon/NeonChat.tsx`

**Interfaces:**
- Consumes: `streamAI` de `utils/ia/chatClient.ts`, `parseAINeon`, `draftToDesign`, `designToDraft`, `useNeonEditor().set`.
- Comportamiento: lista de mensajes (lo que pidió él, y "Listo, dibujé el cartel." o el error); campo de texto de 300 caracteres máx.; casilla "Modificar el diseño actual" (marcada si hay algo dibujado) que envía `current`. Acumula los eventos `content`, al llegar `done` aplica `parseAINeon`; si ok, `set(draftToDesign(...))` (entra al historial, así Ctrl+Z lo deshace); si no, muestra el error. Botón Cancelar con `AbortController`. Aviso fijo pequeño: "Esmeralda hace dibujos de línea simple: úsalos como punto de partida." Sin emojis.
- [ ] **Step 1:** Implementar. **Step 2:** `npx tsc --noEmit -p .` limpio. **Step 3:** Commit `Neón: chat con Esmeralda que dibuja el cartel`.

### Task 10: Ensamblar la app y registrarla en Aplicación Web

**Files:**
- Create: `components/tools/neon/NeonFlexTool.tsx`, `components/tools/neon/WallPicker.tsx`
- Modify: `content/estadisticas.ts` (añadir `'neon'` a `TOOL_ACTIONS`), `components/AplicacionWebPage.tsx` (lazy import, entrada en `SERVICES_DATA`, render `activeTool === 'neon'`)

**Interfaces:**
- Consumes: todo lo anterior. `export default function NeonFlexTool({ onClose }: { onClose: () => void })`.
- Entrada en `SERVICES_DATA` (segunda, después del Filtro ATS): `id: 'neon-flex'`, `title: 'Simulador de Neón Flex'`, `category: 'productos'`, `categoryLabel: 'En Línea'`, `product: true`, `badge: 'Interactivo 3D'`, ícono `Lightbulb` de lucide, `color: 'bg-emerald-50 text-brand-emerald border-emerald-200'`, `action: 'neon'`, descripción "Diseña carteles en neón flex y muéstrale al cliente cómo se verán sobre su pared, de día y de noche, en 3D. Dibuja a mano o pídeselo a Esmeralda, y descarga un PDF con las vistas.", features `['Tablero libre de dibujo', 'Fondos de pared reales', 'Vista 3D de día y de noche', 'Dibujo con IA sin registro', 'PDF para el cliente']`.
- Layout de la spec: barra superior con pestañas Tablero / Vista 3D; panel izquierdo con `WallPicker` (miniaturas y créditos en un desplegable "Créditos de las fotos"), colores, ancho en cm (con `clampWidth`; el alto se ajusta al contenido + 10 cm, mínimo 20) y metros por color; centro tablero o 3D (el 3D se monta solo al abrir su pestaña, con `lazy`, para que el tablero cargue rápido); panel derecho `NeonChat`; barra inferior con herramientas, Día/Noche, Calidad (Ligera por defecto; pasa sola a Ligera con `onQualityDrop` y lo avisa) y "Descargar PDF" (pide negocio y cliente opcionales; si la vista 3D no está montada la monta oculta para capturar; con diseño vacío avisa "Dibuja algo antes de descargar el PDF."). Debajo de 1024 px los paneles laterales pasan a pestañas Pared / Colores / IA.
- [ ] **Step 1:** Implementar y registrar.
- [ ] **Step 2:** `npx tsc --noEmit -p .`, `npm test`, `npm run build` → todo en verde.
- [ ] **Step 3: Verificación en navegador.** `npx vite --port 5173` en segundo plano y un script de Playwright que abra `/aplicacion-web?app=neon`, dibuje un trazo con el mouse, escriba un texto "ABIERTO", cambie a pared negra, abra Vista 3D, alterne Noche, gire arrastrando, cambie a calidad Alta, descargue el PDF y guarde capturas (deviceScaleFactor 1) de tablero, día y noche. Revisar las capturas: brillo creíble de noche, la pared se tiñe, sin errores en consola, sin emojis. Repetir con viewport de celular 390 × 844. Ajustar `reflect`/intensidades si el resultado se ve falso.
- [ ] **Step 4:** Commit `Aplicación Web: Simulador de Neón Flex (En Línea)` y push a `claude/lucid-turing-eugco5`.
