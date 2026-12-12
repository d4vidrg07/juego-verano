# Documento Técnico de Recreación Visual y Sonora (Three.js)

## 1. RESUMEN GENERAL

### Ambiente, emoción y época que evocan

* **Atmósfera general:** Los cuatro vídeos conforman una antología de postales tridimensionales centradas en el verano costero, la calma estival y la nostalgia contemplativa ("*liminal summer nostalgia*"). Casi todas las escenas transcurren a plena luz del sol bajo cielos intensamente azules y mares vibrantes, con dos excepciones puntuales en el primer vídeo que muestran el anochecer y la noche cálida iluminada por farolillos y neones de tienda.
* **Carga emocional:** Transmiten serenidad, quietud vacacional, melancolía dulce y sensación de pausa en el tiempo. El mundo está prácticamente despoblado de presencia humana (solo se distingue una silueta solitaria en un festival nocturno), dejando el protagonismo a la arquitectura cotidiana, el agua brillante, la brisa en la ropa tendida y pequeños animales en reposo o movimiento pausado.
* **Época evocada:** Finales de los años 90 y principios de los 2000, tanto por la estética visual como por los elementos diegéticos (coches familiares con paneles de madera de los años 80–90, ventiladores domésticos retro, máquinas expendedoras tradicionales, teléfonos públicos rojos y ausencia total de elementos contemporáneos como smartphones o arquitectura futurista).
* **Estructura temática de los vídeos:**
* **Vídeo 1 (`video_1.mp4` — 12.583 s, relación de aspecto 4:3):** Costa rural/residencial de Japón en verano (tren costero, tienda *konbini* de noche, festival *natsumatsuri*, carretera litoral y habitación tradicional *washitsu*).
* **Vídeo 2 (`video_2.mp4` — 15.000 s, relación de aspecto 1:1):** Ciudad portuaria e islas de Asia Oriental estilo Hong Kong / Taiwán (terminal de ferry, muelle de mariscos con farolillos rojos, calle estrecha en pendiente con edificios densos, cala selvática, mirador isleño y templo chino junto a un baniano).
* **Vídeo 3 (`video_3.mp4` — 15.000 s, relación de aspecto 1:1):** Pueblo costero mediterráneo / cicládico estilizado (cala con tortuga marina y faro, terraza sobre acantilado, canal con casas cúbicas pastel y puentes colgantes, dársena de barcas de pesca, plaza con fuente monumental y vista aérea desde un faro).
* **Vídeo 4 (`video_4.mp4` — 15.000 s, relación de aspecto 1:1):** Costa y humedales de Florida / sur de Estados Unidos (manantial con cachorro y columpio, interior de tienda de cebo vivo, motel retro con piscina e iguana, casas de playa sobre pilotes, muelle de madera con pelícanos y área de picnic con coche familiar y ardilla).



### Estilo visual y referencias de hardware / época de videojuegos

* **Generación de consolas de referencia:** Estética híbrida entre **PlayStation 1 (PS1) de gama alta**, **Sega Dreamcast** y **Nintendo GameCube / PlayStation 2 temprana** (aprox. 1998–2002). Evoca directamente juegos como *Boku no Natsuyasumi* (PS1/PS2), *Super Mario Sunshine* (GameCube, especialmente el Vídeo 3), *Shenmue* (Dreamcast, especialmente el Vídeo 2) y *Afrika / Endless Ocean* o fondos prerrenderizados de JRPG de finales de los 90.
* **Rasgos técnicos que lo hacen reconocible:**
* **Baja resolución nativa / pixelado visible:** El renderizado final presenta bordes ligeramente dentados (sin *antialiasing* moderno o con muestreo *nearest-neighbor* / resolución interna baja tipo 320×240 o 480×360 reescalada), dando una textura táctil y granulada a los bordes de los polígonos y cables.
* **Geometría *low-poly* limpia:** Modelos 3D con conteo poligonal moderado-bajo (cilindros de 8 a 12 caras en postes, pilotes y faros; cubos biselados en edificios; vegetación construida con planos cruzados o grupos de hojas recortadas con canal alfa).
* **Texturas pictóricas y saturación elevada:** Texturas difusas con detalles pintados a mano y contraste marcado, combinadas con una paleta cromática muy saturada en cielos (azul cobalto profundo) y aguas (turquesa eléctrico y azul marino).
* **Shaders de agua estilizados:** Uso muy marcado de tres recursos visuales en el agua: (1) textura de cáusticas blancas animadas proyectadas sobre el fondo en zonas poco profundas, (2) partículas/destellos especulares blancos puntuales y brillantes (*sparkles*) titilando sobre la superficie del mar, y (3) bandas de espuma blanca en las orillas y alrededor de pilotes o rocas.



---

## 2. ESCENA POR ESCENA

### VÍDEO 1 (`video_1.mp4` — 12.583 s, formato 4:3)

#### Escena 1.1 — Apeadero de tren costero junto a la playa

* **Marca de tiempo y vídeo:** `00:00.000 – 00:02.499` (`video_1.mp4`).
* **Lugar y región:** Estación ferroviaria costera rural/residencial en Japón (estética similar a la línea Enoden en Kamakura / costa de Shonan).
* **Objetos visibles:**
* *Primer plano e izquierda-centro:* Andén elevado estrecho de hormigón gris con franja amarilla táctil cerca del borde derecho y barandilla blanca con postes verticales rojos/naranjas en el borde izquierdo; cartel rectangular azul y blanco con caracteres japoneses (ilegibles por resolución) fijado a la barandilla inferior izquierda.
* *Sobre el andén (centro-izquierda):* Marquesina de madera marrón oscuro con cubierta a dos aguas de tejas oscuras, banco de madera oscuro debajo y una máquina expendedora roja luminosa adosada a la estructura.
* *Centro (diagonal desde abajo-centro hacia arriba-centro):* Vía única de tren sobre lecho de balasto marrón-grisáceo con traviesas oscuras y dos raíles metálicos que curvan hacia la derecha en el fondo.
* *Centro-fondo (sobre la vía):* Tren de cercanías japonés de dos vagones (carrocería verde oliva oscuro con franja horizontal crema/amarilla y techo gris) alejándose por la curva hacia el fondo.
* *Izquierda (detrás del andén):* Grupo de viviendas japonesas de 1 y 2 pisos con fachadas beige, amarillo ocre, blanco y madera marrón; tejados inclinados de tejas gris pizarra, verde azulado y terracota; ventanas correderas oscuras y balcones. Una bicicleta azul aparcada junto a la pared de la casa en primer plano izquierdo.
* *Parte superior y lateral de la vía:* Postes metálicos de catenaria con crucetas y cables eléctricos negros cruzando en diagonal la mitad superior del encuadre.
* *Derecha (bajo el nivel de la vía):* Muro de contención inclinado de mampostería de piedra gris; debajo, franja de playa de arena beige con rocas oscuras dispersas, dos espigones estrechos de hormigón adentrándose en el mar al fondo, y el océano azul a la derecha.


* **Arquitectura:** Casas tradicionales y residenciales japonesas de 1–2 plantas con cubiertas inclinadas de teja cerámica (*kawara*) en gris oscuro y verde azulado; marquesina de estación con carpintería tradicional de madera.
* **Vegetación:** Colina densamente cubierta de árboles frondosos de copa verde oscuro al fondo izquierdo detrás de las casas; pequeños arbustos verdes junto a la vía y el muro de piedra.
* **Agua:** Azul cobalto intenso en mar abierto, degradando a turquesa verdoso claro en la zona poco profunda junto a la arena; línea irregular de espuma blanca rompiendo en la orilla y pequeños brillos especulares.
* **Cielo:** Azul saturado arriba que degrada a celeste claro en el horizonte, con grandes nubes cúmulos blancas esponjosas de base gris-azulada ocupando el cuadrante superior derecho.
* **Iluminación:** Pleno día soleado de verano (mediodía / primeras horas de la tarde). Luz solar desde arriba a la derecha; sombras cortas y nítidas proyectadas hacia la izquierda; sin niebla.
* **Movimiento:** El tren de dos vagones circula suavemente alejándose hacia el fondo; las olas y la espuma blanca en la playa derecha oscilan de forma pausada; el resto permanece estático.
* **Cámara:** Plano general en picado suave desde una altura de ~6–8 m (perspectiva de pasarela elevada), lente angular media, fija.
* **Transición:** Corte seco (`00:02.500`) a la Escena 1.2.
* **Sonido:** Música instrumental lo-fi con guitarra eléctrica limpia melodiosa, teclado eléctrico cálido, bajo suave y percusión lenta; sin efectos de sonido diegéticos.

#### Escena 1.2 — Tienda de conveniencia (*konbini*) costera de noche

* **Marca de tiempo y vídeo:** `00:02.500 – 00:04.999` (`video_1.mp4`).
* **Lugar y región:** Carretera litoral nocturna en Japón.
* **Objetos visibles:**
* *Izquierda (primer plano y plano medio):* Tienda de conveniencia (*konbini*) ubicada en la planta baja de una casa japonesa de dos pisos (tejado oscuro a dos aguas, ventana corredera superior con luz interior cálida tenue). La tienda tiene marquesina luminosa horizontal con franjas naranja, amarillo y rojo (sin texto legible), escaparate acristalado muy iluminado con estanterías llenas de artículos, puerta corredera de cristal, felpudo verde en el umbral, dos expositores bajos de revistas fuera a la izquierda y una máquina expendedora roja luminosa pegada al lateral derecho.
* *Centro-izquierda (junto al local):* Tótem luminoso vertical de pie con paneles amarillos y rojos (texto japonés borroso), pequeño cono de tráfico rojo, valla metálica baja con jardineras verdes y señal circular de tráfico vista por detrás.
* *Primer plano inferior y centro-derecha:* Carretera asfaltada gris oscuro de dos carriles con línea central amarilla discontinua, marca vial blanca en forma de rombo (`◇`) en el carril izquierdo, quitamiedos metálicos blancos a ambos lados y extremo superior de una señal triangular roja/blanca en el borde inferior izquierdo.
* *Centro:* Árbol frondoso alto de copa verde muy oscuro junto a la tienda.
* *Parte superior:* Tres postes eléctricos con transformadores grises y múltiples cables negros cruzando horizontalmente el cielo.
* *Fondo derecho:* Malecón de hormigón gris claro bordeando el mar oscuro nocturno y silueta oscura de un cabo al fondo izquierdo.


* **Arquitectura:** Edificio mixto japonés de dos plantas (planta baja comercial con frente acristalado y rótulo retroiluminado; planta superior residencial tradicional con tejas oscuras).
* **Vegetación:** Un árbol frondoso grande en sombra nocturna junto al *konbini*; setos bajos verdes detrás del quitamiedos inferior derecho.
* **Agua:** Mar nocturno en azul marino muy oscuro con sutiles ondas azuladas junto al malecón, sin espuma brillante.
* **Cielo:** Cielo nocturno azul cobalto oscuro salpicado de pequeños puntos blancos (estrellas) y grandes nubes cúmulos nocturnas iluminadas en tonos azul grisáceo claro y sombra azul medio.
* **Iluminación:** Noche despejada con luz ambiental azulada de luna que ilumina suavemente nubes, asfalto y mar, en fuerte contraste con la luz artificial cálida/blanca intensa del escaparate del *konbini*, su marquesina naranja-amarilla y la máquina expendedora roja.
* **Movimiento:** Prácticamente estática; ondulación muy sutil en el agua nocturna y leve brillo estable en las luces artificiales.
* **Cámara:** Plano general en picado suave desde altura media (~4–5 m), lente angular media, fija.
* **Transición:** Corte seco (`00:05.000`) a la Escena 1.3.
* **Sonido:** Continúa sin interrupción la misma pista musical lo-fi; sin efectos sonoros.

#### Escena 1.3 — Festival de verano (*Natsumatsuri*) frente a santuario sintoísta

* **Marca de tiempo y vídeo:** `00:05.000 – 00:07.499` (`video_1.mp4`).
* **Lugar y región:** Plaza de acceso a un santuario costero en Japón durante un festival de verano al anochecer.
* **Objetos visibles:**
* *Centro-fondo:* Gran puerta *Torii* tradicional pintada de rojo bermellón/naranja intenso con dintel superior negro, situada sobre una escalinata de piedra gris claro, flanqueada por dos estandartes verticales blancos con caracteres rojos y dos faroles pequeños.
* *Centro (flanqueando el pasillo central hacia las escaleras):* Dos hileras enfrentadas de puestos de feria (*yatai*) con toldos a rayas de colores (amarillo/blanco, naranja/blanco, azul/blanco, verde claro/blanco, rojo/blanco) e iluminación interior cálida.
* *Sobre los puestos:* Guirnaldas aéreas de farolillos de papel (*chōchin*) de color naranja-amarillo cálido encendidos, tendidas horizontal y diagonalmente.
* *Primer plano inferior izquierdo:* Estanque/puesto rectangular azul claro lleno de agua con pececillos naranjas nadando (juego tradicional de *kingyo-sukui*), rodeado por una cerca baja de madera clara.
* *Primer plano inferior centro:* Un puesto adicional con toldo a rayas rojas y blancas y una bicicleta azul aparcada a su derecha.
* *Figura humana (centro-izquierda):* De pie en el pasillo central junto al puesto de toldo blanco se distingue una figura humana estilizada/silueteada con ropa oscura y parte superior clara (única figura humana en los cuatro vídeos).
* *Alrededores:* Cuatro casas tradicionales japonesas de dos plantas con paredes de madera marrón o beige y tejados de tejas gris azulado enmarcando la plaza; cables negros cruzando en primer plano inferior.
* *Fondo superior:* Franja de árboles verde oscuro y esquina de mar azul oscuro arriba a la derecha.


* **Arquitectura:** Arquitectura tradicional japonesa (casas de madera con tejados *kawara* gris azulado, escalinata de piedra y puerta *Torii* sintoísta).
* **Vegetación:** Árboles frondosos de copa densa verde oscuro en la parte superior izquierda y derecha detrás de las casas.
* **Agua:** Estanque rectangular azul turquesa en primer plano izquierdo con pececillos naranjas; franja de mar azul oscuro en la esquina superior derecha.
* **Cielo:** No visible (encuadre cerrado por la vegetación y el mar al fondo).
* **Iluminación:** Crepúsculo / primera hora de la noche con ambiente azulado frío en los tejados y árboles, contrastado por la intensa iluminación cálida dorada-naranja de los farolillos *chōchin* y los puestos iluminados.
* **Movimiento:** Pececillos naranjas nadando dentro del tanque azul; leve oscilación en los farolillos y movimiento mínimo en la figura central.
* **Cámara:** Plano general en picado pronunciado (~45° hacia abajo, vista aérea elevada desde ~10–12 m de altura), lente normal-angular, fija.
* **Transición:** Corte seco (`00:07.500`) a la Escena 1.4.
* **Sonido:** Continúa la pista musical lo-fi; sin efectos sonoros.

#### Escena 1.4 — Carretera costera curva junto a la playa y promontorio verde

* **Marca de tiempo y vídeo:** `00:07.500 – 00:09.999` (`video_1.mp4`).
* **Lugar y región:** Carretera litoral en Japón (estética Ruta 134 en Kamakura / Enoshima).
* **Objetos visibles:**
* *Primer plano e izquierda-centro:* Carretera asfaltada gris oscuro de dos carriles curvando suavemente hacia la derecha, con línea central amarilla continua, líneas blancas laterales y una línea blanca transversal en el carril izquierdo.
* *Bordes de la vía:* Quitamiedos metálicos blancos a izquierda y derecha; señal triangular naranja/amarilla y poste con franjas rojas y blancas en el borde izquierdo; señal circular roja más adelante junto a la curva; postes eléctricos de hormigón con cables negros cruzando hacia la derecha.
* *Izquierda (plano medio):* Casa residencial japonesa de dos plantas con fachada beige/crema, detalles en marrón oscuro, tejado inclinado de tejas gris oscuro, balcón de madera en el piso superior y pequeño jardín con césped verde.
* *Centro-fondo:* Colina redondeada cubierta de bosque verde oscuro al fondo.
* *Derecha:* Muro de contención curvo de hormigón gris beige; playa de arena dorada con rocas oscuras agrupadas junto al muro, hierba verde creciendo en la arena, mar azul-turquesa rompiendo con espuma blanca y un promontorio rocoso coronado de árboles densos verde oscuro al fondo derecho.


* **Arquitectura:** Vivienda unifamiliar japonesa contemporánea de dos pisos con estuco crema, carpintería marrón y teja oscura.
* **Vegetación:** Colina boscosa verde oscura al fondo y sobre el cabo derecho; césped verde brillante junto a la casa izquierda y matas de hierba en la arena derecha.
* **Agua:** Azul cobalto intenso en el horizonte derecho, degradando a turquesa vibrante cerca de las rocas y la arena, con línea de espuma blanca en la orilla.
* **Cielo:** Azul brillante arriba degradando a celeste claro, ocupado en un 50% por grandes nubes cúmulos blancas esponjosas con sombras gris-azuladas en su base.
* **Iluminación:** Pleno sol de verano (media mañana / mediodía), luz directa desde arriba-derecha, sombras bien definidas sobre el asfalto y la fachada de la casa.
* **Movimiento:** Olas y espuma en la playa derecha oscilando suavemente; resto de la escena estática.
* **Cámara:** Plano general a nivel de calle (~2.5–3 m de altura), lente angular, fija.
* **Transición:** Corte seco (`00:10.000`) a la Escena 1.5.
* **Sonido:** Continúa la pista musical lo-fi; sin efectos sonoros.

#### Escena 1.5 — Interior de habitación tradicional (*washitsu*) con vistas al mar y sandía

* **Marca de tiempo y vídeo:** `00:10.000 – 00:12.583` (`video_1.mp4`).
* **Lugar y región:** Interior de una vivienda tradicional japonesa frente a la playa en verano.
* **Objetos visibles:**
* *Primer plano interior:* Suelo de tatami verde-amarillento claro con ribetes oscuros; dos cojines cuadrados azules (*zabuton*) flanqueando una mesa baja de madera oscura barnizada (*chabudai*).
* *Sobre la mesa baja:* Plato blanco con una rodaja grande de sandía roja con pepitas negras y dos trozos de fruta amarilla/naranja, junto a un vaso cilíndrico blanco a la izquierda.
* *Izquierda (primer plano):* Ventilador de pie retro de plástico crema/amarillo pálido con base azul claro, rejilla protectora gris y aspas azul turquesa girando.
* *Marco de la estancia:* Puertas correderas *shōji* (marco de madera y papel translúcido blanco) abiertas a izquierda y derecha; dintel superior de madera con cuadro caligráfico japonés apaisado (caracteres negros sobre fondo crema); colgando del alero exterior izquierdo, un carillón de viento de cristal/metal (*fūrin*) con tira de papel colgante.
* *Terraza exterior (*engawa*):* Tablones de madera envejecida al sol y un par de sandalias rojas en el suelo a la derecha.
* *Paisaje exterior (plano medio y fondo):* Dos casas japonesas tradicionales de tejado oscuro a la izquierda, vía férrea en diagonal con postes y cables eléctricos, playa de arena dorada, mar azul brillante con pequeñas embarcaciones lejanas y cielo azul con grandes cúmulos blancos.


* **Arquitectura:** Habitación tradicional japonesa *washitsu* con tatami, paneles *shōji* y terraza de madera *engawa*; viviendas costeras japonesas tradicionales en el exterior.
* **Vegetación:** Colina verde oscura en el extremo derecho del paisaje exterior y pequeños arbustos junto a las casas.
* **Agua:** Mar azul brillante en el fondo central-izquierdo con banda de espuma blanca en la playa.
* **Cielo:** Azul intenso con una gran nube cúmulo blanca centrada en la abertura de la terraza.
* **Iluminación:** Luz solar veraniega intensa en el exterior que contrasta con la penumbra fresca del interior de la habitación iluminada por luz difusa reflejada.
* **Movimiento:** Las aspas azules del ventilador giran de forma continua; la tira de papel del *fūrin* oscila suavemente con la brisa; las olas del fondo rompen ligeramente en la orilla.
* **Cámara:** Plano medio-general desde el interior a ras de tatami (~1 m de altura), lente angular media, fija.
* **Transición:** Fin del `video_1.mp4`.
* **Sonido:** Cierre del bucle musical lo-fi; sin efectos sonoros.

---

### VÍDEO 2 (`video_2.mp4` — 15.000 s, formato 1:1)

#### Escena 2.1 — Terminal de ferry y bahía con veleros

* **Marca de tiempo y vídeo:** `00:00.000 – 00:02.499` (`video_2.mp4`).
* **Lugar y región:** Puerto isleño en bahía de Asia Oriental (estilo islas periféricas de Hong Kong como Cheung Chau / Lamma o Taiwán).
* **Objetos visibles:**
* *Centro-derecha:* Muelle rectangular de hormigón con cubierta plana azul oscuro sostenida por columnas negras y pilotes con defensas negras; atracado a su izquierda hay un ferry de pasajeros de dos cubiertas con casco verde oscuro, superestructura blanca y techo verde.
* *Izquierda y centro-fondo:* Cuatro veleros blancos de un mástil navegando dispersos por la bahía.
* *Esquina inferior derecha:* Ladera rocosa marrón-grisácea con vegetación verde arriba, desde cuya base parte una estela curva de espuma blanca junto al ferry.
* *Fondo derecho:* Península verde arbolada con un pueblo costero de casas bajas de colores pastel (azul, naranja, blanco) junto a la playa.
* *Parte inferior izquierda:* Gran parche ovalado de destellos especulares blancos del sol sobre el agua.


* **Arquitectura:** Terminal de ferry funcional con marquesina metálica azul; pueblo costero lejano de edificaciones bajas agrupadas.
* **Vegetación:** Colinas cubiertas de bosque subtropical verde brillante y medio-oscuro al fondo derecho y en la esquina inferior derecha.
* **Agua:** Azul marino profundo y saturado con textura de pequeñas olas rizadas, estela de espuma blanca detrás del ferry y parche intenso de destellos solares blancos en primer plano izquierdo.
* **Cielo:** Azul intenso con nubes cúmulos blancas vaporosas y resplandor solar blanco parcialmente visible en el borde superior izquierdo.
* **Iluminación:** Sol alto y brillante en la parte superior izquierda (contraluz parcial) generando fuertes destellos especulares en el agua.
* **Movimiento:** El ferry avanza/maniobra lentamente dejando estela blanca; los veleros se desplazan muy despacio; los destellos solares sobre el agua titilan continuamente.
* **Cámara:** Plano general aéreo desde una colina elevada (~20–30 m de altura), lente normal, fija.
* **Transición:** Corte seco (`00:02.500`) a la Escena 2.2.
* **Sonido:** Misma pista musical lo-fi instrumental; sin efectos sonoros.

#### Escena 2.2 — Muelle de pescadores y marisquería al aire libre con farolillos rojos

* **Marca de tiempo y vídeo:** `00:02.500 – 00:04.999` (`video_2.mp4`).
* **Lugar y región:** Pueblo pesquero y muelle comercial en Hong Kong (estilo Tai O / Lei Yue Mun) o Taiwán.
* **Objetos visibles:**
* *Primer plano inferior derecho:* Dos cubetas rectangulares de plástico azul brillante llenas de agua con numerosos peces naranjas/dorados visibles en su interior.
* *Centro (en diagonal):* Muelle largo de hormigón gris con bolardos pequeños amarillos/negros en el borde izquierdo; a lo largo del paseo se alinean unas 6–7 mesas redondas plegables blancas rodeadas de taburetes de plástico apilables de colores vivos (rojo, amarillo, azul cian, verde).
* *Derecha (en diagonal):* Hilera de construcciones portuarias de dos pisos con planta baja de persianas metálicas enrollables pintadas de azul, verde y gris, segunda planta de tablones de madera envejecida gris-marrón con ventanas cuadradas oscuras y tejados inclinados.
* *Colgando de los aleros:* Fila de 6 farolillos tradicionales chinos redondos de color rojo vivo con franjas y borlas doradas.
* *Izquierda (en el agua):* Lancha motora blanca con cabina central amarrada junto al muelle y un muelle largo de madera sobre pilotes al fondo.


* **Arquitectura:** Construcciones vernáculas portuarias de madera envejecida y persianas metálicas de colores.
* **Vegetación:** Colina verde arbolada en el fondo izquierdo cerrando la bahía.
* **Agua:** Azul cobalto profundo a la izquierda con abundantes destellos blancos de sol reflejados en la superficie ondulada.
* **Cielo:** Azul cobalto intenso con nubes blancas esponjosas y disco solar blanco brillante en la esquina superior izquierda.
* **Iluminación:** Luz solar directa muy intensa desde arriba a la izquierda que ilumina de lleno el muelle y crea fuertes destellos especulares en el mar y sombras bajo las mesas y aleros.
* **Movimiento:** Destellos especulares del agua titilando; peces naranjas moviéndose dentro de las cubetas azules; suave balanceo de la lancha amarrada.
* **Cámara:** Plano general en perspectiva diagonal desde altura media (~3.5–4 m), lente angular, fija.
* **Transición:** Corte seco (`00:05.000`) a la Escena 2.3.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 2.3 — Calle urbana estrecha en pendiente hacia el mar (*tong lau*)

* **Marca de tiempo y vídeo:** `00:05.000 – 00:07.499` (`video_2.mp4`).
* **Lugar y región:** Barrio residencial denso costero estilo Hong Kong (como Kennedy Town / Sai Wan).
* **Objetos visibles:**
* *Izquierda y derecha:* Dos edificios residenciales antiguos de varias plantas (5–6 pisos visibles) de hormigón gris desgastado con manchas de humedad, balcones corridos con barandillas metálicas, aparatos exteriores de aire acondicionado y abundante ropa tendida de colores (camisetas y toallas blancas, rojas, azules, amarillas) colgando fuera de los balcones.
* *Centro-inferior:* Calle asfaltada gris de dos sentidos descendiendo hacia el mar, con doble línea amarilla en los bordes, aceras de baldosas grises y una banda blanca transversal al final antes del malecón.
* *Sobre las aceras:* Dos árboles frondosos de copa verde intensa a mitad de la calle; en la acera derecha (primer plano), una cabina telefónica / quiosco rojo tradicional y una fila de unas 6–7 bicicletas aparcadas.
* *Fondo central:* Mar azul brillante al final de la calle con espuma blanca rompiendo en el malecón.


* **Arquitectura:** Edificios urbanos densos de hormigón visto envejecido (*tong lau*) de mediados del siglo XX con balcones estrechos y marquesinas bajas.
* **Vegetación:** Dos árboles urbanos frondosos de copa verde vibrante en las aceras.
* **Agua:** Azul cobalto brillante al fondo de la calle con banda de espuma blanca y destellos solares.
* **Cielo:** Azul marino/cobalto saturado arriba con una gran nube cúmulo blanca vertical en el centro entre ambos edificios.
* **Iluminación:** Luz solar fuerte desde arriba a la izquierda: el edificio derecho recibe luz directa, mientras que el edificio izquierdo proyecta una sombra gris-azulada nítida sobre la mitad izquierda de la calzada.
* **Movimiento:** Ropa tendida ondeando suavemente; destellos y espuma del mar al fondo.
* **Cámara:** Plano general simétrico en picado medio (~6–8 m de altura desde un paso elevado o balcón), lente normal, fija.
* **Transición:** Corte seco (`00:07.500`) a la Escena 2.4.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 2.4 — Playa virgen en media luna con torre de socorrista y selva

* **Marca de tiempo y vídeo:** `00:07.500 – 00:09.999` (`video_2.mp4`).
* **Lugar y región:** Cala tropical/subtropical aislada (islas de Hong Kong, Okinawa o sudeste asiático).
* **Objetos visibles:**
* *Centro:* Playa de arena blanca-crema curvada en forma de media luna.
* *Centro-fondo (sobre la arena):* Torre elevada de socorrista de madera pintada de blanco con techo pequeño a dos aguas.
* *Izquierda:* Mar azul oscuro con tres líneas paralelas de olas largas rompiendo en arcos blancos hacia la orilla, y un fuerte reflejo especular blanco del sol en primer plano izquierdo.
* *Fondo izquierdo:* Cabo rocoso oscuro coronado por árboles densos.
* *Primer plano derecho y margen derecho:* Vegetación selvática exuberante en tonos verde oscuro y esmeralda, con palmeras altas y árboles frondosos.


* **Arquitectura:** Únicamente la pequeña torre/caseta de socorrista de madera blanca en la arena.
* **Vegetación:** Selva costera densa con palmeras altas de tronco fino a la derecha, arbustos frondosos en primer plano derecho y bosque tropical sobre el cabo del fondo.
* **Agua:** Azul marino profundo a la izquierda, degradando a azul cobalto medio en las olas con crestas de espuma blanca paralelas y gran reflejo solar brillante en la esquina inferior izquierda.
* **Cielo:** Azul cobalto oscuro arriba con nubes cúmulos blancas y resplandor circular del sol alto en la esquina superior izquierda.
* **Iluminación:** Sol brillante en la parte superior izquierda (contraluz lateral) que ilumina la cresta de las olas y la arena blanca, dejando la ladera del cabo izquierdo en sombra profunda.
* **Movimiento:** Las olas paralelas avanzan y rompen suavemente sobre la arena; el reflejo solar en el agua titila.
* **Cámara:** Plano general elevado desde una ladera boscosa (~12–15 m de altura), ángulo picado suave, lente normal-angular, fija.
* **Transición:** Corte seco (`00:10.000`) a la Escena 2.5.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 2.5 — Mirador en cima de colina con ferry dejando estela e islas

* **Marca de tiempo y vídeo:** `00:10.000 – 00:12.499` (`video_2.mp4`).
* **Lugar y región:** Mirador elevado en isla frente a una gran ciudad costera (estilo Victoria Harbour / islas de Hong Kong).
* **Objetos visibles:**
* *Primer plano inferior:* Cima de colina cubierta de hierba verde lima/amarillenta brillante iluminada por el sol, con un sendero estrecho de tierra marrón claro serpenteando hacia la izquierda, dos árboles frondosos a la izquierda del sendero y matas de hierba alta verde-amarillenta en la esquina inferior derecha.
* *Centro-derecha (en el mar):* Ferry de pasajeros oscuro con cubierta blanca navegando de izquierda a derecha, dejando tras de sí una estela blanca recta y larga cruzando en diagonal el canal.
* *Debajo del ferry:* Gran parche circular de destellos solares blancos sobre el agua azul.
* *Plano medio-fondo:* Dos islas pequeñas verdes en forma de montículo.
* *Horizonte derecho:* Silueta azul-grisácea difusa de un skyline urbano extenso con decenas de rascacielos a lo largo de la costa lejana.


* **Arquitectura:** Ninguna en primer plano; silueta lejana de ciudad moderna con rascacielos en el horizonte derecho.
* **Vegetación:** Hierba alta y césped verde lima muy luminoso en la cima de la colina, dos árboles de copa media verde oscuro a la izquierda, y vegetación densa cubriendo las islas.
* **Agua:** Azul cobalto intenso en toda la bahía con textura de oleaje fino, estela rectilínea blanca del ferry y reflejo especular circular brillante.
* **Cielo:** Azul vivo saturado arriba degradando a celeste pálido con bruma en el horizonte, con nubes cúmulos blancas flotando a media altura.
* **Iluminación:** Pleno sol de tarde desde arriba-izquierda que ilumina con fuerza el verde lima de la hierba del primer plano y crea bruma azulada de perspectiva aérea en el horizonte urbano.
* **Movimiento:** El ferry avanza lentamente hacia la derecha alargando su estela blanca; los destellos en el mar titilan; la hierba alta del primer plano se mece levemente.
* **Cámara:** Plano general panorámico desde una cima muy elevada (~50–80 m sobre el nivel del mar), lente normal-angular, fija.
* **Transición:** Corte seco (`00:12.500`) a la Escena 2.6.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 2.6 — Templo tradicional chino en acantilado junto a un gran árbol baniano

* **Marca de tiempo y vídeo:** `00:12.500 – 00:15.000` (`video_2.mp4`).
* **Lugar y región:** Costa rocosa de China meridional / Hong Kong / Taiwán (templo costero de Tin Hau / Mazu).
* **Objetos visibles:**
* *Centro-izquierda:* Pabellón de templo tradicional chino sobre plataforma de piedra gris con tres escalones blancos; fachada roja con columnas rojas, ventanas celosía y tejado tradicional curvo de tejas vidriadas verde turquesa/esmeralda con cumbrera ornamentada.
* *Derecha:* Enorme árbol baniano (*Ficus*) de tronco grueso y retorcido, con cortinas verticales de raíces aéreas colgando desde sus ramas principales y una copa frondosa muy amplia de hojas verde oscuro que cubre toda la mitad superior derecha.
* *Base y terraza:* Explanada pavimentada con losas de piedra gris-marrón rodeada por un murete bajo de piedra; en la esquina inferior derecha asoma el tejado verde turquesa de un pabellón anexo.
* *Izquierda e inferior izquierda:* Acantilado rocoso escarpado de piedra gris-marrón cayendo hacia el mar azul profundo, donde rompen olas con espuma blanca espumosa en la base de las rocas.


* **Arquitectura:** Arquitectura tradicional religiosa china (pabellón rectangular con columnata roja, basamento de piedra y tejado curvo de teja vidriada verde turquesa).
* **Vegetación:** Gran árbol baniano centenario con raíces aéreas colgantes y copa densa verde oscuro; parches de césped verde vivo en la esquina inferior derecha.
* **Agua:** Azul cobalto oscuro a la izquierda con abundantes volutas de espuma blanca rompiendo contra la base del acantilado.
* **Cielo:** Azul intenso en la esquina superior izquierda con nubes cúmulos blancas verticales detrás del templo.
* **Iluminación:** Luz solar desde arriba-derecha que proyecta la sombra moteada de la copa del baniano sobre el pavimento de piedra de la terraza y la fachada del templo.
* **Movimiento:** Olas espumosas rompiendo continuamente contra las rocas en la parte inferior izquierda; leve movimiento en las raíces colgantes del árbol.
* **Cámara:** Plano general en picado suave (~12–15 m de altura), lente normal, fija.
* **Transición:** Fin del `video_2.mp4`.
* **Sonido:** Cierre del bucle musical lo-fi; sin efectos sonoros.

---

### VÍDEO 3 (`video_3.mp4` — 15.000 s, formato 1:1)

#### Escena 3.1 — Cala cristalina con tortuga marina, muelle y faro

* **Marca de tiempo y vídeo:** `00:00.000 – 00:02.499` (`video_3.mp4`).
* **Lugar y región:** Pueblo costero mediterráneo o isleño estilizado (Grecia / Mediterráneo con toques tropicales tipo *Super Mario Sunshine*).
* **Objetos visibles:**
* *Primer plano inferior izquierdo (bajo el agua):* Tortuga marina verde-marrón nadando sumergida en agua cristalina poco profunda, proyectando su sombra oscura sobre el fondo arenoso.
* *Primer plano derecho:* Grandes rocas redondeadas gris oscuro parcialmente sumergidas, rodeadas de abundante espuma blanca de burbujas en el agua, y un espigón corto de tablones de madera con pilotes gruesos.
* *Plano medio izquierda-centro:* Muelle largo de madera con pilotes gruesos oscuros entrando desde la izquierda; sobre él hay dos gaviotas blancas posadas y una tercera gaviota blanca con puntas de alas negras volando en la parte superior izquierda.
* *Centro-fondo (sobre promontorio rocoso):* Faro cilíndrico de franjas horizontales rojas y blancas con cúpula roja.
* *Fondo derecho (en ladera sobre cala de arena blanca):* Grupo de casitas mediterráneas de paredes blancas y tejados de colores vivos (azul cobalto y naranja terracota) rodeadas de palmeras verdes.


* **Arquitectura:** Casitas encaladas en blanco con tejados a dos aguas azul brillante y naranja; faro tradicional rojo y blanco.
* **Vegetación:** Palmeras de tronco curvo y hojas verde vivo agrupadas entre las casas de la colina derecha.
* **Agua:** Azul turquesa/cian brillante y transparente con red marcada de cáusticas blancas animadas sobre el lecho marino, espuma blanca burbujeante junto a las rocas derechas y destellos solares.
* **Cielo:** Azul cobalto muy saturado con nubes blancas suaves y redondeadas.
* **Iluminación:** Sol cenital intenso de verano; agua con alta transparencia que deja ver el fondo y la sombra de la tortuga; colores muy saturados.
* **Movimiento:** La tortuga marina nada suavemente moviendo sus aletas hacia la derecha; la gaviota superior planea/aletea lentamente en el aire; las cáusticas del agua y las burbujas de espuma ondulan y brillan continuamente.
* **Cámara:** Plano general desde altura media (~3–4 m sobre el agua), lente angular media, fija.
* **Transición:** Corte seco (`00:02.500`) a la Escena 3.2.
* **Sonido:** Misma pista musical lo-fi instrumental; sin efectos sonoros.

#### Escena 3.2 — Terraza de cafetería sobre el acantilado junto al mar

* **Marca de tiempo y vídeo:** `00:02.500 – 00:04.999` (`video_3.mp4`).
* **Lugar y región:** Pueblo costero mediterráneo (islas griegas / Santorini / Mykonos o costa italiana).
* **Objetos visibles:**
* *Izquierda (primer plano y plano medio):* Terraza semicircular de piedra/estuco blanco con balaustrada gruesa blanca apoyada sobre rocas marrón-doradas directamente encima del mar.
* *Sobre la terraza:* Dos mesas redondas blancas con dos sillas metálicas azul cobalto cada una, puerta y ventana pintadas de azul cobalto intenso, cartel azul en la pared entre ambas (texto ilegible), toldo inclinado a rayas azules y blancas sobre la puerta, limonero pequeño en maceta marrón con limones amarillos en el extremo izquierdo y buganvillas de flores magenta/púrpura trepando por el muro.
* *Centro-fondo:* Hilera de casas blancas escalonadas a lo largo de la playa de arena clara, con ventanas azules, toldos y tejados terracota.
* *Derecha:* Mar turquesa brillante con una ola grande de espuma blanca rompiendo en diagonal contra las rocas bajo la terraza.


* **Arquitectura:** Arquitectura mediterránea clásica de muros encalados en blanco puro, carpintería azul cobalto, balaustradas de piedra y toldos rayados.
* **Vegetación:** Limonero en maceta con frutos amarillos a la izquierda y buganvillas magenta/fucsia sobre los muros blancos.
* **Agua:** Turquesa cristalino con cáusticas en el fondo, intensa ola de espuma blanca rompiendo contra las rocas en primer plano centro-derecha y multitud de destellos solares blancos en el lado derecho.
* **Cielo:** Azul cobalto profundo con nubes blancas esponjosas y disco solar blanco brillante en la esquina superior derecha.
* **Iluminación:** Luz solar directa muy brillante desde arriba a la derecha (contraluz parcial sobre el mar) con alto contraste y colores muy vivos.
* **Movimiento:** La ola espumosa rompe y retrocede junto a las rocas bajo la terraza; los destellos solares sobre el mar titilan sin parar.
* **Cámara:** Plano medio-general a nivel de la terraza (~2–2.5 m de altura), lente normal-angular, fija.
* **Transición:** Corte seco (`00:05.000`) a la Escena 3.3.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 3.3 — Canal con casas cúbicas pastel y puentes colgantes de madera

* **Marca de tiempo y vídeo:** `00:05.000 – 00:07.499` (`video_3.mp4`).
* **Lugar y región:** Pueblo isleño mediterráneo/fantástico (estética cicládica mezclada con casas cúbicas de colores pastel).
* **Objetos visibles:**
* *Centro:* Canal estrecho de mar que penetra desde el fondo hacia el primer plano, con una pequeña playa de arena blanca en la orilla derecha.
* *Izquierda y derecha del canal:* Grupos de casas cúbicas de azotea plana sin tejas, esquinas suavizadas y muros lisos pintados en colores pastel vivos (blanco puro, rosa chicle, turquesa menta, azul cobalto y melocotón/salmón), con puertas y ventanas cuadradas oscuras y pequeñas macetas verdes en los umbrales.
* *Cruzando el canal (centro):* Dos puentes colgantes estrechos de tablones de madera con barandillas de cuerda conectando las casas de izquierda y derecha a la altura del primer piso.
* *Sobre las azoteas:* Tres cuerdas de tender ropa cruzando entre los edificios con prendas blancas, azules, naranjas y amarillas colgadas.


* **Arquitectura:** Arquitectura cúbica mediterránea/cicládica de muros lisos en colores pastel, azoteas planas y pasarelas colgantes de madera.
* **Vegetación:** Únicamente pequeñas macetas con arbustos verdes junto a las entradas de las casas.
* **Agua:** Azul cian/turquesa muy brillante con red de cáusticas blancas nítidas en el fondo, ola suave de espuma blanca en la arena derecha y destellos solares en la esquina inferior izquierda.
* **Cielo:** Azul cobalto intenso en la parte superior con nubes blancas suaves y disco solar blanco brillante en la esquina superior izquierda.
* **Iluminación:** Sol alto en la esquina superior izquierda iluminando intensamente las fachadas orientadas al canal y proyectando sombras suaves en los callejones laterales.
* **Movimiento:** Cáusticas del agua ondulando constantemente; espuma en la arena derecha avanzando y retrocediendo; leve balanceo de la ropa tendida.
* **Cámara:** Plano general elevado (~6–8 m de altura mirando a lo largo del canal hacia mar abierto), lente angular, fija.
* **Transición:** Corte seco (`00:07.500`) a la Escena 3.4.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 3.4 — Pequeño puerto pesquero protegido con barcas de madera de colores

* **Marca de tiempo y vídeo:** `00:07.500 – 00:09.999` (`video_3.mp4`).
* **Lugar y región:** Dársena pesquera mediterránea (islas griegas o costa italiana/española).
* **Objetos visibles:**
* *Centro:* Dársena semicircular cerrada por un espigón curvo de piedra/hormigón encalado en blanco con bolardos pequeños, dejando una bocana estrecha a la derecha por donde entra el mar.
* *Alineadas en el interior del puerto (izquierda a fondo):* Fila de unas 8 barcas tradicionales de pesca de madera amarradas en batería con cabos al muelle izquierdo; tienen cascos pintados en colores vivos (rojo, azul oscuro, amarillo, verde) con bordes de madera natural.
* *Primer plano inferior izquierdo (sobre el muelle blanco):* Redes de pesca marrones/grises apiladas junto al borde y cabos de amarre atados a los bolardos.
* *Bajo el agua (centro-inferior):* Una mancha circular oscura en el fondo arenoso (no se distingue con nitidez si es una roca sumergida, un grupo de algas/erizos o la sombra de un objeto).
* *Borde izquierdo (detrás del muelle):* Hilera de casitas blancas con puertas azules y tejados inclinados terracota/naranja.


* **Arquitectura:** Casitas de pescadores mediterráneas encaladas en blanco con carpintería azul y tejados de teja naranja; dique portuario de piedra blanca.
* **Vegetación:** Ninguna visible en esta escena.
* **Agua:** Turquesa cristalino muy luminoso dentro de la dársena con cáusticas en el fondo y gran cantidad de destellos solares blancos en la mitad derecha; azul más profundo fuera del espigón al fondo, con espuma blanca entrando por la bocana derecha.
* **Cielo:** Azul cobalto profundo con nubes blancas vaporosas y el sol blanco brillante en la esquina superior derecha.
* **Iluminación:** Sol directo desde arriba a la derecha (contraluz parcial sobre la dársena) que hace brillar con intensidad la superficie del agua y los muros blancos del muelle.
* **Movimiento:** Las barcas se balancean suavemente en el agua; los destellos solares titilan en la dársena; espuma entra por la boca del puerto a la derecha.
* **Cámara:** Plano general en picado desde una azotea o muralla elevada (~7–9 m de altura), lente angular, fija.
* **Transición:** Corte seco (`00:10.000`) a la Escena 3.5.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 3.5 — Plaza circular con fuente monumental y puestos de fruta frente al mar

* **Marca de tiempo y vídeo:** `00:10.000 – 00:12.499` (`video_3.mp4`).
* **Lugar y región:** Plaza mayor de pueblo costero mediterráneo (estética *Super Mario Sunshine* / Piazza Delfino / pueblo costero italiano o griego).
* **Objetos visibles:**
* *Centro (primer plano y plano medio):* Gran fuente circular de piedra gris claro con borde ancho moldeado y tres niveles concéntricos; chorros de agua azul-blanca brotan desde la cima y caen en cascada hasta el estanque inferior, rodeada por una lámina de agua poco profunda con cáusticas sobre el pavimento de la plaza.
* *Izquierda (primer plano):* Puesto de mercado de madera con toldo inclinado a rayas azules y blancas, repleto de cajas con frutas coloridas (naranjas, manzanas rojas, limones, verduras verdes).
* *Derecha (primer plano):* Segundo puesto de mercado simétrico con toldo inclinado a rayas naranjas y blancas, igualmente lleno de cajas de frutas amarillas, rojas y verdes.
* *Izquierda y derecha (plano medio):* Edificios mediterráneos de dos plantas con paredes blancas, contraventanas pintadas de azul cobalto intenso, tejados de teja naranja terracota y una torre campanario blanca con cúpula y cruz en el edificio izquierdo.
* *Fondo:* Playa de arena blanca y mar turquesa brillante visible al final de la plaza entre los edificios.


* **Arquitectura:** Arquitectura mediterránea de pueblo costero: casas encaladas con contraventanas azules, tejas árabes naranjas y campanario de iglesia blanco.
* **Vegetación:** Cuatro palmeras altas de tronco curvado y hojas verde vivo distribuidas detrás de la fuente a izquierda y derecha.
* **Agua:** Agua azul cian luminosa tanto en los chorros y cascadas de la fuente como en el espejo de agua alrededor de su base (con cáusticas nítidas) y en el mar del fondo.
* **Cielo:** Azul cobalto saturado con una gran nube cúmulo blanca centrada sobre el mar al fondo.
* **Iluminación:** Pleno sol veraniego desde arriba; iluminación brillante y uniforme con sombras suaves bajo los toldos y palmeras.
* **Movimiento:** Los chorros y cascadas de agua de la fuente fluyen continuamente hacia abajo con espuma blanca; las cáusticas del agua en el suelo ondulan.
* **Cámara:** Plano general frontal simétrico desde altura media (~3.5–4 m de altura), lente normal-angular, fija.
* **Transición:** Corte seco (`00:12.500`) a la Escena 3.6.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 3.6 — Vista panorámica de isla en herradura desde un faro en el acantilado

* **Marca de tiempo y vídeo:** `00:12.500 – 00:15.000` (`video_3.mp4`).
* **Lugar y región:** Isla mediterránea / fantasía costera (bahía semicircular tipo atolón o cala isleña).
* **Objetos visibles:**
* *Primer plano inferior:* Borde de acantilado verde con hierba alta verde lima brillante y dos flores silvestres en primer plano (una flor morada/lila a la izquierda y una flor naranja a la derecha).
* *Borde izquierdo (primer plano):* Mitad derecha de un faro alto de franjas horizontales rojas y blancas con balcón metálico superior.
* *Centro-fondo (al otro lado de la bahía):* Península/isla curva en forma de herradura con playas de arena blanca, muelles de madera y un pueblo costero de casitas blancas con tejados azul cobalto y palmeras.
* *Centro (en la bahía):* Ferry/barco blanco y azul navegando hacia la izquierda, dejando una estela blanca recta detrás de él; más al fondo derecho, otro barco/muelle junto a la costa.
* *Derecha (plano medio):* Acantilado rocoso oscuro con vegetación verde en su cima entrando por el borde derecho.


* **Arquitectura:** Faro cilíndrico rojo y blanco en primer plano; pueblo isleño de casas blancas con tejados azules al fondo.
* **Vegetación:** Hierba alta verde lima con flores silvestres (morada y naranja) en primer plano; palmeras y arbustos verdes en la isla del fondo y sobre el acantilado derecho.
* **Agua:** Azul turquesa cristalino en el interior de la bahía poco profunda (con cáusticas visibles y destellos solares en primer plano inferior), pasando a azul cobalto oscuro en mar abierto al fondo más allá de la isla.
* **Cielo:** Azul cobalto intenso con una nube cúmulo blanca vertical en el centro y nubes horizontales más bajas en el horizonte.
* **Iluminación:** Luz solar directa desde arriba-derecha que ilumina la hierba del primer plano, las playas blancas y el agua de la bahía.
* **Movimiento:** El barco avanza lentamente por la bahía dejando estela blanca; los destellos solares en el agua de primer plano titilan; la hierba del acantilado se mece levemente.
* **Cámara:** Plano general panorámico muy elevado desde el acantilado del faro (~25–35 m de altura), lente angular media, fija.
* **Transición:** Fin del `video_3.mp4`.
* **Sonido:** Cierre del bucle musical lo-fi; sin efectos sonoros.

---

### VÍDEO 4 (`video_4.mp4` — 15.000 s, formato 1:1)

#### Escena 4.1 — Orilla de manantial/río pantanoso con cachorro y pelota roja

* **Marca de tiempo y vídeo:** `00:00.000 – 00:02.499` (`video_4.mp4`).
* **Lugar y región:** Manantial natural (*spring*) o ribera fluvial en Florida / sur de Estados Unidos.
* **Objetos visibles:**
* *Primer plano inferior derecho (sobre la arena blanca):* Cachorro de perro tipo Golden Retriever / Labrador de pelaje dorado claro jugando agachado con una pelota roja brillante entre sus patas delanteras.
* *Derecha (plano medio):* Silla plegable de playa con rayas azules y blancas mirando hacia el agua, con una caña de pescar apoyada en ella; detrás de la silla, una manta de picnic a cuadros morados/lila sobre la arena con una nevera portátil roja de tapa blanca encima.
* *Fondo derecho:* Caseta/cobertizo rústico de madera oscura envejecida con tejado a dos aguas entre palmeras y cipreses.
* *Izquierda (primer plano y plano medio):* Gran árbol viejo de tronco retorcido cubierto de abundante musgo español (*Tillandsia usneoides*) gris-verdoso colgando en cortinas; de una rama alta cuelga un columpio de cuerda con asiento de tabla de madera sobre el agua; debajo, un pequeño embarcadero de madera con escalerilla de mano bajando al agua.
* *Centro-fondo:* Segundo muelle pequeño de madera en la orilla opuesta.


* **Arquitectura:** Cobertizo rústico de madera oscura y dos pequeños embarcaderos de tablones de madera.
* **Vegetación:** Robles viejos cubiertos de musgo español colgante, palmeras sabal de tronco rugoso, cipreses altos al fondo derecho, helechos verdes en primer plano izquierdo y hierba verde en la esquina inferior derecha; bosque pantanoso difuminado por bruma al fondo.
* **Agua:** Azul turquesa eléctrico y cristalino en todo el brazo del manantial, con cáusticas blancas suaves, destellos solares brillantes y espuma blanca muy fina en la orilla arenosa.
* **Cielo:** Azul cobalto saturado arriba con una nube cúmulo blanca grande a la derecha.
* **Iluminación:** Luz solar de tarde cálida pero luminosa filtrándose entre los árboles, con suave bruma azulada/verdosa atmosférica en el bosque del fondo.
* **Movimiento:** El cachorro mueve ligeramente la cola/cuerpo junto a la pelota roja; el columpio de cuerda se balancea suavemente; las cáusticas y destellos del agua brillan continuamente.
* **Cámara:** Plano general a nivel de ojos (~1.6 m de altura desde la orilla arenosa), lente angular, fija.
* **Transición:** Corte seco (`00:02.500`) a la Escena 4.2.
* **Sonido:** Misma pista musical lo-fi instrumental; sin efectos sonoros.

#### Escena 4.2 — Interior de tienda de cebo y alquiler de botes en el pantano

* **Marca de tiempo y vídeo:** `00:02.500 – 00:04.999` (`video_4.mp4`).
* **Lugar y región:** Cabaña de pesca / *bait shop* sobre el agua en los pantanos de Florida o Luisiana.
* **Objetos visibles:**
* *Techo superior:* Ventilador de techo de madera marrón con cuatro aspas girando y lámpara central apagada, colgando de vigas de madera gris-marrón.
* *Izquierda (primer plano):* Tanque/acuario rectangular de cristal con marco de madera lleno de agua azul iluminada y decenas de pequeños peces plateados (cebo vivo) nadando en banco; encima en la pared izquierda, un cartel decorativo de madera con borde ondulado marrón y centro verde claro (sin texto legible).
* *Izquierda (plano medio):* Mostrador de madera envejecida con una radio portátil vintage marrón/plateada encima, papeles blancos y estantes inferiores con botes de colores (amarillo, azul, rojo) y un cubo metálico.
* *Derecha (primer plano):* Nevera portátil grande de plástico azul desgastado con tapa blanca; detrás en la pared derecha, tres salabres/redes de pesca de mango largo colgados verticalmente junto a una ventana.
* *Centro (abertura hacia el exterior):* Suelo de tablones de madera rústica que desemboca directamente en un canal pantanoso de agua turquesa brillante rodeado de cipreses con bases ensanchadas y musgo español colgante.


* **Arquitectura:** Cabaña/cobertizo de pesca de madera rústica abierta por el frente hacia el embarcadero del pantano.
* **Vegetación:** Cipreses calvos (*Taxodium distichum*) con troncos ensanchados dentro del agua, cortinas de musgo español gris-verdoso colgando de las ramas y vegetación verde en las orillas exteriores.
* **Agua:** Canal de agua azul turquesa luminosa con abundantes destellos solares blancos en la superficie; agua azul iluminada dentro del tanque de cebo vivo a la izquierda.
* **Cielo:** Azul vivo con nubes blancas esponjosas visibles entre las copas de los cipreses.
* **Iluminación:** Contraste entre la sombra fresca del interior de la cabaña de madera (iluminada por luz difusa reflejada y la luz azul del tanque de peces) y la luz solar brillante del pantano exterior.
* **Movimiento:** Las aspas del ventilador de techo giran continuamente; los pececillos plateados nadan dentro del tanque de cebo izquierdo; los destellos solares en el agua exterior titilan.
* **Cámara:** Plano medio-general desde el interior de la cabaña (~1.7 m de altura) mirando hacia la salida abierta al canal, lente angular, fija.
* **Transición:** Corte seco (`00:05.000`) a la Escena 4.3.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 4.3 — Piscina de motel retro de dos plantas con iguana en el trampolín

* **Marca de tiempo y vídeo:** `00:05.000 – 00:07.499` (`video_4.mp4`).
* **Lugar y región:** Motel clásico de carretera en Florida (años 70–90, estilo Miami / Key West / Orlando).
* **Objetos visibles:**
* *Primer plano inferior derecho:* Trampolín blanco con base azul apoyado en el borde de la piscina; sobre la punta del trampolín hay una iguana verde brillante con cola larga y cresta dorsal tomando el sol.
* *Centro:* Piscina de forma curva irregular con borde de losetas beige/salmón, escalerilla metálica cromada a la derecha y agua azul turquesa muy clara y luminosa con red de cáusticas blancas en el fondo; flotando en el agua al fondo derecho hay dos colchonetas hinchables de colores (rosa y amarillo/naranja).
* *Borde izquierdo de la piscina:* Aspersor de césped lanzando un abanico fino de agua pulverizada hacia la piscina.
* *Izquierda (primer plano):* Palmera alta y esbelta con tronco anillado y penacho de hojas verdes elevándose hasta el borde superior.
* *Fondo (en forma de L):* Edificio de motel de dos plantas de estuco beige/amarillo pálido con tejado plano, galería exterior en el segundo piso con barandilla metálica, escalera metálica central exterior, puertas de habitaciones pintadas de azul turquesa y coral/rojo, ventanas cuadradas, una máquina expendedora azul bajo la escalera, un cartel rectangular blanco vacío en poste a la derecha y numerosas toallas de playa de colores vivos (naranja, amarillo, rosa, azul, verde) colgadas sobre la barandilla del segundo piso.


* **Arquitectura:** Motel estadounidense clásico de dos plantas en L de mediados del siglo XX con galería abierta y puertas de colores tropicales.
* **Vegetación:** Palmera alta en primer plano izquierdo, otra palmera asomando detrás del techo del motel en el centro, y franja de césped verde alrededor de la piscina.
* **Agua:** Agua de piscina azul cian/turquesa cristalina con patrón de cáusticas blancas bien definidas en el fondo y chorro pulverizado del aspersor a la izquierda.
* **Cielo:** Azul cobalto intenso con nubes blancas vaporosas detrás del edificio del motel.
* **Iluminación:** Pleno sol veraniego desde arriba-derecha que ilumina la fachada del motel, las toallas colgadas y el agua de la piscina, proyectando sombras nítidas bajo los corredores y el trampolín.
* **Movimiento:** El aspersor de la izquierda rocía agua en arco continuo; los flotadores en la piscina se mecen suavemente; las cáusticas del agua ondulan; la iguana permanece casi inmóvil.
* **Cámara:** Plano general desde el borde opuesto de la piscina (~1.5 m de altura), lente angular, fija.
* **Transición:** Corte seco (`00:07.500`) a la Escena 4.4.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 4.4 — Casas de playa de madera sobre pilotes en la costa del Golfo

* **Marca de tiempo y vídeo:** `00:07.500 – 00:09.999` (`video_4.mp4`).
* **Lugar y región:** Playa de arena blanca en Florida / Costa del Golfo (estilo Sanibel / Key West / Panhandle).
* **Objetos visibles:**
* *Izquierda y centro-fondo (en fila diagonal sobre la arena):* Cinco casas de playa de madera elevadas sobre pilotes cortos con escaleras frontales de madera y porches con mosquitera; cada casa está pintada de un color distinto (azul turquesa en primer plano, rojo coral/terracota la segunda, amarillo pastel la tercera, azul claro la cuarta, verde menta la quinta), con tejados a dos aguas gris oscuro.
* *Primer plano izquierdo (junto a la primera casa):* Ducha exterior de playa en poste de madera y tendal con ropa/toallas de colores colgadas a la izquierda; debajo de las escaleras hay dos neveras portátiles (azul y roja).
* *Centro-fondo:* Palmera alta detrás de las casas y muelle largo de madera sobre pilotes adentrándose en el mar hacia la derecha.
* *Centro-inferior:* Playa amplia de arena blanca muy fina y clara.
* *Derecha:* Mar azul turquesa luminoso con olas suaves de espuma blanca rompiendo en diagonal en la orilla y destellos solares brillantes en primer plano derecho.


* **Arquitectura:** Cabañas de playa estilo *Florida Cracker* / *Key West* de madera pintada elevadas sobre pilotes con porches frontales y tejados a dos aguas.
* **Vegetación:** Palmera alta detrás de las casas y matas de hierba dunar en el extremo izquierdo junto a los pilotes.
* **Agua:** Turquesa transparente y vibrante cerca de la orilla con cáusticas sutiles y destellos solares blancos en la esquina inferior derecha, pasando a azul cobalto oscuro en el horizonte.
* **Cielo:** Azul cobalto muy profundo arriba con nubes blancas alargadas y el disco solar blanco brillante en la esquina superior derecha.
* **Iluminación:** Sol alto en la esquina superior derecha (contraluz lateral) que ilumina la cresta de las olas y hace brillar la arena blanca mientras las fachadas frontales de las casas quedan en sombra suave.
* **Movimiento:** Las olas rompen suavemente sobre la arena blanca en diagonal; los destellos solares en el mar titilan.
* **Cámara:** Plano general a nivel de playa (~1.8 m de altura), lente angular, fija.
* **Transición:** Corte seco (`00:10.000`) a la Escena 4.5.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 4.5 — Muelle de madera con pelícanos y cobertizo pesquero

* **Marca de tiempo y vídeo:** `00:10.000 – 00:12.499` (`video_4.mp4`).
* **Lugar y región:** Muelle pesquero en los Cayos de Florida / Costa del Golfo.
* **Objetos visibles:**
* *Centro (en diagonal desde abajo-izquierda hacia el fondo):* Muelle largo de tablones de madera desgastada gris-marrón sostenido por gruesos pilotes verticales de madera clavados en el agua.
* *Sobre el muelle y sus pilotes:*
* Un pelícano pardo posado sobre un pilote en primer plano derecho mirando hacia el muelle.
* Otro pelícano pardo en primer plano izquierdo sobre el muelle que despliega sus grandes alas y emprende el vuelo hacia el centro-fondo.
* Un tercer pelícano posado en el borde izquierdo del muelle, además de un rollo de cuerda gruesa sobre los tablones y un cubo negro más adelante.


* *Centro-fondo (sobre plataforma lateral del muelle):* Cobertizo de pescadores de madera azul grisácea desgastada con tejado a dos aguas oxidado y ventana cuadrada.
* *Fondo derecho:* Punta de playa de arena blanca con un grupo de palmeras verdes inclinadas.


* **Arquitectura:** Muelle rústico de madera sobre pilotes y caseta pesquera de tablones pintados en azul envejecido con cubierta metálica.
* **Vegetación:** Palmeras costeras en la lengua de arena del fondo derecho.
* **Agua:** Agua cristalina de color azul turquesa/cian brillante con red de cáusticas blancas muy nítidas en el fondo arenoso, espuma blanca en la base de cada pilote de madera y destellos solares en primer plano izquierdo.
* **Cielo:** Azul cobalto intenso con nubes blancas dispersas.
* **Iluminación:** Luz solar cenital brillante de mediodía que ilumina de lleno los tablones del muelle y penetra en el agua transparente resaltando las cáusticas del fondo.
* **Movimiento:** El pelícano del muelle despliega sus alas y alza el vuelo hacia el fondo; el pelícano del pilote derecho mueve sus alas/cabeza; las cáusticas del agua y los anillos de espuma en los pilotes ondulan continuamente.
* **Cámara:** Plano general desde la entrada del muelle (~2 m de altura), perspectiva en fuga diagonal, lente angular, fija.
* **Transición:** Corte seco (`00:12.500`) a la Escena 4.6.
* **Sonido:** Continúa la música lo-fi; sin efectos sonoros.

#### Escena 4.6 — Coche familiar (*station wagon*) con paneles de madera y ardilla comiendo patatas fritas junto a un manantial

* **Marca de tiempo y vídeo:** `00:12.500 – 00:15.000` (`video_4.mp4`).
* **Lugar y región:** Área recreativa / manantial natural en Florida o sur de Estados Unidos (años 80/90).
* **Objetos visibles:**
* *Primer plano inferior derecho:* Nevera portátil roja con tapa blanca; sentada sobre la tapa de la nevera en primer plano está una ardilla gris de cola esponjosa sujetando y mordisqueando una patata frita amarilla junto a una bolsa abierta de patatas fritas amarilla/roja (estilo Lay's genérico, logotipo ilegible por resolución) tumbada a su lado. Detrás de la nevera asoma el extremo de una mesa de picnic de madera.
* *Izquierda (plano medio):* Coche familiar clásico estadounidense (*station wagon* tipo Jeep Grand Wagoneer / Ford Country Squire de los años 80) de color azul marino con paneles laterales imitación madera marrón y molduras cromadas, aparcado en diagonal sobre la tierra/arena clara; tiene el portón trasero abierto hacia arriba, mostrando una bola o bolsa azul en el maletero y una toalla de playa a rayas multicolores colgando sobre el parachoques trasero.
* *Centro-fondo:* Manantial circular de agua azul turquesa brillante rodeado de bosque pantanoso.
* *Izquierda y fondo:* Grandes árboles viejos con ramas retorcidas cubiertas de densas cortinas de musgo español gris-verdoso colgando, además de cipreses y vegetación verde difuminada por neblina atmosférica.


* **Arquitectura:** Ninguna (únicamente mobiliario de área recreativa: mesa de picnic de madera).
* **Vegetación:** Robles centenarios cubiertos de musgo español colgante en primer plano izquierdo y al fondo; cipreses y vegetación palustre densa en tonos verde grisáceo rodeando el manantial.
* **Agua:** Laguna/manantial de color azul turquesa eléctrico en el centro-fondo con un grupo concentrado de destellos solares blancos en el centro del agua.
* **Cielo:** Azul vivo visible en un claro circular entre las copas de los árboles al fondo, con una nube cúmulo blanca grande.
* **Iluminación:** Luz solar filtrada bajo la sombra moteada de los árboles en primer plano (que proyectan manchas de luz y sombra sobre la tierra blanca y el coche), contrastando con el claro soleado sobre el agua del manantial y una bruma azulada/grisácea suave en el bosque lejano.
* **Movimiento:** La ardilla mordisquea la patata frita moviendo sus patas delanteras y cola; los destellos solares en el agua del fondo titilan; leve movimiento en el musgo colgante.
* **Cámara:** Plano general a nivel de cintura/pecho (~1.2–1.4 m de altura), lente angular, fija.
* **Transición:** Fin del `video_4.mp4`.
* **Sonido:** Cierre del bucle musical lo-fi; sin efectos sonoros.

---

## 3. BIBLIA DE ESTILO (común a todas las escenas)

### Paleta de colores principal (códigos HEX aproximados)

| Categoría | Variante / Contexto | Código HEX | Descripción visual literal |
| --- | --- | --- | --- |
| **Cielo** | Cenit diurno saturado | `#0A3EB5` | Azul cobalto profundo y muy saturado en la parte superior del encuadre. |
| **Cielo** | Horizonte diurno | `#4DA6FF` | Azul celeste brillante con ligero degradado atmosférico hacia el horizonte. |
| **Cielo** | Nocturno (Escena 1.2) | `#0B276B` | Azul marino profundo salpicado de puntos blancos estelares. |
| **Nubes** | Luz directa (cúmulos) | `#F4F8FF` | Blanco luminoso ligeramente azulado en las zonas superiores de las nubes. |
| **Nubes** | Sombra volumétrica | `#7B9CD6` | Azul grisáceo suave en la base de los cúmulos diurnos y nocturnos. |
| **Agua clara** | Orilla / poca profundidad | `#1CC8EC` | Azul turquesa / cian eléctrico brillante con alta transparencia y cáusticas. |
| **Agua profunda** | Mar abierto / bahía | `#0B499E` | Azul marino intenso y saturado con textura de oleaje fino. |
| **Agua nocturna** | Mar de noche (Escena 1.2) | `#0A2259` | Azul oscuro casi negro con reflejos azulados sutiles. |
| **Espuma / Cáusticas** | Crestas, orilla y destellos | `#EBF9FF` | Blanco frío casi puro para espuma de olas, cáusticas y destellos solares. |
| **Arena** | Playas mediterráneas / Florida | `#EAE2D3` | Arena blanca-crema muy luminosa bajo sol directo. |
| **Arena** | Playas de Japón (Vídeo 1) | `#C9B28B` | Arena beige dorada / tostada más cálida y oscura. |
| **Vegetación** | Hierba soleada / primer plano | `#7DC832` | Verde lima brillante iluminado directamente por el sol. |
| **Vegetación** | Copas de árboles / bosque | `#1E5C2E` | Verde bosque denso y oscuro (y `#7A8F82` para el musgo español gris-verdoso). |
| **Paredes** | Encalado mediterráneo | `#F2F4F7` | Blanco puro brillante con ligero matiz frío en sombra. |
| **Paredes** | Estuco japonés / motel | `#DFC89E` | Beige crema / ocre pálido cálido. |
| **Paredes** | Hormigón urbano envejecido | `#7D8288` | Gris medio desaturado con manchas de desgaste. |
| **Tejados** | Teja japonesa (*kawara*) | `#343C46` | Gris pizarra / carbón oscuro (también variante verde azulado `#265C5E`). |
| **Tejados** | Teja mediterránea | `#C85A28` | Naranja terracota cálido (y variante azul cobalto `#1454C4` en Vídeo 3). |
| **Tejados** | Templo chino (Escena 2.6) | `#1A8C78` | Teja vidriada verde turquesa / esmeralda. |
| **Sombras** | Sombra proyectada diurna | `#263B6E` | Azul violáceo / gris azulado frío (nunca negro puro, evitando empastar detalles). |

### Características del render (parámetros clave para Three.js)

* **Resolución interna y filtrado:** Renderizado a baja resolución nativa (equivalente a `320x240` en 4:3 o `320x320` / `360x360` en 1:1) escalado sin suavizado bicúbico (`renderer.setPixelRatio(1)` sobre canvas pequeño con CSS `image-rendering: pixelated` o `crisp-edges`), produciendo un diente de sierra fino y nostálgico en cables, tejados y bordes de hojas.
* **Nivel de detalle geométrico (*Low-Poly*):** Mallas limpias de baja densidad poligonal sin *normal maps* complejos; los detalles arquitectónicos (ventanas, persianas, tablones, tejas, libros en estanterías) están pintados directamente en las texturas difusas (`MeshLambertMaterial` o `MeshStandardMaterial` con `roughness: 0.9` y `metalness: 0.0`).
* **Iluminación y sombras:** Iluminación direccional fuerte (`DirectionalLight`) combinada con luz hemisférica azulada (`HemisphereLight` con cielo azul `#4DA6FF` y suelo cálido/azulado `#3B4D7A`) para que las sombras tengan un tinte azul frío característico y nunca sean negras.
* **Postprocesado (Bloom, Saturación, Contraste):**
* **Saturación y contraste elevados:** Curva de color vibrante (especialmente en los canales azul y cian) con contraste medio-alto.
* **Bloom selectivo:** Resplandor suave (`UnrealBloomPass` con umbral alto ~`0.85` e intensidad moderada ~`0.4–0.6`) aplicado únicamente sobre el disco solar en el cielo, los destellos especulares blancos del agua, y las luces artificiales nocturnas (escaparate del *konbini*, máquina expendedora roja y farolillos *chōchin*).
* **Bruma atmosférica (*Fog*):** Niebla exponencial (`FogExp2`) de color azul celeste pálido (`#8AB8E6`) muy sutil en escenas con horizontes lejanos (Escena 2.5) y en bosques pantanosos profundos (Escenas 4.1 y 4.6).


* **Shaders personalizados imprescindibles:**
* **Shader de agua:** Combinación de color base por profundidad (gradiente entre turquesa claro en orilla y azul cobalto en profundidad), textura de cáusticas animadas en doble capa UV desplazándose en direcciones opuestas en zonas poco profundas, espuma blanca animada por cercanía al terreno/pilotes (*depth-based foam*), y partículas o ruido especular de alta frecuencia que genera destellos blancos puntuales (*glints/sparkles*) frente al sol.



### Elementos recurrentes que dan coherencia al conjunto

* **Estética de "pausa estival":** Casi todas las escenas muestran lugares preparados para la vida humana (mesas puestas, toallas tendidas, neveras portátiles, barcos amarrados, sillas de playa, ventiladores encendidos, comida servida) pero sin multitudes.
* **Cables eléctricos y postes:** Presentes en los entornos urbanos/costeros de Japón y Hong Kong (Escenas 1.1, 1.2, 1.3, 1.4, 1.5, 2.3), aportando escala y realismo cotidiano.
* **Ropa o toallas tendidas de colores:** Presentes en las cuatro regiones (balcones de Hong Kong en 2.3, puentes del canal mediterráneo en 3.3, barandilla del motel en 4.3, tendal junto a las casas de playa en 4.4).
* **Animales pequeños como punto focal de vida:** Peces en tanques (1.3, 2.2, 4.2), tortuga marina y gaviotas (3.1), cachorro con pelota (4.1), iguana en trampolín (4.3), pelícanos en muelle (4.5) y ardilla comiendo patatas fritas (4.6).
* **Cámaras estáticas tipo diorama:** Todas las escenas mantienen la cámara fija (sin movimientos bruscos ni zooms), funcionando como cuadros vivientes donde solo se mueven el agua, la luz, los vehículos lejanos, los ventiladores o los animales.

### Lo que NO aparece nunca

* **Multitudes o tráfico rodado:** No hay personas caminando por las calles ni coches circulando en movimiento (el único vehículo terrestre es un coche aparcado con el maletero abierto en 4.6, y la única figura humana es una silueta solitaria en el festival nocturno 1.3).
* **Interfaz de usuario (HUD), textos legibles ni marcas reales:** Todos los carteles, etiquetas de productos y señales tienen texto ilegible o abstracción pictórica de baja resolución.
* **Clima adverso o estaciones frías:** No hay lluvia, tormentas, cielos nublados oscuros, nieve, hojas otoñales ni viento fuerte.
* **Ciencia ficción o fantasía oscura:** No hay monstruos, armas, edificios futuristas ni elementos de terror.

---

## 4. PROPUESTA PARA EL MUNDO DEL JUEGO

### Estructura geográfica del mundo explorable

Para mantener coherencia arquitectónica y cultural sin mezclar estilos incompatibles en una misma calle, el juego se organiza óptimamente en **4 islas o regiones costeras conectadas mediante el ferry** (que ya aparece en los Vídeos 2 y 3 como elemento icónico de transporte):

1. **Región 1 — Pueblo Costero de Shonan / Kamakura (basado en el Vídeo 1):**
* *Integración en un mismo mapa:* Encajan perfectamente en un solo pueblo lineal costero: la **carretera litoral curva** (1.4) conecta por un lado con el **apeadero de tren junto a la playa** (1.1), una **casa tradicional *washitsu* con terraza al mar** (1.5) en la ladera sobre la vía, el ***konbini* de esquina** (1.2) y, subiendo unas escaleras desde la calle principal, la **plaza del santuario con puerta *Torii*** (1.3).
* *Ciclo día/noche:* Esta zona es ideal para albergar la transición día → atardecer (encendido de farolillos *chōchin* en el santuario) → noche (iluminación del *konbini* y la máquina expendedora).


2. **Región 2 — Puerto e Isla de Bahía Oriental (basado en el Vídeo 2):**
* *Integración en un mismo mapa:* El **muelle de llegada del ferry** (2.1) desemboca en el **paseo de marisquerías con farolillos rojos** (2.2); desde allí parte hacia el interior una **calle estrecha en pendiente flanqueada por bloques residenciales** (2.3) que sube hacia un **sendero de colina con mirador** (2.5), bajando por el lado opuesto hacia el **templo en el acantilado con el árbol baniano** (2.6) y una **cala escondida con torre de socorrista** (2.4).


3. **Región 3 — Isla Mediterránea / Cicládica (basado en el Vídeo 3):**
* *Integración en un mismo mapa:* Una isla en forma de herradura (vista panorámica 3.6) donde el **puerto de barcas de pesca** (3.4) comunica con la **plaza circular de la fuente y los puestos de fruta** (3.5), el **canal de casas cúbicas pastel con puentes colgantes** (3.3), una **terraza de cafetería sobre el acantilado** (3.2) y, en el extremo del cabo, la **cala cristalina con el faro rojo y blanco** (3.1).


4. **Región 4 — Cayos y Manantiales de Florida (basado en el Vídeo 4):**
* *División recomendada en 2 subzonas conectadas por carretera o muelle:*
* *Subzona Costera:* **Playa de casas de madera sobre pilotes** (4.4), **muelle largo de pescadores con pelícanos** (4.5) y **motel retro de carretera con piscina** (4.3) justo detrás de la línea de playa.
* *Subzona Interior de Manantiales / Pantano:* **Orilla del manantial con columpio de cuerda** (4.1), **área de picnic arbolada** (4.6) y **cabaña de cebo vivo sobre el canal** (4.2).





### Inventario de Assets 3D necesarios (agrupados por categoría)

| Categoría | Assets necesarios | Frecuencia de repetición |
| --- | --- | --- |
| **Edificios y Estructuras** | Casas tradicionales japonesas (1–2 plantas, teja oscura/verde), *konbini* con marquesina luminosa, apeadero de tren de madera, puerta *Torii* roja, bloques residenciales *tong lau* con balcones, templo chino de teja verde, casas cúbicas mediterráneas (blancas y pastel), faro cilíndrico rojo/blanco, campanario blanco, motel de 2 plantas en L, cabañas de playa sobre pilotes, cobertizos de madera pesqueros, terminal de ferry. | **Media** (casas japonesas, bloques urbanos y casas mediterráneas se repiten en bloques modulares). |
| **Mobiliario Urbano y Vial** | Postes eléctricos con transformadores y cables (*catenary/powerlines*), quitamiedos metálicos blancos, señales de tráfico japonesas, farolillos *chōchin* naranjas, farolillos chinos rojos, máquinas expendedoras luminosas, cabina telefónica roja, fuente monumental de 3 niveles, balaustradas blancas, mesas plegables y taburetes de plástico de colores, puestos de mercado con toldos rayados, puentes colgantes de madera, muelles y pilotes de madera. | **Muy Alta** (postes, cables, pilotes, muretes, toldos y farolillos se instancian decenas de veces). |
| **Vegetación** | Árboles frondosos de copa densa (genéricos y urbanos), palmeras altas rectas y curvas, robles viejos con cortinas de musgo español colgante, cipreses pantanosos de base ancha, árbol baniano gigante con raíces aéreas, arbustos/setos recortados, matas de hierba alta verde lima, flores silvestres (lila y naranja), limonero en maceta y buganvillas trepadoras. | **Muy Alta** (árboles frondosos, palmeras, musgo colgante y matas de hierba son la base de todos los exteriores). |
| **Vehículos y Embarcaciones** | Ferry de pasajeros de dos cubiertas, tren japonés de 2 vagones, coche familiar *station wagon* con paneles de madera, veleros blancos de un mástil, lancha motora blanca, barcas pesqueras de madera pintadas de colores, bicicletas urbanas. | **Media** (barcas de pesca, veleros y bicicletas se repiten en grupos). |
| **Animales** | Gaviotas (posadas y en vuelo), pelícanos pardos (posados y desplegando alas), tortuga marina, cachorro Golden Retriever, ardilla gris, iguana verde, bancos de pececillos naranjas y plateados (para tanques). | **Baja–Media** (gaviotas y peces se instancian en grupo; el resto son animales únicos por zona). |
| **Props y Detalles** | Ropa y toallas de colores tendidas en cuerdas/barandillas, neveras portátiles (roja y azul con tapa blanca), sillas plegables de playa, cañas de pescar, redes/salabres, cubetas azules de marisco, mesas *chabudai* con sandía y vaso, ventilador de pie retro, ventilador de techo, radio vintage, carillón *fūrin*, flotadores hinchables, pelota roja, bolsa de patatas fritas, sandalias rojas, cajas de fruta. | **Alta** (ropa tendida, neveras, cubos, cajas y flotadores se reutilizan en múltiples escenarios). |

### Elementos interactivos o "vivos" para dar vida al mundo

* **Micro-animaciones ambientales continuas:**
* Oscilación suave de la ropa tendida, las cortinas de musgo español y el papel del carillón *fūrin* siguiendo un vector global de brisa.
* Rotación constante de las aspas de los ventiladores (el ventilador de pie en la habitación japonesa y el ventilador de techo en la tienda de cebo).
* Aspersor de césped junto a la piscina del motel proyectando partículas de agua en arco y generando ondas en la piscina.
* Agua fluyendo en los tres niveles de la fuente de la plaza mediterránea.


* **Comportamientos reactivos de fauna (IA sencilla por proximidad del jugador):**
* **Cachorro con pelota (Florida):** Mueve la cola y ladra suavemente o empuja la pelota roja cuando el jugador se acerca.
* **Pelícanos y gaviotas:** Al acercarse el jugador por el muelle, uno o dos emprenderán el vuelo en círculo y volverán a posarse en otro pilote.
* **Ardilla sobre la nevera:** Se detiene a mirar al jugador con las patas en alto si se acerca demasiado, y vuelve a mordisquear la patata frita si el jugador se aleja.
* **Iguana en el trampolín:** Mueve la cabeza lateralmente y se lanza al agua nadando hasta la orilla si el jugador pisa el trampolín.
* **Tortuga marina:** Nada siguiendo una ruta spline lenta por la cala cristalina.


* **Puntos de contemplación e interacción cotidiana:**
* **Bancos, sillas de playa y cojines *zabuton*:** Permitir que el jugador se siente frente al mar, en la terraza mediterránea o junto a la sandía en la habitación japonesa, activando una cámara fija tipo postal (recreando exactamente los encuadres de los vídeos).
* **Máquinas expendedoras y puestos:** Poder comprar refrescos fríos en las máquinas luminosas japonesas o fruta en la plaza mediterránea.
* **Viajes en tren y ferry:** Subir al tren costero de dos vagones para recorrer la costa japonesa o embarcar en el ferry para viajar entre islas viendo la estela blanca en el agua.



### Sonidos de ambiente necesarios por zona (Web Audio API / Three.js PositionalAudio)

Dado que los vídeos originales contienen únicamente la pista musical lo-fi instrumental y carecen de efectos de sonido diegéticos, para que el juego 3D resulte inmersivo se deben implementar capas de audio espacializado por zona:

* **Capa musical global (opcional / radio):** Pista instrumental lo-fi / chillhop con guitarra eléctrica limpia melodiosa, teclado eléctrico cálido y ritmo lento (~80 BPM), activable como música de fondo o desde las radios portátiles del mundo.
* **Zona 1 — Costa de Japón:**
* *Día:* Oleaje suave y rítmico sobre arena y rocas, paso lejano del tren sobre raíles con campanilla de paso a nivel, chirrido constante de cigarras de verano (*minminzemi*) en los árboles y tintineo cristalino ocasional del carillón *fūrin*.
* *Noche:* Zumbido eléctrico muy tenue de la máquina expendedora y los fluorescentes del *konbini*, grillos nocturnos suaves y murmuo lejano de agua en el malecón; en el festival, murmullo cálido distante y crujido suave de los puestos.


* **Zona 2 — Bahía e Isla Oriental:**
* *Puerto y marisquería:* Motor diésel grave y pausado del ferry atracando, chapoteo del agua contra el hormigón del muelle y burbujeo continuo de aireadores en las cubetas de peces.
* *Calle urbana:* Zumbido grave de aparatos de aire acondicionado en los balcones, timbre metálico lejano de bicicleta y brisa entre la ropa tendida.
* *Templo y mirador:* Viento suave pasando entre las hojas del gran baniano y rompiente de olas espumosas al pie del acantilado.


* **Zona 3 — Pueblo Mediterráneo:**
* *Cala, puerto y terraza:* Oleaje cristalino ligero contra las rocas, graznidos aislados de gaviotas, crujido de madera y cabos tensándose en las barcas amarradas y campanadas lejanas suaves.
* *Plaza central:* Murmullo constante y fresco de chorros y cascadas de agua cayendo en la fuente de piedra.


* **Zona 4 — Florida y Manantiales:**
* *Manantial y tienda de cebo:* Chapoteo suave de agua dulce, crujido de tablones de madera bajo los pasos, zumbido mecánico lento del ventilador de techo, burbujeo del tanque de cebo vivo e insectos/ranas discretas entre los cipreses.
* *Motel y playa del Golfo:* Sonido rítmico *tic-tic-tic-psshhh* del aspersor de césped junto a la piscina, olas suaves sobre arena fina y llamadas graves de pelícanos en el muelle.
