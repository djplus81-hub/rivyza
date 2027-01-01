// Localize app-owned, exact LIVE notices only at the UI boundary.
// Keep API error codes, server free text, user content and transport values untouched.
import {uiText} from './rivyzaLocale.mjs';

function exactMessage(locale,message) {
  switch (message) {
    case "Inicia sesión":
    case "Sign in": return uiText(locale,"Inicia sesión","Sign in");
    case "Vuelve a iniciar sesión":
    case "Sign in again": return uiText(locale,"Vuelve a iniciar sesión","Sign in again");
    case "Inicia sesión para dar likes":
    case "Sign in to send likes": return uiText(locale,"Inicia sesión para dar likes","Sign in to send likes");
    case "No autorizado":
    case "Unauthorized access": return uiText(locale,"No autorizado","Unauthorized access");
    case "El LIVE ya terminó":
    case "This LIVE has ended.": return uiText(locale,"El LIVE ya terminó","This LIVE has ended.");
    case "Sala no disponible":
    case "Room unavailable": return uiText(locale,"Sala no disponible","Room unavailable");
    case "No tienes acceso a este LIVE":
    case "You do not have access to this LIVE.": return uiText(locale,"No tienes acceso a este LIVE","You do not have access to this LIVE.");
    case "El LIVE ya terminó o no está disponible.":
    case "This LIVE has ended or is unavailable.":
    case "LIVE_UNAVAILABLE": return uiText(locale,"El LIVE ya terminó o no está disponible.","This LIVE has ended or is unavailable.");
    case "El anfitrión del LIVE aún no está listo. Intenta nuevamente.":
    case "The LIVE host is not ready. Please try again.":
    case "LIVE_HOST_NOT_READY": return uiText(locale,"El anfitrión del LIVE aún no está listo. Intenta nuevamente.","The LIVE host is not ready. Please try again.");
    case "LIVE aún está en preparación":
    case "LIVE is still being prepared.": return uiText(locale,"LIVE aún está en preparación","LIVE is still being prepared.");
    case "No tienes permisos de moderación":
    case "You do not have moderation permissions.": return uiText(locale,"No tienes permisos de moderación","You do not have moderation permissions.");
    case "No puedes administrar esa cámara":
    case "You cannot manage that camera.": return uiText(locale,"No puedes administrar esa cámara","You cannot manage that camera.");
    case "Solo el anfitrión asigna moderadores":
    case "Only the host can assign moderators.": return uiText(locale,"Solo el anfitrión asigna moderadores","Only the host can assign moderators.");
    case "Solo el dueño puede mover su cámara o cambiar la cantidad":
    case "Only the host can move their camera or change the number of cameras.": return uiText(locale,"Solo el dueño puede mover su cámara o cambiar la cantidad","Only the host can move their camera or change the number of cameras.");
    case "No hay cámaras disponibles":
    case "No camera slots available.": return uiText(locale,"No hay cámaras disponibles","No camera slots available.");
    case "Cámara no disponible":
    case "Camera unavailable.": return uiText(locale,"Cámara no disponible","Camera unavailable.");
    case "La cámara seleccionada ya no está disponible":
    case "The selected camera is no longer available.": return uiText(locale,"La cámara seleccionada ya no está disponible","The selected camera is no longer available.");
    case "Todas las cámaras están ocupadas. La solicitud sigue pendiente.":
    case "All camera slots are full. Your request will remain pending until a slot opens.": return uiText(locale,"Todas las cámaras están ocupadas. La solicitud sigue pendiente.","All camera slots are full. Your request will remain pending until a slot opens.");
    case "Debes estar dentro del LIVE":
    case "You must be inside the LIVE.": return uiText(locale,"Debes estar dentro del LIVE","You must be inside the LIVE.");
    case "Debes estar en cámara":
    case "You must be on camera.": return uiText(locale,"Debes estar en cámara","You must be on camera.");
    case "Selecciona un motivo":
    case "Select a reason.": return uiText(locale,"Selecciona un motivo","Select a reason.");
    case "Participante desconectado":
    case "Participant disconnected.": return uiText(locale,"Participante desconectado","Participant disconnected.");
    case "Participante no disponible":
    case "Participant unavailable.": return uiText(locale,"Participante no disponible","Participant unavailable.");
    case "Espectador no disponible":
    case "Viewer unavailable.": return uiText(locale,"Espectador no disponible","Viewer unavailable.");
    case "Ese dispositivo ya está apagado":
    case "That device is already off.": return uiText(locale,"Ese dispositivo ya está apagado","That device is already off.");
    case "Solicitud inválida":
    case "Invalid request.": return uiText(locale,"Solicitud inválida","Invalid request.");
    case "Solicitud vencida":
    case "Request expired.": return uiText(locale,"Solicitud vencida","Request expired.");
    case "Solicitud no disponible":
    case "Request unavailable.": return uiText(locale,"Solicitud no disponible","Request unavailable.");
    case "Solicitud utilizada":
    case "Request already used.": return uiText(locale,"Solicitud utilizada","Request already used.");
    case "La solicitud ya no está pendiente":
    case "Request is no longer pending.": return uiText(locale,"La solicitud ya no está pendiente","Request is no longer pending.");
    case "Invitación vencida o utilizada":
    case "Invitation expired or already used.": return uiText(locale,"Invitación vencida o utilizada","Invitation expired or already used.");
    case "Invitación no autorizada":
    case "Invitation not authorized.": return uiText(locale,"Invitación no autorizada","Invitation not authorized.");
    case "Invitación ya no disponible":
    case "Invitation no longer available.": return uiText(locale,"Invitación ya no disponible","Invitation no longer available.");
    case "Invitación utilizada":
    case "Invitation already used.": return uiText(locale,"Invitación utilizada","Invitation already used.");
    case "La persona ya no está en el LIVE":
    case "This person is no longer in the LIVE.": return uiText(locale,"La persona ya no está en el LIVE","This person is no longer in the LIVE.");
    case "Ya eres el anfitrión":
    case "You are already the host.": return uiText(locale,"Ya eres el anfitrión","You are already the host.");
    case "El anfitrión no puede bajar de cámara":
    case "The host cannot leave their camera.": return uiText(locale,"El anfitrión no puede bajar de cámara","The host cannot leave their camera.");
    case "No se pudo recuperar el historial. Verifica el SQL v3.23 y la conexión.":
    case "Could not retrieve chat history. Check SQL v3.23 and the connection.": return uiText(locale,"No se pudo recuperar el historial. Verifica el SQL v3.23 y la conexión.","Could not retrieve chat history. Check SQL v3.23 and the connection.");
    case "No se pudieron cargar mensajes anteriores.":
    case "Could not load older messages.": return uiText(locale,"No se pudieron cargar mensajes anteriores.","Could not load older messages.");
    case "No se pudo guardar el mensaje. Revisa la conexión con Supabase.":
    case "Could not save the message. Check the Supabase connection.": return uiText(locale,"No se pudo guardar el mensaje. Revisa la conexión con Supabase.","Could not save the message. Check the Supabase connection.");
    case "No se pudieron guardar los likes. Revisa la conexión o instala el SQL v3.64.":
    case "Could not save likes. Check the connection or install SQL v3.64.": return uiText(locale,"No se pudieron guardar los likes. Revisa la conexión o instala el SQL v3.64.","Could not save likes. Check the connection or install SQL v3.64.");
    case "Error al sincronizar likes":
    case "Could not sync likes.": return uiText(locale,"Error al sincronizar likes","Could not sync likes.");
    case "No se pudo cargar el Top 8":
    case "Could not load the Top 8.": return uiText(locale,"No se pudo cargar el Top 8","Could not load the Top 8.");
    case "Comprueba el SQL de likes.":
    case "Check the likes SQL.": return uiText(locale,"Comprueba el SQL de likes.","Check the likes SQL.");
    case "No se pudo cambiar el micrófono":
    case "Could not change the microphone.": return uiText(locale,"No se pudo cambiar el micrófono","Could not change the microphone.");
    case "No se pudo encender la cámara. Comprueba los permisos del navegador.":
    case "Could not turn on the camera. Check browser permissions.": return uiText(locale,"No se pudo encender la cámara. Comprueba los permisos del navegador.","Could not turn on the camera. Check browser permissions.");
    case "Comprueba los permisos y las cámaras disponibles.":
    case "Check permissions and available cameras.": return uiText(locale,"Comprueba los permisos y las cámaras disponibles.","Check permissions and available cameras.");
    case "Este dispositivo no cambió a la cámara solicitada.":
    case "This device did not switch to the requested camera.": return uiText(locale,"Este dispositivo no cambió a la cámara solicitada.","This device did not switch to the requested camera.");
    case "No se encontró la cámara del procesador.":
    case "Could not find the processed camera.": return uiText(locale,"No se encontró la cámara del procesador.","Could not find the processed camera.");
    case "Apaga y vuelve a encender la cámara para cambiar de lente en este modo de filtro.":
    case "Turn the camera off and on again to switch lenses in this filter mode.": return uiText(locale,"Apaga y vuelve a encender la cámara para cambiar de lente en este modo de filtro.","Turn the camera off and on again to switch lenses in this filter mode.");
    case "La cámara no está lista.":
    case "The camera is not ready.": return uiText(locale,"La cámara no está lista.","The camera is not ready.");
    case "No se pudo iniciar el video procesado.":
    case "Could not start the processed video.": return uiText(locale,"No se pudo iniciar el video procesado.","Could not start the processed video.");
    case "La vista previa todavía no tiene imagen.":
    case "The preview does not have an image yet.": return uiText(locale,"La vista previa todavía no tiene imagen.","The preview does not have an image yet.");
    case "Safari no permite transmitir este video procesado.":
    case "Safari does not support streaming this processed video.": return uiText(locale,"Safari no permite transmitir este video procesado.","Safari does not support streaming this processed video.");
    case "No se pudo crear el procesador de cámara.":
    case "Could not create the camera processor.": return uiText(locale,"No se pudo crear el procesador de cámara.","Could not create the camera processor.");
    case "No se pudo crear el video para LIVE.":
    case "Could not create the video for LIVE.": return uiText(locale,"No se pudo crear el video para LIVE.","Could not create the video for LIVE.");
    case "Filtro desconocido":
    case "Unknown filter.": return uiText(locale,"Filtro desconocido","Unknown filter.");
    case "Enciende tu cámara antes de aplicar el filtro.":
    case "Turn on your camera before applying the filter.": return uiText(locale,"Enciende tu cámara antes de aplicar el filtro.","Turn on your camera before applying the filter.");
    case "Este navegador no permite transmitir filtros de video.":
    case "This browser does not support streaming video filters.": return uiText(locale,"Este navegador no permite transmitir filtros de video.","This browser does not support streaming video filters.");
    case "No se pudo iniciar el procesador de video.":
    case "Could not start the video processor.": return uiText(locale,"No se pudo iniciar el procesador de video.","Could not start the video processor.");
    case "No se pudo crear la cámara procesada.":
    case "Could not create the processed camera.": return uiText(locale,"No se pudo crear la cámara procesada.","Could not create the processed camera.");
    case "No se pudo encender la cámara procesada.":
    case "Could not turn on the processed camera.": return uiText(locale,"No se pudo encender la cámara procesada.","Could not turn on the processed camera.");
    case "No se pudo aplicar.":
    case "Could not apply.": return uiText(locale,"No se pudo aplicar.","Could not apply.");
    case "No se pudo identificar al dueño del LIVE.":
    case "Could not identify the LIVE host.": return uiText(locale,"No se pudo identificar al dueño del LIVE.","Could not identify the LIVE host.");
    case "No se pudo obtener el nombre del dueño del LIVE.":
    case "Could not get the LIVE host's name.": return uiText(locale,"No se pudo obtener el nombre del dueño del LIVE.","Could not get the LIVE host's name.");
    case "Enlace del LIVE copiado":
    case "LIVE link copied": return uiText(locale,"Enlace del LIVE copiado","LIVE link copied");
    case "No se pudo conectar al LIVE":
    case "Could not connect to LIVE.": return uiText(locale,"No se pudo conectar al LIVE","Could not connect to LIVE.");
    case "No se pudo cargar":
    case "Could not load":
    case "Load failed": return uiText(locale,"No se pudo cargar","Could not load");
    case "Error": return uiText(locale,"Error","Error");
    case "LiveKit no está configurado":
    case "LiveKit is not configured.": return uiText(locale,"LiveKit no está configurado","LiveKit is not configured.");
    case "Supabase no está configurado":
    case "Supabase is not configured.": return uiText(locale,"Supabase no está configurado","Supabase is not configured.");
    case "Falta NEXT_PUBLIC_DEEPAR_LICENSE_KEY en Vercel.":
    case "The NEXT_PUBLIC_DEEPAR_LICENSE_KEY is missing in Vercel.": return uiText(locale,"Falta NEXT_PUBLIC_DEEPAR_LICENSE_KEY en Vercel.","The NEXT_PUBLIC_DEEPAR_LICENSE_KEY is missing in Vercel.");
    case "Faltan las claves de LiveKit en Vercel":
    case "The LiveKit keys are missing in Vercel.": return uiText(locale,"Faltan las claves de LiveKit en Vercel","The LiveKit keys are missing in Vercel.");
    case "Falta SUPABASE_SERVICE_ROLE_KEY en Vercel":
    case "The SUPABASE_SERVICE_ROLE_KEY is missing in Vercel.": return uiText(locale,"Falta SUPABASE_SERVICE_ROLE_KEY en Vercel","The SUPABASE_SERVICE_ROLE_KEY is missing in Vercel.");
    case "Gaming Room: máximo cuatro participantes en cámara. Baja a los invitados adicionales primero.":
    case "Gaming Room: up to four participants on camera. Remove extra guests from their cameras first.": return uiText(locale,"Gaming Room: máximo cuatro participantes en cámara. Baja a los invitados adicionales primero.","Gaming Room: up to four participants on camera. Remove extra guests from their cameras first.");
    case "Solo el anfitrión":
    case "Host only": return uiText(locale,"Solo el anfitrión","Host only");
    case "Batalla no disponible":
    case "Battle unavailable": return uiText(locale,"Batalla no disponible","Battle unavailable");
    case "El anfitrión ya no está en vivo":
    case "Host no longer live": return uiText(locale,"El anfitrión ya no está en vivo","Host no longer live");
    case "El oponente ya no está en vivo":
    case "Opponent no longer live": return uiText(locale,"El oponente ya no está en vivo","Opponent no longer live");
    case "Anfitrión ocupado":
    case "Host busy": return uiText(locale,"Anfitrión ocupado","Host busy");
    case "La batalla aún no está lista para la revancha":
    case "Battle not ready for rematch": return uiText(locale,"La batalla aún no está lista para la revancha","Battle not ready for rematch");
    case "Reintenta la acción de batalla":
    case "Retry battle action": return uiText(locale,"Reintenta la acción de batalla","Retry battle action");
    default: return message;
  }
}

// These are app-defined prefixes, never names or messages provided by users.
function prefixPairs(locale) {
  return [
    ["No se pudo cargar el Top 8: ","Could not load the Top 8: ",uiText(locale,"No se pudo cargar el Top 8: ","Could not load the Top 8: ")],
    ["No se pudo voltear la cámara: ","Could not flip the camera: ",uiText(locale,"No se pudo voltear la cámara: ","Could not flip the camera: ")],
    ["Filtro LIVE: ","LIVE filter: ",uiText(locale,"Filtro LIVE: ","LIVE filter: ")],
    ["No se pudo sincronizar el fondo: ","Could not sync the background: ",uiText(locale,"No se pudo sincronizar el fondo: ","Could not sync the background: ")],
    ["No se pudo compartir el LIVE: ","Could not share the LIVE: ",uiText(locale,"No se pudo compartir el LIVE: ","Could not share the LIVE: ")],
    ["No se pudo enviar la invitación: ","Could not send invitation: ",uiText(locale,"No se pudo enviar la invitación: ","Could not send invitation: ")],
    ["No se pudo enviar la solicitud: ","Could not send request: ",uiText(locale,"No se pudo enviar la solicitud: ","Could not send request: ")],
    ["No se pudo enviar: ","Could not send: ",uiText(locale,"No se pudo enviar: ","Could not send: ")],
    ["No se pudo administrar a todos los invitados: ","Could not moderate all guests: ",uiText(locale,"No se pudo administrar a todos los invitados: ","Could not moderate all guests: ")],
  ];
}

export function liveFeedbackText(locale,message) {
  if(typeof message!=='string'||!message) return message;
  const direct=exactMessage(locale,message);
  if(direct!==message)return direct;
  for (const [es,en,translated] of prefixPairs(locale)) {
    const prefix=[es,en,translated].find(value=>message.startsWith(value));
    if(prefix)return translated+exactMessage(locale,message.slice(prefix.length));
  }
  return message;
}
