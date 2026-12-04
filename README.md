# Cabina (demo)

Taquilla aérea inmersiva para Venezuela: vuelos comerciales y privados, asiento escogido viendo la cabina en 3D, pago en bolívares o dólares y embarque con QR validado por el personal del aeropuerto. Es el concepto de [Tribuna](https://tribuna.qiuagency.com) llevado a los aviones.

- Sitio: https://cabina.qiuagency.com
- Es una demostración. Las aerolíneas (Tepuy Air, Brisa Caribe, Llanos Express), los vuelos, los precios y los datos de pago son inventados; no se venden boletos ni se procesan pagos.
- Referencia de producto: la red y el flujo de compra de una aerolínea venezolana de un pasillo (rutas nacionales desde Caracas y Barcelona, Miami, Curazao, Bogotá, Medellín, Panamá).
- Sitio estático publicado con GitHub Pages; el DNS (`cabina` CNAME → `jesusrojasquero94-ctrl.github.io`) está en GoDaddy, en la zona de qiuagency.com.

## Páginas

| Ruta | Qué es |
| --- | --- |
| `/` | Recorrido por cuadros guiado por el scroll, como Tribuna: 180 cuadros de un video hecho con Higgsfield (Kling 4.0) — el avión al amanecer, la ventanilla, el ala, el pasillo y la cabina vista desde arriba. Luego «La cabina, en vivo»: la planta del avión (foto de Higgsfield) con zonas tocables, la foto desde cada zona, los asientos exactos y la compra. |
| `/` → taquilla | Compra completa: calendario de precios, tarifas Básica/Clásica/Flex, mapa de asientos con vista 3D desde el asiento y vista por la ventanilla (con ala en filas 10–17), pasajeros, extras, pago (Pago Móvil, Zelle, USDT, tarjeta), pases con QR firmado, calendario `.ics`, WhatsApp, impresión. |
| `/checkin/` | Check-in con localizador + apellido, declaraciones y pase de abordar. Tiene una reserva de prueba. |
| `/staff/` | Escáner del personal de la puerta: PIN, vuelo, cámara (BarcodeDetector o jsQR), foto del QR, búsqueda manual, grupos de embarque, detección de pases alterados, de otro vuelo o repetidos, contador, manifiesto CSV y cierre de embarque. Funciona sin conexión. PIN demo: `2468`. |
| `/estado/` | Tablero de salidas y llegadas con efecto de paletas, por aeropuerto. |
| `/portal/` | Portal de la aerolínea: ventas, ocupación, manifiestos, conciliación de pagos, tramos vacíos, CSV. |
| `/marca/` | Manual de identidad corporativa. |

## Cómo funciona el QR

Cada pase lleva `CBN1.<datos en base64url>.<firma HMAC-SHA256 recortada>`. El escáner verifica la firma en el mismo teléfono, así que no necesita internet. En la demo la clave está en el navegador; en producción la firma se hace en el servidor con ECDSA y el escáner solo guarda la clave pública.

## Imágenes

- `assets/recorrido/`: cuadros del recorrido (`b/` 960 px, `hd/` 1600 px), `planta.webp` y `planta.json` con las zonas tocables.
- `assets/vistas/`: foto desde cada zona (ejecutiva, adelante, ala, salida, cola, pasillo).
- Todas son recreaciones generadas con Higgsfield (Nano Banana Pro y Kling 4.0). Los originales están en la rama `insumos`.
- Para rehacerlas: `sh herramientas/video_a_cuadros.sh video.mp4 origen` y `python3 herramientas/preparar_imagenes.py origen`.

## Desarrollo

```sh
npm install            # three y esbuild
npm run construir      # compila src/ en assets/js/
npm run servir         # http://localhost:8080
```

- `src/`: módulos (datos, escena 3D, cabina 3D, avión, pase, páginas).
- `assets/js/partes/`: three.js se empaqueta aparte y solo se descarga cuando hace falta la escena.
- `assets/marca/`: logos en SVG. `herramientas/logo.py` los regenera (convierte la palabra en trazos con Sora).
- Si cambias imágenes o scripts que el service worker guarda, sube `VERSION` en `sw.js`.
- Si el sistema pide menos movimiento, el recorrido 3D se reemplaza por una portada fija.

El logo partió de un boceto hecho con Higgsfield (Nano Banana Pro) y se redibujó en vector.

Sitio desarrollado por Qiu Agency, de Qiu Capital Group C.A. RIF: J508801920.
