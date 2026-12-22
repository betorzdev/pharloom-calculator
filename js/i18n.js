/* js/i18n.js: Pharloom's interface language (English and Spanish, and more through packs).
   Four pieces:
     t(key, vars)    interface strings; {x} is replaced by vars.x
     pick(v)         resolves any { es, en } from the data or the engine
     nf(decimals)    number formatter with the active locale
     ready(id, cb)   loads a language's packs (js/lang/) before it's used
   The language lives in SS.i18n.lang; setLang() changes it and updates <html lang>.
   The game data (Tools, Crests, the Needle…) carries its own { es, en, key } in js/data.js and the
   other generated files; any other language finds the game's text by that key in its pack
   (design/148-languages-plan.md). Only the texts the site writes are here. A string that copies
   the game carries its key in a comment (CLAUDE.md, "Translations"): tools/game-text.js --audit checks it says the same. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});

  const UI = {
    /* Header */
    title:          { es: 'Calculadora de Telalejana', en: 'Pharloom Calculator' },
    goHome:         { es: 'Ir a Tu partida, la pantalla de inicio', en: 'Go to Your game, the home screen' },
    langGroup:      { es: 'Idioma', en: 'Language' },   // GAME_LANGUAGE
    share:          { es: 'Compartir', en: 'Share' },
    shareHint:      { es: 'Envía la web a alguien', en: 'Send the site to someone' },
    copyLink:       { es: 'Copiar enlace', en: 'Copy link' },
    // The donation link (js/app.js, KOFI): short, the game's own word; what the money is for goes in its
    // hint, and on the plaques (askLink) under it (design/03-redesign.md, step 1d).
    support:        { es: 'Donar', en: 'Donate' },   // DONATE
    supportHint:    { es: 'Donar en Ko-fi para mantener la web al día', en: 'Donate on Ko-fi to keep the site up to date' },
    supportWhy:     { es: 'para mantener la web al día', en: 'to keep the site up to date' },
    // The sister site's link (js/app-sister.js): the game's title, as it's sold in both languages; its
    // hint names the sister in each, as that site calls itself (its own title; «Amuletos» is Hollow
    // Knight's Spanish for Charms, PANE_CHARMS there).
    sister:         { es: 'Hollow Knight', en: 'Hollow Knight' },
    sisterHint:     { es: 'Calculadora de Hallownest: tu partida de Hollow Knight, el 112 %, el mapa y los amuletos', en: 'Hallownest Calculator: your Hollow Knight save, the 112%, the map and the Charms' },
    // Sea of Sorrow: its name as the game's text.
    sosName:        { es: 'Mar del Pesar', en: 'Sea of Sorrow' },   // UI_MENU_EXTRA_SOS
    sosWith:        { es: 'Con {name}', en: 'With {name}' },   // under the site's title
    sosWithHint:    { es: 'Abre el Mapa en la Bahía y sus islas', en: 'Opens the Map on the Bay and its islands' },
    sosHas:         { es: 'La Bahía y sus islas en el Mapa, sus {n} entradas del Diario, {r} bichos capturables y el camino al {max}', en: 'The Bay and its islands on the Map, its {n} Journal entries, {r} reelbugs and the road to {max}' },   // «Bichos capturables», the game's heading, in prose
    sosStale:       { es: 'Tu partida se importó antes de que la web leyera {name}: el juego marca {game} y aquí sale {site}. Vuelve a importarla para que cuente todo.',
                      en: 'Your save was imported before the site read {name}: the game shows {game} and here it\'s {site}. Import it again so everything counts.' },
    sosStaleBook:   { es: 'Tu partida se importó antes de que la web leyera todo lo de {name}. Vuelve a importarla para que cuente.',
      en: 'Your save was imported before the site read all of {name}. Import it again so it counts.' },
    linkCopied:     { es: 'Enlace copiado', en: 'Link copied' },
    linkCopiedDiscord: { es: 'Enlace copiado: pégalo en Discord', en: 'Link copied: paste it in Discord' },
    copyThis:       { es: 'Copia este enlace:', en: 'Copy this link:' },
    docTitle:       { es: 'Tu partida de Silksong: el 100 %, el mapa y las herramientas · Calculadora de Telalejana', en: 'Silksong save tracker, 100% checklist, map and Tools · Pharloom Calculator' },
    metaDescription:{ es: 'Importa tu partida de Hollow Knight: Silksong y mira qué te falta para el 100 % (107 % con Sea of Sorrow), en el mapa del propio juego, y cómo cambia Hornet con cada herramienta.',
                      en: 'Import your Hollow Knight: Silksong save and see what\'s missing for 100% (107% with Sea of Sorrow), on the game\'s own map, and how each Tool and Crest changes Hornet.' },

    /* The screen bar: the pages of the game's pause menu, with the game's own names where it has them. */
    navLabel:       { es: 'Pantallas', en: 'Screens' },
    navHome:        { es: 'Tu partida', en: 'Your game' },
    navGame:        { es: 'Inventario', en: 'Inventory' },   // PANE_INVENTORY
    navProgress:    { es: 'Progreso', en: 'Progress' },
    navMap:         { es: 'Mapa', en: 'Map' },   // PANE_MAP
    navJournal:     { es: 'Diario', en: 'Journal' },   // PANE_JOURNAL
    navReelbugs:    { es: 'Bichos capturables', en: 'Reelbugs' },   // COLLECTION_HEADING_REELBUGS
    navTools:       { es: 'Blasón', en: 'Crest' },   // PANE_TOOLS
    navFight:       { es: 'Combate', en: 'Combat' },
    /* On a phone the Crest screen and Combat fold into one tab. «Tools» would be the game's Tools,
       so it's named after what the two share, the build (the site says «build» in both languages). */
    navBuild:       { es: 'Build', en: 'Build' },
    savesTitle:     { es: 'Perfiles', en: 'Profiles' },   // the noun of PROFILE_CLEAR_PROMPT, in the plural (no game text for the screen's own title)

    /* A screen that isn't built yet (design/00-study.md §9). */
    soon:           { es: 'Aún no está: llega en la fase {n} del plan.', en: 'Not built yet: it comes in phase {n} of the plan.' },
    soonStudy:      { es: 'El estudio y el plan', en: 'The study and the plan' },

    /* Profiles: four, as the game's profile screen (SCREEN_SAVE_PROFILES), and free mode (js/app-saves.js).
       In the game's words: a slot is a profile («perfil», PROFILE_CLEAR_PROMPT), a playthrough a game
       («partida», PROFILE_NEW_GAME), the file a save file («archivo guardado», SAVE_CORRUPTED_TITLE).
       What carries no key here has no game text: written for context in those words. */
    saveSlot:       { es: 'Perfil {n}', en: 'Profile {n}' },   // a slot is a profile, as PROFILE_CLEAR_PROMPT says; the game numbers none
    saveSelect:     { es: 'Seleccionar perfil', en: 'Select Profile' },   // SCREEN_SAVE_PROFILES
    saveBtnHint:    { es: 'Elegir perfil: cuatro, como en el juego, o el Modo libre', en: 'Choose a profile: four, as in the game, or Free mode' },
    savesNoStorage: { es: 'Este navegador no deja guardar datos: solo hay un perfil', en: 'This browser doesn\'t let the site save data: there\'s only one profile' },
    freeMode:       { es: 'Modo libre', en: 'Free mode' },
    freeModeNote:   { es: 'Tu partida marcada a mano, y builds para probar: no es ninguno de tus perfiles', en: 'Your game marked by hand, and builds to try: it isn\'t one of your profiles' },
    saveCurrent:    { es: 'Estás aquí', en: 'You\'re here' },
    saveContinue:   { es: 'Continuar', en: 'Continue' },   // PAUSE_CONTINUE
    saveLoad:       { es: 'Cargar este perfil', en: 'Load this profile' },   // no game text
    saveImport:     { es: 'Importar datos de guardado', en: 'Import Save Data' },   // PS4_SAVE_IMPORT_LABEL without its «PS4™»
    saveImportShort:{ es: 'Importar', en: 'Import' },   // the same, on a phone
    saveImportBad:  { es: 'No se pueden leer los datos: busca user1.dat, user2.dat…', en: 'Save cannot be read: look for user1.dat, user2.dat…' },   // PROFILE_CORRUPTED, and where to look
    saveImportHint: { es: 'Elige un perfil (user1.dat…) de la carpeta con el número, no shared.dat ni una copia .bak.',
                      en: 'Pick a profile (user1.dat…) from the folder with the number, not shared.dat or a .bak copy.' },   // no game text
    saveImportHintGp: { es: 'Elige el archivo de nombre largo y sin extensión, no container.1.',
                      en: 'Pick the file with a long name and no extension, not container.1.' },   // no game text
    saveClear:      { es: 'Borrar', en: 'Clear' },
    saveClearAsk:   { es: '¿Borrar el perfil?', en: 'Clear Profile?' },   // PROFILE_CLEAR_PROMPT
    saveClearNote:  { es: 'Solo aquí: tu archivo guardado del juego no cambia.', en: 'Only here: your game\'s save file doesn\'t change.' },   // the file as SAVE_CORRUPTED_TITLE calls it
    saveAct:        { es: 'Acto {n}', en: 'Act {n}' },   // ACT_1_SUPER…, in the game's capitals there
    saveDefeated:   { es: 'Derrota', en: 'Defeated' },   // PROFILE_DEFEATED
    yes:            { es: 'Sí', en: 'Yes' },   // YES
    no:             { es: 'No', en: 'No' },   // NO
    steelSoul:      { es: 'Alma de acero', en: 'Steel Soul' },   // MODE_STEEL
    completion:     { es: 'Finalización', en: 'Completion' },   // COMPLETION
    rosaries:       { es: 'Rosarios', en: 'Rosaries' },   // INV_NAME_COIN

    /* Importing a profile from the game's save file; its restore points are the game's auto saves
       (RESTORE_SAVE_SELECTION_TITLE). No game text for the rest: written for context. */
    impTitle:       { es: 'Importar al Perfil {n}', en: 'Import into Profile {n}' },
    impMobile:      { es: 'Tus archivos guardados están en el ordenador donde juegas: abre esta web allí, importa tu partida y escanea su código con el móvil, o pásate el archivo a este dispositivo.',
                      en: 'Your save files are on the computer you play on: open this site there, import your game and scan its code with your phone, or move the file to this device.' },
    /* For console players (no save file they can reach): Free mode is how they follow their game.
       «Inventario» / «Inventory» is PANE_INVENTORY; the link carries it. */
    impConsole:     { es: '¿Juegas en consola? Marca tu partida a mano en el {inv} y el Mapa, en el Modo libre.',
                      en: 'Playing on a console? Mark your game by hand in the {inv} and on the Map, in Free mode.' },
    impOs:          { es: 'Tu sistema', en: 'Your system' },
    /* Your game on your phone (js/app-handoff.js): the computer shows a QR code, the phone keeps the
       game. No game text for any of it (the game knows no phones): written for context, a profile
       and a game in the game's words, as above. */
    handoff:        { es: 'Tu partida en el móvil', en: 'Your game on your phone' },
    handoffShort:   { es: 'En el móvil', en: 'On your phone' },
    handoffScan:    { es: 'Apunta la cámara del móvil al código', en: 'Point your phone\'s camera at it' },
    handoffSaved:   { es: 'guardado el {when}', en: 'saved {when}' },
    handoffMaking:  { es: 'Preparando el código…', en: 'Making the code…' },
    handoffNoCode:  { es: 'No se ha podido preparar el código', en: 'The code couldn\'t be made' },
    handoffCodeAlt: { es: 'Código QR con tu partida', en: 'QR code with your game' },
    handoffClose:   { es: 'Cerrar', en: 'Close' },
    handoffFrom:    { es: 'Desde tu PC', en: 'From your PC' },
    handoffUpdate:  { es: 'Para ponerla al día, escanea otra vez el código del PC', en: 'To bring it up to date, scan the code on your PC again' },
    handoffArrived: { es: 'Tu partida, desde tu PC · {name}', en: 'Your game, from your PC · {name}' },
    handoffUpdated: { es: 'Tu partida, al día desde tu PC · {name}', en: 'Your game, up to date from your PC · {name}' },
    handoffStale:   { es: 'Este código es de otra versión de la web: recárgala en el PC y escanéalo otra vez', en: 'This code is from another version of the site: reload it on your PC and scan again' },
    handoffBad:     { es: 'No se puede leer este código: escanéalo otra vez', en: 'This code can\'t be read: scan it again' },
    handoffOld:     { es: 'Este navegador no puede leer el código: actualízalo o prueba con otro', en: 'This browser can\'t read the code: update it or try another one' },
    handoffAsk:     { es: 'Los cuatro perfiles tienen otras partidas. ¿Cuál sustituye?', en: 'All four profiles hold other games. Which one does it replace?' },
    // Free mode's marks handed over (js/app-handoff.js): they replace the phone's Free mode's.
    handoffFreeAsk: { es: 'El Modo libre de este móvil ya tiene cosas marcadas. ¿Las sustituyes por las de tu PC?', en: 'Free mode on this phone already has things marked. Replace them with your PC\'s?' },
    handoffFreeReplace: { es: 'Sustituir', en: 'Replace' },
    handoffFreeArrived: { es: 'Modo libre, al día desde tu PC', en: 'Free mode, up to date from your PC' },
    /* The paid extras (js/premium.js, js/app-premium.js; design/150): one key opens three. The plate
       names them with the buttons' own words (liveFollow, handoffShort, freeMode); the bench is the
       game's («rest at a bench», EQUIP_BENCH_MSG); the buy button is the shops' own. */
    premiumTitle:   { es: 'Una clave, tres extras', en: 'One key, three extras' },
    premiumLiveWhat:{ es: 'Tu perfil se pone al día solo en cada banco', en: 'Your profile updates itself at every bench' },
    premiumAlso:    { es: 'Y además, tu partida en el móvil con un código QR', en: 'And also: your game on your phone, in one QR code' },
    premiumMarksWhat:{ es: 'Más de {n} marcas, para jugar en consola', en: 'Mark past {n}, for console players' },
    premiumOnce:    { es: 'una vez, para siempre', en: 'once, yours for good' },
    premiumBuy:     { es: 'Comprar', en: 'Purchase' },   // CTRL_BUY
    premiumHaveKey: { es: 'Tengo una clave', en: 'I have a key' },
    premiumKey:     { es: 'Tu clave', en: 'Your key' },
    premiumActivate:{ es: 'Activar', en: 'Activate' },
    premiumChecking:{ es: 'Comprobando', en: 'Checking' },
    premiumKeyWhere:{ es: 'Llegó en el correo del recibo.', en: 'It came in the receipt email.' },
    premiumEmpty:   { es: 'Escribe o pega la clave.', en: 'Type or paste the key.' },
    premiumBad:     { es: 'Esa clave no existe. Revísala y prueba otra vez.', en: 'That key doesn\'t exist. Check it and try again.' },
    premiumLimit:   { es: 'Esa clave ya se usa en todos los navegadores que permite. Libera uno desde él («Tu clave», al pie de la página) o desde el portal de Polar.', en: 'That key is already in use on as many browsers as it allows. Release one from that browser ("Your key", at the foot of the page) or from Polar\'s customer portal.' },
    premiumRevoked: { es: 'Esa clave ya no vale: se devolvió o se desactivó.', en: 'That key no longer works: it was refunded or disabled.' },
    premiumDenied:  { es: 'Polar no activa esa clave aquí: ya se usa en todos los navegadores que permite, o se devolvió o se desactivó.', en: 'Polar won\'t activate that key here: it\'s in use on as many browsers as it allows, or it was refunded or disabled.' },
    premiumOffline: { es: 'Sin conexión. Prueba otra vez en un momento.', en: 'No connection. Try again in a moment.' },
    premiumBack:    { es: 'Volver', en: 'Back' },
    premiumOk:      { es: 'Desbloqueado', en: 'Unlocked' },
    premiumThanks:  { es: '¡Gracias! Los tres extras son tuyos.', en: 'Thank you! The three extras are yours.' },
    premiumContinue:{ es: 'Continuar', en: 'Continue' },
    premiumMine:    { es: 'La clave está activa en este navegador.', en: 'The key is active in this browser.' },
    premiumRelease: { es: 'Liberar este navegador', en: 'Release this browser' },
    premiumReleaseWhat: { es: 'Para usar la clave en otro navegador.', en: 'To use the key in another browser.' },
    premiumReleased:{ es: 'Navegador liberado', en: 'Browser released' },
    premiumReleasedWhat: { es: 'La clave ya se puede activar en otro navegador.', en: 'The key can now be activated in another browser.' },
    premiumYourKey: { es: 'Tu clave', en: 'Your key' },
    premiumCheckAgain: { es: 'Comprobar otra vez', en: 'Check again' },
    premiumGone:    { es: 'Polar ya no acepta la clave guardada aquí: se devolvió, se desactivó o se liberó este navegador.', en: 'Polar no longer takes the key kept here: it was refunded, disabled, or this browser was released.' },
    premiumSpent:   { es: 'La clave guardada aquí se ha comprobado más veces de las que permite. Escribe a betorzdev@gmail.com.', en: 'The key kept here has been checked more times than it allows. Write to betorzdev@gmail.com.' },
    premiumStale:   { es: 'La clave guardada aquí lleva días sin comprobarse. Hace falta conexión.', en: 'The key kept here hasn\'t been checked in days. It needs a connection.' },
    premiumLocked:  { es: 'Extra de pago: {price}', en: 'Paid extra: {price}' },
    premiumTry:     { es: 'Prueba gratis', en: 'Free try' },
    premiumTryBenches: { es: 'Prueba gratis: {n} bancos', en: 'Free try: {n} benches' },
    premiumTryBench1:  { es: 'Prueba gratis: 1 banco', en: 'Free try: 1 bench' },
    premiumBenchesLeft:{ es: 'quedan {n} bancos', en: '{n} benches left' },
    premiumBenchLeft1: { es: 'queda 1 banco', en: '1 bench left' },
    premiumNotFollowing: { es: 'sin seguir', en: 'not following' },
    premiumTryOver: { es: 'Se acabó la prueba gratis: el Perfil {n} ya no se pone al día solo', en: 'The free try is over: Profile {n} no longer updates itself' },
    premiumMarksLeft:{ es: 'quedan {n} marcas', en: '{n} marks left' },
    premiumMarkLeft1:{ es: 'queda 1 marca', en: '1 mark left' },
    premiumMarksNone:{ es: 'no quedan marcas', en: 'no marks left' },
    cancel:         { es: 'Cancelar', en: 'Cancel' },   // CTRL_CANCEL
    /* The steps say it in few words (design/121): the keys go in a row, not in a sentence. */
    impStep1:       { es: 'Copia la carpeta', en: 'Copy the folder' },
    impStep2:       { es: 'Pégala en el selector', en: 'Paste it in the picker' },
    impStep3:       { es: 'Elige el archivo de tu perfil', en: 'Pick your profile\'s file' },
    impFiles:       { es: 'Un archivo por perfil del juego.', en: 'One file per game profile.' },
    impAuto:        { es: 'Guardados automáticos', en: 'Auto Saves' },   // RESTORE_SAVE_SELECTION_TITLE
    impFilesGp:     { es: 'Abre la carpeta con el número largo y, dentro, cada una hasta dar con un archivo de nombre largo y sin extensión: es un perfil. container.1 no lo es.',
                      en: 'Open the folder with the long number, then each one inside it until you find a file with a long name and no extension: that\'s a profile. container.1 isn\'t.' },   // no game text
    impCopy:        { es: 'Copiar', en: 'Copy' },
    impCopied:      { es: 'Copiada', en: 'Copied' },
    impEnter:       { es: 'Intro', en: 'Enter' },
    impDrop:        { es: 'Arrastra aquí tu archivo guardado', en: 'Drag your save file here' },
    impDropping:    { es: 'Suéltalo', en: 'Let go' },
    impReading:     { es: 'Leyendo…', en: 'Reading…' },
    impOr:          { es: 'o', en: 'or' },
    impChoose:      { es: 'Seleccionar archivo', en: 'Choose file' },
    impOther:       { es: 'Elegir otro archivo', en: 'Choose another file' },
    // shared.dat dropped where a profile goes: kept as the account's achievements (js/app-feats.js), and the profile still asked for.
    impShared:      { es: 'Es shared.dat: los logros de tu cuenta ({n}/{max}), ya en Progreso. Para tu partida, elige user1.dat (o user2, 3 o 4).',
                      en: 'That\'s shared.dat: your account\'s achievements ({n}/{max}), now in Progress. For your game, choose user1.dat (or user2, 3 or 4).' },
    impPrivate:     { es: 'Se lee en tu navegador: no se envía ni se cambia.', en: 'Read in your browser: never sent, never changed.' },
    impTime:        { es: '{h} h {m} min', en: '{h} h {m} min' },
    impVersion:     { es: 'Guardada con la versión {v}', en: 'Saved with version {v}' },
    impRestore:     { es: 'Guardado automático del {date}', en: 'Auto save of {date}' },   // RESTORE_SAVE_SELECTION_TITLE, in the singular
    impReplace:     { es: 'Sustituirá lo que tiene ahora el Perfil {n}.', en: 'It will replace what Profile {n} holds now.' },
    /* Following the game, said by what it gives: «rest at a bench» is the game's (EQUIP_BENCH_MSG:
       «while resting at a bench» / «mientras descansas en un banco»); the rest written for context.
       Browsers and systems are names, not translated. */
    impSync:        { es: 'Ponerlo al día en cada banco', en: 'Update it at every bench' },
    impBench:       { es: 'El Perfil {n} se pone al día solo cada vez que descansas en un banco', en: 'Profile {n} updates itself every time you rest at a bench' },   // its «rest at a bench» is EQUIP_BENCH_MSG's
    impOnlyIn:      { es: 'Solo en', en: 'Only in' },
    impOnOs:        { es: 'en', en: 'on' },
    impNotLinux:    { es: 'No en Linux', en: 'Not on Linux' },

    /* Following the game's file (js/live.js). No game text: written for context. */
    liveFollow:     { es: 'Seguir al juego', en: 'Follow the game' },
    liveFollowShort:{ es: 'Seguir', en: 'Follow' },   // the same, on a phone
    liveFollowHint: { es: 'Elige el archivo de este perfil: se pone al día con él ahora y cada vez que el juego guarde',
                      en: 'Pick this profile\'s file: it catches up with it now and every time the game saves' },
    liveFollowing:  { es: 'El Perfil {n} sigue ahora a {file}', en: 'Profile {n} now follows {file}' },
    liveFollowNo:   { es: 'Este navegador no deja guardar el vínculo con el archivo', en: 'This browser doesn\'t let the site keep the link to the file' },
    liveFollows:    { es: 'Sigue a {file}', en: 'Follows {file}' },
    liveUnlink:     { es: 'Dejar de seguir', en: 'Stop following' },
    liveState_live: { es: 'en vivo', en: 'live' },
    liveState_paused: { es: 'en pausa', en: 'paused' },
    liveState_blocked: { es: 'sin acceso', en: 'no access' },
    liveState_lost: { es: 'sin archivo', en: 'file missing' },
    /* The option quoted is the label of Chrome's own prompt (IDS_PERMISSION_ALLOW_EVERY_VISIT, its
       es translation; es-419 says «Permitir en cada visita»). */
    livePaused:     { es: 'Este perfil sigue a {file}, pero el navegador vuelve a pedir permiso para leerlo. Elige «Permitir en todas las visitas» y no lo pedirá más.',
                      en: 'This profile follows {file}, but the browser asks again for permission to read it. Choose "Allow on every visit" and it won\'t ask again.' },
    liveBlocked:    { es: 'Este navegador no deja que una web lea {file} por su cuenta en la carpeta donde está. Vuelve a importarlo, arrastrándolo, para poner el perfil al día.',
                      en: 'This browser doesn\'t let a site read {file} by itself in the folder it\'s in. Import it again, dragging it in, to bring the profile up to date.' },
    liveLost:       { es: 'No se encuentra {file}: el perfil conserva lo que tenía y vuelve a seguir al juego en cuanto el archivo aparezca.',
                      en: '{file} can\'t be found: the profile keeps what it had and follows the game again as soon as the file is back.' },
    liveResume:     { es: 'Seguir', en: 'Resume' },
    liveRelink:     { es: 'Buscar el archivo', en: 'Find the file' },
    liveResumeNo:   { es: 'Sin permiso, el perfil no sigue al juego', en: 'Without permission, the profile doesn\'t follow the game' },
    liveUpdated:    { es: 'Tu perfil se ha puesto al día con el juego', en: 'Your profile caught up with the game' },
    liveTag:        { es: 'Tu partida real', en: 'Your real game' },

    /* Your game: the start screen (js/app-home.js) */
    homeInviteBtn:  { es: 'Importar datos de guardado', en: 'Import Save Data' },   // PS4_SAVE_IMPORT_LABEL without its «PS4™»
    homeDiffers:    { es: 'El juego muestra {pct}: tu archivo es de una versión que cuenta distinto, o hay un fallo. Escríbenos.',
                      en: 'The game shows {pct}: your file is from a version that counts differently, or there\'s a bug. Write to us.' },
    homeJournal:    { es: 'Diario', en: 'Journal' },   // PANE_JOURNAL
    /* The bench card (design/03-redesign.md, step 3): the game has no «Resting at» of its own. */
    homeRest:       { es: 'Descansando en', en: 'Resting at' },
    homeKingdom:    { es: 'Telalejana', en: 'Pharloom' },   // MQ_BELLSHRINES_LOC
    homeGhost:      { es: 'Aquí irá tu partida', en: 'Your game goes here' },
    // The doors under it, what the site is without a save.
    homeDoors:      { es: 'Más en la web', en: 'More on the site' },   // read aloud only
    homeDoorMap:    { es: 'Cada fragmento de máscara, herramienta y jefe, en su sala', en: 'Every Mask Shard, Tool and boss, in its room' },
    homeDoorProgress: { es: 'Todo lo que cuenta para el {max}, pieza a pieza', en: 'Everything that counts for {max}, piece by piece' },
    homeDoorJournal: { es: 'Las {n} entradas, y dónde está cada una', en: 'All {n} entries, and where each one is' },
    homeDoorCrest:  { es: 'El daño de Hornet con cada herramienta y blasón', en: 'Hornet\'s damage with each Tool and Crest' },
    homeAllParts:   { es: 'Todo en Progreso', en: 'Everything in Progress' },
    homeGoProgress: { es: 'Lo que te falta para el {max}', en: 'What\'s missing for {max}' },
    aboutFold:      { es: 'Sobre esta web', en: 'About this site' },
    cat_tools:      { es: 'Herramientas', en: 'Tools' },
    cat_spools:     { es: 'Carretes de seda', en: 'Silk Spools' },
    cat_upgrades:   { es: 'Bolsa de herramientas y kit de fabricación', en: 'Tool Pouch & Crafting Kit' },   // INV_NAME_POUCHANDTOOLKIT
    cat_arts:       { es: 'Habilidades', en: 'Abilities' },   // es: PANE_SKILLS; en: the wiki's "Skills and Abilities" (the 100%'s Abilities), the game's Skills pane being the same
    cat_skills:     { es: 'Habilidades de seda', en: 'Silk Skills' },   // as the game says it in «Bind all Silk Skills»
    cat_crests:     { es: 'Blasones', en: 'Crests' },   // as the game says it in «Claim all Crests»
    cat_masks:      { es: 'Máscaras', en: 'Masks' },
    cat_needle:     { es: 'Mejoras de la aguja', en: 'Needle upgrades' },
    cat_hearts:     { es: 'Corazones de seda', en: 'Silk Hearts' },   // INV_DESC_SPOOL_SILKHEARTS
    cat_items:      { es: 'Siempreviva', en: 'Everbloom' },   // INV_NAME_WHITE_FLOWER

    /* Since the previous save (js/changes.js): Your game and the notice when the game saves */
    homeSince:      { es: 'Desde el guardado anterior', en: 'Since the previous save' },
    homeSinceAt:    { es: 'guardado {ago}', en: 'saved {ago}' },
    homeSinceAll:   { es: 'Ver las {n}', en: 'Show all {n}' },
    homeSinceFewer: { es: 'Ver menos', en: 'Show fewer' },
    /* Its groups' heads that the game doesn't name (the rest are the 100%'s categories, the
       Tasks pane and the Journal) */
    homeKindUpgrades: { es: 'Mejoras', en: 'Upgrades' },
    homeKindPieces: { es: 'Piezas', en: 'Pieces' },
    chMasks:        { es: 'Máscaras: {n}', en: 'Masks: {n}' },
    chSpools:       { es: 'Carretes de seda: {n}', en: 'Silk Spools: {n}' },
    chHearts:       { es: 'Corazones de seda: {n}', en: 'Silk Hearts: {n}' },
    chKit:          { es: 'Kit de fabricación, mejora {n}', en: 'Crafting Kit, upgrade {n}' },
    chPouch:        { es: 'Bolsa de herramientas, mejora {n}', en: 'Tool Pouch, upgrade {n}' },
    chJournal:      { es: 'Diario: {n} entradas nuevas o completadas', en: 'Journal: {n} entries new or completed' },
    chJournalOne:   { es: 'Diario: una entrada nueva o completada', en: 'Journal: one entry new or completed' },
    chMore:         { es: 'y {n} más', en: 'and {n} more' },
    chWish:         { es: 'tarea completada', en: 'task completed' },   // a PANE_QUESTS task, COMPLETED as the game says it
    chGauntlet:     { es: 'desafío superado', en: 'gauntlet cleared' },
    chToast:        { es: 'Tu partida: {list}', en: 'Your game: {list}' },

    /* The Crest screen (js/app-tools.js, js/engine.js) */
    ct_red:         { es: 'Rojas', en: 'Red' },
    ct_blue:        { es: 'Azules', en: 'Blue' },
    ct_yellow:      { es: 'Amarillas', en: 'Yellow' },
    ctEvery:        { es: 'un tajo cada {s} s', en: 'a slash every {s} s' },
    ctBrew:         { es: 'con {name}, {d} (cada {s} s, durante {l} s)', en: 'with {name}, {d} (every {s} s, for {l} s)' },
    ftSeconds:      { es: '{s} s sin parar', en: '{s} s nonstop' },
    ctSummary:      { es: 'Resumen de tus cifras', en: 'Your figures at a glance' },
    ctFull:         { es: 'No quedan huecos para herramientas {c}', en: 'No {c} slots left' },
    ctStage:        { es: 'evolución {n}', en: 'evolution {n}' },
    ctEvolution:    { es: 'Evolución', en: 'Evolution' },
    ctFocus:        { es: 'Concentración de la Cazadora', en: 'Hunter\'s focus' },
    ctFocusFull:    { es: 'Concentración plena', en: 'Full focus' },
    ctFury:         { es: 'Furia de la Bestia', en: 'Beast\'s fury' },
    ctFlint:        { es: '{name} activa', en: '{name} active' },   // {name}: the Tool's, as the game names it
    ctChallenge:    { es: 'Tras desafiar (primer golpe)', en: 'After a Challenge (first hit)' },
    ctSlash:        { es: 'Tajo', en: 'Slash' },
    ctAtt_slash:    { es: 'Tajo', en: 'Slash' },
    ctAtt_down:     { es: 'Tajo hacia abajo', en: 'Down-slash' },
    ctAtt_run:      { es: 'Tajo en carrera', en: 'Run-slash' },
    ctRend:         { es: 'Desgarramiento', en: 'Rend' },   // the Seafarer's follow-up, as CREST_SEAFARER_V2_DESC calls it
    ctRendUp:       { es: '{n} con una carga de Enlazar, con el blasón mejorado', en: '{n} with a Bind\'s charge, once the Crest is upgraded' },
    ctCloud:        { es: '{name}: {hits}', en: '{name}: {hits}' },   // a Tool's second damage: the Saltpillo's cloud
    ctBracket:      { es: '{base} × {x}', en: '{base} × {x}' },
    ctCrit:         { es: 'Golpe crítico', en: 'Critical hit' },
    ctCritChance:   { es: '{p} % de los golpes', en: '{p}% of hits' },
    ctStrike:       { es: 'Golpe concentrado', en: 'Needle Strike' },   // INV_NAME_SKILL_CHARGESLASH
    ctDpsShort:     { es: 'Daño por segundo', en: 'Damage a second' },
    ctBindHeals:    { es: 'Enlazar cura {n}', en: 'a Bind heals {n}' },
    ctBindFails:    { es: 'Enlazar falla', en: 'Bind fails' },   // the curse's; Bind as the game's button says it
    // The curse's Crest (a save made while cursed): the game names it nowhere and the wiki's page has no
    // ESname, so its wiki title stays in English in both (no source).
    ctCursed:       { es: 'Cursed Crest', en: 'Cursed Crest' },
    ctCurse:        { es: 'La maldición: sin herramientas ni habilidades, Enlazar falla y la seda no pasa de 3.', en: 'The curse: no Tools or Skills, Bind fails and silk stops at 3.' },   // BUTTON_CAST, INV_NAME_THREAD; the wiki's Cursed Crest page
    ctPrev:         { es: 'Blasón anterior', en: 'Previous Crest' },
    ctNext:         { es: 'Blasón siguiente', en: 'Next Crest' },
    ctPoint:        { es: 'Señala una herramienta para ver qué hace.', en: 'Point at a Tool to see what it does.' },
    ctDamage:       { es: 'de daño', en: 'damage' },   // after a Tool's or a Silk Skill's figure
    ctSilkCost:     { es: '{n} de seda', en: '{n} silk' },
    ctLinkFree:     { es: 'El enlace traía una build: está en el Modo libre', en: 'The link had a build: it\'s in Free mode' },
    /* Free mode's «Try with» (design/42, 2 A): everything, or your game marked in the Inventory. */
    ctTry:          { es: 'Probar con', en: 'Try with' },
    ctTryAll:       { es: 'Todo', en: 'Everything' },
    ctTryMine:      { es: 'Lo que tengo', en: 'What I have' },
    ctNoTools:      { es: 'Aún no has marcado ninguna herramienta: se marcan en el', en: 'No Tool marked yet: they\'re marked in the' },
    ctAmmo:         { es: '{n} usos', en: '{n} uses' },
    ctAmmo1:        { es: '{n} uso', en: '{n} use' },
    ctLoad:         { es: '{n} por carga', en: '{n} a load' },
    ctRefill:       { es: '{n} fragmentos de coraza', en: '{n} shell shards' },   // as INV_NAME_SHARD says them
    ctBody:         { es: 'Hornet', en: 'Hornet' },   // HORNET_NAME
    ctCasts:        { es: '{n} habilidades de {c} de seda', en: '{n} Skills of {c} silk' },
    ctCasts1:       { es: '{n} habilidad de {c} de seda', en: '{n} Skill of {c} silk' },
    ctBind:         { es: 'Enlazar', en: 'Bind' },   // BUTTON_CAST
    ctBindSub:      { es: 'cura {parts} máscaras en {s} s', en: 'heals {parts} masks in {s} s' },

    /* The Map (js/app-map.js) */
    mapBench:       { es: 'Tu banco', en: 'Your bench' },
    mapZoom:        { es: 'Tamaño del mapa', en: 'Map size' },
    mapCloser:      { es: 'Acercar', en: 'Zoom In' },   // CTRL_ZOOM_IN
    mapFurther:     { es: 'Alejar', en: 'Zoom Out' },   // CTRL_ZOOM_OUT
    mapFull:        { es: 'Mapa grande', en: 'Large map' },
    mapFullScreen:  { es: 'Pantalla completa', en: 'Full Screen' },   // VIDEO_FULLSCREEN
    mapFullExit:    { es: 'Salir de pantalla completa', en: 'Exit full screen' },
    mapSmall:       { es: 'Mapa normal', en: 'Normal map' },
    mapFind:        { es: 'Busca en el mapa: una zona, una pieza, un jefe', en: 'Search the map: an area, a piece, a boss' },
    mapFindShort:   { es: 'Busca en el mapa', en: 'Search the map' },   // the same, where the field is narrow (a phone)
    mapFindNone:    { es: 'Nada con ese nombre en el mapa.', en: 'Nothing by that name on the map.' },
    mapMark:        { es: 'Marcar como conseguido', en: 'Mark as had' },
    mapUnmark:      { es: 'Desmarcar', en: 'Unmark' },
    // Free mode, a Tool's card whose slot it shares with its upgrade: which of the two is marked.
    mapTwinHad:     { es: 'Conseguido: {tool}, aún sin su mejora', en: 'Got: {tool}, not its upgrade yet' },
    mapTwinUp:      { es: 'Conseguido con su mejora: {tool}', en: 'Got with its upgrade: {tool}' },
    mapFight:       { es: 'Luchar en Combate', en: 'Fight it in Combat' },
    mapCardClose:   { es: 'Cerrar', en: 'Close' },
    /* The Map's admin mode (js/app-map-admin.js, #…&admin=1): for the maintainer, not a visitor's screen. */
    admTitle:       { es: 'Admin · Mapa', en: 'Admin · Map' },
    admCount:       { es: '{m} movidas · {h} ocultas', en: '{m} moved · {h} hidden' },
    admPending:     { es: '{n} sin guardar', en: '{n} unsaved' },
    admHint:        { es: 'Elige una marca para moverla: arrástrala, o usa las flechas (Mayús: pasos grandes).', en: 'Pick a mark to move it: drag it, or use the arrow keys (Shift: big steps).' },
    admData:        { es: 'Datos', en: 'Data' },
    admNow:         { es: 'Ahora', en: 'Now' },
    admReset:       { es: 'Restablecer', en: 'Restore' },
    admHide:        { es: 'Ocultar', en: 'Hide' },
    admShow:        { es: 'Mostrar', en: 'Show' },
    admIsHidden:    { es: 'Oculta: no sale en el mapa.', en: "Hidden: it isn't on the map." },
    admUndo:        { es: 'Deshacer', en: 'Undo' },
    admSave:        { es: 'Guardar', en: 'Save' },
    admCopy:        { es: 'Copiar', en: 'Copy' },
    admSaved:       { es: 'Guardado en js/map-fixes.js', en: 'Saved to js/map-fixes.js' },
    admFail:        { es: 'No se pudo guardar: {e}', en: "Couldn't save: {e}" },
    admCopied:      { es: 'Copiado: sustituye FIXES en js/map-fixes.js', en: 'Copied: replace FIXES in js/map-fixes.js' },
    admServer:      { es: 'Guarda npm run admin', en: 'npm run admin saves' },
    admNoServer:    { es: 'Sin servidor (npm run admin): solo copiar', en: 'No server (npm run admin): copy only' },
    admMoved:       { es: 'Movidas', en: 'Moved' },
    admHidden:      { es: 'Ocultas', en: 'Hidden' },
    // The way finder's test (js/app-map-ways.js), for the maintainer: no game text.
    wfTitle:        { es: 'Buscador de caminos', en: 'Way finder' },
    wfHint:         { es: 'Pulsa un punto del mapa y luego otro', en: 'Click a point on the map, then another' },
    wfNone:         { es: 'No hay camino', en: 'No way there' },
    wfNoneLit:      { es: 'No hay camino con los viajes de esta partida; con todos abiertos, sí', en: "No way with this game's rides; with every ride open there is one" },
    wfOff:          { es: 'Ese punto no está en ninguna sala del mapa', en: "That point isn't in any room of the map" },
    wfLength:       { es: 'Longitud', en: 'Length' },
    wfRooms:        { es: 'Salas', en: 'Rooms' },
    wfRides:        { es: 'Viajes', en: 'Rides' },
    wfTime:         { es: 'Tiempo', en: 'Time' },
    wfOpen:         { es: 'Viajes abiertos', en: 'Rides open' },
    wfGame:         { es: 'Los de la partida', en: "The game's" },
    wfAll:          { es: 'Todos', en: 'All' },
    wfNoRides:      { es: 'Ninguno', en: 'None' },
    wfShapes:       { es: 'Formas de las salas', en: "Rooms' shapes" },
    wfSwap:         { es: 'Invertir', en: 'Swap' },
    wfClear:        { es: 'Borrar', en: 'Clear' },
    wfAudit:        { es: 'Revisar salas', en: 'Audit rooms' },
    wfRoom:         { es: 'Sala {n} de {all}', en: 'Room {n} of {all}' },
    wfDone:         { es: '{n} revisadas', en: '{n} checked' },
    wfPrev:         { es: 'Anterior', en: 'Previous' },
    wfNext:         { es: 'Siguiente', en: 'Next' },
    wfSeen:         { es: 'Está bien', en: 'Looks right' },
    wfIsSeen:       { es: 'Revisada', en: 'Checked' },
    wfMoving:       { es: 'Piezas que cambian', en: 'Pieces that change' },
    wfNoPieces:     { es: 'Ninguna', en: 'None' },
    wfDoors:        { es: 'Puertas', en: 'Doors' },
    wfPairHint:     { es: '✓ se pasa, ✗ no, * según una pieza. Pulsa para corregir al juego; otra vez, para volver a él.', en: '✓ a way, ✗ none, * by a piece. Click to overrule the game; again, to go back to it.' },
    wfWay:          { es: 'Se pasa', en: 'A way' },
    wfNoWay:        { es: 'No se pasa', en: 'No way' },
    wfFixed:        { es: 'corregido a mano', en: 'fixed by hand' },
    wfMoves:        { es: 'depende de una pieza que cambia', en: 'depends on a piece that changes' },
    wfSaved:        { es: 'Guardado en js/way-fixes.js', en: 'Saved to js/way-fixes.js' },
    wfCopied:       { es: 'Copiado: sustituye FIXES en js/way-fixes.js', en: 'Copied: replace FIXES in js/way-fixes.js' },
    mapMissing:     { es: 'Lo que falta', en: 'Missing' },
    mapPlaces:      { es: 'Lugares', en: 'Places' },
    mapNames:       { es: 'Nombres de zona', en: 'Area names' },
    mapHad:         { es: 'Mostrar completados', en: 'Show Completed' },   // INV_TOGGLE_COMPLETED_ON
    mapActUpTo:     { es: 'Hasta', en: 'Up to' },   // no game text: the Act filter's label (design/98), the Acts are saveAct
    mapFit:         { es: 'Entero', en: 'Whole' },
    mapAlt:         { es: 'El mapa de Telalejana', en: 'The map of Pharloom' },
    mapPlace_bench1:{ es: 'Banco', en: 'Bench' },   // KEY_BENCH
    mapPlace_bellway:{ es: 'Vía Campana', en: 'Bellway' },   // KEY_BELLWAY
    mapPlace_ventrica:{ es: 'Ventrica', en: 'Ventrica' },   // KEY_TUBE
    mapPlace_seaswimmer:{ es: 'Nadamarino', en: 'Seaswimmer' },   // BAY_SUBMERSIBLE
    // A Ventrica station by its name in the game, by its scene (js/app-map.js TUBE).
    mapTube_arborium: { es: 'Memorium', en: 'Memorium' },   // TUBE_NAME_ARBORIUM
    mapTube_city:     { es: 'Gran Vía Campana', en: 'Grand Bellway' },   // TUBE_NAME_CITYBELLWAY
    mapTube_hang:     { es: 'Altos Salones', en: 'High Halls' },   // TUBE_NAME_HANG
    mapTube_song:     { es: 'Cámaras Corales', en: 'Choral Chambers' },   // TUBE_NAME_SONG
    mapTube_enclave:  { es: 'Primer Santuario', en: 'First Shrine' },   // TUBE_NAME_ENCLAVE
    mapTube_hub:      { es: 'Terminus', en: 'Terminus' },   // TUBE_NAME_HUB
    mapTube_under:    { es: 'Talleres Inferiores', en: 'Underworks' },   // TUBE_NAME_UNDER
    // No game text for a respawn point (searched: respawn, reaparecer, wake): written for the context.
    mapRespawn:     { es: 'Tu punto de reaparición', en: 'Your respawn point' },
    mapClosed:      { es: 'sin abrir', en: 'not open yet' },
    mapToll:        { es: 'sin pagar el peaje', en: 'toll not paid' },
    // A Seaswimmer stop its travel map doesn't show yet (DiscoveredLocation_*): no game text, written for the context.
    mapNotFound:    { es: 'aún sin descubrir', en: 'not found yet' },
    mapGroup_upgrades: { es: 'Mejoras', en: 'Upgrades' },
    mapGroup_crest:   { es: 'Blasón', en: 'Crest' },   // PANE_TOOLS
    mapGroup_items:   { es: 'Objetos', en: 'Items' },
    mapGroup_places:  { es: 'Lugares', en: 'Places' },
    mapGroup_fights:  { es: 'Combates', en: 'Fights' },
    mapGroup_people:  { es: 'Gente', en: 'People' },
    mapGroup_quests:  { es: 'Tareas', en: 'Tasks' },   // PANE_QUESTS
    mapGroup_extras:  { es: 'Coleccionables', en: 'Collectibles' },
    mapGroup_secrets: { es: 'Secretos', en: 'Secrets' },
    mapShows:       { es: 'Qué se ve en el mapa', en: 'What the map shows' },
    mapShowAll:     { es: 'Mostrar todo', en: 'Show all' },
    mapHideAll:     { es: 'Esconder todo', en: 'Hide all' },
    mapOnlyHundred: { es: 'Solo el 100 %', en: 'Only the 100%' },
    mapToolsOut:    { es: 'Fuera del 100 %', en: 'Outside the 100%' },
    mapToolUpgrade: { es: 'Mejora de {tool}', en: 'Upgrades {tool}' },
    mapArtsIn:      { es: 'Del 100 %', en: 'Of the 100%' },
    mapToolLent:    { es: 'Te la presta un deseo y te la quita al cumplirlo', en: 'Lent by a wish, taken back once done' },
    // A Tool found and then handed over for good (the Snare Setter, for the wish Silk and Soul).
    mapToolGivenUp: { es: 'Se entrega para {wish} y ya no vuelve', en: 'Given up for {wish}; it doesn\'t come back' },
    // A Tool another lies in place of in Steel Soul (the Shell Satchel for the Dead Bug's Purse), in Free mode.
    // A boss that may come back to a place (the Skull Tyrant to Bone Bottom), its card in Free mode.
    mapBossBack:    { es: 'Puede volver a {area}', en: 'It may come back to {area}' },
    mapSteelInstead: { es: 'En {mode}, aquí está {tool} en su lugar', en: 'In {mode}, {tool} lies here instead' },
    /* A Tool sold that lies in another room once its seller is gone (js/spots.js ALSO): that room's
       mark, with no save and with one that has it there. */
    mapAlsoIf:      { es: 'Aquí si {npc} muere antes de que se lo compres', en: 'Here if {npc} dies before you buy it' },
    mapAlsoNow:     { es: '{npc} murió antes de que se lo compraras: está aquí', en: '{npc} died before you bought it: it lies here' },
    // What Act 3 moves to another room (js/spots.js ALSO, way { kind: 'moved' }): that room's mark, why it's there.
    mapMovedFoe:    { es: 'En el Acto 3, el {foe} que la lleva se muda a esta sala', en: 'In Act 3 the {foe} that carries it moves to this room' },
    mapMovedNpc:    { es: 'En el Acto 3 {npc} se va de {area}: rescátalo aquí y vuelve', en: 'In Act 3 {npc} leaves {area}: rescue him here and he goes back' },
    mapMovedSkipped: { es: 'Si entras en {area} sin haberlo vencido, te espera aquí desde el Acto {n}', en: 'If you enter {area} without beating it, it waits here from Act {n}' },
    mapPlaceNow_caravan: { es: 'La Caravana de las pulgas está aquí ahora', en: 'The Flea Caravan is here now' },
    mapPlaceIf_caravan:  { es: 'O aquí, si la Caravana de las pulgas está en esta parada', en: 'Or here, if the Flea Caravan is at this stop' },
    mapPlaceNow_bellway: { es: 'Te espera en esta Vía Campana', en: 'It waits for you at this Bellway' },
    mapMovedWish:   { es: 'En el Acto 3 está aquí, si no se ha concedido el deseo «{wish}»', en: 'In Act 3 it lies here, if the wish "{wish}" isn\'t granted' },
    /* What a vendor sells only in Act 3 (js/spots.js ALSO, a shop's), once who had it before is gone
       (Grindle's: Pebb's, Mort's, Lumble's wares): its mark there, with no save and in an Act 3 game. */
    mapAlsoSoldIf:  { es: 'Cuando {from} ya no está', en: 'Once {from} is gone' },
    mapAlsoSoldNow: { es: '{from} ya no está', en: '{from} is gone' },
    /* Silkshot's three repairs (js/spots.js VARIANTS): each place's card, the Ruined Tool's, and why
       a place is closed in a save. {item} the Ruined Tool (INV_NAME_BROKEN_SILKSHOT), {tool} the
       Silkshot (SILKSHOT_NAME), {npc} the Twelfth Architect (ARCHITECT_SHOP_TITLE). */
    mapShotRune:    { es: 'la runa de {area}', en: 'the rune in {area}' },
    mapShotRuined:  { es: 'Repárala para obtener la {tool} en uno de estos tres sitios', en: 'Repair it for the {tool} at one of these three places' },
    mapShotFirst:   { es: 'La primera reparación cierra las otras dos', en: 'The first repair closes the other two' },
    mapShotLeft:    { es: '{npc} se ha marchado.', en: '{npc} has left.' },
    mapGroupShow:   { es: 'Mostrar todo el grupo', en: 'Show the whole group' },
    mapGroupHide:   { es: 'Esconder todo el grupo', en: 'Hide the whole group' },
    mapFoldOpen:    { es: 'Abrir {g}', en: 'Open {g}' },
    mapFoldClose:   { es: 'Plegar {g}', en: 'Fold {g}' },
    mapSetChoose:   { es: 'Elegir cuáles', en: 'Choose which' },
    mapSet_relics:  { es: 'Reliquias', en: 'Relics' },   // COLLECTION_HEADING_RELICDEALER
    // The Map shows the whole map, faint where your game's doesn't yet; this leaves that out. No game source: written for context.
    mapWhole:       { es: 'Mapa completo', en: 'Whole map' },   // no game text: the site's own switch
    /* «Your run», a mode of the Map (js/app-run.js; design/150): the save's story, its Auto Saves
       (RESTORE_SAVE_SELECTION_TITLE) as the game names them. */
    runTitle:       { es: 'Tu recorrido', en: 'Your run' },
    runNow:         { es: 'Ahora', en: 'Now' },
    runAutoSave:    { es: 'Guardado automático', en: 'Auto save' },   // RESTORE_SAVE_SELECTION_TITLE, in the singular
    runHours:       { es: '{h} h', en: '{h} h' },
    runSince:       { es: 'Desde el anterior', en: 'Since the last one' },
    runSub:         { es: '{n} guardados automáticos · del {a} al {b}', en: '{n} Auto Saves · {a} to {b}' },
    runRooms:       { es: '{k} de {n} salas, en el orden en que entró en ellas', en: '{k} of {n} rooms, in the order she first walked in' },
    runAdd:         { es: 'Añade tus guardados automáticos', en: 'Add your Auto Saves' },
    runAddHint:     { es: 'Los archivos de la carpeta {folder}, junto a tu partida: el día, las horas y el % de cada momento.', en: 'The files in the {folder} folder, beside your save: the day, the hours and the % of each moment.' },
    runAddMore:     { es: 'Añadir más guardados automáticos', en: 'Add more Auto Saves' },
    runReading:     { es: 'Leyendo {i} de {n}…', en: 'Reading {i} of {n}…' },
    runPlay:        { es: 'Reproducir', en: 'Play' },   // CTRL_PLAY
    runPause:       { es: 'Pausa', en: 'Pause' },
    runAdded:       { es: 'Guardados automáticos añadidos: {n}', en: 'Auto Saves added: {n}' },
    runOther:       { es: '{n} de otra partida', en: '{n} from another game' },
    runNone:        { es: 'Ninguno es de esta partida', en: 'None of them is from this game' },
    runNoneRead:    { es: 'Ninguno es un guardado automático', en: 'None of them is an Auto Save' },
    mapWholeTip:    { es: 'Con lo que tu partida aún no ha dibujado, en tenue. En color, solo lo que ya dibuja el mapa de tu partida, parte a parte: la parte de una sala en la que aún no has entrado sale en tenue aunque el resto de la sala esté en color. Apágalo para verlo exactamente como el mapa de tu partida: sin las zonas cuyo mapa no has comprado ni lo que está sin cartografiar.',
                      en: 'With what your game hasn\'t drawn yet, faint. In colour, only what your game\'s map already draws, part by part: a part of a room you haven\'t been in yet stays faint even when the rest of the room is in colour. Turn it off to see it exactly as your game\'s map: without the areas whose map you haven\'t bought or what isn\'t mapped yet.' },
    mapArea:        { es: 'Zona', en: 'Area' },
    mapOnMap:       { es: 'Ver en el mapa', en: 'See on the map' },
    mapMore:        { es: 'y {n} más', en: 'and {n} more' },
    mapLayer_boss:  { es: 'Jefes', en: 'Bosses' },   // no game text for them together
    mapLayer_bells: { es: 'Santuario de Campana', en: 'Bellshrine' },   // BELLSHRINE
    mapLayer_locks: { es: 'Puertas cerradas', en: 'Locked doors' },   // BELLTOWN_HOUSE_LOCKED says «cerrado con llave»; no game text for the layer
    mapLayer_shops: { es: 'Vendedor', en: 'Vendor' },   // KEY_SHOP (the game's map key)
    mapLayer_caravan: { es: 'Caravana de las pulgas', en: 'Flea Caravan' },   // KEY_CARAVAN (the game's map key)
    mapLayer_shakra:{ es: 'Shakra', en: 'Shakra' },   // MAPPER_MAIN
    mapLayer_wishwall1: { es: 'Muro de deseos', en: 'Wishwall' },   // QUESTBOARD_TITLE
    mapLayer_givers:{ es: 'Quien pide un deseo', en: 'Who makes a wish' },
    mapLayer_giver1:{ es: 'Pide un deseo', en: 'Makes a wish' },
    mapLayer_people:{ es: 'Quien da algo del 100 %', en: 'Who gives a 100% thing' },
    // The wishes and the main objectives (js/spots.js TASKS). No game source: written for context.
    mapLayer_wspots:{ es: 'Dónde se concede un deseo', en: 'Where a wish is granted' },   // WISH_GRANTED, FIRST_WISH_DESC: the game grants wishes
    mapLayer_doing: { es: 'Deseos en curso', en: 'Wishes in progress' },
    mapLayer_qitems:{ es: 'Lo que pide un deseo', en: 'What a wish asks for' },
    mapLayer_goals: { es: 'Objetivos', en: 'Objectives' },   // TASKLIST_INTRO_PREFIX, TASKLIST_INTRO_2
    mapLayer_cocoon:{ es: 'Tu capullo', en: 'Your cocoon' },
    mapLayer_journal: { es: 'Diario', en: 'Journal' },   // PANE_JOURNAL
    'mapExtra_bone-scroll':        { es: 'Pergamino óseo', en: 'Bone Scroll' },   // INV_NAME_R_BONE_RECORD
    'mapExtra_weaver-effigy':      { es: 'Efigie de Tejedora', en: 'Weaver Effigy' },   // INV_NAME_R_WEAVER_TOTEM
    'mapExtra_choral-commandment': { es: 'Mandamiento coral', en: 'Choral Commandment' },   // INV_NAME_R_SEAL_CHIT
    'mapExtra_rune-harp':          { es: 'Arpa rúnica', en: 'Rune Harp' },   // INV_NAME_R_WEAVER_RECORD
    'mapExtra_psalm-cylinder':     { es: 'Cilindro de salmo', en: 'Psalm Cylinder' },   // INV_NAME_R_PSALM_CYL
    'mapExtra_arcane-egg':         { es: 'Huevo arcano', en: 'Arcane Egg' },   // INV_NAME_R_ANCIENT_EGG
    mapExtra_mossberry: { es: 'Baya musgosa', en: 'Mossberry' },   // INV_NAME_MOSSBERRY
    mapExtra_silkeater: { es: 'Devoraseda', en: 'Silkeater' },   // INV_NAME_SILK_GRUB
    mapExtra_memento:   { es: 'Recuerdos', en: 'Mementos' },   // COLLECTION_HEADING_MOMENTOS
    mapExtra_bellhome:  { es: 'Hogar campana', en: 'Bellhome' },   // BELLHOME
    mapExtra_voidMass:  { es: 'Masa de vacío', en: 'Void Mass' },   // NAME_BLACK_THREAD_CORE
    mapExtra_rosary:    { es: 'Alijos de rosarios', en: 'Rosary caches' },
    mapExtra_shard:     { es: 'Alijos de fragmentos de coraza', en: 'Shell Shard caches' },   // Shell Shards as the game's item says it, then the site's «caches»
    mapExtra_wall:      { es: 'Paredes rompibles', en: 'Breakable walls' },
    mapBell:        { es: 'Santuario de Campana de {area}', en: '{area} Bellshrine' },
    mapLock:        { es: 'Puerta cerrada', en: 'Locked door' },
    mapLockKey:     { es: 'Se abre con: {key}', en: 'Opened with: {key}' },
    // What opens a way (the Map's Passages): the game names none of these, so written for context.
    mapGroup_passage:   { es: 'Accesos', en: 'Passages' },   // no game text for them together
    mapLayer_levers:    { es: 'Palancas', en: 'Levers' },
    mapLayer_gates:     { es: 'Rejas', en: 'Gates' },
    mapLayer_shortcuts: { es: 'Atajos', en: 'Shortcuts' },
    mapLayer_silkwalls: { es: 'Muros de seda', en: 'Silk walls' },
    mapLever:       { es: 'Palanca', en: 'Lever' },
    mapPlate:       { es: 'Placa de presión', en: 'Pressure plate' },
    mapGate:        { es: 'Reja', en: 'Gate' },
    mapShortcut:    { es: 'Atajo', en: 'Shortcut' },
    mapSilkwall:    { es: 'Muro de seda', en: 'Silk wall' },
    mapSilkwallNote:{ es: 'Se corta con la {skill}.', en: 'Cut with {skill}.' },   // {skill}: Silkspear's name, the game's
    // The area maps (each mark carries its own name, the game's), and the rosaries and shell shards
    // lying in a room (each its item's name).
    mapExtra_map:      { es: 'Mapa', en: 'Map' },   // INV_NAME_MAP
    mapExtra_rosaries: { es: 'Rosarios', en: 'Rosaries' },   // INV_NAME_COIN
    mapExtra_shards:   { es: 'Fragmentos de coraza', en: 'Shell Shards' },   // INV_NAME_SHARD
    // Inside the Rosaries' and Shell Shards' sets, the strings and bundles by the game's item for them.
    mapLayer_strings:  { es: 'Ristra de rosarios', en: 'Rosary String' },   // INV_NAME_COIN_SET_S
    mapLayer_bundles:  { es: 'Manojo de fragmentos', en: 'Shard Bundle' },   // INV_NAME_SHARD_POUCH
    mapMapMachine:  { es: 'Máquina de mapas: {price} rosarios', en: 'Map machine: {price} rosaries' },   // the machine's own prompt, CITADEL_MAP_PROMPT, says what it is; written for context (design/118, 8 A)
    // The keys, key items, lifts, loose rosaries, small cocoons and hidden corners: the game names
    // none of these groups, so written for context (each key and item carries its own game name).
    mapLayer_keys:     { es: 'Llaves', en: 'Keys' },
    mapLayer_lifts:    { es: 'Ascensores', en: 'Lifts' },
    mapExtra_keyitems: { es: 'Objetos clave', en: 'Key items' },   // no game text for them together
    mapExtra_cocoons:  { es: 'Capullos de seda', en: 'Silk cocoons' },   // no game text: the small «Silk Grub Small Cocoon» objects
    mapExtra_beads:    { es: 'Rosarios sueltos', en: 'Loose rosaries' },
    mapExtra_hidden:   { es: 'Rincones ocultos', en: 'Hidden corners' },
    mapLift:        { es: 'Ascensor', en: 'Lift' },
    mapCocoon:      { es: 'Capullo de seda', en: 'Silk cocoon' },
    mapBead:        { es: 'Rosarios sueltos', en: 'Loose rosaries' },
    mapHidden:      { es: 'Rincón oculto', en: 'Hidden corner' },
    mapHiddenNote:  { es: '{n} en esta sala', en: '{n} in this room' },
    // Eva's rewards: {npc} CREST_UPG_SHRINE_MAIN, {crest} CREST_HUNTER_NAME, {vest} UI_MSG_TITLE_EXTRASLOT_NAME.
    mapExtra_eva:   { es: 'Lo que da {npc}', en: 'What {npc} gives' },
    pgHatchery:     { es: 'Roca Eclosión', en: 'Hatchery Rock' },   // BAY_LOCATION_ARMADA: no area of the Map's
    crestEvolved:   { es: '{crest}, evolución {n}', en: '{crest}, evolution {n}' },   // the Seafarer's: the game names it as the Crest
    mapEvaHunter:   { es: '{crest}, evolución {n}', en: '{crest}, evolution {n}' },
    mapEvaYellow:   { es: '{vest}: ranura amarilla', en: '{vest}: yellow slot' },
    mapEvaBlue:     { es: '{vest}: ranura azul', en: '{vest}: blue slot' },
    mapEvaMeet:     { es: '{npc} la da al conocerla.', en: '{npc} gives it on meeting her.' },
    mapEvaSlots:    { es: '{npc} lo da con {n} ranuras abiertas, sin contar las de {crest}.', en: '{npc} gives it at {n} slots open, the {crest} Crest aside.' },
    mapEvaOpen:     { es: 'Ranuras abiertas', en: 'Slots open' },   // with a save, a count: «Ranuras abiertas 12/12» (design/118, 3 A)
    mapScrounge:    { es: 'Scrounge', en: 'Scrounge' },   // BELLHART_RELICDEALER_MAIN
    mapScroungeNote:{ es: 'Compra las reliquias.', en: 'Buys the relics.' },
    mapLayer_npc:   { es: 'El resto de la gente', en: 'Everyone else' },
    mapNotMet:      { es: 'Aún no os habéis visto', en: 'Not met yet' },
    mapTrade_couriers: { es: 'Ofrecen deseos de entrega.', en: 'Offer delivery wishes.' },   // the wish type: TYPE_COURIER_TITLE
    mapTrade_druid:    { es: 'Cambia bayas musgosas por rosarios.', en: 'Trades Mossberries for rosaries.' },
    // The Boatbug (BAY_BOATBUG_MAIN), who sails from Pharloom Bay until Hornet has the Seaswimmer, then only catches Flinn (BOATBUG_GAME_*).
    mapTrade_boatbug: { es: 'Lleva a las islas por entre {a} y {b} rosarios.', en: 'Sails to the islands for {a} to {b} rosaries.' },
    mapTrade_boatbugCell: { es: 'En el calabozo: vuelve a la bahía al abrirlo.', en: 'In the brig: back in the Bay once it\'s opened.' },   // the brig, «el calabozo»: INV_DESC_FORT_CELL_KEY
    mapTrade_boatbugBack: { es: 'Paga rosarios por capturar aletines.', en: 'Pays rosaries for catching Flinn.' },
    // How one of the sea's islands is reached: {place} BAY_LOCATION_*, {wish} QUEST «Bugs Adrift», {swim} BAY_SUBMERSIBLE.
    mapSeaRaft:    { es: 'A la {place}, por {n}, solo con «{wish}» en marcha.', en: '{place}, for {n}, only while {wish} is on.' },
    mapSeaSpy:     { es: 'Se descubre con el catalejo de otra isla.', en: 'Found through another island\'s spyglass.' },   // «catalejo», "spyglass": BOATBUG_DISCOVERED_FORT
    mapSeaLever:   { es: 'Consigue el Nadamarino', en: 'Acquire the Seaswimmer' },   // BAY_GET_SUB_DESC
    mapSeaFrom:    { es: 'Se llega por {place}, parada del {swim}.', en: 'Reached by {place}, a stop of the {swim}.' },
    mapCocoonNote:  { es: 'Donde caíste por última vez: tus rosarios te esperan ahí.', en: 'Where you last fell: your rosaries wait there.' },
    mapUnmapped:    { es: 'Aún no tienes su mapa', en: 'You don\'t have its map yet' },
    mapAreaRooms:   { es: '{n} de {m} salas visitadas', en: '{n} of {m} rooms visited' },
    mapAreaRoomsAll:{ es: '{m} salas', en: '{m} rooms' },
    mapAreaHundred: { es: 'Del 100 %: {n}', en: 'For 100%: {n}' },
    mapAreaJournal: { es: 'Del Diario: {n}', en: 'Journal: {n}' },
    mapAreaGauntlets: { es: 'Desafíos: {n}', en: 'Gauntlets: {n}' },
    mapBeaten:      { es: 'Derrotado', en: 'Defeated' },
    mapNotBeaten:   { es: 'Sin derrotar', en: 'Not defeated yet' },
    mapToJournal:   { es: 'Ver en el Diario', en: 'See in the Journal' },
    mapRung:        { es: 'Ya suena', en: 'Rung' },
    mapNotRung:     { es: 'Aún sin tocar', en: 'Not rung yet' },
    mapShakraNote:  { es: 'Vende {n} mapas de zona', en: 'Sells {n} area maps' },
    mapShakraLeft:  { es: 'Te faltan los mapas de: {list}', en: 'Maps you don\'t have: {list}' },
    mapBeastHere:   { es: '{n} en esta sala', en: '{n} in this room' },
    // A card's counts in its state row (design/118, 3 A: «Derrotados 9/25»), and a place with nothing
    // left for you (6 A), the site's words; the game's own prompt on a card, quoted as its (4 A).
    mapDefeated:    { es: 'Derrotados', en: 'Defeated' },
    mapNothingLeft: { es: 'Aquí ya no queda nada', en: 'Nothing left here' },
    mapPrompt:      { es: '«{text}»', en: '"{text}"' },
    // Where an entry's enemies only come in a gauntlet's waves (js/spots.js JOURNAL; the site's words).
    mapBeastWaves:  { es: 'Solo en las oleadas de {fight}', en: 'Only in the waves of {fight}' },
    mapBeastWavesAny: { es: 'Solo en las oleadas de un combate', en: 'Only in a fight\'s waves' },
    // Hornet's cocoon: the rosaries it holds (HeroCorpseMoneyPool; the game's word: INV_NAME_COIN).
    mapCocoonRosaries: { es: 'Guarda {n} rosarios.', en: 'Holds {n} rosaries.' },
    /* A Map card's Needs (design/119, 5 A): its label and an «or» between two ways (no game text for
       either), the words round a requirement's name (a wish "taken" / «tomado» as Hornet says it,
       COURIER_SHORT_QUEST_ACCEPTED; what to bring; the enemies to free), written for the context. */
    mapNeeds:       { es: 'Hace falta', en: 'Needs' },
    mapOr:          { es: 'o', en: 'or' },
    mapNeedTake:    { es: 'tomar {name}', en: 'take {name}' },
    mapNeedBring:   { es: 'llevar {name}', en: 'bring {name}' },
    mapNeedFree:    { es: 'liberar: {name}', en: 'free: {name}' },
    // A picture on a card that leads to its mark: its tooltip.
    mapOnMapOf:     { es: '{name}: ver en el mapa', en: '{name}: see on the map' },
    // A card's actions (design/119, 4 A): one word under the picture, the full words its name (mapFight, mapHuntGo, mapToJournal).
    mapFightShort:  { es: 'Luchar', en: 'Fight' },
    mapHuntShort:   { es: 'Cazar', en: 'Hunt' },
    mapSetInInv:    { es: 'Se fija en el Inventario', en: 'Set in the Inventory' },   // the Inventory: PANE_INVENTORY
    // A vendor's wares as pictures: the group's name for a screen reader.
    mapSellsL:      { es: 'Del 100 %', en: 'For 100%' },
    mapSellsLeftL:  { es: 'Te falta de aquí', en: 'Still here for you' },
    // What Frey's furnishings wait for (js/shop.js needs), and the names in them.
    mapNeedVisited: { es: 'haber entrado en el {place}', en: 'having been in the {place}' },
    mapNeedRelic:   { es: 'una reliquia vendida a {npc}', en: 'a relic sold to {npc}' },
    mapNeedCollection: { es: 'la colección de {npc} completa', en: '{npc}\'s collection complete' },
    mapBellhome:    { es: 'Hogar campana', en: 'Bellhome' },   // BELLHOME
    mapCardinius:   { es: 'Guardián de las Bóvedas Cardinius', en: 'Vaultkeeper Cardinius' },   // LIBRARIAN_RELIC_SUPER+LIBRARIAN_RELIC_MAIN
    // How an extra is had when no one sells it (js/spots.js EXTRAS more.how).
    mapSpeedPrize:  { es: 'Premio de un reto de velocidad', en: 'A speed challenge\'s prize' },
    mapThroughChapel: { es: 'Por la {place}, tras «{wish}»', en: 'Through the {place}, after "{wish}"' },
    // One hanging at the screen's top edge (tools/gen-spots.js HIGH): where to strike it from. Written for
    // context; «golpear hacia arriba» / "striking upwards" as the game's FG_JUGGLE_INTRO_REPEAT, «salta» BUTTON_JUMP.
    mapHighUp:      { es: 'En lo alto de la cueva: desde el saliente de su derecha, salta y golpea hacia arriba', en: 'At the top of the cave: from the ledge on its right, jump and strike upwards' },
    // An objective's steps the game pins on one point (js/spots.js STEPS).
    mapSteps:       { es: 'Pasos: {list}', en: 'Steps: {list}' },
    mapStepNow:     { es: 'en curso', en: 'current' },
    // A hunt's grounds (design/103): the Wishwall's way there, the focus, and what each room gives.
    // Written for the context; a wish is "taken" / «tomado» as Hornet says it (COURIER_SHORT_QUEST_ACCEPTED),
    // to hunt / «cazar» as the wishes' own lines (QUEST_FINEPINS_DESC_INV, «Da caza a…»).
    mapHuntGo:      { es: 'Dónde cazar: {wish}', en: 'Where to hunt: {wish}' },
    mapHuntFocus:   { es: '{wish}: dónde cazar', en: '{wish}: where to hunt' },
    mapHuntDrops:   { es: 'Para el deseo «{wish}», una vez tomado: {item}.', en: 'For the wish "{wish}", once taken: {item}.' },
    // One enemy, two places (js/spots.js TASKS alt, by the shortcut): the Flintbeetle's.
    mapAltShortcutShut: { es: 'Este {foe} cambia de sitio: está aquí hasta que se abre el atajo de la trampilla, y luego en otra sala.', en: 'This {foe} moves: it\'s here until the trapdoor shortcut is opened, then in another room.' },
    mapAltShortcutOpen: { es: 'Este {foe} cambia de sitio: está aquí una vez abierto el atajo de la trampilla; hasta entonces, en otra sala.', en: 'This {foe} moves: it\'s here once the trapdoor shortcut is opened; until then, in another room.' },
    mapWishGranted: { es: 'Deseo concedido', en: 'Wish Granted' },   // WISH_GRANTED
    mapDone:        { es: 'Completado', en: 'Completed' },   // COMPLETED
    mapNotDone:     { es: 'Sin cumplir', en: 'Not done yet' },
    // A mark the game has taken away (design/86, 2 A): the site's words, the game has none for it.
    mapLost:        { es: 'Ya no está', en: 'No longer there' },
    mapLostAct3:    { es: 'El juego lo retira al empezar el Acto 3.', en: 'The game takes it away when Act 3 begins.' },
    mapLostArena:   { es: 'Solo se lucha en una de las dos arenas, y luchaste en {name}.', en: 'Only one of the two arenas is fought, and you fought {name}.' },
    // Grindle's cell door, gone with him (design/89-map-leftovers, 3 A): {npc} GRINDLE_MAIN, {a} SHELLWOOD_MAIN, {b} WILDS, {boss} NAME_SPINNER_BOSS.
    mapLostCell:    { es: 'La celda de {npc} se va cuando llegas a {a} o {b}, o vences a {boss}: él sale por su cuenta.', en: '{npc}\'s cell goes once you reach {a} or {b}, or beat {boss}: he gets out on his own.' },
    // Garmond and Zaza's duel over the Whispering Vaults (js/spots.js BOSSES more.lost): {a} ENCLAVE.
    mapLostGarmond: { es: 'Solo se baten contigo antes de instalarse en el {a}.', en: 'They only duel you before they settle in {a}.' },
    // The High Halls' bank once its vault is opened and left (js/spots.js EXTRAS): {foe} NAME_ROSARY_THIEF.
    mapLostBank:    { es: 'Un {foe} se lleva lo que dejas en el banco tras abrirlo.', en: 'A {foe} takes what you leave in the bank once you\'ve opened it.' },
    // Hunter's March's fifth gauntlet (js/gauntlets.js lost): {npc} ANT_MERCHANT_*, {tool} the Curveclaw.
    mapLostSkarr:   { es: 'Solo aparece si el {npc} muere cuando ya has superado el primer desafío de la sala y aún no tienes {tool}.', en: 'It only appears if the {npc} dies once you\'ve cleared the room\'s first gauntlet and while you don\'t have the {tool}.' },
    // What was left in a memory (js/spots.js MEMORIES): {boss} its boss.
    mapLostMemory:  { es: 'Ese recuerdo se cierra para siempre cuando cae su jefe: {boss}.', en: 'That memory closes for good once its boss falls: {boss}.' },
    mapLostShip:    { es: 'No se puede volver al barco una vez que escapas de él.', en: 'There\'s no going back to the ship once you\'ve escaped it.' },
    // What lies under a gauntlet's lava once it stops (js/spots.js EXTRAS, the Far Fields').
    mapLostLava:    { es: 'Al superar el desafío de esta sala, la lava lo cubre para siempre.', en: 'Once you clear this room\'s gauntlet, the lava covers it for good.' },
    // What's left in a Crest's chapel (js/spots.js EXTRAS, person CHAPEL): {crest} CREST_<X>_NAME (Reaper, Wanderer, Beast, Architect); «blasón de», as UI_MSG_TITLE_CREST.
    mapLostChapel:  { es: 'La puerta de esta capilla se cierra para siempre en cuanto sales de ella con el blasón de {crest}.', en: 'This chapel\'s door locks for good once you leave it with the {crest} Crest.' },

    /* Combat: your build against one enemy (js/app-fight.js) */
    ftToWin:        { es: 'tajos para ganar', en: 'slashes to win' },
    ftToFall:       { es: 'golpes suyos te tumban', en: 'of its hits take you down' },
    ftHpN:          { es: '{n} de vida', en: '{n} health' },
    ftMasksN:       { es: '{n} máscaras', en: '{n} masks' },
    ftTheirsShort:  { es: 'Lo que te hace', en: 'What it does to you' },
    ftHow:          { es: 'Cómo se calcula', en: 'How it\'s worked out' },
    ftLeft:         { es: 'quedan {n}/{m}', en: '{n}/{m} left' },
    ftHpLeft:       { es: '{n} / {m} de vida', en: '{n} / {m} health' },
    ftBindBtn:      { es: 'Enlazar: +{n} ({c} de seda)', en: 'Bind: +{n} ({c} silk)' },   // Bind as BUTTON_CAST says it
    ftUndo:         { es: 'Deshacer', en: 'Undo' },
    ftReset:        { es: 'Reiniciar', en: 'Start over' },
    ftLogStart:     { es: 'Contra {name}: {hp} de vida. Toca un movimiento para jugar la pelea.', en: 'Against {name}: {hp} health. Tap a move to play the fight out.' },
    ftUndoHint:     { es: 'Deshace el último movimiento (Ctrl+Z)', en: 'Undoes the last move (Ctrl+Z)' },
    ftClock:        { es: '{s} s de pelea', en: '{s} s of fighting' },
    ftGNeedle:      { es: 'Aguja', en: 'Needle' },   // INV_NAME_NAIL1
    ftGSilk:        { es: 'Seda', en: 'Silk' },   // INV_NAME_THREAD
    ftGTools:       { es: 'Herramientas', en: 'Tools' },
    ftGTime:        { es: 'Tiempo', en: 'Time' },
    ftTauntNote:    { es: 'el próximo tajo, +50 %', en: 'the next slash, +50%' },
    ftEff_brew:     { es: 'tajos más rápidos {s} s', en: 'faster slashes for {s} s' },
    ftEff_flint:    { es: '+50 % a la aguja {s} s', en: '+50% to the Needle for {s} s' },
    ftEff_plasm:    { es: '+1 máscara de plasmio', en: '+1 Plasmium mask' },
    ftPiece:        { es: 'Farol {n}', en: 'Lantern {n}' },
    ftCore:         { es: 'Núcleo', en: 'Core' },
    ftCrit:         { es: 'Crítico', en: 'Critical' },
    ftCritHint:     { es: 'el {p} % de los tajos', en: '{p}% of slashes' },
    ftCritTitle:    { es: 'Un golpe crítico triplica el tajo: decides tú cuándo sale, con su probabilidad a la vista.', en: 'A critical hit triples the slash: you decide when it comes, with its chance in view.' },
    ftWait:         { es: 'Esperar', en: 'Wait' },
    ftWaitFor_hearts: { es: 'hasta el próximo hilo de tus corazones de seda', en: 'until your Silk Hearts\' next strand' },
    ftWaitFor_stagger: { es: 'hasta que se levante', en: 'until it gets up' },
    ftWaitFor_fury: { es: 'hasta que acabe la furia', en: 'until the fury ends' },
    ftWaitFor_reaper: { es: 'hasta que acabe la seda de los tajos', en: 'until the slashes\' silk ends' },
    ftWaitFor_brew: { es: 'hasta que acabe el brebaje', en: 'until the brew wears off' },
    ftWaitFor_flint: { es: 'hasta que se apague la aguja', en: 'until the Needle cools' },
    ftWaitFor_wisp: { es: 'hasta la próxima llama fatua', en: 'until the next wisp' },   // the wisps as WISP_LANTERN_DESC calls them
    ftWhy_silk:     { es: 'Te falta seda', en: 'Not enough silk' },
    ftWhy_ammo:     { es: 'Sin usos', en: 'No uses left' },
    ftWhy_full:     { es: 'Ya tienes todas las máscaras', en: 'Already at full masks' },
    ftWhy_target:   { es: 'No hay a quién golpear', en: 'Nothing to hit' },
    ftWhy_nothing:  { es: 'Nada que hacer', en: 'Nothing to do' },
    ftWhy_over:     { es: 'La pelea ha acabado', en: 'The fight is over' },
    ftBindFury:     { es: 'Enlazar: furia, hasta +{n} ({c} de seda)', en: 'Bind: fury, up to +{n} ({c} silk)' },   // Bind as BUTTON_CAST says it
    ftBinding:      { es: 'Enlazando: un golpe ahora te quita la curación y toda la seda.', en: 'Binding: a hit now takes the heal and all your silk.' },
    ftBindingBell:  { es: 'Enlazando: {name} para un golpe, pero te quita la curación.', en: 'Binding: {name} stops a hit, but the heal is lost.' },
    ftDone:         { es: 'Hecho', en: 'Done' },
    ftChipFocus:    { es: 'Concentración ×{x}', en: 'Focus ×{x}' },
    ftChipFocusBuild: { es: 'Concentración: {n}/{m} golpes', en: 'Focus: {n}/{m} hits' },
    ftChipFury:     { es: 'Furia {s} s · +{n}', en: 'Fury {s} s · +{n}' },
    ftChipTimed:    { es: '{name} {s} s', en: '{name} {s} s' },
    ftChipChallenge:{ es: 'Próximo tajo +50 %', en: 'Next slash +50%' },
    ftChipMask:     { es: '{name} entera', en: '{name} whole' },
    ftChipMaskBroken: { es: '{name} rota', en: '{name} broken' },
    ftChipReserve:  { es: '{name}: 1', en: '{name}: 1' },
    ftChipReserveUsed: { es: '{name}: gastado', en: '{name}: used' },
    ftFury:         { es: 'La furia', en: 'The fury' },
    ftStaggerCount: { es: 'Aturdimiento {n}/{max} · combo {c}/{k}', en: 'Stagger {n}/{max} · combo {c}/{k}' },
    ftStaggered:    { es: 'Aturdido · {s} s', en: 'Staggered · {s} s' },
    ftStaggeredWait:{ es: 'Aturdido hasta que esperes', en: 'Staggered until you wait' },
    ftStaggeredNote:{ es: 'Aturdido, no ataca: es tu momento para enlazar o para lo más fuerte.', en: 'Staggered, it doesn\'t attack: your window to Bind or to hit hardest.' },
    ftStaggerGame:  { es: 'al golpe {n}, o con {c} seguidos a menos de {w} s; {s} s en el suelo, {x} s menos por golpe', en: 'at hit {n}, or {c} in a row under {w} s apart; {s} s down, {x} s less a hit' },
    ftStaggerGameNoTime: { es: 'al golpe {n}, o con {c} seguidos a menos de {w} s', en: 'at hit {n}, or {c} in a row under {w} s apart' },
    ftPhaseN:       { es: 'Fase {n} de {m}', en: 'Phase {n} of {m}' },
    ftWaveN:        { es: 'Oleada {n} de {m}', en: 'Wave {n} of {m}' },
    ftTarget:       { es: 'A quién golpeas', en: 'Who you hit' },
    ftWon:          { es: 'Victoria', en: 'Victory' },
    ftDeadNote:     { es: 'Le quitaste {n} de {m}.', en: 'You took {n} of {m}.' },
    ftAgain:        { es: 'Otra vez', en: 'Again' },
    ftSumTime:      { es: 'Tiempo', en: 'Time' },
    ftSumDps:       { es: 'Daño por segundo', en: 'Damage per second' },
    ftSumHits:      { es: 'Movimientos', en: 'Moves' },
    ftSumTaken:     { es: 'Máscaras perdidas', en: 'Masks lost' },
    ftSumSilk:      { es: 'Seda gastada', en: 'Silk spent' },
    ftSumBinds:     { es: 'Enlaces', en: 'Binds' },
    ftLogCrit:      { es: '{name}, crítico: −{n} · le quedan {hp}', en: '{name}, critical: −{n} · {hp} left' },
    ftLogStagger:   { es: '{name} se aturde ({s} s)', en: '{name} staggers ({s} s)' },
    ftLogStaggerCombo: { es: '{name} se aturde con el combo ({s} s)', en: '{name} staggers from the combo ({s} s)' },
    ftLogStaggerNoTime: { es: '{name} se aturde', en: '{name} staggers' },
    ftLogStaggerEnd:{ es: 'Se levanta', en: 'It gets up' },
    ftLogHearts:    { es: '+1 de seda de tus corazones de seda (tienes {n})', en: '+1 silk from your Silk Hearts ({n})' },
    ftLogOver:      { es: 'Se acaba: {name}', en: 'Wears off: {name}' },
    ftLogBindLost:  { es: 'El golpe corta el enlace: sin curación, y pierdes tus {s} de seda', en: 'The hit breaks the Bind: no heal, and your {s} silk lost' },
    ftLogBindLostKept: { es: 'El golpe corta el enlace: sin curación', en: 'The hit breaks the Bind: no heal' },
    ftLogWarded:    { es: '{name} para el golpe: {move}', en: '{name} stops the hit: {move}' },
    ftLogFractured: { es: '{name} se rompe y te deja con 1 máscara', en: '{name} breaks and leaves you 1 mask' },
    ftLogEye:       { es: '{name}: +{n} de seda', en: '{name}: +{n} silk' },
    ftLogFocus:     { es: 'Concentración: la aguja, ×{x}', en: 'Focus: the Needle, ×{x}' },
    ftLogFocusLost: { es: 'Pierdes la concentración', en: 'Focus lost' },
    ftLogLifesteal: { es: 'La furia te devuelve una máscara (tienes {m})', en: 'The fury gives a mask back ({m})' },
    ftLogReaperSilk:{ es: '+1 de seda de los fragmentos', en: '+1 silk from the fragments' },
    ftLogBrew:      { es: '{name}: tajos más rápidos durante {s} s', en: '{name}: faster slashes for {s} s' },
    ftLogFlint:     { es: '{name}: la aguja, +50 % durante {s} s', en: '{name}: the Needle, +50% for {s} s' },
    ftLogPlasm:     { es: '{name}: +1 máscara (tienes {m})', en: '{name}: +1 mask ({m})' },
    ftLogChallenge: { es: 'El próximo tajo, +50 %', en: 'The next slash, +50%' },
    ftLogBindFree:  { es: '{name} te enlaza: +{n} máscaras', en: '{name} Binds you: +{n} masks' },
    ftLogFury:      { es: 'Furia {s} s: cada tajo que acierta te devuelve una máscara, hasta {n}', en: 'Fury for {s} s: each slash that lands gives a mask back, up to {n}' },
    ftLogReaper:    { es: '{name}: {s} s en que tus tajos sueltan seda', en: '{name}: {s} s of your slashes releasing silk' },
    ftLogWait:      { es: 'Esperas {s} s', en: 'You wait {s} s' },
    ftLogPartDown:  { es: '{name} cae', en: '{name} falls' },
    ftLogHeal:      { es: '{name} recupera {n} (queda con {hp})', en: '{name} heals {n} ({hp} now)' },
    ftSimNote:      { es: 'La pelea: el reloj solo cuenta lo que tardan tus movimientos (el tajo al ritmo de tu blasón, el golpe concentrado su carga, enlazar su tiempo); las habilidades, las herramientas y el desafío cuentan 0 s, porque ni los archivos del juego leídos ni la wiki dan su tiempo. El aturdimiento sale de los archivos del juego: cuánto suma cada golpe (un tajo 1, uno con {wanderer} 0,8…; lo que no se encontró, 1), cuándo cae y cuánto dura. {flint} dura 8 s y {wisp} gasta un hilo cada 4 s, según la wiki. Un golpe mientras enlazas te quita la curación y la seda, como en el juego.', en: 'The fight: the clock only counts what your moves take (a slash at your Crest\'s pace, the Needle Strike its charge, a Bind its time); Skills, Tools and the Challenge count 0 s, as neither the game\'s files read here nor the wiki give their time. The stagger comes from the game\'s files: what each hit adds (a slash 1, one with {wanderer} 0.8…; what wasn\'t found, 1), when it drops and how long for. {flint} lasts 8 s and {wisp} spends a strand every 4 s, as the wiki says. A hit while you Bind takes the heal and the silk, as in the game.' },
    ftLogYou:       { es: '{name}: −{n} · le quedan {hp}', en: '{name}: −{n} · {hp} left' },
    ftLogHit:       { es: '{name}: −{n} máscaras · te quedan {m}', en: '{name}: −{n} masks · {m} left' },
    ftLogHit1:      { es: '{name}: −1 máscara · te quedan {m}', en: '{name}: −1 mask · {m} left' },
    ftLogBind:      { es: 'Enlazas: +{n} máscaras', en: 'You Bind: +{n} masks' },
    ftLogPhase:     { es: 'Fase {n}', en: 'Phase {n}' },
    ftLogWin:       { es: '{name} cae en {n} golpes', en: '{name} falls in {n} moves' },
    ftLogLose:      { es: 'Hornet cae', en: 'Hornet falls' },
    ftSearch:       { es: 'Buscar un enemigo', en: 'Find an enemy' },
    ftNone:         { es: 'Ningún enemigo se llama así.', en: 'No enemy by that name.' },
    ftBoss:         { es: 'jefe', en: 'boss' },
    ftHp:           { es: 'Vida', en: 'Health' },
    ftBlack:        { es: 'Con hilo negro (Acto 3): {n}', en: 'Black-threaded (Act 3): {n}' },
    ftMods:         { es: 'Daño que recibe, por nivel', en: 'Damage it takes, by level' },
    ftModsNote:     { es: 'Tu aguja, tu golpe concentrado y tus habilidades usan el nivel {n}; tus herramientas, el {k}.', en: 'Your Needle, Needle Strike and Skills use level {n}; your Tools, level {k}.' },
    // An entry the wiki's tables lack, read from the game's files (js/enemies.js src).
    ftOneHit:       { es: 'En los archivos del juego no tiene vida ni modificadores: muere al primer golpe.', en: "In the game's files it has no health or modifiers: the first hit kills it." },
    ftStagger:      { es: 'Se aturde tras', en: 'Staggers after' },
    ftPhases:       { es: 'Fases', en: 'Phases' },
    ftPhaseAt:      { es: 'Fase {n}: con {x} de vida ({p} %)', en: 'Phase {n} at {x} health ({p}%)' },
    ftPhaseAtHp:    { es: 'Fase {n}: con {x} de vida', en: 'Phase {n} at {x} health' },
    ftPhaseAfter:   { es: 'Fase {n}: tras {x} de daño', en: 'Phase {n} after {x} damage' },
    // The shares of one of the fight's bars (Signis's 720 of the Forebrothers' 720 + 520).
    ftPhaseAtOf:    { es: 'Fase {n}: con {x} de vida de {o} ({p} %)', en: 'Phase {n} at {x} of {o} health ({p}%)' },
    ftPhasePieces:  { es: 'Fase {n}: {k} piezas de {x} de vida, cada una rota a 0 o tras {h} golpes contados', en: 'Phase {n}: {k} pieces of {x} health, each broken at 0 or after {h} counted hits' },
    ftPhasePiece:   { es: 'Fase {n}: una pieza de {x} de vida, rota a 0 o tras {h} golpes contados', en: 'Phase {n}: one piece of {x} health, broken at 0 or after {h} counted hits' },
    // Father of the Flame's pieces: a hit counts only after a cooldown run while still (js/engine.js, pieces).
    ftPieceCount:   { es: 'un golpe cuenta si la pieza lleva {c} s quieta tras los {r} s que tarda en recuperarse: uno cada {g} s como pronto', en: 'a hit counts once the piece has been still {c} s after its {r} s recovery: one every {g} s at the soonest' },
    ftPiecePaceFirst: { es: 'A tu ritmo ({t} s por tajo) solo cuenta el primero: nunca llega a estar quieta', en: 'At your pace ({t} s a slash) only the first counts: it is never still' },
    ftPiecePaceAll: { es: 'A tu ritmo ({t} s por tajo) cuentan todos', en: 'At your pace ({t} s a slash) every hit counts' },
    ftPiecePace:    { es: 'A tu ritmo ({t} s por tajo) cuenta uno de cada {e}', en: 'At your pace ({t} s a slash) one hit in {e} counts' },
    ftPieceDamage:  { es: 'se rompe por el daño: {u} por pieza', en: 'it breaks by damage: {u} a piece' },
    ftPieceHits:    { es: 'se rompe por la cuenta: {u} por pieza', en: 'it breaks by the count: {u} a piece' },
    ftPieceSpaced:  { es: 'con los golpes a {g} s, bastan {h}', en: 'with the hits {g} s apart, {h} will do' },
    ftPhaseHeal:    { es: 'Cuando cae uno, el otro, si tiene {x} de vida o menos, recupera {a}, hasta {m} como mucho', en: 'When one falls, the other, at {x} health or less, heals {a}, to {m} at most' },
    ftPhaseReset:   { es: 'A 0 de vida, si se falla el remate, vuelve a {x}', en: 'At 0 health, if the finishing prompt is missed, it goes back to {x}' },
    ftPhasesNote:   { es: 'Del propio juego: cambia de fase cuando su vida baja a esa cifra. Los tajos, con tu aguja desde la vida llena.', en: 'From the game itself: it moves on once its health drops to that. The slashes, with your Needle from full health.' },
    ftPhasesBelowNote: { es: 'Algunas el juego las compara con un «menor que» estricto: cambia por debajo de su cifra, no al llegar a ella, y la que se muestra ya es una menos.', en: 'Some the game compares with a strict "less than": it moves on below its number, not at it, and the figure shown is already one under.' },
    ftPhasesBarsNote: { es: 'Del propio juego: cada fase tiene su propia vida, y juntas suman la del combate. Los tajos, con tu aguja desde el principio.', en: 'From the game itself: each phase has a health of its own, and together they make the fight\'s. The slashes, with your Needle from the start.' },
    ftHits:         { es: '{n} golpes', en: '{n} hits' },
    ftHits1:        { es: '{n} golpe', en: '{n} hit' },
    ftYours:        { es: 'Lo que le haces', en: 'What you do to it' },
    ftYoursNote:    { es: 'Cada golpe ya lleva su modificador a tu nivel; los usos, contando con que todos aciertan.', en: 'Each hit already carries its modifier at your level; the uses, counting every hit landing.' },
    ftUses:         { es: '{n} para matarlo', en: '{n} to kill it' },
    ftFormula:      { es: '{base} × {x} × {m}', en: '{base} × {x} × {m}' },
    ftPlan:         { es: 'Lo más rápido', en: 'The quickest way' },
    ftPlanThrows:   { es: '{n} × {name}', en: '{n} × {name}' },
    ftPlanSlash:    { es: 'un tajo', en: 'one slash' },
    ftPlanSlashes:  { es: '{n} tajos', en: '{n} slashes' },
    ftPlanCasts:    { es: '{n} × {name}', en: '{n} × {name}' },
    ftAnd:          { es: 'y', en: 'and' },
    ftPlanNote:     { es: 'Primero las cargas de tus herramientas rojas; luego los menos tajos posibles, con las habilidades que paga su seda (1 por tajo, empezando con tus {s} llenos, sin enlazar).', en: 'Your red Tools\' loads first; then the fewest slashes, with the Skills their silk pays for (1 a slash, starting with your {s} full, no Bind).' },
    ftLoad:         { es: 'una carga, {p} % de su vida', en: 'a full load, {p}% of its health' },
    ftTheirsNote:   { es: 'Máscaras por golpe según la wiki (1 cuando no lo dice); los nombres de los ataques son de la wiki: el juego no los nombra.', en: 'Masks per hit as the wiki gives them (1 when it doesn\'t); the attacks\' names are the wiki\'s: the game doesn\'t name them.' },
    ftTheirsGameNote: { es: 'Máscaras por golpe sacadas de los archivos del juego: su cuerpo al tocarlo y el más fuerte de sus ataques, con lo que lanza (proyectiles, bombas, la explosión de su cadáver).', en: 'Masks per hit from the game\'s own files: its body on contact, and the strongest of its attacks, what it throws included (projectiles, bombs, its corpse\'s burst).' },
    ftTheirsBlackNote: { es: 'Con hilo negro, cada golpe quita 2 máscaras: el juego vuelve de vacío todos sus golpes (sacado de sus archivos).', en: 'Black-threaded, every hit takes 2 masks: the game makes all its hits void (read from its files).' },
    ftContact:      { es: 'Al tocarlo', en: 'On contact' },
    ftStrongest:    { es: 'Su ataque más fuerte', en: 'Its strongest attack' },
    ftMixed:        { es: '{a} o {b} según dónde esté', en: '{a} or {b} depending on where it is' },
    ftToDie:        { es: '{n} te matan', en: '{n} kill you' },
    ftToDie1:       { es: '{n} te mata', en: '{n} kills you' },
    ftIfBind:       { es: '{n} si enlazas', en: '{n} if you Bind' },
    ftBindNote:     { es: 'Si enlazas: los golpes llegan repartidos a lo largo de la pelea más rápida, que acaba con su último tajo. Tu carrete empieza lleno y guarda {s} de seda: cada tajo que acierta suma 1 hasta llenarlo, y con él lleno se pierde; tus habilidades gastan la suya en cuanto la tienen. Enlazar cuesta {c} y cura {h} máscaras, y enlazas en cuanto cura del todo o cuando el golpe siguiente te mataría.', en: 'If you Bind: the hits come spread over the quickest fight, which ends with its last slash. Your spool starts full and holds {s} silk: each slash that lands adds 1 until it\'s full, and past that it\'s lost; your Skills spend theirs as soon as it\'s there. A Bind costs {c} and heals {h} masks, and you Bind as soon as it heals in full or when the next hit would kill you.' },
    ftBindHearts:   { es: 'Regeneras seda hasta tener {n} (1 por corazón de seda que tengas): 1 cada {b} s ({a} s con el carrete vacío) en que no cambie. Contando con que la pelea dura los {t} s que tarda el tajo en matar, cada tajo que acierta (cada {i} s) reinicia la cuenta, así que suma {x}; y mientras enlazas se detiene.', en: 'You regenerate silk up to {n} (1 per Silk Heart you have): 1 every {b} s ({a} s from an empty spool) in which it doesn\'t change. Taking the fight to last the {t} s the slash takes to kill, each slash that lands (every {i} s) restarts the count, so it adds {x}; and while you Bind it stops.' },
    ftBindRing:     { es: '{name} ya cuenta: suma 1 a ese tope y multiplica los tiempos por {k}.', en: '{name} is in: it adds 1 to that cap and multiplies the times by {k}.' },
    ftBindNoHearts: { es: 'Sin corazones de seda no regeneras seda.', en: 'With no Silk Hearts, no silk regenerates.' },
    ftBindReserve:  { es: 'Y {name} da un enlace más.', en: 'And {name} gives one more Bind.' },
    ftBindEye:      { es: 'Y {name} da seda con los golpes que recibes sin el carrete lleno.', en: 'And {name} gives silk from the hits you take while your spool isn\'t full.' },
    ftModes:        { es: 'Contra qué', en: 'Against what' },
    ftModeFoe:      { es: 'Un enemigo', en: 'One enemy' },
    ftModeGauntlets:{ es: 'Desafíos de enemigos', en: 'Enemy gauntlets' },
    ftWaves:        { es: '{n} oleadas', en: '{n} waves' },
    ftWaves1:       { es: '{n} oleada', en: '{n} wave' },
    ftWave:         { es: 'Oleada {n}', en: 'Wave {n}' },
    ftReward:       { es: 'Recompensa', en: 'Reward' },   // UI_BOARD_REWARD_TITLE
    ftCleared:      { es: 'Superado', en: 'Cleared' },
    ftNotCleared:   { es: 'Sin superar en esta partida', en: 'Not cleared in this game' },
    ftClearedCount: { es: 'Has superado {n} de {of} en esta partida.', en: 'You\'ve cleared {n} of {of} in this game.' },
    ftGauntletNote: { es: 'La vida de todas sus oleadas. Lo más rápido es una estimación: cuenta la seda y las cargas de una oleada a otra, con el daño de cada enemigo a tu nivel de aguja. Con hilo negro (Acto 3) algunas cambian.', en: 'The health of all its waves. The quickest way is an estimate: it carries silk and loads from one wave to the next, with each enemy\'s damage at your Needle\'s level. Black-threaded (Act 3), some change.' },
    ftType_fire:    { es: 'fuego', en: 'fire' },
    ftType_void:    { es: 'vacío', en: 'void' },

    /* The Hunter's Journal (js/app-journal.js) */
    hjNearest:      { es: 'Lo más cerca', en: 'Nearest' },
    hjNear:         { es: 'Lo más cerca de tu banco', en: 'Closest to your bench' },
    hjLeft:         { es: 'faltan {n}', en: '{n} to go' },
    hjLeft1:        { es: 'falta {n}', en: '{n} to go' },
    hjMemento:      { es: 'Para el Recuerdo de cazadora', en: 'For the Hunter\'s Memento' },   // as INV_NAME_HUNTER_MEMENTO names it
    hjMementoShort: { es: 'Recuerdo', en: 'Memento' },   // the Hunter's Memento, shortened under its ring
    hjSeen:         { es: '{n} de {m} encontradas', en: '{n} of {m} encountered' },   // the Journal's ENCOUNTERED
    hjOptional:     { es: 'Opcional: no cuenta para el Recuerdo', en: 'Optional: not needed for the Memento' },
    hjBy:           { es: 'También se completa al derrotar a: {names}', en: 'Also completed by defeating: {names}' },
    // Void Tendrils' entry: the game's prompt (INSPECT) and what it calls the thing (WEAVE_DARK, «Una runa de pergamino…»).
    hjInspect:      { es: 'Se completa al inspeccionar su runa de pergamino.', en: 'Completed by inspecting its rune-scroll.' },
    hjOrder:        { es: 'Orden', en: 'Order' },
    hjByArea:       { es: 'Por zonas', en: 'By area' },
    hjByBook:       { es: 'Como el Diario', en: 'Journal order' },
    hjDone:         { es: 'Completado', en: 'Completed' },   // COMPLETED
    hjUnseen:       { es: 'Aún sin encontrar', en: 'Not encountered yet' },   // after ENCOUNTERED, as hjState_unseen
    // Free mode's marks on an entry's card: the game's ENCOUNTERED and COMPLETED (hjDone), and the one before them.
    hjMarkUnseen:   { es: 'Sin encontrar', en: 'Not encountered' },   // after ENCOUNTERED, as hjUnseen
    hjMarkSeen:     { es: 'Encontrado', en: 'Encountered' },   // ENCOUNTERED
    hjMarkAs:       { es: 'Marcar en tu Diario', en: 'Mark in your Journal' },   // the Journal as the pane names it
    hjAllDone:      { es: 'Todo completado', en: 'All completed' },   // after COMPLETED
    hjFreeLead:     { es: 'Modo libre: tu Diario, marcado a mano desde una partida nueva. Abre una entrada para marcarla.',
      en: 'Free mode: your Journal, marked by hand from a New Game. Open an entry to mark it.' },
    hjNotesDefeat:  { es: 'Derrota {0} más para completar las notas de caza.', en: 'Defeat {0} more to complete the hunter\'s notes.' },   // NOTES_DEFEAT
    hjFind:         { es: 'Buscar en el Diario: un bicho, una zona', en: 'Search the Journal: a bug, an area' },
    hjNone:         { es: 'Nada con ese nombre en el Diario.', en: 'Nothing by that name in the Journal.' },
    // The Reelbugs (js/app-reelbugs.js). Scratch takes them («entregar», "deliver": QUEST_ROD_DESC).
    rbGiven:        { es: 'Entregados', en: 'Given' },
    rbGivenOne:     { es: 'Entregado', en: 'Given' },
    rbMark:         { es: 'Marcar como entregado', en: 'Mark as given' },
    rbNet:          { es: 'En la red', en: 'In your net' },
    rbToGive:       { es: '{n} por entregar', en: '{n} to give' },
    rbTakeTo:       { es: 'Llévaselo a', en: 'Take it to' },
    rbTakeThem:     { es: 'Llévaselos a', en: 'Take them to' },
    rbNetGets:      { es: 'Con tu red, es tuyo', en: 'Your net gets it' },
    rbRewards:      { es: 'Recompensas de {npc}', en: '{npc}\'s rewards' },
    rbLeft:         { es: 'Faltan {n}', en: '{n} to go' },
    rbLeft1:        { es: 'Falta {n}', en: '{n} to go' },
    rbFind:         { es: 'Buscar: un bicho, una zona', en: 'Search: a reelbug, an area' },
    rbByRegion:     { es: 'Por regiones', en: 'By region' },
    rbByBoard:      { es: 'Tablero de {npc}', en: '{npc}\'s board' },   // what hangs in his room: «marcos», "boards" (MANSION_ATTENDANT_COMPLETE)
    rbRow:          { es: 'fila {n}', en: 'row {n}' },   // a row of his board, as the board view numbers them
    rbNone:         { es: 'Ninguno con ese nombre.', en: 'None by that name.' },
    rbAsks:         { es: 'Pica con', en: 'Bites the' },
    rbOr:           { es: 'o con', en: 'or the' },   // between two lures: Chask bites the Linecaster's own in water, the Lava Lure in lava
    // The Linecaster's three lures: its own (the other two are named by their marks, js/spots.js EXTRAS), changed at a bench.
    lureBase:       { es: 'Señuelo de lanzasedales', en: 'Linecaster Lure' },   // UI_POPUP_LINECASTERLURE
    rbBench:        { es: 'Cambia los señuelos mientras descansas en un banco.', en: 'Change Lures while resting at a bench.' },   // EQUIP_BENCH_MSG_LURES
    rbLure:         { es: 'Señuelo', en: 'Lure' },   // the one the save has on, by the list's switches
    rbLureOn:       { es: 'Llevas puesto el {lure}.', en: 'You have the {lure} on.' },
    rbWhere:        { es: 'Dónde pica más', en: 'Best waters' },
    rbAllWaters:    { es: 'Sus {n} aguas en el mapa', en: 'All {n} of its waters on the map' },
    rbWaters:       { es: '{n} aguas', en: '{n} waters' },
    rbBites:        { es: '{pct} de las picadas', en: '{pct} of bites' },
    rbItsBest:      { es: 'su mejor agua', en: 'its best water' },
    rbBestOf:       { es: 'la mejor de {n} aguas', en: 'best of {n} waters' },
    rbKey:          { es: 'El % es cuántas veces pica él, en su mejor agua.', en: 'The % is how often it\'s the one that bites, in its best water.' },
    rbAlso:         { es: 'Aquí también', en: 'Also here' },
    // What else bites: once in a water, or again and again. The game says "catch", «captura» (QUEST_TYPE_CATCH_TITLE, MANSION_ATTENDANT_REPEAT).
    rbOther:        { es: 'Objetos pescados', en: 'Fished items' },
    rbSides:        { es: 'Qué pica', en: 'What bites' },
    rbOnceKey:      { es: 'Pica una sola vez: si se escapa, no vuelve', en: 'Bites only once: if it gets away, it\'s gone' },
    rbBlueKey:      { es: 'Con el {lure} se pierde', en: 'The {lure} loses it' },
    rbAgainKey:     { es: 'Pica una y otra vez', en: 'Bites again and again' },
    rbOnce:         { es: 'pica una sola vez', en: 'bites only once' },
    rbOnceNote:     { es: 'Si se escapa, no vuelve.', en: 'If it gets away, it\'s gone.' },
    rbBitten:       { es: 'ya ha picado', en: 'has bitten' },
    rbBittenHere:   { es: 'ya ha picado: aquí no hay más', en: 'has bitten: no more here' },
    rbNotBitten:    { es: 'aún no ha picado', en: 'hasn\'t bitten yet' },
    rbLikes:        { es: 'Con {tool} pica antes', en: 'Bites sooner with {tool}' },
    hjElsewhere:    { es: 'En otros sitios', en: 'Elsewhere' },
    // In the Journal's own words, ENCOUNTERED and COMPLETED (an entry: «completada», «encontrada»).
    hjState_done:   { es: 'completada', en: 'completed' },
    hjState_seen:   { es: 'encontrada, sin completar', en: 'encountered, not completed' },
    hjState_unseen: { es: 'aún sin encontrar', en: 'not encountered yet' },

    /* The Inventory (js/app-game.js) */
    invItems:       { es: 'Objetos', en: 'Items' },
    invPurse:       { es: 'Monedero', en: 'Purse' },
    invRelics:      { es: 'Reliquias', en: 'Relics' },   // COLLECTION_HEADING_RELICDEALER
    invMementos:    { es: 'Recuerdos', en: 'Mementos' },   // COLLECTION_HEADING_MOMENTOS
    invBroken:      { es: 'Si lo rompieras todo: +{n}', en: 'If you broke them all: +{n}' },
    invFieldMax:    { es: '{what}, máximo {n}', en: '{what}, maximum {n}' },
    invMissing:     { es: 'Aún no lo tienes', en: 'You don\'t have it yet' },
    /* The third round (design/43): the plates' line for what you lack, what's loose under the masks
       and the silk, and the two Tools a wish lends. No game source: written for context. */
    invNotFound:    { es: 'Sin conseguir', en: 'Not found yet' },
    invLooseMask:   { es: 'cuatro forman una máscara', en: 'four make a mask' },
    invLooseSpool:  { es: 'dos forman un carrete', en: 'two make a spool' },
    invLentNote:    { es: 'Las de borde discontinuo te las presta un deseo: no cuentan para el 100 %.', en: 'The dashed ones are lent by a wish: they don\'t count for the 100%.' },
    invAll:         { es: 'Todo', en: 'All' },
    invNone:        { es: 'Nada', en: 'None' },
    invLess:        { es: 'Uno menos: {what}', en: 'One less: {what}' },
    invMore:        { es: 'Uno más: {what}', en: 'One more: {what}' },
    invNeedle:      { es: 'La aguja', en: 'The Needle' },
    invFromTo:      { es: 'de {a} a {b}', en: 'from {a} to {b}' },
    invLearnt:      { es: 'Aprendida', en: 'Learnt' },
    invNotLearnt:   { es: 'Sin aprender', en: 'Not learnt' },
    invStart:       { es: 'Empezar desde', en: 'Start from' },
    invBase:        { es: 'Partida nueva', en: 'New Game' },   // PROFILE_NEW_GAME
    invFreeLead:    { es: 'Modo libre: marca lo que tienes en tu partida y Progreso cuenta el 100 % con ello. Para probar builds con todo, el Blasón.',
      en: 'Free mode: mark what you have in your game and Progress counts the 100% from it. To try builds with everything, the Crest screen.' },
    invMax:         { es: 'Todo al máximo', en: 'Everything maxed' },
    invSilk:        { es: 'Seda', en: 'Silk' },   // INV_NAME_THREAD

    /* Progress: what's missing, piece by piece (js/app-progress.js) */
    pgShow:         { es: 'Mostrar', en: 'Show' },
    pgCompletion:   { es: 'Finalización', en: 'Completion' },   // COMPLETION
    pgMissing:      { es: 'Lo que falta', en: 'What\'s missing' },
    pgAll:          { es: 'Todo', en: 'Everything' },
    pgOrder:        { es: 'Orden', en: 'Order' },
    pgByAct:        { es: 'Por acto', en: 'By Act' },
    pgNear:         { es: 'Más cerca', en: 'Nearest first' },
    pg100:          { es: 'Para el {max}', en: 'For {max}' },   // the game's most: 107% with Sea of Sorrow
    pgBeyond:       { es: 'Otros coleccionables', en: 'Other collectibles' },
    pgDone:         { es: 'Completo', en: 'Complete' },
    pgGot:          { es: 'Conseguido', en: 'Got' },
    pgLater:        { es: 'Más adelante: Acto {n}', en: 'Later: Act {n}' },
    kind_flea:      { es: 'Pulga perdida', en: 'Lost Flea' },   // KEY_FLEA
    kind_silkHeart: { es: 'Corazón de seda', en: 'Silk Heart' },   // MEMORY_MSG_TITLE_SILKHEART
    kind_fleas:     { es: 'Las pulgas perdidas', en: 'The Lost Fleas' },   // QUEST_FLEAS_TITLE
    kind_oldHearts: { es: 'Viejos corazones', en: 'Old Hearts' },   // as the wish MQ_BLACKTHREAD_5_NAME says them
    kind_melodies:  { es: 'Melodías', en: 'Melodies' },
    pgOtherArts:    { es: 'Otras habilidades', en: 'Other abilities' },
    pgTasks:        { es: 'Tareas', en: 'Tasks' },   // PANE_QUESTS
    pgTasksMain:    { es: 'Objetivos principales', en: 'Main objectives' },
    /* The Achievements tab (design/149, all A): the game's achievements, what's left in this game first,
       those only another game can earn, then the earned as a shelf; the 30 hours' clock over them; and
       shared.dat, the account's (js/app-feats.js). */
    achTitle:       { es: 'Logros', en: 'Achievements' },   // MAIN_ACHIEVEMENTS
    achSecret:      { es: 'Secreto', en: 'Secret' },   // HIDDEN_ACHIEVEMENT_TITLE
    achLeft:        { es: 'Te faltan en esta partida', en: 'Left in this game' },
    achNewGame:     { es: 'En una partida nueva', en: 'In a new game' },
    achEarned:      { es: 'Conseguidos', en: 'Earned' },
    achOverTime:    { es: 'Esta partida pasa de {h} h', en: 'This game is past {h} h' },
    achSteelOnly:   { es: 'Solo en una partida de {mode}', en: 'Only in a {mode} game' },
    achTimeLeft:    { es: 'Te quedan {time}', en: '{time} left' },
    achClockOf:     { es: 'restantes de {h} h', en: 'left of {h} h' },
    achTime:        { es: 'Tiempo', en: 'Time' },   // GAME_COMPLETE_TIME
    achSameRun:     { es: 'En la misma partida:', en: 'Same run:' },
    achThenEnd:     { es: 'y termina el juego', en: 'then finish the game' },
    achEndToo:      { es: 'Luego, termina el juego', en: 'Then finish the game' },
    achShared:      { es: 'Los logros de todas tus partidas: {file}, junto a {user}', en: 'Achievements from all your games: {file}, beside {user}' },
    achSharedAdd:   { es: 'Añadir shared.dat', en: 'Add shared.dat' },
    achSharedOn:    { es: '{n}/{max} en esta cuenta', en: '{n}/{max} on this account' },
    achSharedDrop:  { es: 'Quitar', en: 'Remove' },
    achSharedBad:   { es: 'Ese archivo no es shared.dat: búscalo junto a user1.dat.', en: 'That file isn\'t shared.dat: look for it beside user1.dat.' },
    // Tasks as the three Wishwalls (design/104): their head, and the pictures under each wall's lines.
    pgTasksWalls:   { es: 'Muros de deseos', en: 'Wishwalls' },   // QUESTBOARD_TITLE, the three of them
    pgTasksLater:   { es: 'Más adelante', en: 'Later' },
    pgTasksDone:    { es: 'Completados', en: 'Completed' },   // UI_TITLE_QUESTS_COMPLETE
    // A wish promised (design/81): its state as the game shows it, and the head the promised go first under.
    pgPromised:     { es: 'Deseo prometido', en: 'Wish Promised' },   // WISH_PROMISED
    pgPromisedHead: { es: 'Prometidos', en: 'Promised' },   // no word of the game's for them together
    pgRest:         { es: 'Los demás', en: 'The rest' },
    /* Progress's two tabs (design/27b-progress-variants.html): the road to the next Act and the 100% */
    pgStepOf:       { es: 'paso {n} de {of}', en: 'step {n} of {of}' },
    pgToGo:         { es: '{pct} por conseguir', en: '{pct} to go' },
    pgShrines:      { es: 'Santuarios de Campana', en: 'Bellshrines' },   // BELLSHRINE, in the plural
    pgPoints:       { es: 'Puntos de deseos', en: 'Wish points' },
    /* An Act 2 ending closed in an Act 3 game (design/41, 1 A): the ring counts what's still within reach. */
    /* Progress at first sight (design/40-progress-clarity-variants.html): where you are, over the tabs */
    pgActName1:     { es: 'TELALEJANA', en: 'PHARLOOM' },   // ACT_1_NAME
    pgActName2:     { es: 'CIUDADELA MELODIOSA', en: 'CITADEL OF SONG' },   // ACT_2_NAME
    pgActName3:     { es: 'ABISMO', en: 'ABYSS' },   // ACT_3_NAME
    pgHere:         { es: 'Estás aquí', en: 'You are here' },
    pgHereAct:      { es: 'Estás en el Acto {n}.', en: 'You\'re in Act {n}.' },
    pgHereNext:     { es: 'Paso {i} de {of} hacia el Acto {m}: te quedan {n} cosas.', en: 'Step {i} of {of} to Act {m}: {n} things left.' },
    pgHereNext1:    { es: 'Paso {i} de {of} hacia el Acto {m}: te queda {n} cosa.', en: 'Step {i} of {of} to Act {m}: {n} thing left.' },
    pgHereEnd:      { es: 'Paso {i} de {of} hacia el final: te quedan {n} cosas.', en: 'Step {i} of {of} to the end: {n} things left.' },
    pgHereEnd1:     { es: 'Paso {i} de {of} hacia el final: te queda {n} cosa.', en: 'Step {i} of {of} to the end: {n} thing left.' },
    pgHereEndStep:  { es: 'Paso {i} de {of} hacia el final.', en: 'Step {i} of {of} to the end.' },
    pgHereStep:     { es: 'Paso {i} de {of} hacia el Acto {m}.', en: 'Step {i} of {of} to Act {m}.' },
    pgHere100:      { es: 'Para el {max} te queda un {pct}.', en: '{pct} to go for {max}.' },
    pgHereFull:     { es: 'Acto 3 y el {max}: lo tienes todo.', en: 'Act 3 and {max}: you have it all.' },
    pgHereNone:     { es: 'Silksong tiene tres actos. Sin un perfil cargado, esta pestaña es la guía: lo que pide el juego para pasar de uno a otro, y todo lo que cuenta para el 100 %.',
                      en: 'Silksong has three Acts. With no profile loaded, this tab is the guide: what the game asks to go from one to the next, and everything that counts for 100%.' },
    pgInviteTag:    { es: 'Sin perfil', en: 'No profile' },
    pgInvite:       { es: 'Importa tu partida y verás en qué acto estás, y qué te falta para el siguiente y para el 100 %, pieza a pieza.',
                      en: 'Import your game to see which Act you\'re in, and what\'s left for the next one and for 100%, piece by piece.' },
    /* The road's steps by what to do, on its thread (3 A); the titles stay the whole road's */
    pgStepBells:    { es: 'Haz sonar los Santuarios', en: 'Ring the Bellshrines' },   // the game's word in it: BELLSHRINE
    pgStepGate:     { es: 'Abre la {gate}', en: 'Open the {gate}' },
    pgStepUnlock:   { es: 'Desbloquea «{wish}»', en: 'Unlock "{wish}"' },
    pgStepOffer:    { es: 'Acepta el deseo', en: 'Accept the wish' },   // the game's verb: CTRL_ACCEPT
    pgStepSnare:    { es: 'Reúne la trampa', en: 'Gather the snare' },
    pgStepReady:    { es: 'Llévasela al {caretaker}', en: 'Bring it to the {caretaker}' },
    pgStepSilk:     { es: 'Atrapa a la {silk}', en: 'Snare {silk}' },
    /* What's next on the step you're on (2 A) */
    pgTodo:         { es: 'Lo siguiente', en: 'What\'s next' },
    pgTodoPoints:   { es: 'Consigue {n} puntos más de deseos', en: 'Get {n} more wish points' },
    pgTodoPoints1:  { es: 'Consigue {n} punto más de deseos', en: 'Get {n} more wish point' },
    pgTodoAny:      { es: 'Vale cualquiera de estos {n} deseos:', en: 'Any of these {n} wishes:' },
    pgTodoAnyNear:  { es: 'Vale cualquiera de estos {n} deseos; primero los más cercanos:', en: 'Any of these {n} wishes; the nearest first:' },
    pgTodoShrine:   { es: 'Haz sonar el Santuario de Campana de {area}', en: 'Ring the Bellshrine in {area}' },   // the game's word in it: BELLSHRINE
    pgTodoGet:      { es: 'Consigue: {name}', en: 'Get: {name}' },
    pgTodoPavo:     { es: 'Pide a Pabo la {key}', en: 'Talk to Pavo for the {key}' },   // his name: BELLHART_GREETER_MAIN
    pgTodoMore:     { es: 'y {n} más', en: 'and {n} more' },
    /* A how line on a phone: its lead, and what it waits for behind a button (design/41, 2 B). */
    pgHowMore:      { es: '+{n} más', en: '+{n} more' },
    /* The Silkshot's row (js/spots.js VARIANTS, design/102): what to do first, then each place.
       {item} the Ruined Tool (INV_NAME_BROKEN_SILKSHOT), {area} the game's area name. */
    pgShotFind:     { es: 'Busca la {item} en {area} y repárala', en: 'Find the {item} in {area}, then repair it' },
    pgShotRepair:   { es: 'Repara la {item}', en: 'Repair the {item}' },
    pgShotRune:     { es: 'La runa de {area}', en: 'The rune in {area}' },
    pgHowLess:      { es: 'menos', en: 'less' },
    /* A thing of the 100% lying in a room, which has no other way (design/41, 4 A). */
    pgFound:        { es: 'Se encuentra en la zona: el alfiler marca dónde', en: 'Found in the area: the pin shows where' },
    pgFoundNoPin:   { es: 'Se encuentra en la zona', en: 'Found in the area' },
    /* Free mode with the Inventory's marks (design/41, 6 A). */
    pgHereFreeK:    { es: 'Modo libre.', en: 'Free mode.' },
    pgHereFree:     { es: 'El 100 %, el camino y las Tareas cuentan lo que marcas aquí o en el Inventario.', en: 'The 100%, the road and Tasks count what you mark here or in the Inventory.' },
    pgLadderNote:   { es: 'Esto se fija en el Inventario:', en: 'This is set in the Inventory:' },
    /* The 100% tab (4 A), and the guide without a save (5 A) */
    pgInCats:       { es: 'en {n} categorías', en: 'in {n} categories' },
    pgColHead:      { es: 'Tienes / vale (%)', en: 'Got / worth (%)' },
    pgColHeadNone:  { es: 'Vale (%)', en: 'Worth (%)' },

    /* Progress: the road to the next Act (js/acts.js, the game's own rules) */
    roadTitle:      { es: 'Camino al Acto {n}', en: 'The road to Act {n}' },
    roadSnare:      { es: 'Trampa anímica', en: 'Soul Snare' },   // MQ_SILK_SNARE_NAME
    ending_A:       { es: 'Reina Tejedora', en: 'Weaver Queen' },   // ENDING_A_NAME
    ending_C:       { es: 'Atadura de seda', en: 'Snared Silk' },   // ENDING_C_NAME
    ending_D:       { es: 'Niña retorcida', en: 'Twisted Child' },   // ENDING_D_NAME
    ending_E:       { es: 'Hermana del vacío', en: 'Sister of the Void' },   // ENDING_E_NAME
    roadTitleEnd:   { es: 'Camino al final', en: 'The road to the end' },
    roadNoteEnd:    { es: 'Los objetivos principales del Acto 3, en el orden del juego, hasta su final.', en: 'Act 3\'s main objectives, in the game\'s order, up to its ending.' },
    roadAll:        { es: 'Los caminos a los Actos 2 y 3, y al final', en: 'The roads to Acts 2 and 3, and to the end' },
    roadNote2:      { es: 'Lo que pide el juego para entrar en la Ciudadela, paso a paso.', en: 'What the game asks before you walk into the Citadel, step by step.' },
    roadNote3:      { es: 'Leído de los archivos del juego. Las guías dan seis deseos; el juego pide también los que van antes, un mínimo de puntos de deseos y cuatro condiciones.', en: 'Read from the game\'s files. Guides list six wishes; the game also asks for the ones before them, a minimum of wish points and four conditions.' },
    roadStale:      { es: 'Este perfil se guardó en la web antes de que leyera los deseos: vuelve a importarlo para ver su camino.', en: 'This profile was kept before the site read the wishes: import it again to see its road.' },
    // Defeating a foe as the game words it (MQ_TYPE_DEFEAT, DEFEATED_*_DESC: «Derrota a…», "Defeat…").
    roadBypassed:   { es: 'Ya no hace falta: derrotaste a {phantom}.', en: 'No longer needed: you defeated {phantom}.' },
    roadBells:      { es: 'Haz sonar los cinco Santuarios de Campana', en: 'Ring the five Bellshrines' },   // the game's word in it: BELLSHRINE
    // The Gate opens only once its Judge is beaten (design/90c, 2 A): MQ_BELLSHRINES_NAME, NAME_LAST_JUDGE
    roadGate:       { es: 'Abre la {gate}: derrota a la {judge}', en: 'Open the {gate}: defeat the {judge}' },
    /* The other way in (design/90c, 1 A): the Phantom (NAME_PHANTOM), in place of the steps it skips */
    roadPhantom:    { es: 'Derrota a {phantom}', en: 'Defeat {phantom}' },
    roadInstead:    { es: 'En lugar de los pasos {a} y {b}', en: 'Instead of steps {a} and {b}' },
    roadAltOpen:    { es: 'Abierto ya.', en: 'Open now.' },
    roadAltShut:    { es: 'Se abre en cuanto tengas las dos.', en: 'Opens once you have both.' },
    roadAltGuide:   { es: 'Se abre en cuanto tengas las dos.', en: 'Opens once you have both.' },
    roadAltDone:    { es: 'Hecho: la {gate} ya no hace falta.', en: 'Done: the {gate} is no longer needed.' },
    roadNeeds:      { es: 'Requiere', en: 'Needs' },
    roadOr:         { es: 'o', en: 'or' },
    roadTwoWays:    { es: 'Dos caminos', en: 'Two ways in' },
    roadFromTo:     { es: 'De {from} a la Ciudadela', en: 'From {from} to the Citadel' },
    roadCitadel:    { es: 'Entra en la Ciudadela', en: 'Walk into the Citadel' },
    roadUnlock:     { es: 'Desbloquea el deseo «{wish}»', en: 'Unlock the wish "{wish}"' },
    roadRequired:   { es: 'Deseos obligatorios', en: 'Required wishes' },
    roadHalf:       { es: '½ punto', en: '½ point' },
    roadBefore:     { es: 'antes: {name}', en: 'first: {name}' },
    roadFour:       { es: 'Cuatro condiciones', en: 'Four conditions' },
    roadAllThree:   { es: 'El {caretaker} te lo ofrece cuando cumples las tres:', en: 'The {caretaker} offers it once all three are met:' },
    roadLeft1:      { es: 'Te falta {n}.', en: '{n} to go.' },
    roadCaravan:    { es: 'La Caravana de las pulgas en Pulgatopía', en: 'The Flea Caravan at Fleatopia' },   // KEY_CARAVAN, FLEATOPIA
    roadLace:       { es: 'Derrota a Lace en la Cuna', en: 'Defeat Lace in the Cradle' },   // DEFEATED_LACE_2_DESC
    roadKey:        { es: 'Llave de hogar campana', en: 'Bellhome Key' },   // INV_NAME_BELL_HOUSE_KEY
    roadPavo:       { es: 'lista: habla con Pabo', en: 'ready: talk to Pavo' },   // his name: BELLHART_GREETER_MAIN
    roadKeyCursed:  { es: 'no mientras estés maldita', en: 'not while you\'re cursed' },   // the game's word: ENDING_D_DESC «mientras estás maldita»
    roadKeyRest:    { es: 'antes de hablar con {pavo}, descansa en un banco fuera de {town}', en: 'before talking to {pavo}, rest at a bench outside {town}' },
    roadCursed:     { es: 'Estás maldita hasta «{cure}»: {pavo} no te da la llave, los {couriers} no te dan entregas y la {silk} da el final «{twisted}».', en: 'You\'re cursed until {cure}: {pavo} won\'t give you the key, {couriers} won\'t hand you deliveries and {silk} gives the {twisted} ending.' },   // GAINED_CURSE, ENDING_D_DESC
    roadKeyRule:    { es: 'tras «{glory}» y {n} deseos de Pabo', en: 'after {glory} and {n} of Pavo\'s wishes' },
    roadOffer:      { es: 'Acepta «{wish}»: habla con el {caretaker} en {clave}', en: 'Accept "{wish}": talk to the {caretaker} in {clave}' },
    roadOfferNote:  { es: 'Te llama con la mano; el muro de deseos de {town} también te manda a él.', en: 'He waves you over; the Wishwall in {town} also sends you to him.' },
    roadDeclined:   { es: 'Lo rechazaste: vuelve a hablar con él y acéptalo.', en: 'You turned it down: talk to him again and accept.' },
    roadCaretaker:  { es: 'Cuidador', en: 'Caretaker' },   // CARETAKER_MAIN
    roadPieces:     { es: 'Reúne las cuatro piezas de la trampa', en: 'Gather the snare\'s four pieces' },
    roadPieceGiven: { es: 'te la da {npc} al aceptar el deseo', en: '{npc} gives it once you accept the wish' },
    roadPieceAfter: { es: 'tras derrotar a {foe}', en: 'after defeating {foe}' },
    roadPieceNeeds: { es: 'requiere: {art}', en: 'needs: {art}' },
    roadHermitMeet: { es: 'si no lo conocías, habla con él dos veces', en: 'if you\'d never met him, talk to him twice' },
    roadHermitWay:  { es: 'por la pared oculta a la derecha de la Vía Campana, abajo a la izquierda', en: 'through the hidden wall right of the Bellway, down and left' },   // the game's word in it: KEY_BELLWAY
    roadReady:      { es: 'Llévaselas al {caretaker} en {clave}', en: 'Bring them to the {caretaker} in {clave}' },
    roadSilk:       { es: 'Derrota a la Gran Madre Seda y atrápala con la trampa anímica', en: 'Defeat Grand Mother Silk and entrap her with the Soul Snare' },   // ENDING_C_DESC
    roadSilkNote:   { es: 'En el golpe final, toca el Agujolín en vez de enlazarla. Cierra los otros dos finales del Acto 2; tras los créditos, se abre el Acto 3. Si estás maldita, el final es «{twisted}».', en: 'On the final blow, play the Needolin instead of binding her. It closes the other two Act 2 endings; after the credits, Act 3 opens. If you\'re cursed, the ending is {twisted}.' },
    roadRunt:       { es: 'cuenta la versión principal, no la de la cría', en: 'the main version counts, not the runt\'s' },
    roadMelodies:   { es: 'melodías para la Cuna: {n} de 3', en: 'melodies for the Cradle: {n} of 3' },
    /* The caravan (js/acts.js LEGS: Mooshka's FSM at each stop): the fleas its next move asks, and
       what else that move asks (leading, then Mooshka, once the fleas are there); without a save,
       the three moves. */
    roadCaravanHow: { es: '{n} de {need} pulgas rescatadas; luego habla con {npc} en {from}', en: '{n} of {need} fleas rescued; then talk to {npc} at {from}' },
    roadCaravanEnough:{ es: '{need} de {need} pulgas rescatadas: habla con {npc} en {from}', en: '{need} of {need} fleas rescued: talk to {npc} at {from}' },
    roadCaravanJudge:{ es: 'antes, derrota a la {judge}', en: 'first defeat the {judge}' },
    roadCaravanGate:{ es: 'antes, abre la {gate}', en: 'first open the {gate}' },
    roadCaravanLake:{ es: 'antes, visita el {lake} vacío, en los {ducts}', en: 'first visit the empty {lake}, in the {ducts}' },
    roadCaravanRest:{ es: 'tras hablar con {npc}, descansa en un banco lejos de {at}', en: 'after talking to {npc}, rest at a bench away from {at}' },
    roadCaravanThen:{ es: 'luego habla con {npc} en {from}', en: 'then talk to {npc} at {from}' },
    roadCaravanRule:{ es: 'habla con {npc} en {s0} con {a} pulgas rescatadas, en {s1} con {b} y en los {s2} con {c}', en: 'talk to {npc} at {s0} with {a} fleas rescued, at {s1} with {b} and on the {s2} with {c}' },
    roadCaravanRuleJudge:{ es: 'para dejar {at}: la {judge} derrotada y la {gate} abierta', en: 'to leave {at}: the {judge} defeated and the {gate} open' },
    roadCaravanRuleLake:{ es: 'para dejar los {at}: visita el {lake} vacío, en los {ducts}', en: 'to leave the {at}: visit the empty {lake}, in the {ducts}' },
    roadCaravanRuleRest:{ es: 'en {a} y en los {b}, tras hablar con {npc}, descansa en un banco lejos de la parada', en: 'in {a} and on the {b}, after talking to {npc}, rest at a bench away from the stop' },
    roadFleatopia:  { es: 'Pulgatopía', en: 'Fleatopia' },   // FLEATOPIA
    roadPaleLake:   { es: 'Lago Pálido', en: 'Pale Lake' },   // WHITELAKE
    /* Each step and row in the game's own words (design/28, 1 A to 5 A): what the pane «Tareas»
       says of it, its Wishwall, the Inventory, the Journal or the Caretaker. */
    pgSays:         { es: 'Lo que dice el juego', en: 'What the game says' },
    pgSaysHide:     { es: 'Ocultar', en: 'Hide' },
    pgFold:         { es: 'Más', en: 'More' },
    pgPeekStep:     { es: 'Paso {n}', en: 'Step {n}' },
    pgPeekDone:     { es: 'hecho', en: 'done' },
    pgMapN:         { es: 'Ver los {n} en el mapa', en: 'See the {n} on the map' },
    // The route's last station, over the Act it opens (design/83, 4 A).
    pgRouteEnd:     { es: 'Llegas al', en: 'You reach' },
    // Act 3's road ends at its ending, named under it.
    pgRouteEnding:  { es: 'El final', en: 'The ending' },
    /* The Map's focus (js/app-map.js App.mapFocus): a step's marks at once, one by one. */
    mapFocusOf:     { es: '{i} de {n}', en: '{i} of {n}' },
    mapFocusPrev:   { es: 'La anterior', en: 'Previous' },
    mapFocusNext:   { es: 'La siguiente', en: 'Next' },
    mapFocusOff:    { es: 'Volver al mapa', en: 'Return to the map' },   // the game's words: CTRL_RETURN + PANE_MAP
    /* The route to 100% (js/app-map.js routeOn, design/151): «ruta» as the game says it
       (QUEST_COURIER_BAY_ACCESS_INV); its stops, and the things that wait on something first. */
    mapRoute:       { es: 'Ruta al 100 %', en: 'Route to 100%' },
    mapRouteStop:   { es: '1 parada', en: '1 stop' },
    mapRouteStops:  { es: '{n} paradas', en: '{n} stops' },
    mapRouteWait:   { es: '{n} en espera', en: '{n} waiting' },
    /* What posts a required wish later than the rest (its playerData test in js/quests.js CHAIN when,
       and the wiki's prerequisites for what sets it; checked on the author's saves). */
    roadOpensShakra:{ es: 'sale con todos los mapas de {npc}, la {art} y dos melodías o {foe} derrotado', en: 'posted with all of {npc}\'s maps, the {art}, and two melodies or {foe} defeated' },
    roadOpensSherma:{ es: 'sale tras conocer a {npc} y visitar el {ward}', en: 'posted after meeting {npc} and visiting the {ward}' },
    roadOpensClave: { es: 'sale tras 4 deseos de su muro', en: 'posted after 4 wishes from its board' },
    roadOpensTown:  { es: 'sale tras una mejora de aguja, venderle una reliquia a {npc} y hablar con {pavo}', en: 'posted after a Needle upgrade, selling a relic to {npc} and talking to {pavo}' },
    roadOpensGlory: { es: 'sale tras derrotar a los {foe}, conseguir {art} o entrar en {clave}', en: 'posted after defeating the {foe}, getting the {art} or entering {clave}' },
    roadRestOut:    { es: 'luego descansa en un banco fuera de {area}', en: 'then rest at a bench outside {area}' },
    roadRestAway:   { es: 'luego descansa en un banco de otra zona', en: 'then rest at a bench in another area' },
    roadRestAny:    { es: 'luego descansa en un banco', en: 'then rest at a bench' },
    // Final Audience: what posts it (js/app-progress.js OPENS, GameManager.TimePasses), and what the save lacks.
    roadOpensKnight:{ es: 'sale tras despertar al {knight} en el {core} con 3 {pieces}', en: 'posted after waking the {knight} in the {core} with 3 {pieces}' },
    roadCogPieces:  { es: 'Piezas de corazón de engranajes', en: 'Cogheart Pieces' },   // INV_NAME_COG_HEART_PIECES
    roadKnightPieces:{ es: '{n} de 3 conseguidas', en: '{n} of 3 found' },
    roadOpensKnightMeet:{ es: 'y encontrarlo dos veces con la {melody} y dos deseos de {clave} cumplidos, entre ellos «{donation}», o una vez con la {flower}',
      en: 'and meeting them twice with the {melody} and two of {clave}\'s wishes done, "{donation}" among them, or once with the {flower}' },
    roadKnightMet:  { es: 'despierto, encontrado {n} de {of}', en: 'woken, met {n} of {of}' },
    roadKnightLacks:{ es: 'falta: {list}', en: 'missing: {list}' },
    roadKnightOneMore:{ es: 'otro deseo de {clave}', en: 'another of {clave}\'s wishes' },
    pgNotPosted:    { es: 'Aún no está en su muro', en: 'Not on its Wishwall yet' },
    /* What posts a late wish, as steps (js/app-progress.js wishNext; design/117): short, to act on.
       The names are the game's: {npc} BELLHART_RELICDEALER_MAIN, BELLHART_GREETER_MAIN, SHERMA,
       SONG_KNIGHT_SUPER+_MAIN; {foe} the Journal's; {area} the areas'; «reliquia» as
       COLLECTION_HEADING_RELICDEALER. With no source for the verbs, written for the context. */
    pgAfter:        { es: 'tras', en: 'after' },
    pgPostedLater:  { es: 'Sale más tarde', en: 'Posted later' },
    pgWhy:          { es: 'Por qué', en: 'Why' },
    pgStepSub:      { es: 'Consigue el Nadamarino', en: 'Acquire the Seaswimmer' },   // BAY_GET_SUB_DESC
    pgStepBeat:     { es: 'Vence al {foe} en la {area}', en: 'Beat the {foe} in {area}' },
    pgStepSpot:     { es: 'Avista {area} desde el telescopio de {from}', en: 'Spot {area} from the telescope in {from}' },
    pgStepRelic:    { es: 'Vende una reliquia a {npc}', en: 'Sell a relic to {npc}' },
    pgStepTalk:     { es: 'Habla con {npc}', en: 'Talk to {npc}' },
    pgStepRestOut:  { es: 'Descansa en un banco fuera de {area}', en: 'Rest at a bench outside {area}' },
    pgStepRestAway: { es: 'Descansa en un banco de otra zona', en: 'Rest at a bench in another area' },
    pgStepRest:     { es: 'Descansa en un banco', en: 'Rest at a bench' },
    pgStepMaps:     { es: 'Mapas de {npc}', en: '{npc}\'s maps' },
    pgStepGroal:    { es: '{foe} o 2 melodías', en: '{foe} or 2 melodies' },
    pgStepGlory:    { es: 'Vence a los {foe}, consigue {art} o entra en {clave}', en: 'Beat the {foe}, get the {art} or enter {clave}' },
    pgStepMeet:     { es: 'Encuentra a {npc} en {area}', en: 'Meet {npc} in {area}' },
    pgStepEnter:    { es: 'Entra en {area}', en: 'Enter {area}' },
    pgStepWishes:   { es: 'Deseos de {area}', en: '{area} wishes' },
    pgStepWake:     { es: 'Despierta al {npc}', en: 'Wake the {npc}' },
    pgStepFind:     { es: 'Encuentra al {npc}', en: 'Find the {npc}' },
    pgStepFindOr:   { es: 'Encuentra al {npc} 2 veces, o 1 con la {flower}', en: 'Find the {npc} twice, or once with the {flower}' },
    roadMapsBought: { es: '{n} de {of} comprados', en: '{n} of {of} bought' },
    roadPinOil:     { es: 'cuenta también con la segunda mejora de aguja de {npc}', en: 'also counts with {npc}\'s second Needle upgrade' },
    // What a wish asks to be brought (js/quests.js CHAIN asks): a donation's sum, the Journal's entries, its things.
    roadAskRosaries:{ es: '{n} rosarios', en: '{n} rosaries' },   // the game's word in it: INV_NAME_COIN
    roadAskShards:  { es: '{n} fragmentos de coraza', en: '{n} shell shards' },   // the game's word in it: INV_NAME_SHARD
    roadAskJournal: { es: '{n} entradas en el {journal}', en: '{n} entries in the {journal}' },
    roadAskItems:   { es: '{items}', en: '{items}' },
    roadAskN:       { es: '{n} × {item}', en: '{n} × {item}' },

    /* Progress: how to get each thing of the 100% (js/how.js), the traps, what's left to buy */
    howShop:        { es: '{vendor}: {price} rosarios', en: '{vendor}: {price} rosaries' },
    howGift:        { es: 'Te lo da {npc}', en: 'Given by {npc}' },
    howWish:        { es: 'Deseo: {wish}', en: 'Wish: {wish}' },
    howWishBy:      { es: 'Deseo: {wish}, que se acepta en {area} · te lo da {npc}', en: 'Wish: {wish}, taken in {area} · given by {npc}' },
    howBring:       { es: '{npc} la toca si le llevas el {item} de {area}', en: '{npc} plays it once you bring the {item} from {area}' },
    howBoss:        { es: 'Tras el combate: {foe}', en: 'After the fight: {foe}' },
    howCraft:       { es: 'Se fabrica', en: 'Crafted' },
    howChallenge:   { es: 'Reto de {npc}', en: '{npc}\'s challenge' },
    howFleas:       { es: '{npc}: {n} pulgas rescatadas', en: '{npc}: {n} fleas rescued' },
    howFleasAll:    { es: '{npc}: todas las pulgas', en: '{npc}: every flea' },
    howFromAct:     { es: 'desde el Acto {n}', en: 'from Act {n}' },
    howNeeds:       { es: 'Hace falta: {keys}', en: 'Needs: {keys}' },
    howNeedsOr:     { es: 'Hace falta: {keys} (o {alt})', en: 'Needs: {keys} (or {alt})' },

    /* Footer: the fan-project notice, the sources and the author (docs/guide.md, "Credits and licences") */
    footLabel:      { es: 'Aviso, fuentes y contacto', en: 'Notice, sources and contact' },
    footFan:        { es: 'Proyecto de fans no oficial y gratuito, sin relación con {tc}. Hollow Knight: Silksong y su arte son © Team Cherry.',
                      en: 'Unofficial, free fan project, not affiliated with {tc}. Hollow Knight: Silksong and its artwork are © Team Cherry.' },
    footData:       { es: 'Datos de {wiki}, bajo {lic}; textos del juego, de su traducción oficial.',
                      en: 'Data from {wiki}, under {lic}; game texts from its official translation.' },
    footMade:       { es: 'Hecho por Albert. ¿Un número mal, una traducción rara o un fallo? Escribe a {mail} o {issue}.',
                      en: 'Made by Albert. A wrong number, an odd translation or a bug? Write to {mail} or {issue}.' },
    footIssue:      { es: 'avisa en GitHub', en: 'report it on GitHub' },
    footSupport:    { es: '¿Te es útil? Dona en {kofi} para mantener la web al día, o déjale una {star}.',
                      en: 'Is it useful to you? Donate on {kofi} to keep the site up to date, or leave it a {star}.' },
    footStar:       { es: 'estrella en GitHub', en: 'star on GitHub' },
    footCode:       { es: 'Código en GitHub', en: 'Code on GitHub' },
    // The privacy notice under it, folded (docs/guide.md, "Privacy"). No game source: written for context.
    footPrivacy:    { es: 'Privacidad', en: 'Privacy' },
    // The legal notice, folded beside it (LSSI art. 10; docs/guide.md, "Privacy"): who runs the site, now that it takes donations.
    footLegal:      { es: 'Aviso legal', en: 'Legal notice' },
    footLegalOwner: { es: 'Responsable de esta web: {name}, España. Contacto: {mail}.',
                      en: 'This site is run by {name}, Spain. Contact: {mail}.' },
    footLegalKofi:  { es: 'Las donaciones en {kofi} son voluntarias y no dan acceso a nada más: la web es la misma para todos.',
                      en: 'Donations on {kofi} are voluntary and unlock nothing: the site is the same for everyone.' },
    footPrivNone:   { es: 'Esta web no usa cookies ni rastreadores.',
                      en: 'This site uses no cookies and no trackers.' },
    footPrivLocal:  { es: 'Lo que marcas (perfiles, herramientas y blasones, diario, progreso, logros, preferencias) se guarda solo en este navegador, con una copia de cada archivo guardado que importas; si pones «Seguir al juego», también el acceso a tu archivo guardado.',
                      en: 'What you mark (profiles, Tools and Crests, journal, progress, achievements, preferences) is kept only in this browser, with a copy of each save file you import; if you turn on "Follow the game", so is the access to your save file.' },
    footPrivSaves:  { es: 'Tus archivos guardados se leen aquí mismo y no se suben a ningún sitio; el código que lleva tu partida al móvil la lleva en el propio enlace, que no llega a ningún servidor.',
                      en: 'Your save files are read right here and never uploaded anywhere; the code that takes your game to your phone carries it in the link itself, which reaches no server.' },   // the files as SAVE_CORRUPTED_TITLE and PS4_SAVE_IMPORT_RESULT_SUCCESS call them
    footPrivCount:  { es: 'Las visitas se cuentan con {gc}: páginas, desde dónde llegas, navegador y sistema, ancho de pantalla, idioma, país, qué pantallas abres y qué botones y enlaces pulsas. Con una partida cargada, esos eventos llevan además su porcentaje de progreso y su acto. El dueño las ve como recuentos por día y, las de hoy, una a una con la hora al minuto. No guarda tu IP ni usa cookies.',
                      en: 'Visits are counted with {gc}: pages, where you came from, browser and system, screen width, language, country, which screens you open and which buttons and links you press. With a save loaded, those events also carry its completion percentage and its Act. The owner sees them as daily counts and, for today only, one by one with the time to the minute. It keeps no IP and uses no cookies.' },
    footPrivHost:   { es: 'La web está alojada en {gh}, que guarda registros técnicos de cada visita.',
                      en: 'The site is hosted on {gh}, which keeps technical logs of each visit.' },
    footPrivErase:  { es: 'Para borrarlo todo, borra los datos de este sitio en tu navegador.',
                      en: 'To erase it all, clear this site\'s data in your browser.' },
  };

  /* The languages the site speaks, in the selector's order (English first: it's the default).
     `tag` is the HTML language, `code` what a phone's header shows and `name` the language's own
     name, as the game writes it in its menu (its LANG_CURRENT; Portuguese adds «(Brasil)»: the
     game's is Brazilian, design/148 D6): never translated. `locale` formats numbers and dates, `pct`
     goes between a figure and its % sign. A language that isn't English or Spanish brings its words
     in packs (js/lang/, design/148-languages-plan.md), loaded only when it's the one in use: `packs`
     lists them, the game's text (<id>-game.js, generated) and the site's own words (<id>.js,
     written). `live` puts it in the selector and lets a browser in that language land on it; a
     language whose words aren't written yet stays out, reached only through a link's #lang=, to
     check it. The selector (js/app.js, renderMasthead) lists the live ones; a new language starts
     with a row here. */
  const LANGS = [
    { id: 'en', tag: 'en', code: 'EN', name: 'English', locale: 'en-GB', pct: '%', live: true },   // EN: LANG_CURRENT
    { id: 'es', tag: 'es', code: 'ES', name: 'Español', locale: 'es-ES', pct: ' %', live: true },   // ES: LANG_CURRENT
    { id: 'pt', tag: 'pt-BR', code: 'PT', name: 'Português (Brasil)', locale: 'pt-BR', pct: '%', packs: ['js/lang/pt-game.js', 'js/lang/pt.js'], live: true },   // PT: LANG_CURRENT
    { id: 'ru', tag: 'ru', code: 'RU', name: 'Русский', locale: 'ru-RU', pct: ' %', packs: ['js/lang/ru-game.js', 'js/lang/ru.js'], live: true },   // RU: LANG_CURRENT
  ];
  const langOf = (id) => LANGS.find((l) => l.id === id);
  const speaks = (id) => !!langOf(id);
  const listed = () => LANGS.filter((l) => l.live);
  /* A browser's languages (navigator.languages) to the first one the site speaks and shows: by the
     base of the tag, so pt-PT gets the game's only Portuguese, Brazil's. */
  function fromBrowser(tags) {
    for (const tag of tags || []) {
      const base = String(tag || '').toLowerCase().split('-')[0];
      if (listed().some((l) => l.id === base)) return base;
    }
    return 'en';
  }

  let lang = 'en';   // English by default

  /* The packs (js/lang/<id>-game.js, generated by tools/gen-lang.js from the game's text; the site's
     own strings will be js/lang/<id>.js): each one adds to SS.langPacks[id]. `game` is the game's
     text by its key ({ KEY: text }, as the data's { es, en, key } carry it), `gameUi` the
     dictionary's strings that copy the game (// KEY) by their id, and `ui` the site's own. */
  const packs = () => SS.langPacks || {};
  const packOf = (id) => packs()[id] || null;

  /* A key's text in the active language: a title split in parts (X_SUPER+X_MAIN+X_SUB) joins the
     parts that language has, as tools/names.js text() does. */
  function gameText(key) {
    const P = packOf(lang);
    const game = P && P.game;
    if (!game) return undefined;
    const ks = key.split('+');
    if (ks.length === 1) return game[key];
    const parts = ks.filter((k) => game[k] != null).map((k) => game[k]);
    return parts.length ? parts.join(' ') : undefined;
  }

  /* Any { es, en } from the data or the engine: the active language's, then its pack by the
     game's key, then English (the site's default; Spanish only if there's no English). */
  function pick(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
    if (v[lang] !== undefined) return v[lang];
    if (typeof v.key === 'string') {
      const s = gameText(v.key);
      // One line of a longer text ({ key, line }: a riddle's line on the Map, js/spots.js).
      if (s !== undefined && v.line != null) { const x = s.split(/\n+/)[v.line]; if (x) return x; }
      else if (s !== undefined) return s;
    }
    return v.en !== undefined ? v.en : v.es;
  }

  /* A figure as it comes formatted ("1", "1,5", "12 000") to the number the plural rules want. */
  const asNumber = (n) => Number(String(n).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'));
  let plurals = null, pluralsFor = '';
  function pluralOf(n) {
    const L = langOf(lang);
    if (pluralsFor !== lang) {
      pluralsFor = lang;
      try { plurals = new Intl.PluralRules(L.locale); } catch (e) { plurals = null; }
    }
    const x = asNumber(n);
    if (!plurals || !isFinite(x)) return String(n) === '1' ? 'one' : 'other';
    return plurals.select(x);
  }

  /* A dictionary entry's text in the active language. In a pack, an entry may be a string or, for a
     count, one per plural category ({ one, few, many, other }, Intl.PluralRules: Russian's three),
     counted by {n} or by the placeholder its by names ({ by: 'price', ... }). */
  function own(key) {
    const P = packOf(lang);
    if (!P) return undefined;
    if (P.ui && P.ui[key] != null) return P.ui[key];
    if (P.gameUi && P.gameUi[key] != null) return P.gameUi[key];
    return undefined;
  }
  function uiText(key, vars) {
    const entry = UI[key];
    if (entry && entry[lang] !== undefined) return entry[lang];
    const o = own(key);
    if (o !== undefined) {
      if (typeof o === 'string') return o;
      const v = vars ? vars[o.by || 'n'] : undefined;
      const cat = v !== undefined ? pluralOf(v) : 'other';
      return o[cat] !== undefined ? o[cat] : o.other;
    }
    return entry ? (entry.en !== undefined ? entry.en : entry.es) : undefined;
  }

  /* A count of one takes the key's singular when it has one (ftWaves1 for ftWaves): the figures
     come formatted, and 1 is "1" in every language. A language whose pack says the key its own way
     (its plural forms) uses that instead; English's singular only stands in where the pack has neither. */
  function t(key, vars) {
    const one = vars && String(vars.n) === '1' && UI[key + '1'];
    const single = one && (UI[key + '1'][lang] !== undefined || own(key + '1') !== undefined || own(key) === undefined);
    let s = uiText(single ? key + '1' : key, vars);
    if (s === undefined) s = key;
    if (vars) {
      const C = (packOf(lang) || {}).contract;
      for (const k of Object.keys(vars)) s = (C ? contract(s, k, String(vars[k]), C) : s).split('{' + k + '}').join(vars[k]);
    }
    return s;
  }
  /* A language whose prepositions join the article of the name after them (Portuguese: «de» and
     «A Medula» make «da Medula», «em» and «O Berço» «no Berço»): the pack's `contract`, by
     preposition and article. Only where the template puts the preposition right before the slot. */
  function contract(s, k, v, C) {
    const a = /^(os|as|o|a) (?=\S)/i.exec(v);
    if (!a) return s;
    const re = new RegExp('(^|[^\\p{L}])(' + Object.keys(C).join('|') + ') \\{' + k + '\\}', 'giu');
    return s.replace(re, (m, pre, prep) => {
      const w = (C[prep.toLowerCase()] || {})[a[1].toLowerCase()];
      if (!w) return m;
      return pre + (prep[0] !== prep[0].toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w) + ' ' + v.slice(a[0].length);
    });
  }

  const locale = () => (langOf(lang) || LANGS[0]).locale;
  const pct = () => (langOf(lang) || LANGS[0]).pct;
  const nf = (max, min = 0) => new Intl.NumberFormat(locale(), { minimumFractionDigits: min, maximumFractionDigits: max });

  function setLang(next) {
    lang = speaks(next) ? next : 'en';
    SS.i18n.lang = lang;
    if (typeof document !== 'undefined') document.documentElement.lang = langOf(lang).tag;
    return lang;
  }

  /* Loads the language's packs, once, and then calls done(ok): at once if it needs none or has
     them. A <script> added to the page works over file:// too (fetch() wouldn't). If one fails, the
     page goes on in that language with English where its words are missing. */
  const loading = {};
  function ready(id, done) {
    const L = langOf(id);
    const files = (L && L.packs) || [];
    const has = () => { const P = packOf(id); return !!(P && P.game && (P.ui || files.every((f) => /-game\.js$/.test(f)))); };
    if (!files.length || has() || typeof document === 'undefined') { done(true); return; }
    if (loading[id]) { loading[id].push(done); return; }
    loading[id] = [done];
    let left = files.length, ok = true;
    const end = () => { if (--left) return; const waiting = loading[id]; delete loading[id]; for (const f of waiting) f(ok && has()); };
    for (const file of files) {
      const s = document.createElement('script');
      s.src = file;
      s.onload = end;
      s.onerror = () => { ok = false; end(); };
      document.head.appendChild(s);
    }
  }

  SS.i18n = { UI, LANGS, langOf, speaks, listed, fromBrowser, lang, t, pick, nf, locale, pct, setLang, ready, get current() { return lang; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.i18n;
})();
