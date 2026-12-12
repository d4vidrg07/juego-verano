# Juego estética verano PS2

## Contexto
- Juego 3D en el navegador con Three.js + Vite.
- La estética está descrita en `descripcion-gemini.md` y en las imágenes de `referencias/`. Léelos antes de diseñar nada visual.
- Objetivo: mundo explorable con personaje en tercera persona, estilo PS2 remasterizado (cielo azul saturado, agua turquesa brillante, bloom, sitios vacíos y tranquilos).

## Forma de trabajar
- Empezar siempre por lo mínimo jugable y crecer por pasos pequeños.
- Usar assets gratuitos CC0 (Quaternius, Kenney, itch.io) e indicar de dónde sale cada uno.
- Antes de un cambio grande, explicar el plan en pocas líneas.

## Git
- Commits en español, cortos y descriptivos.
- No añadir líneas Co-Authored-By ni enlaces de sesión en commits ni pull requests. El autor es d4vidrg07.

- ## Alcance del primer prototipo
- Zona: estación de tren junto al mar (ver `referencias/`).
- El personaje solo camina, no corre ni salta (el ritmo de pasos debe cuadrar con el sonido).
- Interacción con la máquina expendedora: al acercarse aparece un aviso ("E: comprar lata"); al pulsar, el personaje compra una lata y suena `audio/sfx/opening_soda_cane.mp3`.
- Sin objetivos ni historia de momento: solo pasear.
