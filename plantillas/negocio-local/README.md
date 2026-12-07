# Plantilla: muestra para un negocio local

Sirve para llegarle a un negocio con algo concreto: en 10 minutos le armas una página de muestra con su nombre,
sus productos y su horario, y se la enseñas en el celular. Es la forma más fácil de conseguir el primer "sí".

## Cómo se usa

1. Copia `ejemplo.json` con el nombre del negocio, por ejemplo `plantillas/negocio-local/clientes/la-esquina.json`
   (la carpeta `clientes/` no existe: créala tú). Cambia los datos.
2. Si tienes fotos del negocio (pídeles permiso), ponlas junto al JSON y escribe sus nombres en `"fotos"`:
   `"fotos": ["fachada.jpg", "vitrina.jpg"]`. Se aceptan `.jpg`, `.png`, `.webp` y `.avif`.
3. Genera la página:

   ```powershell
   npm run muestra -- plantillas/negocio-local/ejemplo.json
   ```

4. Se crea `muestras/<nombre-del-negocio>/index.html`. Ábrelo con doble clic para verlo.
5. Para mandar un enlace: entra a https://app.netlify.com/drop y arrastra la carpeta `muestras/<nombre-del-negocio>`.
   Netlify te da una dirección pública en segundos.

## Campos

| Campo | Qué poner |
| --- | --- |
| `nombre` | Nombre del negocio (obligatorio). |
| `rubro` | Qué es: "Ferretería", "Peluquería", "Restaurante"… |
| `eslogan` | Una frase corta que lo describa. |
| `municipio`, `direccion` | Se usan para el botón "Cómo llegar" de Google Maps. |
| `telefono` | Con indicativo y sin espacios: `573001234567`. Activa WhatsApp y "Llamar". Vacío = sin esos botones. |
| `mensajeWhatsApp` | El texto con el que se abre el chat. |
| `colorPrincipal` | Color en hexadecimal (`#b45309`). Si no es válido se usa verde. |
| `sobre` | Un párrafo sobre el negocio. Vacío = no aparece la sección. |
| `servicios` | Hasta 8, cada uno con `nombre`, `detalle` y `precio` (opcional). |
| `horarios` | Hasta 7, cada uno con `dias` y `horas`. |
| `fotos` | Rutas de las fotos, relativas al JSON. Sin fotos se muestran recuadros de color. |
| `instagram` | Usuario sin la @. Opcional. |

## Antes de enseñarla

- La página lleva una etiqueta **MUESTRA** abajo a la izquierda: deja claro que es una propuesta, no el sitio final.
- No uses el logo ni fotos del negocio sin su permiso, y no publiques el enlace en ningún lado: es solo para enseñárselo.
- Las muestras no se suben a Git (`muestras/` está en `.gitignore`), porque llevan datos de terceros.
- Todo el texto del JSON se escapa antes de entrar al HTML, así que caracteres como `<` o `"` no rompen la página.
