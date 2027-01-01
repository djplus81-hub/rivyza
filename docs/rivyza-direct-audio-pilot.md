# Prueba privada: audio directo del mixer (RIVYZA)
**Piloto exclusivamente del dueño anfitrión.** No cambia el modo normal ni los invitados. No se activa por categoría, no se guarda como preferencia y no añade una segunda pista de micrófono/música. No es una garantía de ausencia de eco.

## Prueba con el equipo de Alex
1. Para comparar el perfil histórico, mantén la prueba solo con música y sin invitados en cámara. Mantén el RØDECaster Pro 2 conectado al iPhone 17 como de costumbre, con la música enviada desde la computadora. No cambies el mixer para esta prueba.
2. Entra al lobby para iniciar LIVE como Alex (normal o DJ). En **Prueba privada de audio** marca **Audio DJ 256 (prueba de música)**. Está desmarcado inicialmente. Inicia el LIVE.
3. En el iPhone 11 entra como espectador. Escucha música y voz. Solicita subir a cámara y, una vez aprobado, habla con música activa. Comprueba si oyes tu propia voz retornada, si las voces pierden volumen y si la música mantiene claridad. Si se dispone de un tercer dispositivo, un espectador puede comparar simultáneamente los dos niveles.
4. En el host, abre Opciones del LIVE. El botón del piloto indica los filtros de captura que el navegador confirmó, mono/estéreo, tasa real y bitrate solicitado. El navegador puede no conceder exactamente 48 kHz/2 canales. No interpretar 256 kb/s solicitados como bitrate medido.
5. Si aparece eco, o si no mejora el sonido, pulsa **Volver al audio normal**. La entrada se silencia y el host se reconecta brevemente al mismo LIVE con el modo normal. El piloto se desactiva también tras una reconexión involuntaria; no se reanuda por sí solo. Un nuevo ingreso/reload vuelve desmarcado.
6. Para probar música desde un invitado será necesario un segundo piloto independiente, con autorización del servidor y moderación de todas sus pistas de audio. Este primer piloto solo prueba el dueño como fuente musical y la voz del invitado protegida. El diseño separado de música sigue en el commit candidato a96687c.

## Qué hace
- El token del servidor devuelve musicPilot solo si el usuario autenticado coincide con el dueño existente del Control API, es el host de la sala, tiene publicación autorizada y no solicita preview. El indicador local del lobby no se usa como autorización.
- Usa la publicación de micrófono existente. Solicita 48 kHz, 2 canales, AEC/NS/AGC false, 256 kb/s estéreo; conserva RED y DTX de la configuración actual. No añade pista, renderer, monitor local ni cambia hardware.
- Evita en ese host la instalación automática de LiveVoiceEffects, incluso 'none', que aplicaba ganancia 5 y compresor -8 dB/20:1. Las funciones de voz del mixer externo no se tocan.
- Modo normal/guest conserva intactos AEC sí, NS/AGC no, 128 kb/s y los efectos de voz existentes.
- La verificación usa getSourceTrackSettings de LiveKit JS 2.23.0, no el destino procesado. AEC debe reportarse false. Si no se confirma después de una breve comprobación o algún filtro se reporta activo, silencia y restaura normal. Si AEC false pero NS/AGC no aparecen en ajustes, indica verificación parcial sin asegurar que el navegador los desactivó. Los filtros se solicitan OFF.
- El modo y opciones de micrófono/capture se aplican en una nueva conexión local de LiveKit; para cambiar en LIVE se solicita token fresco y se remonta solo la conexión del anfitrión con la categoría/sala intacta. No reinicia ni modifica la sala, regalos ni cobros.

## Pruebas
- node scripts/test-direct-audio-pilot.mjs: propietario/host/publicación/no-preview, opt-in, ajuste de captura, validación de filtros, default normal/guest y cableado de un único RoomAudioRenderer.
- Prueba React con los componentes UI reales y LocalAudioTrack de LiveKit, Chromium con micrófono sintético: captura directa AEC false, NS false, AGC false, 2 canales, 44.1 kHz concedidos por fake device, 1 pista activa y ningún processor. Fallback y simulación de invitado: AEC true, 48 kHz, 2 canales, una pista. Control privado no visible al invitado, reload desmarcado y sin errores JS.
- La prueba sintética no usó una sala LIVE real, el RØDECaster, iPhone ni música ajena. El eco y la claridad del equipo real todavía deben probarse con Alex.
- El diagnóstico de rutas y el diseño de pista musical independiente continúan aislados en a96687c; no implican publicación para invitados ni detección automática de música. La entrada combinada no puede descomponerse garantizadamente en voz/música por software.


## Comparación histórica 256 y diagnóstico local
La configuración histórica 4fb9c28 (256 kb/s solicitados, AEC/NS/AGC false, 48k/2ch, forceStereo true, DTX false, RED true, RoomAudioRenderer normal, sin procesador automático) se conserva aquí únicamente para el dueño que marca la prueba. La versión 816e117 seleccionaba 128 kb/s; ambas usaban LiveKit 2.23.0. El perfil privado anterior solicitaba 192 kb/s y podía haber retornado automáticamente al normal si Safari no confirmaba AEC. No existían registros remotos de aquel resultado de dispositivo.

El lobby muestra el último resumen de la prueba de ese dispositivo, por siete días como máximo, borrable. Contiene solo estado/razón, ajustes reales de captura permitidos, pista procesada sí/no, indicio de etiqueta RØDE sin guardar etiqueta cruda, bitrate solicitado, bitrate medido si disponible y resumen RTP/Opus sin IDs. No se graba, se envía ni se conserva audio, dispositivo, cuenta, sala, dirección IP ni identificador de pista. La etiqueta RØDE no prueba que iOS capture físicamente esa entrada. No cambia la decisión de seguridad (fallback a normal si AEC no se confirma o filtro sigue activo).

La comparación real debe escuchar desde el segundo teléfono como espectador (sin mic activado). Si el perfil 256 se valida y continúa sonando mal, comprobar ruta de entrada y salida por separado; no atribuir automáticamente el fallo al mezclador. Si solo empeora cuando el segundo teléfono sube a cámara, investigar su sesión de audio de iOS en vez de cambiar el bitrate del anfitrión. WebKit mantiene reportes abiertos sobre degradación al activar micrófono incluso con AEC falso (https://bugs.webkit.org/show_bug.cgi?id=311451), entrada USB (https://bugs.webkit.org/show_bug.cgi?id=211192) y estéreo (https://bugs.webkit.org/show_bug.cgi?id=210231); son hipótesis, no diagnóstico del dispositivo.
