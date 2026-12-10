# Simulador de Neón Flex: diseño

Fecha: 2026-12-10
Estado: borrador para aprobación

## Para qué y por qué

Un amigo del dueño del sitio trabaja en un local que fabrica carteles en neón flex. Los clientes llegan
con una idea ("quiero un cartel de un hotdog") y quieren ver cómo se vería antes de pagarlo. Hoy no hay
forma de mostrárselo. La app le permite a él modelar el cartel, ponerlo sobre una pared parecida a la
del cliente, mostrarle cómo se ve de día y de noche, girarlo en 3D y darle una copia en PDF.

Quién la usa: el amigo, en el PC del local, que es modesto. El cliente la mira en esa pantalla, al lado
de él.

Vive en la página **Aplicación Web** de AtlasTechCol, como una app más, con la etiqueta **En Línea**
(producto real, no demo).

## Metas

1. Dibujar a mano el trazo del neón en un tablero libre, con colores de neón flex y texto.
2. Elegir un fondo de pared realista, con fotos reales de bancos de imágenes gratuitos.
3. Ver el cartel en 3D real (tubos con grosor sobre base de acrílico, pegados a la pared) y girarlo con
   el mouse.
4. Simular día y noche: de día el neón se ve tenue sobre la pared iluminada; de noche brilla, la pared
   se oscurece y la luz se riega sobre ella según el material.
5. Chat con IA (Esmeralda) que dibuja el cartel a partir de una descripción, **sin iniciar sesión**.
6. Botón para descargar un PDF con las imágenes, para que el cliente se lleve una copia.
7. Correr bien en un PC de pocas especificaciones.

## No metas (por ahora)

- Subir una foto de la pared del propio cliente como fondo. El cliente está en el local, así que no es
  prioritario; queda como mejora futura (el diseño de fondos debe permitirla después sin rehacer nada).
- Cotizar precios. La app muestra los metros de neón por color, pero no calcula precios.
- Cuentas, guardar diseños en la nube o compartir enlaces.
- Exportar archivos de corte o fabricación (DXF, SVG para máquina).

## Lo que la haría fracasar aunque funcione

- Que en el PC del local se trabe o vaya a saltos al girar o al ver la noche.
- Que el resultado se vea falso o de caricatura frente al cliente (fondos dibujados, brillo plano).
- Que la IA pública se pueda usar como chat gratuito para cualquier cosa, a costa del dueño del sitio.
- Que aparezcan emojis en cualquier parte (regla de la marca).

## Restricciones

- Marca: la interfaz de la app usa solo blanco, verde (#00d26a y sus tonos) y negro, con grises neutros.
  Nada de azul marino ni grises azulados. **Excepción:** los colores del neón (rojo, azul, rosado,
  etc.) son el producto en sí y se muestran tal cual, igual que se aceptó para Química 3D.
- Nada de emojis en la app, el PDF ni las respuestas de la IA. Íconos de lucide-react.
- Reutilizar lo que ya hay: Three.js con React Three Fiber y drei (los usa Química 3D), el generador de
  PDF propio del sitio (`utils/requestPdf.ts`, usado por el informe del Filtro ATS) y la infraestructura
  de IA de `netlify/lib/ia/` (rutas con validación, límite por IP y límite global, `requireAuth`
  opcional).
- La app se carga en diferido (lazy), como las demás, para no pesar en el resto del sitio.

## Enfoques considerados

**A. 3D real con Three.js (elegido por el usuario).** El tablero de dibujo es 2D; la vista de resultado
convierte cada trazo en un tubo 3D con grosor, sobre una base de acrílico, delante de un plano con la
foto de la pared. Se gira con el mouse. Es lo más fiel a un neón flex real. Costo: el brillo de noche
(bloom) es lo más pesado; se controla con un interruptor de calidad que arranca en "ligera".

**B. Giro simulado 2.5D.** El cartel es una imagen plana con brillo que se inclina en perspectiva sobre
la foto. Muy liviano, pero al girarlo se nota que es plano. Se descartó porque el usuario pidió girarlo
"como un modelo 3D".

## Cómo funciona (lo que el usuario decidió)

### Pantalla

```
+--------------------------------------------------------------+
| Simulador de Neón Flex                [Tablero | Vista 3D]    |
+-----------+--------------------------------------+-----------+
| Pared     |                                      | Chat IA   |
| [fotos]   |      tablero de dibujo  /  vista 3D  | (Esmer.)  |
|           |                                      |           |
| Colores   |                                      |           |
| Tamaño cm |                                      |           |
+-----------+--------------------------------------+-----------+
| Lápiz | Línea | Texto | Seleccionar | Borrar | Deshacer      |
|              [Día | Noche]   [Calidad: Ligera]   [PDF]        |
+--------------------------------------------------------------+
```

En celular los paneles laterales pasan a pestañas; la app sigue usable, pero se diseña pensando en el PC.

### Tablero libre (2D)

- Herramientas: lápiz a mano alzada (con suavizado, para que el trazo quede como curva continua de
  neón y no tembloroso), línea recta, texto, seleccionar/mover/escalar, borrar, deshacer/rehacer.
- Fondo del tablero: la misma foto de pared elegida, atenuada, para que él dibuje viendo el contexto.
- Cada trazo tiene un color de neón flex. Colores: blanco frío, blanco cálido, rojo, rosado, naranja,
  amarillo, verde, azul hielo, azul y morado.
- **Texto:** se escribe con una fuente de un solo trazo (tipo Hershey, de dominio público), para que
  cada letra sea una línea de tubo, como se fabrica el neón de verdad. Dos o tres estilos (recta,
  cursiva).
- Tamaño real: se indica el ancho del cartel en centímetros; con eso la app escala el cartel sobre la
  pared y calcula los **metros de neón por color** (útil para el presupuesto que él haga aparte).
- El último diseño se guarda solo en el navegador (localStorage), para no perder trabajo si se cierra
  la ventana.

### Fondos de pared

Fotos reales de Pexels o Unsplash (licencias gratuitas que permiten uso comercial), descargadas,
convertidas a WebP en dos tamaños (vista previa pequeña y fondo completo) y guardadas en `public/` del
sitio, sin depender de otra página. Los créditos de cada foto se muestran en la app.

Materiales: ladrillo a la vista, muro verde (jardín vertical), pared blanca, pared negra, madera,
concreto a la vista, estuco, baldosa y fachada pintada de color. Se pueden sumar más después.

Cada fondo trae, además de la foto, datos que usa la simulación: cuánto refleja la luz (por ejemplo,
pared blanca mucho, ladrillo y plantas poco, pared negra poco pero con reflejo más definido si es
brillante) y su escala aproximada en centímetros, para que el cartel salga del tamaño correcto.

### Vista 3D

- Cada trazo se convierte en un tubo con sección redondeada (el neón flex real mide alrededor de 8 a
  12 mm de ancho) sobre una base de acrílico transparente recortada en rectángulo, separada unos
  centímetros de la pared.
- La pared es un plano con la foto. Como es una foto, el giro se limita a un rango razonable (por
  ejemplo, unos 60 grados a cada lado y algo hacia arriba y abajo), para que nunca se vea el borde del
  plano. Incluye zoom y un botón para volver a la vista de frente.
- **Día:** pared con su luz natural; tubos con su color, pálidos y sin halo, como se ve un neón
  encendido a pleno sol.
- **Noche:** la pared se oscurece; los tubos emiten luz con halo (bloom) y proyectan un resplandor del
  color del neón sobre la pared, más fuerte o más débil según cuánto refleje el material. Se ven las
  sombras del cartel en la pared.
- **Calidad:** "Ligera" (por defecto: resolución reducida, brillo simplificado) y "Alta" (bloom
  completo). La app puede bajar sola a "Ligera" si detecta que va lenta.

### Chat con IA (Esmeralda)

- Panel de chat dentro de la app. Él escribe, por ejemplo, "un hotdog con mostaza y letras que digan
  PERRO CALIENTE, en rojo y amarillo", y la IA dibuja el cartel en el tablero. Él puede pedir cambios
  ("las letras más grandes") o editarlo a mano.
- **Sin iniciar sesión**, siguiendo el mismo esquema que la IA del Filtro ATS y de Química 3D: nueva
  ruta `POST /api/neon-ia` con `requireAuth: false`, límite por IP y límite global por minuto, mismo
  control de origen y tamaño de mensaje.
- Para que no sirva como chat gratuito general: la ruta solo acepta descripciones cortas de carteles,
  el prompt del servidor obliga a responder únicamente con el formato de trazos, y el navegador valida
  esa respuesta; lo que no tenga el formato se descarta.
- La IA responde con datos, no con texto libre: una lista de trazos (puntos en coordenadas
  normalizadas y un color de la paleta) y una lista de textos (contenido, posición, tamaño, color,
  estilo). Los textos los dibuja la app con la fuente de un solo trazo, así las letras siempre quedan
  bien.
- Hay que ser honestos en la interfaz: los dibujos de la IA serán de línea simple; sirven como punto
  de partida que él ajusta.

### PDF para el cliente

- Botón "Descargar PDF". Se genera en el navegador con el generador propio del sitio, al que se le
  agrega la capacidad de insertar imágenes JPEG.
- Contenido: vista de día y vista de noche de frente, una vista en ángulo de noche, el material de la
  pared, el tamaño del cartel en cm, los colores usados y los metros de neón por color, y la fecha.
  Campos opcionales que él escribe antes de descargar: nombre del negocio y nombre del cliente.
- Sin emojis, con la paleta de la marca en el diseño del documento.

## Lo que queda a criterio de quien lo construya

- La estructura interna de componentes y archivos (siguiendo el estilo de `components/tools/` y
  `utils/`).
- El algoritmo de suavizado del lápiz y la forma exacta de convertir trazos en tubos (por ejemplo,
  `TubeGeometry` sobre una curva).
- Cómo hacer el resplandor sobre la pared (luces puntuales, textura de brillo proyectada u otra
  técnica), siempre que se vea creíble y respete la meta de rendimiento.
- Los valores exactos de reflejo y escala de cada fondo, y qué fotos concretas se eligen.
- El modelo de OpenRouter para la ruta nueva, dentro de la configuración que ya existe.
- Pruebas automáticas: lógica pura (suavizado, metros de neón, validación de la respuesta de la IA, la
  ruta `/api/neon-ia`, generación del PDF) con Vitest, como el resto del proyecto.

## Decisiones tomadas por Claude (el usuario puede corregirlas)

- Fuente de un solo trazo para el texto, para que las letras parezcan neón fabricado.
- Ancho del cartel en cm y metros de neón por color.
- Base de acrílico transparente rectangular (no recortada al contorno) en esta primera versión.
- Giro limitado en ángulo porque la pared es una foto.
- Interruptor de calidad que arranca en "Ligera".
- Guardado automático solo en el navegador; sin cuentas.
- Campos opcionales de negocio y cliente en el PDF.
- La IA devuelve trazos y textos estructurados, no imágenes.
- Nombre de la app: "Simulador de Neón Flex".
