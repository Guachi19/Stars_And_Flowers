# Stars & Flowers

Un jardín romántico entre estrellas, galaxias y flores; una experiencia visual sin compilación para GitHub Pages.

## Recorrido

- Entrada disponible a partir del 23 de diciembre de 2026, 00:00 (hora de Colombia).
- Seis paisajes espaciales originales generados por IA, **no fotografías astronómicas científicas**: Luna, galaxias, estrellas y nebulosa. Se guardan localmente para que funcionen sin depender de búsquedas de imágenes externas.
- Siete flores botánicas PNG con transparencia real: lirio morado (prioritario), rosa roja, girasol, rosa negra, rosa rosa, lirio blanco y nube (Gypsophila).
- Transiciones suaves, acercamiento lento, flores que crecen desde la base en cada escena y constelación estilizada de Orión. No es una carta celeste de precisión.
- Controles de escena anterior/siguiente, selección directa, pausa y modo de movimiento reducido.
- Captura GIF silenciosa de cuatro segundos mediante gifenc (requiere Internet).

## Música

El carrusel permite ir a la canción anterior o siguiente y utiliza la lista automática de YouTube. La lista conserva las diez canciones solicitadas, enlazadas a vídeos oficiales o grabaciones publicadas por sus sellos en YouTube. No se incluyen copias de las grabaciones.

Pulsa **Entrar con música** para iniciar el reproductor integrado; también puedes entrar sin música. El sonido requiere interacción del visitante y disponibilidad de YouTube. Los vídeos pueden estar bloqueados para inserción o por región; entonces utiliza el enlace «Abrir canción». Cerrar este reproductor detiene YouTube. Los archivos de audio propios/autorizados que el visitante seleccione permanecen en su dispositivo, se reproducen consecutivamente y pueden continuar al cerrar el panel.

## Ejecutar

```sh
python3 -m http.server 8000
```

Abre http://localhost:8000. No se necesita npm ni claves de API.

## GitHub Pages

En Settings → Pages, selecciona Deploy from a branch, rama principal y carpeta raíz. Se conserva el workflow existente cuando está presente.

Los paisajes y flores son ilustraciones originales creadas para esta experiencia mediante generación de imágenes.
