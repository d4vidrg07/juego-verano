# Verano Costero — juego 3D de exploración con estética PS2

Juego de exploración tranquila en el navegador (Three.js + TypeScript + Vite), inspirado en
postales veraniegas costeras de la era PS2. Todo se genera en código: geometría low-poly,
texturas procedurales en `<canvas>`, shaders GLSL de agua y cielo, y audio sintetizado con
Web Audio (sin archivos externos).

## Jugar

- **Sin instalar nada:** abre `juego-verano.html` en el navegador (es un único archivo con todo dentro).
- **Desarrollo:** `npm install` y `npm run dev`.
- **Compilar:** `npm run build` → genera `dist/index.html` autocontenido.

## Controles

| Tecla | Acción |
| --- | --- |
| `WASD` / flechas | andar (Shift: trotar) |
| `Espacio` | saltar / emerger al nadar |
| Ratón (clic para capturar) / `Q`·`E` | girar la cámara (`E` interactúa si hay algo cerca) |
| `V` | 3.ª / 1.ª persona |
| `1`–`5` | cámaras postales de la región |
| `E` | interactuar: sentarse, máquina expendedora, ferry… |
| `C` / `Tab` | hacer foto (postal) / abrir álbum |
| `T` | Día → Atardecer (festival) → Noche (konbini) |
| `P` | resolución PS2 480p / PS2 alta / HD |
| `M` | silenciar |

## Regiones

1. **Costa de Shonan (Japón)** — completa: apeadero con tren animado, konbini, washitsu con
   sandía, ventilador y fūrin, santuario con festival Natsumatsuri, carretera litoral y muelle del ferry.
2. **Bahía oriental (Hong Kong / Taiwán)** — terminal de ferry, marisquería con farolillos,
   calle tong lau con ropa tendida, templo con baniano y cala del socorrista.
3. **Isla mediterránea** — bahía en herradura con tortuga, puerto de barcas, plaza con fuente,
   pueblo encalado, faro y terraza sobre el acantilado.
4. **Florida** — manantial con cachorro y columpio, tienda de cebo, motel con piscina e iguana,
   casas sobre pilotes y muelle con pelícanos, área de picnic con ardilla.

Se viaja entre regiones con el ferry verde y blanco (`E` en el muelle, luego `1`–`4`).

## Estructura

```
src/main.ts                     bucle principal y entrada
src/engine/retroRenderer.ts     render a baja resolución + bloom + dithering Bayer
src/shaders/                    agua (cáusticas, espuma, destellos) y cielo (FBM, estrellas)
src/textures/                   texturas procedurales
src/systems/                    jugador, ciclo de luz, interacciones
src/audio/ps2AudioEngine.ts     música generativa, ambientes y efectos
src/world/                      gestor de regiones, props y las 4 regiones
```
