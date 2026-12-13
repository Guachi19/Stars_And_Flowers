# Flowers & Stars

Fondo cósmico inmersivo construido con HTML, CSS y JavaScript. Funciona
directamente en GitHub Pages sin proceso de compilación.

## Características

- Imágenes astronómicas cargadas desde la API pública de imágenes de NASA.
- Transición cruzada suave entre imágenes astronómicas.
- Fondo generado localmente como respaldo si la red no está disponible.
- Constelaciones animadas y estrellas con parpadeo.
- Exportación GIF de 4 segundos en 480 × 270 con selector de ubicación.
- Cada GIF puede guardarse nuevamente con un nombre único.

## Publicar en GitHub Pages

1. Sube el repositorio a GitHub.
2. En **Settings → Pages**, selecciona **Deploy from a branch**.
3. Elige la rama principal y la carpeta `/ (root)`.
4. Guarda. La página quedará disponible en la URL de GitHub Pages.

También se incluye un workflow de despliegue automático en
`.github/workflows/pages.yml`.
