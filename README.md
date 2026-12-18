# Verano Costero

**▶ Jugar / Play:** https://d4vidrg07.github.io/juego-verano/

[Español](#español) · [English](#english)

---

## Español

### Juego 3D de exploración con estética PS2

Juego de exploración tranquila en el navegador (Three.js + TypeScript + Vite), inspirado en
postales veraniegas costeras de la era PS2. Todo se genera en código: geometría low-poly,
texturas pintadas a mano de forma procedural en `<canvas>`, shaders GLSL de agua y cielo, y
efectos de sonido sintetizados con Web Audio. El único recurso externo es la canción del juego.

### Jugar

- **Sin instalar nada:** entra en https://d4vidrg07.github.io/juego-verano/ o abre `juego-verano.html` en el navegador (es un único archivo con todo dentro).
- **Desarrollo:** `npm install` y `npm run dev`.
- **Compilar:** `npm run build` → genera `dist/index.html` autocontenido.

### Controles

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
| `P` | resolución: PS2 480p suavizado / PS2 HD Remaster / PS2 Retro pixelado |
| `M` | silenciar |
| `H` | mostrar / ocultar controles |

### Regiones

1. **Costa de Shonan (Japón)** — completa: apeadero con tren animado, konbini, washitsu con
   sandía, ventilador y fūrin, santuario con festival Natsumatsuri, canal de piedra con carpas koi
   y casas machiya, carretera litoral y muelle del ferry.
2. **Bahía oriental (Hong Kong / Taiwán)** — terminal de ferry, marisquería con farolillos,
   calle tong lau con ropa tendida, templo con baniano y cala del socorrista.
3. **Isla mediterránea** — bahía en herradura con tortuga, puerto de barcas, plaza con fuente,
   pueblo encalado, faro y terraza sobre el acantilado.
4. **Florida** — manantial con cachorro y columpio, tienda de cebo, motel con piscina e iguana,
   casas sobre pilotes y muelle con pelícanos, área de picnic con ardilla.

Se viaja entre regiones con el ferry verde y blanco (`E` en el muelle, luego `1`–`4`).

### Estructura

```
src/main.ts                     bucle principal y entrada
src/engine/retroRenderer.ts     render a 480p + bloom + gradación de color
src/shaders/                    agua (cáusticas, espuma, destellos), cielo y terreno
src/textures/                   texturas pintadas de forma procedural
src/systems/                    jugador, ciclo de luz, interacciones
src/audio/ps2AudioEngine.ts     música, ambientes y efectos
src/world/                      gestor de regiones, props y las 4 regiones
```

---

## English

### A 3D exploration game with a PS2 look

A relaxed exploration game that runs in the browser (Three.js + TypeScript + Vite), inspired by
summer seaside postcards from the PS2 era. Everything is generated in code: low-poly geometry,
procedurally hand-painted `<canvas>` textures, GLSL water and sky shaders, and sound effects
synthesized with Web Audio. The only external asset is the game's song.

### Play

- **No install needed:** go to https://d4vidrg07.github.io/juego-verano/ or open `juego-verano.html` in your browser (a single self-contained file).
- **Development:** `npm install` and `npm run dev`.
- **Build:** `npm run build` → outputs a self-contained `dist/index.html`.

### Controls

| Key | Action |
| --- | --- |
| `WASD` / arrow keys | walk (Shift: jog) |
| `Space` | jump / surface while swimming |
| Mouse (click to capture) / `Q`·`E` | rotate the camera (`E` interacts when something is nearby) |
| `V` | 3rd / 1st person |
| `1`–`5` | the region's postcard cameras |
| `E` | interact: sit, vending machine, ferry… |
| `C` / `Tab` | take a photo (postcard) / open the album |
| `T` | Day → Sunset (festival) → Night (konbini) |
| `P` | resolution: smooth PS2 480p / PS2 HD Remaster / pixelated PS2 Retro |
| `M` | mute |
| `H` | show / hide controls |

### Regions

1. **Shonan coast (Japan)** — complete: seaside station with an animated train, konbini, washitsu
   with watermelon, electric fan and fūrin wind chime, shrine with a Natsumatsuri festival, stone
   canal with koi carp and machiya houses, coastal road and ferry pier.
2. **Eastern bay (Hong Kong / Taiwan)** — ferry terminal, seafood restaurant with lanterns,
   tong lau street with hanging laundry, temple with a banyan tree and lifeguard cove.
3. **Mediterranean island** — horseshoe bay with a sea turtle, fishing-boat harbour, square with
   a fountain, whitewashed village, lighthouse and clifftop terrace.
4. **Florida** — spring with a puppy and a rope swing, bait shop, motel with a pool and an iguana,
   stilt houses and a pier with pelicans, picnic area with a squirrel.

Travel between regions on the green-and-white ferry (`E` at the pier, then `1`–`4`).

### Project structure

```
src/main.ts                     main loop and entry point
src/engine/retroRenderer.ts     480p rendering + bloom + color grading
src/shaders/                    water (caustics, foam, sparkles), sky and terrain
src/textures/                   procedurally painted textures
src/systems/                    player, lighting cycle, interactions
src/audio/ps2AudioEngine.ts     music, ambience and sound effects
src/world/                      region manager, props and the 4 regions
```
