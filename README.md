# AZUR · Estudio holográfico

Explora un modelo 3D desde distintos ángulos moviendo la cabeza. Separa las piezas con las palmas, toma una con dos dedos o mueve todo el modelo con tres. La armadura de Iron Man aparece al abrir la página. También puedes elegir la turbina o cargar otro GLB.

| Armadura montada | Las 39 piezas separadas |
| --- | --- |
| ![Armadura azul vista de frente](media/armadura.png) | ![Vista frontal de los componentes](media/despiece.png) |

## Grabación de pantalla

[Ver AZUR en acción · MP4, 1 min 20 s](https://raw.githubusercontent.com/tomascortes/azur-web/main/media/azur-demo.mp4) · [Descargar la grabación original · MOV, 347 MB](https://github.com/tomascortes/azur-web/releases/download/demo-2026-12-15/azur-original.mov)

## Video de gestos

[![Ver la guía de los gestos con la mano](media/gestos.jpg)](public/gestos.mp4)

[Ver o descargar el video MP4 de 27 segundos](public/gestos.mp4). Las manos ilustradas muestran cada posición junto al resultado en una turbina de 13 componentes. También está disponible desde **Guía** en la aplicación.

## Inicio rápido

Con Node.js 22.12 o posterior y npm, ejecuta en la carpeta del proyecto

```sh
npm ci
npm run dev
```

Abre la dirección local que muestra Vite. En macOS también puedes ejecutar **Abrir Azur.command**. Si falta la compilación, el lanzador instala las dependencias y compila antes de servir la página.

En el primer arranque se descargan dos modelos de Google MediaPipe. El script comprueba sus hashes SHA-256 y copia el código WebAssembly desde el paquete de npm. Después la aplicación sirve los recursos desde el mismo origen y procesa la imagen de la webcam en tu navegador. No necesita claves de API ni un servidor de inferencia.

## Primer minuto

1. **Mover y centrar.** Pulsa **Mover** y arrastra desde cualquier parte del visor. Vuelve a pulsarlo para girar. **Centrar modelo** encuadra lo que esté visible y conserva la rotación y el despiece.
2. **Separar.** Pulsa **Separar** o mueve el deslizador. Pulsa **Ensamblar** para devolver las piezas a su sitio.
3. **Activar la cámara.** Permite el acceso, mira al centro y pulsa **Calibrar**. Prueba con luz frontal y las manos a la altura del pecho.
4. **Tomar una pieza.** Apunta el círculo a una hombrera. Junta solo pulgar e índice. Mantén el dedo medio estirado hasta ver el círculo dorado. Mueve la mano y suelta abriendo los dedos.

### Qué hacer con las manos

| Gesto | Resultado |
| --- | --- |
| Pulgar e índice, dedo medio arriba | Agarrar la pieza bajo el círculo. Girar la muñeca la rota. Acercar la mano cambia la profundidad. |
| Pulgar, índice y medio juntos | Mover la armadura completa. El círculo cambia a violeta. Abre los tres dedos para soltar. |
| Dos palmas abiertas | Separar las manos expande todas las piezas. Acercarlas reduce la separación. |
| Una pinza con cada mano | Escalar la selección al variar la distancia. Girar ambas manos la rota. |
| Puño cerrado | Girar el modelo al mover el puño. |
| Mover la cabeza | Cambiar el punto de vista con proyección asimétrica. |

Si la pinza no llega al 100 %, sube la sensibilidad. Si agarra antes de que las yemas se toquen, bájala. Si falta una mano en la vista previa, aléjate un poco. Para pasar de una pieza a todo el modelo, usa **Esc** o **Conjunto**.

### Ratón y teclado

| Control | Acción |
| --- | --- |
| M, arrastrar | Desplazar todo el conjunto |
| F | Centrar y encuadrar |
| Arrastrar el fondo | Girar el conjunto |
| Clic en una pieza y arrastrarla | Girar la pieza seleccionada |
| Mayús + arrastre | Trasladar una pieza |
| Alt + arrastre vertical | Cambiar profundidad |
| Rueda o Mayús + rueda | Acercar la vista o escalar la selección |
| Doble clic o I | Aislar o mostrar todo |
| E, R, X, 0 | Separar, ensamblar, rayos X, reiniciar |

## Modelos, privacidad y límites

- Los cambios son temporales. Exporta desde Blender como **glTF Binary (.glb)** con un objeto por pieza. Usa mallas estáticas, recursos integrados y geometría sin compresión Draco. El visor sustituye los materiales por el holograma.
- La separación está ajustada para los modelos incluidos. Los demás se expanden radialmente. Se admiten archivos de hasta 80 MB, 1.000 piezas y 1,2 millones de triángulos. El rendimiento depende del equipo.
- La cámara necesita HTTPS o un origen local seguro. Usa **Apagar cámara** para finalizar. El visor no graba ni envía las imágenes. La profundidad de cabeza y manos se estima con una cámara monocular.
- La armadura es una interpretación no oficial creada para la demostración. Iron Man pertenece a sus respectivos titulares. Este proyecto no está afiliado con Marvel.

## Compilación y pruebas

```sh
npm test
npm run build
npm run preview
```

Para publicar la web, sirve el contenido de `dist/` por HTTPS con archivos .wasm de tipo application/wasm. Las pruebas usan puntos sintéticos y las mallas reales. La detección con una cámara física requiere comprobación en el dispositivo.

El proyecto usa [Three.js](https://threejs.org/) para importar las mallas, seleccionar y proyectar, un rasterizador de CPU propio sobre Canvas 2D para el acabado azul, y [MediaPipe Hands](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) y [Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) para el seguimiento.
