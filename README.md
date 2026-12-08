# Sitio web DACSA (HTML estático)

Sitio responsive (PC y celular) en HTML, CSS y JavaScript puros, sin CMS ni dependencias.
Se sube tal cual a cualquier hosting (cPanel, FTP, etc.).

## Estructura

```
dacsa-web/
├── index.html                          Home
├── quienes-somos.html
├── servicios.html                      Servicios (general)
├── servicio-promotoria-comercial.html  Detalle de cada servicio
├── servicio-afiliacion.html
├── servicio-desarrollo-equipos.html
├── servicio-promocion-seguros.html
├── clientes.html
├── contacto.html
├── aviso-de-privacidad.html
├── assets/
│   ├── css/styles.css
│   ├── js/main.js        ← aquí se pega la URL del formulario (FORM_ENDPOINT)
│   └── img/              ← imágenes
└── apps-script/Code.gs   ← NO se sube al hosting; se pega en Google Apps Script
```

Para publicar: sube **todo excepto** `apps-script/` y este `README.md` a la carpeta pública del
dominio (normalmente `public_html/`). La página de inicio es `index.html`.

## Formulario de leads (Home y Contacto)

Los dos formularios envían los datos a un Google Apps Script que:

1. Guarda cada lead como fila nueva en un Google Sheets (pestaña **Leads**). Se descarga como Excel en
   *Archivo → Descargar → Microsoft Excel (.xlsx)*.
2. Envía un correo de aviso con los datos del lead. **En pruebas va a marco.flores@mocion.mx**; antes de
   publicar, cambiar `NOTIFY_TO` en `Code.gs` a **viridiana.nieto@masp.mx** (y crear nueva versión de la implementación)
   (el "Responder" del correo va directo al email del prospecto).

Campos guardados: fecha, nombre, apellidos, email, teléfono, empresa, servicio de interés,
aceptación del aviso de privacidad, formulario de origen (Home/Contacto) y URL.

### Configuración (una sola vez, unos 5 minutos)

1. Crear un Google Sheets nuevo (por ejemplo "Leads sitio DACSA") con la cuenta de Google que
   administrará los leads.
2. En el Sheets: **Extensiones → Apps Script**.
3. Borrar el contenido de `Código.gs` y pegar el de `apps-script/Code.gs`. Guardar.
4. En el editor, elegir la función **probarEnvio** y presionar **Ejecutar**. Google pedirá autorizar
   permisos (Sheets y enviar correo): aceptar. Debe aparecer una fila de prueba en la pestaña "Leads"
   y llegar un correo de prueba al correo configurado en `NOTIFY_TO`. Después se puede borrar esa fila.
5. **Implementar → Nueva implementación → Tipo: Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
   - Implementar y copiar la URL (termina en `/exec`).
6. Abrir `assets/js/main.js` y pegar la URL en la línea:
   ```js
   const FORM_ENDPOINT = "https://script.google.com/macros/s/XXXXXXXX/exec";
   ```
7. Subir `main.js` actualizado al hosting y probar el formulario desde el sitio publicado.

> Si después se modifica `Code.gs`, hay que ir a **Implementar → Gestionar implementaciones →
> Editar → Versión: nueva** para que el cambio se aplique (la URL se mantiene).

Para cambiar o agregar destinatarios del correo, editar `NOTIFY_TO` al inicio de `Code.gs`
(varios correos separados por coma). Límite de Google: 100 correos/día en cuentas gratuitas,
1,500/día en Google Workspace.

### Protección básica incluida

- Validación de campos obligatorios, formato de email y teléfono (en el navegador y en el script).
- Casilla obligatoria de aceptación del aviso de privacidad.
- Campo oculto anti-spam (honeypot) que descarta envíos de bots.
- Protección contra fórmulas inyectadas en el Sheets.

## Pendientes de contenido

Marcados en el código con el comentario `PENDIENTE`:

| Dónde | Qué falta |
|---|---|
| Imágenes para móvil | Versiones de las fotos para celular (en proceso). Las de escritorio ya están en alta. Las tarjetas de servicio y Misión/Visión vienen del tamaño de tarjeta (~230–400 px). |
| `quienes-somos.html` | Bloque "VIDEO O IMAGEN": definir el video (YouTube/MP4) o la imagen. |
| `quienes-somos.html` | Carrusel de Tecnología: el diseño solo muestra "App para supervisores"; los otros dos textos son provisionales. |
| `clientes.html` | Más testimonios, si los hay (el carrusel ya los soporta). |

### Mapa de imágenes

| Archivo | Uso |
|---|---|
| `hero-home.jpg` | Hero Home |
| `asesoria.jpg` | Home "Quiénes somos", tarjeta y detalle de Afiliación |
| `sectores.jpg` | Home "Los sectores que atendemos" |
| `equipo-blanco.jpg` | Home y Contacto, banda inferior |
| `hero-quienes.jpg` | Hero Quiénes somos |
| `mision.jpg`, `vision.jpg` | Nuestra misión / Nuestra visión |
| `tecnologia.jpg` | Tecnología y tarjeta Desarrollo de equipos |
| `por-que-elegir.jpg` | ¿Por qué elegir a DACSA? |
| `hero-servicios.jpg` | Hero Servicios |
| `hero-clientes.jpg` | Hero Clientes |
| `hero-contacto.jpg` | Hero Contacto |
| `serv-promotoria.jpg`, `serv-seguros.jpg` | Tarjetas de servicio |
| `logo-afore-azteca.png`, `logo-salinas-rocha.png`, `logo-banco-azteca.png`, `logo-elektra.png` | Logos de clientes (Clientes) |
| `icono-beneficio.svg` | Iconos de Beneficios |
| `logo-dacsa.png`, `logo-dacsa-blanco.png` | Logotipos |
| `isotipo-azul.png`, `icono-check.png` | Marca de agua del formulario, iconos de beneficios y favicon |
| `textura-azul.jpg`, `textura-beige*.jpg` | Fondos |
