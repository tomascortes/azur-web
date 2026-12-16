# AZUR · Holographic Studio

[Open AZUR in your browser](https://tomascortes.github.io/azur-web/) · [Watch the screen recording](https://tomascortes.github.io/azur-web/azur-demo.mp4) · [Watch the gesture guide](https://tomascortes.github.io/azur-web/gestures.mp4)

Move your head to look around a 3D model. Spread your hands to pull the parts apart, pinch to pick up one part, or bring three fingertips together to move the whole model. AZUR opens with Iron Man’s armor. You can also switch to a turbine or open a GLB exported from Blender.

| Assembled armor | All 39 parts spread apart |
| --- | --- |
| ![Front view of the blue holographic armor](media/armor.png) | ![Exploded view of the armor showing all 39 parts](media/exploded-view.png) |

## Try it in a minute

1. **Position the model.** Click **Move** and drag anywhere in the viewer. Click **Move** again to rotate. **Center model** fits the visible parts on screen without changing their rotation or spacing.
2. **Spread the parts.** Click **Spread** or drag the slider. **Reassemble** puts the parts back in place.
3. **Set up tracking.** Click **Start camera** and allow access. Look at the center of the screen and click **Calibrate**. Face a light source and hold your hands at chest height.
4. **Pick up a shoulder plate.** Aim the circle at the plate. Touch your thumb to your index finger while keeping your middle finger straight. When the circle turns gold, move your hand. Open your fingers to release.

To switch from one part to the whole model, click **Whole model** or press **Esc**. With the camera on, a three-finger pinch grabs the whole model even when you point at a part.

## Gesture guide

[![Illustrated hand gestures and their effects on the turbine](media/gestures.jpg)](https://tomascortes.github.io/azur-web/gestures.mp4)

The [27-second guide](public/gestures.mp4) shows each hand position alongside a 13-part turbine. You can also open it from **Guide** in the app.

| Gesture | What it does |
| --- | --- |
| Touch thumb and index finger, keeping the middle finger straight | Grab the part under the gold circle. Turn your wrist to rotate it or move your hand toward the camera to change depth. |
| Touch thumb, index and middle fingertips together | Grab the whole model. The circle turns purple. Open all three fingers to release. |
| Hold up two open palms | Move your hands apart to spread the parts. Bring them closer to close the gaps. |
| Pinch with both hands | Change the distance between your hands to resize the selection. Twist to rotate it. |
| Make a fist | Move your fist sideways or up and down to rotate the whole model. |
| Move your head | Change the viewing angle through head-coupled perspective. |

If the pinch meter stays below 100%, increase **Pinch sensitivity**. If a grab starts before your fingertips touch, lower it. If one hand disappears from the preview, move a little farther from the camera.

## Screen recording

[Watch the demo with English controls (MP4, 1 min 20 sec)](https://tomascortes.github.io/azur-web/azur-demo.mp4) or [download the original recording (MOV, 347 MB)](https://github.com/tomascortes/azur-web/releases/download/demo-2026-12-15/azur-original.mov). The [English MP4](media/azur-demo.mp4) overlays translated controls on the recording and keeps the original hand movements and audio. The original shows the Spanish interface.

## Mouse and keyboard

| Control | Action |
| --- | --- |
| M, then drag | Move the whole model. Press M again to return to rotation. |
| F | Center the visible parts and fit them on screen. |
| Drag the background | Rotate the whole model. |
| Click a part, then drag it | Rotate the selected part. |
| Shift-drag | Move a part. |
| Alt-drag vertically (Option on Mac) | Change depth. |
| Scroll / Shift-scroll | Zoom / resize the selection. |
| Double-click / I | Isolate the selected part or show all parts. |
| Esc | Select the whole model. |
| E / R | Toggle part spacing / reassemble. |
| X / 0 | Toggle X-ray / reset the view. |
| C / ? | Toggle the camera / open the guide. |

## Blender models, privacy and limits

- Export from Blender as **glTF Binary (.glb)** with one object per part. Use static meshes, embed all resources and turn off Draco compression. AZUR renders the geometry as a blue hologram. Edits last until you reload or switch models.
- The included models have custom layouts for the exploded view. Other models spread radially. The viewer accepts up to 80 MB, 1,000 parts and 1.2 million triangles. Performance depends on your device.
- Camera access requires HTTPS or a secure local origin such as localhost. AZUR estimates head and hand depth from a single camera and processes frames in your browser. It never records or uploads them. Click **Stop camera** to end tracking.
- The armor is an unofficial interpretation created for this demo. Iron Man belongs to its respective rights holders. This project is unaffiliated with Marvel.

## Run locally

With Node.js 22.12 or later and npm installed, run these commands in the project directory.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. On macOS, you can also run **Open Azur.command**. If the build is missing, the launcher installs dependencies and builds the app before serving it.

On the first run, the setup script downloads two Google MediaPipe models, verifies their SHA-256 hashes and copies the WebAssembly files from the npm package. The app then serves these resources locally. It requires no API keys or remote inference server.

## Build and test

```sh
npm test
npm run build
npm run preview
```

To host the screen recording alongside the viewer, copy `media/azur-demo.mp4` into `dist/` after building. To deploy, serve the contents of `dist/` over HTTPS with the `application/wasm` MIME type for WebAssembly files. The tests use synthetic tracking landmarks and the actual meshes. Check physical camera tracking on your device.

AZUR uses [Three.js](https://threejs.org/) for mesh loading, picking and projection, a custom CPU rasterizer on Canvas 2D for the holographic effect, and MediaPipe’s [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) and [Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) for tracking.
