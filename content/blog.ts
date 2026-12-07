/**
 * Artículos del blog (/blog/<slug>). El cuerpo está en Markdown y se muestra con
 * react-markdown, que NO interpreta HTML: no se puede inyectar código desde aquí.
 * Datos puros: vite.config.ts lee este archivo para el sitemap.
 */
export type Post = {
  slug: string;
  title: string;
  description: string;
  /** Fecha de publicación AAAA-MM-DD. */
  date: string;
  readMinutes: number;
  tags: string[];
  /** Servicio relacionado (slug de content/servicios.ts). */
  service?: string;
  body: string;
};

export const POSTS: Post[] = [
  {
    slug: 'cuanto-cuesta-una-pagina-web',
    title: '¿Cuánto cuesta una página web? Lo que de verdad define el precio',
    description:
      'Antes de comparar cotizaciones, entiende qué hace que una página web cueste más o menos: alcance, funciones, contenido, mantenimiento y quién es dueño del resultado.',
    date: '2026-12-03',
    readMinutes: 5,
    tags: ['Páginas web', 'Presupuesto'],
    service: 'paginas-web',
    body: `Es la pregunta que más nos hacen, y la respuesta honesta es: **depende de qué necesitas que haga la página**. Dos cotizaciones pueden ser muy distintas porque no están cotizando lo mismo. Estos son los factores que más mueven el precio.

## 1. El tipo de proyecto

- **Página de presentación (landing):** una sola página que explica qué haces y cómo contactarte. Es lo más rápido de construir.
- **Sitio corporativo:** varias secciones (nosotros, servicios, blog, contacto). Más contenido y más diseño.
- **Tienda en línea:** catálogo, carrito, pagos y gestión de pedidos.
- **Aplicación web:** un sistema a medida (inventario, reservas, reportes). Aquí el precio depende de cada módulo.

## 2. Las funciones extra

Cada función suma trabajo: pagos en línea, reservas, inicio de sesión para clientes, varios idiomas, un panel para editar el contenido o integración con inteligencia artificial. No todas son necesarias al principio: muchas veces conviene lanzar lo esencial y crecer después.

## 3. El contenido

Textos, fotos y logo. Si ya los tienes, el proyecto avanza más rápido. Si hay que crearlos, es trabajo adicional que vale la pena presupuestar desde el inicio.

## 4. Lo que no se ve: velocidad, seguridad y SEO

Una página barata puede salir cara si carga lento, no aparece en Google o queda expuesta a ataques. Pregunta siempre si la cotización incluye:

- Diseño adaptado al celular.
- HTTPS y cabeceras de seguridad.
- Títulos, descripciones y mapa del sitio para Google.
- Protección del formulario contra spam.

## 5. Dominio, hosting y mantenimiento

El dominio (tu-negocio.com) y el hosting tienen un costo anual. Además, una página necesita actualizaciones de vez en cuando. Pregunta qué está incluido y qué se paga aparte.

## 6. ¿De quién es la página?

Asegúrate de que **el dominio y el código queden a tu nombre**. Si cambias de proveedor, no deberías perder tu página.

## ¿Y entonces cuánto cuesta la mía?

En nuestro [cotizador en línea](/aplicacion-web?app=cotizador) puedes elegir el tipo de proyecto y las funciones que necesitas, y enviarnos el resumen. Te respondemos con una cotización clara, por entregas y sin letra pequeña.`,
  },
  {
    slug: 'power-bi-o-excel',
    title: 'Power BI o Excel: ¿cuál necesita tu negocio?',
    description:
      'Excel es excelente para calcular; Power BI, para ver y compartir indicadores que se actualizan solos. Te explicamos cuándo dar el salto.',
    date: '2026-12-03',
    readMinutes: 4,
    tags: ['Power BI', 'Datos'],
    service: 'power-bi',
    body: `Casi todas las empresas empiezan con Excel, y está bien: es flexible y todos lo conocen. El problema aparece cuando **el informe del mes toma días** y nadie está seguro de que las cifras cuadren.

## Cuándo Excel es suficiente

- Tienes pocos datos y una sola persona los maneja.
- El informe se hace de vez en cuando y no cambia mucho.
- Necesitas hacer cálculos puntuales o simulaciones rápidas.

## Señales de que necesitas Power BI

- Cada semana alguien **copia y pega** datos de varios archivos para armar el mismo reporte.
- Hay varias versiones del mismo archivo y nadie sabe cuál es la buena.
- Tus socios o tu junta piden indicadores y tardas en tenerlos.
- Quieres filtrar por sede, vendedor, producto o fecha sin rehacer tablas dinámicas.

## Qué cambia con Power BI

1. **Los datos se conectan una vez.** Power BI lee tus Excel, bases de datos o sistemas, y los une en un solo modelo.
2. **El tablero se actualiza solo.** Ya no armas el informe: lo abres.
3. **Todos ven la misma cifra.** Se acaban las discusiones sobre qué archivo es el correcto.
4. **Filtros con un clic.** Ventas de este mes, en esta sede, de este vendedor.

## ¿Cuánto cuesta la licencia?

Power BI Desktop, para crear y ver tableros en tu computador, es gratuito. Para **compartir** tableros en línea con tu equipo se necesita una licencia por usuario. Muchas pymes empiezan con pocos usuarios y crecen después.

## No es Excel *contra* Power BI

Lo normal es usar los dos: Excel para capturar o calcular, y Power BI para ver el panorama. Si quieres ver cómo quedarían tus datos en un tablero, [cuéntanos tu caso](/servicios/power-bi) y te proponemos un primer dashboard.`,
  },
  {
    slug: 'tecnologia-para-fincas-valle-del-cauca',
    title: 'Tecnología para la finca: 5 formas de usar software en el campo del Valle',
    description:
      'Registros sin señal, costos por lote, control ganadero y tableros: así puede ayudar el software a una finca o asociación del Valle del Cauca.',
    date: '2026-12-03',
    readMinutes: 4,
    tags: ['AgroTech', 'Campo'],
    service: 'agrotech',
    body: `En el Valle del Cauca muchas fincas todavía llevan los registros en cuadernos. Funciona, hasta que hay que saber **cuánto costó producir un lote** o comparar esta cosecha con la anterior. Estas son cinco formas prácticas en que el software ayuda en el campo.

## 1. Registros en campo, aunque no haya señal

Una app en el celular permite anotar labores, aplicaciones, pesajes o cosechas en el mismo lote. Los datos se guardan en el teléfono y se sincronizan cuando vuelve la señal.

## 2. Costo real por lote o por animal

Al registrar insumos, jornales y labores, el sistema calcula cuánto cuesta producir cada lote o cada animal. Con ese dato es más fácil negociar precios y decidir qué vale la pena sembrar.

## 3. Control ganadero

Pesajes, vacunas, partos y producción de leche en un solo lugar, con alertas de lo que viene: la próxima vacuna, el animal que no está ganando peso.

## 4. Planeación de cultivos

Calendarios de siembra y labores según el cultivo, con recordatorios para no perder fechas clave.

## 5. Tableros para la asociación

Las asociaciones y cooperativas pueden consolidar la información de varios productores en un tablero: producción, costos promedio y avance de cada finca.

## ¿Por dónde empezar?

Lo mejor es empezar pequeño: **registros y costos**. Cuando eso funciona, se agregan módulos. Puedes probar gratis [AgroTech 360](/aplicacion-web?app=agrotech), nuestra demostración con modelos de crecimiento y gestión ganadera, o conocer [AgroTech Valle](/servicios/agrotech), nuestra línea de software para el campo.`,
  },
];

export const findPost = (slug: string) => POSTS.find((p) => p.slug === slug);
