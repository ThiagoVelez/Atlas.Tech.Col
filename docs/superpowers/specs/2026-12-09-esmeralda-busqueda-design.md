# Esmeralda: botón + y búsqueda en internet

Fecha: 2026-12-09 · Estado: propuesta, pendiente de aprobación

## Para qué

Que Esmeralda pueda responder con información actual de internet sin que OpenRouter cobre por buscar
(su búsqueda cuesta unos $0.007 por consulta incluso con modelos gratis, y la key tiene límite de $0.01).
La búsqueda la hace un servicio externo gratuito, conectado por nosotros: así se puede cambiar de
buscador sin depender del proveedor de la IA.

## Qué entra y qué no

- **Entra:** un botón **+** dentro de la barra del chat, con una opción por ahora: **Búsqueda en
  internet**. Al activarla, las respuestas se apoyan en resultados de la web y muestran sus fuentes.
- **No entra:** el selector de intensidad (Bajo/Medio/Alto/Max). Con el límite de 30 s de Netlify y
  700 tokens por respuesta, los niveles altos se cortarían. Queda para cuando Esmeralda tenga servidor propio.
- **Sería un fracaso si:** la búsqueda deja a Esmeralda sin responder cuando el buscador falla o se
  acaba el cupo, si se inventan enlaces que no salieron de la búsqueda, o si una key de buscador llega
  al navegador.

## Buscadores (decidido con el usuario: A + B)

1. **Tavily** (principal): plan gratis de 1.000 búsquedas al mes, sin tarjeta. Búsqueda `basic`
   (1 crédito), `max_results: 5`. Key en `SEARCH_API_KEY` (Netlify y `.env.local`), solo en el servidor.
2. **Wikipedia en español** (respaldo): sin key ni costo. Se usa si Tavily no está configurado,
   falla, tarda o agotó el cupo (401, 429, 432, 433, errores de red).
3. Si los dos fallan, Esmeralda responde con lo que sabe y la página avisa que no se pudo buscar.

Enfoques descartados: el modelo decidiendo cuándo buscar (dos llamadas al modelo, no cabe en 30 s y
los modelos gratis usan herramientas de forma poco fiable); buscador propio SearXNG (necesita un
servidor aparte; se puede sumar después como otro buscador más, sin tocar el chat).

## Cómo funciona

- **Navegador:** el cuerpo de `/api/chat` suma `search: true` cuando el modo está activo.
- **Servidor** (`netlify/lib/ia/search.ts`, nuevo): con `search: true`, toma la última pregunta del
  visitante (recortada a 400 caracteres) y busca primero en Tavily y, si falla, en Wikipedia.
  Cada buscador tiene 6 s como máximo; el tiempo que use la búsqueda se descuenta del límite de 26 s
  del modelo.
- Los resultados (título, enlace y fragmento, hasta 5) se agregan como instrucción del sistema: el
  modelo debe basarse en ellos, citar con [1], [2]… y no inventar enlaces.
- **Nuevo evento** en el stream: `{ type: 'sources', provider: 'tavily' | 'wikipedia' | 'none', items: [{ title, url }] }`,
  enviado antes de la respuesta. Las fuentes que ve la persona salen de la búsqueda, no del texto del
  modelo.
- Solo la ruta del chat (`/api/chat`) acepta `search`; el Filtro ATS y Química no cambian.
- **Freno propio para la búsqueda:** 3 por minuto por visitante y 20 por minuto por instancia, para
  que el cupo mensual de Tavily no se agote en minutos. Pasado el freno, se responde sin buscar y se avisa.
- Wikipedia pide identificar al cliente: `User-Agent: AtlasTechCol-Esmeralda/1.0 (+URL del sitio)`.

## Cómo se ve

```
┌──────────────────────────────────────────────────────────┐
│ Pregúntale a Esmeralda                                    │
│ [+]  [Búsqueda ×]                                    (↑) │
└──────────────────────────────────────────────────────────┘
  [+] abre:  ┌──────────────────────────────┐
             │ Búsqueda en internet      ✓  │
             └──────────────────────────────┘
```

- El **+** va a la izquierda, en la misma fila del botón de enviar. Al activar la búsqueda aparece
  una pastilla "Búsqueda" con una X para quitarla. El modo sigue activo durante la conversación hasta
  quitarlo; "Nueva conversación" lo apaga.
- Bajo cada respuesta con búsqueda: **Fuentes** con los enlaces (título y dominio), que abren en una
  pestaña nueva. Si salió de Wikipedia, se indica; si no se pudo buscar, una nota corta.
- Mientras busca, el estado dice "Buscando en internet…" en lugar de "Pensando…".

## Privacidad

En modo búsqueda, la pregunta también se envía al buscador (Tavily o Wikipedia). Se actualizan el
texto de Configuración y la página de privacidad para decirlo.

## Decisiones mías (revisables)

- El nombre "Búsqueda en internet" en lugar de "Búsqueda profunda": hace una búsqueda y responde, no
  una investigación de varios pasos, y el nombre no debe prometer más.
- `SEARCH_API_KEY` como nombre genérico (no `TAVILY_…`), para poder cambiar de buscador después.
- Va en la rama `claude/ia-barra-compacta`, que ya tiene la barra y el menú lateral, sin unir a `main`.

## Lo que hace el usuario

Crear la cuenta gratis en Tavily y guardar la key en Netlify (`SEARCH_API_KEY`, secreta) y en
`.env.local`. Sin esa key todo funciona igual, solo con Wikipedia.
