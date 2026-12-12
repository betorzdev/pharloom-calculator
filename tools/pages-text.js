/* tools/pages-text.js — what each of the site's pages says to search engines and to whoever lands
   on it: one page per search intent (design/00-study.md §7), each in both languages. tools/pages.js
   builds the pages from index.html and this; the site itself never loads it.

   Every page is the whole site, opened on one screen (`view`, index.html's data-view); the root
   has no view and opens where you left it. `title` leads with what people search and gets the
   brand after it; `h1` is the About block's heading (the title, unless it says otherwise);
   `body` are its paragraphs and `faq` its questions (also FAQPage in the JSON-LD); `link` is the
   page's name in the other pages' links. The text may carry <code> and <strong>, nothing else,
   and `[id|words]`, a link to another of these pages.
   Game names as the game says them (npm run text): Pharloom is «Telalejana», the Journal the
   «Diario de caza» (INV_NAME_JOURNAL), the Tools screen «Blasón» (PANE_TOOLS), completion
   «Finalización» (COMPLETION), Mask Shards «fragmentos de máscara» (INV_NAME_HEART_PIECE_1),
   Spool Fragments «fragmentos de carrete» (INV_NAME_SPOOL_PIECE_HALF), rosaries «rosarios»,
   the Hunter's Memento the «Recuerdo de cazadora» (INV_NAME_HUNTER_MEMENTO), its notes the «notas de
   caza» (NOTES_DEFEAT), the Acts «Acto 3» (ACT_3_SUPER), the modes «Clásico» (MODE_NORMAL) and «Alma
   de acero» (MODE_STEEL). */
'use strict';
const RB = require('./pages-reelbugs.js');

const BRAND = { es: 'Calculadora de Telalejana', en: 'Pharloom Calculator' };

/* The About block's fixed labels. */
const LABELS = {
  faq:   { es: 'Preguntas frecuentes', en: 'Questions' },
  more:  { es: 'Más en el sitio', en: 'More on the site' },
  bosses: { es: 'Jefes', en: 'Bosses' },
  bugs: { es: 'Los 60 bichos capturables y dónde pica más cada uno', en: 'All 60 reelbugs and where each one bites best' },
  // The guide page's (tools/pages.js, about; design/23-static-pages-round2.html, D).
  attacks: { es: 'Sus ataques', en: 'Its attacks' },
  phases: { es: 'Fases', en: 'Phases' },
  reward: { es: 'Recompensa', en: 'Reward' },
  details: { es: 'Todos los detalles', en: 'Every detail' },
  bossCta: { es: 'Pruébalo con tu build', en: 'Try it with your build' },
};

/* The preview card's image, one per language (assets/site/og.jpg, og-es.jpg: the Your game
   screen with a 69% save, at 1200x630), the same on every page of it; its description. */
const OG_ALT = {
  // HIGH_HALLS
  es: 'La pantalla Tu partida: descansando en Cámaras Corales, con el 100 %, el Diario, las máscaras y los rosarios junto al mapa',
  en: 'The Your game screen: resting at Choral Chambers, with the 100%, the Journal, masks and rosaries beside the map',
};

/* The site as an application, for search engines (WebSite and WebApplication on the homes):
   WebSite's name is what a result shows as the site's name. */
const APP_LD = {
  description: {
    es: 'Sigue tu partida real de Hollow Knight: Silksong: el 100 % objeto a objeto, el mapa del juego con lo que te falta, el Diario de caza y cómo cambia a Hornet cada Herramienta y Blasón.',
    en: 'Follow your real Hollow Knight: Silksong game: the 100% item by item, the game\'s own map with what you\'re missing, the Hunter\'s Journal, and how each Tool and Crest changes Hornet.',
  },
};

const FREE = {
  q: { es: '¿Es gratis? ¿Hace falta cuenta?', en: 'Is it free? Do I need an account?' },
  // The donation link closes it: the one place a visitor asks about money (design/94b).
  a: { es: 'Es gratis, sin cuenta y sin anuncios. Tu partida no sale de tu navegador: se lee ahí y se guarda ahí. Si te es útil, puedes apoyarla en <a href="https://ko-fi.com/betorzdev" target="_blank" rel="noopener">Ko-fi</a>.',
       en: 'Free, no account and no ads. Your save never leaves your browser: it\'s read there and kept there. If it\'s useful to you, you can support it on <a href="https://ko-fi.com/betorzdev" target="_blank" rel="noopener">Ko-fi</a>.' },
};
// The file as the game calls it, «archivo guardado» (SAVE_CORRUPTED_TITLE).
const WHERE = {
  q: { es: '¿Dónde está mi archivo guardado?', en: 'Where is my save file?' },
  a: { es: 'En Windows, en <code>%USERPROFILE%\\AppData\\LocalLow\\Team Cherry\\Hollow Knight Silksong</code>; en macOS, en <code>~/Library/Application Support/unity.Team-Cherry.Silksong</code>; en Linux y Steam Deck, en <code>~/.config/unity3d/Team Cherry/Hollow Knight Silksong</code>. Dentro, una carpeta con un número y los archivos <code>user1.dat</code> a <code>user4.dat</code>. La propia web te guía al importar.',
       en: 'On Windows, in <code>%USERPROFILE%\\AppData\\LocalLow\\Team Cherry\\Hollow Knight Silksong</code>; on macOS, in <code>~/Library/Application Support/unity.Team-Cherry.Silksong</code>; on Linux and Steam Deck, in <code>~/.config/unity3d/Team Cherry/Hollow Knight Silksong</code>. Inside, a folder named with a number and the files <code>user1.dat</code> to <code>user4.dat</code>. The site walks you through it when importing.' },
};

const PAGES = [
  {
    id: 'home', view: null, slug: { es: '', en: '' },
    link: { es: 'Inicio', en: 'Home' },
    title: { es: 'Tu partida de Silksong: el 100 %, el mapa y las herramientas', en: 'Silksong save tracker, 100% checklist, map and Tools' },
    description: {
      es: 'Importa tu partida de Hollow Knight: Silksong y mira qué te falta para el 100 % (107 % con Sea of Sorrow), en el mapa del propio juego, y cómo cambia Hornet con cada herramienta.',
      en: 'Import your Hollow Knight: Silksong save and see what\'s missing for 100% (107% with Sea of Sorrow), on the game\'s own map, and how each Tool and Crest changes Hornet.',
    },
    h1: { es: 'Tu partida de Hollow Knight: Silksong, en vivo', en: 'Your Hollow Knight: Silksong game, live' },
    body: [
      { es: 'La Calculadora de Telalejana lee el archivo de tu partida de Silksong y te enseña lo que el juego no te dice: qué te falta para el 100 %, pieza a pieza, dónde está cada fragmento de máscara, fragmento de carrete y herramienta que no tienes, en el mapa del propio juego, y cuántas entradas del Diario de caza te quedan. Su 100 % es el mismo que el del juego: comprobado en 93 partidas reales. En Chrome y Edge sigue el archivo mientras juegas.',
        en: 'Pharloom Calculator reads your Silksong save file and shows what the game doesn\'t tell you: what\'s missing for 100%, piece by piece, where every Mask Shard, Spool Fragment and Tool you don\'t have yet is, on the game\'s own map, and how many Hunter\'s Journal entries are left. Its 100% is the game\'s own: checked on 93 real saves. In Chrome and Edge it follows the file while you play.' },
      { es: 'Y sin partida también sirve: la pantalla del Blasón te dice cómo cambia cada estadística de Hornet con cada herramienta, blasón y mejora. Todos los números salen de la wiki, con el redondeo del juego, y todos los nombres, de su traducción oficial.',
        en: 'It works without a save too: the Crest screen tells you how each of Hornet\'s stats changes with each Tool, Crest and upgrade. Every number comes from the wiki, with the game\'s rounding, and every name from its official translation.' },
    ],
    faq: [FREE,
      { q: { es: '¿Funciona con la versión de consola?', en: 'Does it work with the console version?' },
        a: { es: 'Leer la partida necesita el archivo, y solo el juego de ordenador (Windows, macOS, Linux, Steam Deck) lo deja a mano. Sin partida, la calculadora, el mapa y el Diario funcionan igual.', en: 'Reading the save needs the file, and only the computer version (Windows, macOS, Linux, Steam Deck) keeps it where you can reach it. Without a save, the calculator, the map and the Journal work all the same.' } },
    ],
  },
  {
    id: 'analyzer', view: 'home', slug: { es: 'analizador-partida', en: 'save-analyzer' },
    link: { es: 'Analizador de partida', en: 'Save analyzer' },
    title: { es: 'Analizador de partidas de Silksong: tu 100 % y lo que falta', en: 'Silksong save analyzer: your 100% and what\'s missing' },
    description: {
      es: 'Suelta tu archivo de Hollow Knight: Silksong y mira tu 100 % por categorías, el mismo que muestra el juego, y lo que te falta. En español, y siguiendo tu partida en vivo.',
      en: 'Drop your Hollow Knight: Silksong save file and see your 100% by category, the same the game shows, and what\'s missing. Following your game live.',
    },
    body: [
      { es: 'Importa el archivo de tu partida y la web te dice tu finalización repartida en las diez categorías del juego (herramientas, carretes de seda, mejoras, habilidades, blasones, máscaras, la aguja…), y cada cosa que te falta, con su acto y su zona. Cuenta como el juego: máscaras y carretes enteros, no fragmentos sueltos, y una herramienta y su mejora como un solo punto.',
        en: 'Import your save file and the site tells you your completion split into the game\'s ten categories (Tools, Silk Spools, upgrades, abilities, Crests, masks, the Needle…), and each thing you\'re missing, with its Act and its area. It counts as the game does: whole masks and spools, not loose shards, and a Tool and its upgrade as one point.' },
      { es: 'Cuatro partidas, como en el juego, y también sus puntos de restauración. En Chrome y Edge puede seguir el archivo: cuando el juego guarda, la web se pone al día y te dice qué has conseguido desde el guardado anterior.',
        en: 'Four saves, as in the game, and their restore points too. In Chrome and Edge it can follow the file: when the game saves, the site catches up and tells you what you got since the previous save.' },
    ],
    faq: [WHERE, FREE],
  },
  {
    id: 'completion', view: 'progress', slug: { es: 'guia-100', en: '100-percent-checklist' },
    link: { es: 'Lista del 100 %', en: '100% checklist' },
    title: { es: 'Silksong al 107 % (100 % + Sea of Sorrow): todo lo que cuenta', en: 'Silksong 100% checklist (107% with Sea of Sorrow): all that counts' },
    description: {
      es: 'Todo lo que cuenta para el 100 % de Hollow Knight: Silksong y el 107 % con Sea of Sorrow, pieza a pieza: herramientas, blasones, fragmentos de máscara y de carrete, con su acto y su zona.',
      en: 'Everything that counts for Hollow Knight: Silksong\'s 100%, and 107% with Sea of Sorrow, piece by piece: Tools, Crests, Mask Shards and Spool Fragments, with their Act and area.',
    },
    body: [
      { es: 'La finalización de Silksong llega al 107 %: los 100 puntos del juego y 7 de su expansión, Mar del Pesar (Sea of Sorrow). Son diez categorías: 56 herramientas, 9 carretes de seda, 8 mejoras del kit de fabricación y la bolsa de herramientas, 8 puntos de blasones, 7 habilidades, 6 habilidades de seda, 5 máscaras, 4 mejoras de la aguja, 3 corazones de seda y la Siempreviva. La lista las da una a una, con su acto y la zona donde están, y aparte de lo que cuenta, los relicarios de memorias, el metal artesano, el aceite pálido, las pulgas y las tareas del juego.',
        en: 'Silksong\'s completion goes up to 107%: the game\'s 100 points and 7 from its expansion, Sea of Sorrow. It\'s ten categories: 56 Tools, 9 Silk Spools, 8 Crafting Kit and Tool Pouch upgrades, 8 points of Crests, 7 abilities, 6 Silk Skills, 5 masks, 4 Needle upgrades, 3 Silk Hearts and the Everbloom. The list gives them one by one, with their Act and the area they\'re in, and besides what counts, the Memory Lockets, Craftmetal, Pale Oil, the fleas and the game\'s tasks.' },
      { es: 'Con tu partida importada, solo lo que te falta. Siete puntos son del Acto 3: antes de él, el máximo que se ve es un 100 % con los de Mar del Pesar, o un 93 % sin ellos.',
        en: 'With your save imported, only what you\'re missing. Seven points are Act 3\'s: before it, the most a game shows is 100% with Sea of Sorrow\'s, or 93% without them.' },
    ],
    faq: [
      { q: { es: '¿Cuentan el Diario de caza y los jefes?', en: 'Do the Journal and the bosses count?' },
        a: { es: 'No: el 100 % de Silksong no cuenta el Diario de caza, ni los jefes, ni los deseos. La mitad son herramientas.', en: 'No: Silksong\'s 100% doesn\'t count the Hunter\'s Journal, the bosses or the wishes. Half of it is Tools.' } },
      { q: { es: '¿Qué suma Sea of Sorrow al 100 %?', en: 'What does Sea of Sorrow add to the 100%?' },
        a: { es: 'Siete puntos: cinco herramientas (Salpillo, Lanzasedales, Saquito de sal, Perla profunda y Textante), el blasón Navegante y su mejora. Por eso la finalización llega al 107 %.', en: 'Seven points: five Tools (Saltpillo, Linecaster, Salt Satchel, Deep Pearl and Trextant), the Seafarer Crest and its evolution. That\'s why completion goes up to 107%.' } },
      FREE,
    ],
  },
  {
    id: 'map', view: 'map', slug: { es: 'mapa', en: 'map' },
    link: { es: 'Mapa', en: 'Map' },
    title: { es: 'Mapa interactivo de Silksong, con Sea of Sorrow y lo que te falta', en: 'Silksong interactive map, with Sea of Sorrow and what you\'re missing' },
    description: {
      es: 'El mapa de Telalejana tal como lo dibuja el juego, sacado de sus archivos, con Hornet en tu banco y cada fragmento de máscara, de carrete y relicario que te falta, en su sala.',
      en: 'Pharloom\'s map as the game draws it, taken from its own files, with Hornet at your bench and each Mask Shard, Spool Fragment and Memory Locket you\'re missing, in its room.',
    },
    body: [
      { es: 'No es un mapa dibujado de nuevo: son las salas del mapa del propio juego, cada una en el color de su zona, sacadas de sus archivos. Encima, Hornet en el banco donde descansas y un punto por cada pieza que te falta en su sala: fragmentos de máscara, de carrete, relicarios de memorias, metal artesano, aceite pálido y pulgas. Sin partida, todas, como guía. También jefes, bancos, vendedores, llaves y deseos, y las zonas de Mar del Pesar (Sea of Sorrow): la bahía de Telalejana y sus islas.',
        en: 'It isn\'t a map drawn again: it\'s the rooms of the game\'s own map, each in its area\'s colour, taken from its files. On it, Hornet at the bench you rest at and a dot for each piece you\'re missing in its room: Mask Shards, Spool Fragments, Memory Lockets, Craftmetal, Pale Oil and fleas. Without a save, all of them, as a guide. Bosses, benches, shops, keys and wishes too, and Sea of Sorrow\'s areas: Pharloom Bay and its islands.' },
    ],
    faq: [WHERE, FREE],
  },
  {
    id: 'journal', view: 'journal', slug: { es: 'diario-de-caza', en: 'hunters-journal' },
    link: { es: 'Diario de caza', en: 'Hunter\'s Journal' },
    title: { es: 'Diario de caza de Silksong: las 264 entradas, con Sea of Sorrow', en: 'Silksong Hunter\'s Journal: all 264 entries, with Sea of Sorrow' },
    description: {
      es: 'Las 264 entradas del Diario de caza de Hollow Knight: Silksong, con los textos y las notas del juego, cuántos enemigos te faltan para cada una y para el Recuerdo de cazadora.',
      en: 'The 264 entries of Hollow Knight: Silksong\'s Hunter\'s Journal, with the game\'s texts and notes, how many kills each one still needs, and how far you are from the Hunter\'s Memento.',
    },
    body: [
      { es: 'El Diario de caza como el del juego: cada entrada con su retrato, su descripción y, cuando la completas, sus notas de caza, y cuántos enemigos te faltan para cada una. Nuu da el Recuerdo de cazadora al completar las 258 necesarias (259 en Alma de acero), las 28 de Mar del Pesar incluidas: seis son opcionales. En una partida de antes de la versión 1.1, 230 (231).',
        en: 'The Hunter\'s Journal as the game\'s: each entry with its portrait, its description and, once you complete it, the hunter\'s notes, and how many kills each one still needs. Nuu gives the Hunter\'s Memento for the 258 required ones (259 in Steel Soul), Sea of Sorrow\'s 28 included: six are optional. In a game from before version 1.1, 230 (231).' },
    ],
    faq: [
      { q: { es: '¿Cuántas entradas tiene el Diario de caza?', en: 'How many entries does the Hunter\'s Journal have?' },
        a: { es: '264 en el modo Clásico y 265 en Alma de acero, con las 28 de Mar del Pesar. Para el Recuerdo de cazadora hacen falta 258 (259): seis son opcionales.', en: '264 in Classic and 265 in Steel Soul, with Sea of Sorrow\'s 28. The Hunter\'s Memento needs 258 (259): six are optional.' } },
      FREE,
    ],
  },
  {
    id: 'crest', view: 'tools', slug: { es: 'herramientas-y-blasones', en: 'tools-and-crests' },
    link: { es: 'Herramientas y blasones', en: 'Tools and Crests' },
    title: { es: 'Calculadora de herramientas y blasones de Silksong', en: 'Silksong Tools and Crests calculator' },
    description: {
      es: 'Cómo cambia cada estadística de Hornet con cada herramienta, blasón y mejora de Hollow Knight: Silksong: el daño de la aguja, del golpe concentrado, de cada habilidad y herramienta.',
      en: 'How each of Hornet\'s stats changes with each Tool, Crest and upgrade in Hollow Knight: Silksong: the damage of the Needle, the Needle Strike, each Silk Skill and each Tool.',
    },
    body: [
      { es: 'Elige un blasón, sus herramientas y su habilidad de seda, y los niveles de la aguja, del kit de fabricación y de la bolsa de herramientas, y la web te da cada cifra con la fórmula de la wiki y el redondeo del juego: el tajo de la aguja con sus modificadores (que se suman, no se multiplican), el golpe concentrado de cada blasón, las seis habilidades de seda, el daño, los usos y el coste de cada herramienta, la seda y enlazar.',
        en: 'Pick a Crest, its Tools and its Silk Skill, and the Needle, Crafting Kit and Tool Pouch levels, and the site gives you each figure with the wiki\'s formula and the game\'s rounding: the Needle\'s slash with its modifiers (which add, not multiply), each Crest\'s Needle Strike, the six Silk Skills, each Tool\'s damage, uses and cost, silk and the Bind.' },
      { es: 'Están también las cinco herramientas y el blasón Navegante de Mar del Pesar (Sea of Sorrow). Con tu partida, la build que llevas en el juego. Y cada build se comparte con un enlace.',
        en: 'Sea of Sorrow\'s five Tools and Seafarer Crest are here too. With your save, the build you wear in the game. And every build can be shared with a link.' },
    ],
    faq: [
      { q: { es: '¿Las herramientas mejoran con la aguja?', en: 'Do Tools get stronger with the Needle?' },
        a: { es: 'No: las herramientas suben con el kit de fabricación (un 60 % por nivel), y su munición, con la bolsa de herramientas. La aguja sube la aguja, el golpe concentrado y las habilidades de seda.', en: 'No: Tools grow with the Crafting Kit (60% per level), and their ammo with the Tool Pouch. The Needle raises the Needle, the Needle Strike and the Silk Skills.' } },
      FREE,
    ],
  },
  /* The expansion's own page: the Map opened on the Bay and its islands (`area`, <html data-area>). It's
     known by its English name in Spanish too («Mar del Pesar», UI_MENU_EXTRA_SOS), so both are said.
     Its facts are the site's data (design/00-study.md §9, Sea of Sorrow); test/pages.test.js checks them. */
  {
    id: 'sos', view: 'map', area: 'sea', slug: { es: 'sea-of-sorrow', en: 'sea-of-sorrow' },
    link: { es: 'Mar del Pesar (Sea of Sorrow)', en: 'Sea of Sorrow' },
    title: { es: 'Sea of Sorrow, el DLC de Silksong: mapa y guía en español', en: 'Silksong Sea of Sorrow map and guide: islands, bosses, items' },
    h1: { es: 'Sea of Sorrow (Mar del Pesar): mapa y guía', en: 'Silksong: Sea of Sorrow map and guide' },
    description: {
      es: 'El mapa de Sea of Sorrow (Mar del Pesar), la expansión de Hollow Knight: Silksong: cómo empezar, cómo llegar a cada isla, y dónde están sus mapas, jefes, herramientas y bancos.',
      en: 'The map of Sea of Sorrow, Hollow Knight: Silksong\'s expansion: how to start it, how to reach each island, and where its maps, bosses, Tools, keys and benches are.',
    },
    body: [
      { es: 'Mar del Pesar (Sea of Sorrow) es la expansión gratuita de Hollow Knight: Silksong. Añade la bahía de Telalejana y, mar adentro, las Islas Gemelas, la Cala Mordialmeja, La Concha Salada, el Arrecife Punzante, Los pilares, la Mansión Rompesal, la Fortaleza de los saqueadores, Gamorga, las Profundidades Ahogadas y El Bravilus. Este mapa las dibuja como el juego, sacadas de sus archivos, con sus jefes, bancos, llaves, herramientas, deseos y gente en su sala. Con tu partida, marca lo que ya tienes.',
        en: 'Sea of Sorrow is Hollow Knight: Silksong\'s free expansion. It adds Pharloom Bay and, out at sea, Twin Isles, Clambite Cove, The Salty Shell, Sharpshoal Reef, The Pillars, Saltbreak Manor, Scourer\'s Fort, Gamorga, the Drowned Depths and The Dauntilus. This map draws them as the game does, taken from its files, with their bosses, benches, keys, Tools, wishes and people in their rooms. With your save, it marks what you already have.' },
      { es: 'Trae cinco herramientas (Salpillo, Lanzasedales, Saquito de sal, Perla profunda y Textante), el blasón Navegante, 28 entradas del Diario de caza, tres relicarios de memorias y la pesca, con [reelbugs|60 especies de bichos capturables].',
        en: 'It brings five Tools (Saltpillo, Linecaster, Salt Satchel, Deep Pearl and Trextant), the Seafarer Crest, 28 Hunter\'s Journal entries, three Memory Lockets and fishing, with [reelbugs|60 species of reelbug].' },
    ],
    faq: [
      { q: { es: '¿Cómo se empieza Sea of Sorrow?', en: 'How do you start Sea of Sorrow?' },
        a: { es: 'Desde el Acto 2, por Pulgatopía, en los Conductos Putrefactos: tras un muro, a la derecha de esa sala, está el camino a la bahía de Telalejana. Para llegar hace falta la Capa de fayforno. Antes de cruzarlo, habla con Tipp y Pill en Campanilla: si entras en la bahía sin haber aceptado su deseo, El mar olvidado, ya no podrás aceptarlo.',
             en: 'From Act 2 on, through Fleatopia, in the Putrified Ducts: behind a wall, on the right of that room, is the way to Pharloom Bay. You need the Faydown Cloak to get there. Before you go through, talk to Tipp and Pill in Bellhart: once you enter the Bay without having taken their wish, The Forgotten Sea, you can\'t take it any more.' } },
      { q: { es: '¿Cómo se llega a cada isla?', en: 'How do you reach each island?' },
        a: { es: 'Bichobarca te lleva desde la bahía por rosarios: La Concha Salada (15), Islas Gemelas (25) y Cala Mordialmeja (30), desde el principio. Las demás se descubren desde otra isla: el Arrecife Punzante (30) desde las Islas Gemelas, la Fortaleza de los saqueadores (60) desde el arrecife, la Mansión Rompesal (45) desde la fortaleza, y Gamorga (70) desde la Cala Mordialmeja, con el Bulbo antirrayos del deseo Bichos a la deriva. A Los pilares, las Profundidades Ahogadas y El Bravilus solo se va en el Nadamarino, el submarino que se consigue en Gamorga y que viaja gratis.',
             en: 'The Boatbug takes you from the Bay for rosaries: The Salty Shell (15), Twin Isles (25) and Clambite Cove (30) from the start. The others are found from another island: Sharpshoal Reef (30) from Twin Isles, Scourer\'s Fort (60) from the reef, Saltbreak Manor (45) from the fort, and Gamorga (70) from Clambite Cove, with the Lightning Bulb from the wish Bugs Adrift. The Pillars, the Drowned Depths and The Dauntilus are only reached in the Seaswimmer, the submarine you get in Gamorga, which travels for free.' } },
      { q: { es: '¿Dónde están los mapas de Sea of Sorrow?', en: 'Where are the Sea of Sorrow maps?' },
        a: { es: 'Son seis. Escila vende en la bahía el Mapa de la bahía de Telalejana (80 rosarios) y los Mapas isleños (120). Los otros cuatro están en su propia zona: el de Gamorga, el de la Fortaleza de los saqueadores, el de las Profundidades Ahogadas y el del Bravilus.',
             en: 'There are six. Squill sells the Pharloom Bay Map (80 rosaries) and the Island Maps (120) in the Bay. The other four lie in their own area: Gamorga\'s, Scourer\'s Fort\'s, the Drowned Depths\' and The Dauntilus\'s.' } },
      { q: { es: '¿Qué jefes tiene Sea of Sorrow?', en: 'Which bosses are in Sea of Sorrow?' },
        a: { es: 'Cinco: Abersham el Insaciable en Los pilares, el Capitán Sangreazul en la bahía de Telalejana, Garra Pavorosa en las Profundidades Ahogadas, Plasmalax en Gamorga y Plasmidia en las Profundidades Ahogadas. Plasmidia solo aparece al pescar con el Señuelo de saviavida.',
             en: 'Five: Abersham the Insatiable at The Pillars, Captain Blueblood in Pharloom Bay, Dreadclaw in the Drowned Depths, Plasmalax in Gamorga and Plasmidia in the Drowned Depths. Plasmidia only appears when you fish with the Lifeblood Lure.' } },
      { q: { es: '¿Cuenta para el 100 %?', en: 'Does it count for 100%?' },
        a: { es: 'Suma siete puntos por encima del 100: las cinco herramientas, el blasón Navegante y su mejora. La finalización llega así al 107 %.',
             en: 'It adds seven points on top of the 100: the five Tools, the Seafarer Crest and its evolution. That takes completion up to 107%.' } },
      FREE,
    ],
  },
  /* Sea of Sorrow's fishing. COLLECTION_HEADING_REELBUGS, «Bichos capturables»; the list of the sixty
     (`bugs`) and the names by lure are the data's (tools/pages-reelbugs.js); test/pages.test.js checks
     the rest. */
  {
    id: 'reelbugs', view: 'reelbugs', slug: { es: 'bichos-capturables', en: 'reelbugs' }, bugs: RB.REGIONS,
    link: { es: 'Bichos capturables', en: 'Reelbugs' },
    title: { es: 'Bichos capturables de Silksong: dónde pescar los 60', en: 'Silksong reelbugs: where to catch all 60 species' },
    h1: { es: 'Bichos capturables: dónde pescar los 60 de Silksong', en: 'Reelbugs: where to catch all 60 in Silksong' },
    description: {
      es: 'Los 60 bichos capturables de Sea of Sorrow (Mar del Pesar), la expansión de Hollow Knight: Silksong: dónde pica más cada uno, con qué señuelo, y qué da Scratch por entregarlos.',
      en: 'All 60 reelbugs of Sea of Sorrow, Hollow Knight: Silksong\'s expansion: where each one bites best, which lure it needs, and what Scratch gives you for them.',
    },
    body: [
      { es: 'La pesca llega a Hollow Knight: Silksong con Mar del Pesar (Sea of Sorrow): 60 especies de bichos capturables, en las aguas de toda Telalejana y en lagos de lava. Aquí está cada una en el agua donde más pica, con su porcentaje y su sitio en el mapa. Con tu partida, ves cuáles has entregado, cuáles llevas en la red y cuáles te faltan.',
        en: 'Fishing comes to Hollow Knight: Silksong with Sea of Sorrow: 60 species of reelbug, in waters all over Pharloom and in lava lakes. Here is each one at the water where it bites most, with its odds and its place on the map. With your save, you see which ones you\'ve given, which are in your net and which are missing.' },
      { es: 'El porcentaje es la parte de las picadas de esa agua que son de esa especie, según los archivos del juego. Casi todas viven en varias aguas: su ficha las lleva todas al mapa.',
        en: 'The percentage is the share of that water\'s bites that are that species, from the game\'s files. Most of them live in several waters: each one\'s page takes them all to the map.' },
    ],
    faq: [
      { q: { es: '¿Cómo se desbloquea la pesca en Silksong?', en: 'How do you unlock fishing in Silksong?' },
        a: { es: 'En la Mansión Rompesal, una isla de Mar del Pesar. Allí Scratch te da el Lanzasedales al aceptar su deseo, Rito de faenante. La Bichobarca te lleva por 45 rosarios después de descubrir la mansión desde la Fortaleza de los saqueadores.',
             en: 'At Saltbreak Manor, one of Sea of Sorrow\'s islands. Scratch gives you the Linecaster there when you take his wish, Reeler\'s Rite. The Boatbug takes you for 45 rosaries once you\'ve found the manor from Scourer\'s Fort.' } },
      { q: { es: '¿Qué da Scratch por los bichos capturables?', en: 'What does Scratch give you for reelbugs?' },
        a: { es: 'Por 12 especies, un Relicario de memorias, y con él termina el Rito de faenante. Por 22, el Señuelo de lava. Por 36, la Llave de alcoba. Por las 60, el Recuerdo de faenante y un logro. Cada especie cuenta una vez.',
             en: 'For 12 species, a Memory Locket, which ends Reeler\'s Rite. For 22, the Lava Lure. For 36, the Bedchamber Key. For all 60, the Reeler\'s Memento and an achievement. Each species counts once.' } },
      { q: { es: '¿Cómo se cambia de señuelo, y dónde están?', en: 'How do you change lures, and where are they?' },
        a: { es: 'Se cambian descansando en un banco. El Lanzasedales ya trae el suyo. El Señuelo de lava te lo da Scratch por 22 especies, y el Señuelo de saviavida está en la propia mansión, tras la puerta que abre la Llave de alcoba, la de las 36.',
             en: 'You change them while resting at a bench. The Linecaster comes with its own. Scratch gives you the Lava Lure for 22 species, and the Lifeblood Lure is in the manor itself, behind the door the Bedchamber Key opens, the one for 36.' } },
      { q: { es: '¿Qué bichos capturables necesitan otro señuelo?', en: 'Which reelbugs need another lure?' },
        a: { es: `Ocho viven solo en lava y piden el Señuelo de lava: ${RB.named('lava').es}. Cinco solo pican con el Señuelo de saviavida: ${RB.named('lifeblood').es}. Los otros 47 pican con el señuelo del Lanzasedales.`,
             en: `Eight live only in lava and need the Lava Lure: ${RB.named('lava').en}. Five only bite the Lifeblood Lure: ${RB.named('lifeblood').en}. The other 47 bite the Linecaster's own lure.` } },
      { q: { es: '¿Cuentan para el 107 %?', en: 'Do they count for 107%?' },
        a: { es: 'No. La finalización no mira los bichos capturables ni lo que Scratch te da por ellos. El Lanzasedales sí: es una de las cinco herramientas de la expansión.',
             en: 'No. Completion doesn\'t look at the reelbugs or at what Scratch gives you for them. The Linecaster does count: it\'s one of the expansion\'s five Tools.' } },
      FREE,
    ],
  },
  {
    id: 'damage', view: 'fight', slug: { es: 'calculadora-de-danio', en: 'damage-calculator' },
    link: { es: 'Calculadora de daño', en: 'Damage calculator' },
    title: { es: 'Calculadora de daño de Silksong: golpes para cada jefe', en: 'Silksong damage calculator: hits to kill every boss' },
    description: {
      es: 'Cuántos golpes necesita cada enemigo y jefe de Hollow Knight: Silksong con tu build, con sus propios modificadores a tu nivel, el hilo negro del Acto 3 y los desafíos de enemigos.',
      en: 'How many hits each enemy and boss of Hollow Knight: Silksong takes with your build, through its own modifiers at your level, black-threaded in Act 3, and the enemy gauntlets.',
    },
    body: [
      { es: 'En Silksong cada enemigo recibe distinto daño según el nivel de lo que le golpea: por eso los golpes para matarlo son una pregunta por enemigo. Elige uno de los 292, o uno de los 56 desafíos de enemigos, y la web te da el daño de cada uno de tus ataques contra él, cuántos hacen falta y la forma más rápida de acabar, con tus herramientas y tu seda. Y al revés: cuántos golpes de cada ataque suyo te matan.',
        en: 'In Silksong each enemy takes different damage depending on the level of what hits it: so hits to kill it is a question per enemy. Pick one of the 292, or one of the 56 enemy gauntlets, and the site gives you each of your attacks\' damage against it, how many it takes and the quickest way through, with your Tools and your silk. And the other way: how many hits of each of its attacks kill you.' },
    ],
    faq: [
      { q: { es: '¿Por qué el mismo tajo hace distinto daño a cada enemigo?', en: 'Why does the same slash deal different damage to each enemy?' },
        a: { es: 'Porque cada enemigo lleva cinco modificadores, uno por nivel de la aguja o del kit: los del principio reciben más daño de una aguja mejorada. El daño es arma × modificador del enemigo × (1 + tus modificadores), redondeado al par más cercano.', en: 'Because each enemy carries five modifiers, one per Needle or Kit level: the early ones take more from an upgraded Needle. Damage is weapon × the enemy\'s modifier × (1 + your modifiers), rounded half to even.' } },
      FREE,
    ],
  },
];

/* Each page's guide (tools/pages.js, about): the art at the top of its block, the button up to
   its screen, and the icon it carries in the other pages' links. */
const GUIDE = {
  home: { art: 'assets/hornet/idle.png', icon: 'assets/hornet/stand.png', cta: { es: 'Importa tu partida', en: 'Import your save' } },
  analyzer: { art: 'assets/hornet/resting.png', icon: 'assets/hornet/sit.png', cta: { es: 'Importa tu partida', en: 'Import your save' } },
  completion: { art: 'assets/icons/items/mask-shard.webp', icon: 'assets/icons/items/mask-shard.webp', cta: { es: 'Mira lo que te falta', en: 'See what\'s missing' } },
  map: { art: 'assets/icons/items/farsight.webp', icon: 'assets/icons/items/farsight.webp', cta: { es: 'Abre el mapa', en: 'Open the map' } },
  sos: { art: 'assets/crests/seafarer.webp', icon: 'assets/icons/crests/seafarer.webp', cta: { es: 'Abre el mapa', en: 'Open the map' } },
  reelbugs: { art: 'assets/icons/reelbugs/worm.webp', icon: 'assets/icons/tools/linecaster.webp', cta: { es: 'Abre la lista', en: 'Open the list' } },
  journal: { art: 'assets/journal/art/name_mossbone_crawler.webp', icon: 'assets/icons/items/hunters-journal.webp', cta: { es: 'Abre el Diario', en: 'Open the Journal' } },
  crest: { art: 'assets/crests/hunter-3.webp', icon: 'assets/icons/crests/hunter.webp', cta: { es: 'Prueba builds', en: 'Try builds' } },
  damage: { art: 'assets/hornet/idle.png', icon: 'assets/icons/tools/straight-pin.webp', cta: { es: 'Calcula con tu build', en: 'Work it out with your build' } },
};
for (const page of PAGES) Object.assign(page, GUIDE[page.id]);

module.exports = { BRAND, LABELS, OG_ALT, APP_LD, PAGES };
