"use client";
import {uiText,uiCopy,localeFormat,loadLocaleCatalog,uiTemplate,isolateUserText} from "./rivyzaLocale.mjs";
// RIVYZA FOLLOW V2 + POST AVATAR FIX V3
import useScreenWakeLock from "./useScreenWakeLock";
import {seasonalProfileTheme,nextSeasonBoundary} from "./seasonalProfileTheme.mjs";
import {readAppLanguage,saveAppLanguage,applyDocumentLanguage,getLanguageDefinition,LANGUAGE_OPTIONS} from "./rivyzaLocale.mjs";
import {renderAvatarCrop,turboUpload,mediaCacheControl} from "./mediaEngine";
import { createPortal } from "react-dom";
import {useEffect,useMemo,useState,useCallback,useRef,useId} from "react";
import {createClient} from "@supabase/supabase-js";
import Cropper from "react-easy-crop";
import LiveRoom from "./LiveRoom";
import {LiveRankingStrip,DjLiveDirectory} from "./LiveDiscoveryRanking";
import DiscoverySearch from "./DiscoverySearch";
import {usePostHides,PostMoreSheet,HideUndo,HiddenPostsSettings,copyPostMore,filterHidden} from "./PostMore";
import {readDiscovery,rememberDiscovery,rankDiscovery,discoveryEligible,hasPersonalSignals} from "./discovery.mjs";
import RivyzaCreatorStudio from "./RivyzaCreatorStudio";
import ObsPilot from "./ObsPilot";
import Control from "./control/page";
import {ObsViewer,FeedLiveCard} from "./PublicLiveMedia";
import PushSetup from "./PushSetup";
import LiveEvents from "./LiveEvents";
import {CallProvider,useCallBridge,CallButtons} from "./PrivateCalls";
import RivyzaStories from "./RivyzaStories";
import {FanClub,ReactionPermission,ReactionStartButton,ReactionSourceLink} from "./RivyzaCommunity";
import LivePreviewPlayer from "./LivePreviewPlayer";
import PostMusicMedia from "./PostMusicMedia";
import MediaStickers,{bakeStickers} from "./MediaStickers";
import { exportPhotoWithMusic, exportVideoWithMark } from "./RIVYZA_exportarFotoConMusica";
import RIVYZAWatermark, { markPhoto } from "./RIVYZAWatermark";
import "./RIVYZAWatermark.css";
import {
  Home, Radio, Plus, Bell, User, Heart, MessageCircle, Share2, Search, UserRoundPlus, UserRoundMinus,
  AtSign, Save, Bookmark, LogOut, Camera, X, Check, Music2, MoreHorizontal, ShieldCheck, Lock, Ban, MessageSquare, Users, Languages, Moon, RefreshCw, Link as LinkIcon, Youtube, Instagram, Facebook, Grid3X3, Mic, Square, Play, Pause, Trash2, Send, Download, Crop, SlidersHorizontal
} from "lucide-react";

// Catálogo de efectos alojados en Supabase. No inicializa la cámara ni modifica LIVE.
const DEEPAR_EFFECTS = [
  {"id":"lightbulb","label":"Bombilla","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Lightbulb.deepar","labelEn":"Lightbulb"},
  {"id":"cara-fea","label":"Cara fea","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Cara%20Fea.deepar","labelEn":"Ugly Face"},
  {"id":"cara-alien","label":"Cara de extraterrestre","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Cara%20de%20Alien.deepar","labelEn":"Alien Face"},
  {"id":"lentes3","label":"Lentes 3","category":"accessories","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Lentes%203.deepar","labelEn":"Glasses 3"},
  {"id":"blurred-background","label":"Fondo desenfocado","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Blurred%20Background.deepar","labelEn":"Blurred Background"},
  {"id":"tongue-out","label":"Lengua afuera","labelEn":"Tongue Out","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Tongue%20Out.deepar"},
  {"id":"video-filter","label":"Filtro de video","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Video%20Filter.deepar","labelEn":"Video Filter"},
  {"id":"ojos-1","label":"Ojos 1","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%201.deepar","labelEn":"Eyes 1"},
  {"id":"ojos-2","label":"Ojos 2","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%202.deepar","labelEn":"Eyes 2"},
  {"id":"ojos-3","label":"Ojos 3","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%203.deepar","labelEn":"Eyes 3"},
  {"id":"ojos-4","label":"Ojos 4","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%204.deepar","labelEn":"Eyes 4"},
  {"id":"ojos-5","label":"Ojos 5","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%205.deepar","labelEn":"Eyes 5"},
  {"id":"ojos-6","label":"Ojos 6","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%206.deepar","labelEn":"Eyes 6"},
  {"id":"ojos-7","label":"Ojos 7","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%207.deepar","labelEn":"Eyes 7"},
  {"id":"ojos-8","label":"Ojos 8","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%208.deepar","labelEn":"Eyes 8"},
  {"id":"ojos-9","label":"Ojos 9","category":"face","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Eyes%209.deepar","labelEn":"Eyes 9"},
  {"id":"glase-r","label":"Lentes R","category":"accessories","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Glase%20R.deepar","labelEn":"Glasses R"},
  {"id":"glase","label":"Lentes","category":"accessories","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/glase.deepar","labelEn":"Glasses"},
  {"id":"santa","label":"Papá Noel","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/santa.deepar","labelEn":"Santa"},
  {"id":"troll-funk","label":"Trol funk","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/troll-funk.deepar","labelEn":"Funk Troll"},
  {"id":"troll-reggaeton","label":"Trol reguetón","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/troll-reggaeton.deepar","labelEn":"Reggaeton Troll"},
  {"id":"cute-virtual-pet","label":"Mascota virtual adorable","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/cute-virtual-pet.deepar","labelEn":"Cute Virtual Pet"},
  {"id":"bunny-ears","label":"Orejas de conejo","labelEn":"Bunny Ears","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/bunny-ears.deepar"},
  {"id":"derp","label":"Cara graciosa","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/derp.deepar","labelEn":"Derp"},
  {"id":"sequin-butterfly","label":"Mariposa brillante","labelEn":"Sequin Butterfly","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/sequin-butterfly.deepar"},
  {"id":"amanita-look","label":"Estilo amanita","labelEn":"Amanita Look","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/amanita-look.deepar"},
  {"id":"shiny-glitter-face","label":"Rostro brillante","category":"beauty","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/shiny-glitter-face.deepar","labelEn":"Shiny Glitter Face"},
  {"id":"butterfly-headband","label":"Diadema de mariposa","labelEn":"Butterfly Headband","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/butterfly-headband.deepar"},
  {"id":"makeup-kim","label":"Maquillaje Kim","category":"beauty","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/makeup-kim.deepar","labelEn":"Makeup Kim"},
  {"id":"spring-deer","label":"Ciervo primaveral","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/spring-deer.deepar","labelEn":"Spring Deer"},
  {"id":"spring-fairy","label":"Hada primaveral","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/spring-fairy.deepar","labelEn":"Spring Fairy"},
  {"id":"cuernos","label":"Cuernos","labelEn":"Horns","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/cuernos.deepar"},
  {"id":"luz","label":"Luz","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/luz.deepar","labelEn":"Light"},

  {"id":"look1","label":"Belleza 1","category":"beauty","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/look1.deepar","labelEn":"Beauty 1"},
  {"id":"look2","label":"Belleza 2","category":"beauty","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/look2.deepar","labelEn":"Beauty 2"},

  {"id":"8bitHearts","label":"Corazones de 8 bits","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/8bitHearts.deepar","labelEn":"8-bit Hearts"},
  {"id":"Elephant_Trunk","label":"Trompa de elefante","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Elephant_Trunk.deepar","labelEn":"Elephant Trunk"},
{"id":"Fire_Effect","label":"Efecto de fuego","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Fire_Effect.deepar","labelEn":"Fire Effect"},
  {"id":"Hope","label":"Esperanza","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Hope.deepar","labelEn":"Hope"},
  {"id":"Humanoid","label":"Humanoide","labelEn":"Humanoid","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Humanoid.deepar"},
  {"id":"Snail","label":"Caracol","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Snail.deepar","labelEn":"Snail"},

  {"id":"Stallone","label":"Stallone","labelEn":"Stallone","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Stallone.deepar"},
  {"id":"Vendetta_Mask","label":"Máscara Vendetta","labelEn":"Vendetta Mask","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/Vendetta_Mask.deepar"},
  {"id":"burning_effect","label":"Efecto ardiente","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/burning_effect.deepar","labelEn":"Burning Effect"},
  {"id":"flower_face","label":"Rostro floral","category":"accessories","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/flower_face.deepar","labelEn":"Flower Face"},
  {"id":"galaxy_background","label":"Fondo de galaxia","category":"fun","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/galaxy_background.deepar","labelEn":"Galaxy Background"},
  {"id":"viking_helmet","label":"Casco vikingo","category":"accessories","url":"https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/deepar-effects/viking_helmet.deepar","labelEn":"Viking Helmet"}
];

function createImage(url){return new Promise((resolve,reject)=>{const i=new Image();i.addEventListener("load",()=>resolve(i));i.addEventListener("error",reject);i.setAttribute("crossOrigin","anonymous");i.src=url;});}
async function getCroppedBlob(src,pixelCrop){
  return renderAvatarCrop(await createImage(src),pixelCrop);
}


function AmigosIcon(){
  return (
    <svg className="amigos-icon" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="amigosArc" x1="4" y1="0" x2="28" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#16d9ff"/>
          <stop offset="48%" stopColor="#a93cff"/>
          <stop offset="76%" stopColor="#ff3ca6"/>
          <stop offset="100%" stopColor="#ffd84a"/>
        </linearGradient>
      </defs>
      <path d="M7 14.2C9.4 5.8 22.6 5.8 25 14.2" fill="none" stroke="url(#amigosArc)" strokeWidth="3.2" strokeLinecap="round"/>
      <circle cx="7" cy="16" r="3.25" fill="#20d7ff"/>
      <circle cx="25" cy="16" r="3.25" fill="#ff45c5"/>
      <path d="M2.8 27c.2-4.1 2-6.2 4.2-6.2s4 2.1 4.2 6.2" fill="#20d7ff"/>
      <path d="M20.8 27c.2-4.1 2-6.2 4.2-6.2s4 2.1 4.2 6.2" fill="#ff45c5"/>
    </svg>
  );
}

function formatPostDateTime(value,language="es"){
  if(!value) return "";
  const d=new Date(value);
  if(Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(getLanguageDefinition(language).format,{
    day:"numeric", month:"short", year:"numeric",
    hour:"numeric", minute:"2-digit", hour12:true
  });
}


const RIVYZA_EN={"Publicaciones ocultas":"Hidden posts","Quién puede mencionarme":"Who can mention me","Quién puede ver mis favoritos":"Who can see my favorites","Quién puede ver quién me sigue":"Who can see my followers","Quién puede ver a quién sigo":"Who can see my following list","Eliminar cuenta":"Delete account","¿Quieres eliminar tu cuenta?":"Do you want to delete your account?","¿Estás completamente seguro?":"Are you absolutely sure?","Al eliminar tu cuenta, perderás acceso a tu perfil y a tu contenido.":"Deleting your account will remove access to your profile and content.","Esta acción eliminará tu cuenta de RIVYZA y no podrás recuperarla una vez completada la eliminación definitiva.":"This action will delete your RIVYZA account. Once deletion is complete, it cannot be recovered.","Sí, eliminar definitivamente":"Yes, permanently delete","No, conservar mi cuenta":"No, keep my account","Eliminando cuenta…":"Deleting account…","Eliminar para mí":"Delete for me","Eliminar para todos":"Delete for everyone","¿Eliminar este mensaje para todos?":"Delete this message for everyone?","Solo puedes eliminar para todos tus mensajes durante los primeros 3 minutos.":"You can delete your messages for everyone only within the first 3 minutes.","No se pudo eliminar para todos.":"Could not delete for everyone.","Eliminar":"Delete","¿Eliminar este mensaje solo para ti?":"Delete this message only for you?","No se pudo eliminar el mensaje. Ejecuta el SQL de esta actualización en Supabase.":"Unable to delete the message. Run this update’s SQL in Supabase.","Seguridad y contraseña":"Security & password","Información de cuenta":"Account information","Cuenta privada":"Private account","Cuentas bloqueadas":"Blocked accounts","Estado en línea":"Online status","Quién puede enviarme mensajes":"Who can message me","Todos":"Everyone","Nadie":"Nobody","Solo personas que se siguen mutuamente.":"Only people who follow each other.","Cualquier usuario puede enviarte mensajes.":"Anyone can message you.","Nadie puede enviarte mensajes nuevos.":"Nobody can send you new messages.","Quién puede comentar":"Who can comment","Cualquiera puede comentar tus publicaciones.":"Anyone can comment on your posts.","Solo tus amigos pueden comentar.":"Only mutual followers can comment.","Nadie puede comentar tus publicaciones.":"Nobody can comment on your posts.","Menciones y etiquetas":"Mentions & tags","Publicaciones que me gustan":"Liked posts","Lista de seguidos":"Following list","Apariencia":"Appearance","Preferencias de notificaciones":"Notification preferences","Cambiar de cuenta":"Switch account","Próximamente":"Coming soon","Ver perfil":"View profile","Enlace copiado":"Link copied","Cuenta":"Account","Compartir perfil":"Share profile","Preferencias":"Preferences","Notificaciones":"Notifications","Sesión":"Session","Cerrar sesión":"Log out","¿Quieres cerrar sesión?":"Do you want to log out?","Inicio":"Home","Amigos":"Friends","Alertas":"Notifications","Perfil":"Profile","Para ti":"For You","Conexiones":"Connections","Todos los usuarios":"All users","Comunidad":"Community","Buscar conexiones":"Search connections","Buscar usuarios":"Search users","Siguiendo":"Following","Seguidores":"Followers","Te sigue":"Follows you","Seguir":"Follow","Enviar mensaje":"Send message","Editar perfil":"Edit profile","Me gusta":"Liked posts","Privacidad":"Privacy","Configuración y privacidad":"Settings & privacy","Mostrar cuando estoy en línea":"Show when I am online","Cuando esté desactivado, nadie verá tu punto verde.":"When disabled, nobody will see your green dot.","Esta opción guarda tu preferencia. Cuando actives esta opción, tus conexiones podrán ver tu punto verde mientras estés en línea.":"Your preference is saved. When enabled, others can see your green dot while you are online.","Actividad y seguidores":"Activity & followers","Mensajes":"Messages","Buscar personas para enviar un mensaje":"Find people to message","Buscar personas":"Find people","Ver todos ›":"See all ›","Publicación":"Post","Compartir":"Share","Más":"More","Publicar":"Post","Publicando…":"Posting…","Guardar":"Save","Cancelar":"Cancel","Volver":"Back","Cerrar":"Close","Foto":"Photo","Video":"Video","Fotos":"Photos","Videos":"Videos","Buscar":"Search","Nombre":"Name","Usuario":"User","Usuarios registrados":"Registered users","En línea":"Online","Solo tú puedes ver las publicaciones a las que les has dado like.":"Only you can see the posts you have liked.","Tus fotos y videos aparecerán aquí":"Your photos and videos will appear here","Aún no has dado me gusta a ninguna publicación.":"You have not liked any posts yet.","Cargando tus me gusta…":"Loading your liked posts…","No se pudieron cargar tus me gusta.":"Could not load your liked posts.","Idioma de la aplicación":"App language","Idioma":"Language","Español":"Spanish","Inglés":"English","Configuración":"Settings","Continuar con Google":"Continue with Google","Escribe un mensaje…":"Write a message…","Enviar":"Send","Amigos, personas que sigues y personas que te siguen.":"Friends, people you follow, and people who follow you.","No hay resultados.":"No results.","No hay usuarios.":"No users.","Comentarios":"Comments","Comentar":"Comment","Publicaciones":"Posts","Cambiar idioma":"Change language","Mis me gusta":"My liked posts","Quién puede ver mis Me gusta":"Who can see my likes","Solo mis amigos pueden ver las publicaciones que me gustan.":"Only my friends can see posts I like.","Cualquier usuario puede ver las publicaciones que me gustan.":"Anyone can see posts I like.","Nadie más puede ver las publicaciones que me gustan.":"Only you can see posts you like.","Solo yo":"Only me","No hay conexiones.":"No connections.","+ Buscar personas para enviar un mensaje":"+ Find people to message","? Entrar":"? Join","@Usuario":"@Username","Abrir galería":"Open gallery","Acceso bloqueado hasta":"Access blocked until","Activa":"Active","Adelantar o retroceder audio":"Seek audio","Adelantar o retroceder mensaje de voz":"Seek voice message","Administrar este perfil":"Manage this profile","Agregar cuenta":"Add account","Agregar otra cuenta":"Add another account","Ajusta tu foto":"Adjust your photo","Ajustar":"Adjust","Ajustar intensidad del filtro":"Adjust filter strength","Amigos en vivo":"Friends live","Arrastra el fragmento":"Drag the clip","Arrastra el fragmento de música sobre la canción completa":"Drag the music clip along the full song","Arrastra para mover la imagen. Usa dos dedos para acercar o alejar.":"Drag to move the image. Pinch with two fingers to zoom.","Avisarme cuando inicie LIVE":"Notify me when they go live","Avisos de LIVE":"LIVE notifications","Bloquear cuenta":"Block account","Borrar último segmento":"Delete last segment","Buscando amigos…":"Finding friends…","Buscar amigos":"Find friends","Buscar ayuda":"Search Help","Buscar en Ayuda...":"Search Help...","Cambiar foto":"Change photo","Canción completa:":"Full song:","Cargando Me gusta…":"Loading likes…","Cargando RIVYZA":"Loading RIVYZA","Cargando RIVYZA…":"Loading RIVYZA…","Cargando amigos…":"Loading friends…","Cargando comentarios…":"Loading comments…","Cargando cuentas bloqueadas…":"Loading blocked accounts…","Cargando efecto DeepAR…":"Loading DeepAR effect…","Cargando publicaciones…":"Loading posts…","Cargando...":"Loading...","Cerrar ajustes":"Close settings","Cerrar comentarios":"Close comments","Cerrar efectos":"Close effects","Compartir en RIVYZA":"Share on RIVYZA","Confirma el PIN":"Confirm PIN","Confirmar contraseña":"Confirm password","Contraseña":"Password","Control de LIVE":"LIVE controls","Copiar enlace":"Copy link","Correo electrónico":"Email address","Crear una cuenta":"Create an account","Código de verificación":"Verification code","Desbloquear":"Unblock","Desliza hacia arriba para acercar y abajo para alejar":"Swipe up to zoom in and down to zoom out","Detalles (opcional)":"Details (optional)","Detalles opcionales":"Optional details","Devolver a normales":"Move back to regular messages","Distorsión:":"Distortion:","Duración del video:":"Video length:","Efectos":"Effects","Elegir fragmento":"Choose clip","Eliminar comentario":"Delete comment","Eliminar sticker":"Remove sticker","Enlaces":"Links","Entrar al LIVE":"Join LIVE","Entrar al LIVE como espectador":"Join the LIVE as a viewer","Enviar a":"Send to","Enviar como RIVYZA":"Send as RIVYZA","Enviar enlace":"Send link","Enviar mensaje oficial":"Send official message","Escribe algo sobre tu publicación…":"Write something about your post…","Escribe un comentario…":"Write a comment…","Escribir comentario":"Write comment","Estado":"Status","Estado de cuenta":"Account status","Estado:":"Status:","FOTO":"PHOTO","Favoritos":"Favorites","Filtros":"Filters","Foto de perfil":"Profile photo","Girar":"Rotate","Grabar mensaje de voz":"Record voice message","Historia respondida":"Story replied to","Historial de infracciones":"Violation history","Iluminación:":"Lighting:","Infracciones":"Violations","Infracciones X (":"X violations (","Infracciones activas de las normas de RIVYZA":"Active RIVYZA community guidelines violations","Intensidad":"Strength","Intensidad del filtro":"Filter strength","Intensidad del filtro:":"Filter strength:","Las sanciones se registran con motivo y fecha. Tres X activas restringen LIVE.":"Violations are logged with a reason and date. Three active X strikes restrict LIVE.","Listo ✓":"Done ✓","Mantener X":"Keep X","Mensaje de RIVYZA para este usuario":"RIVYZA message to this user","Mensajes oficiales de RIVYZA":"Official RIVYZA messages","Motivo del reporte":"Reason for report","Motivo obligatorio para poner una X (mínimo 10 caracteres)":"Reason required to issue an X strike (at least 10 characters)","Música":"Music","Música ·":"Music ·","Nivel de voz":"Voice level","No hay X activas para retirar en esta cuenta.":"No active X strikes to remove from this account.","No hay amigos disponibles.":"No friends available.","No hay casos pendientes.":"No pending cases.","No hay publicaciones que mostrar.":"No posts to display.","No hay suspensiones registradas o no se pudo cargar la lista.":"No suspensions found, or the list could not load.","No hay transmisiones ahora":"No live streams right now","No se pudo consultar el estado de cuenta:":"Could not check account status:","No tienes cuentas bloqueadas.":"You have no blocked accounts.","No tienes notificaciones oficiales de RIVYZA.":"You have no official RIVYZA notifications.","Nombre o @usuario":"Name or @username","Nombre para mostrar":"Display name","Número de teléfono":"Phone number","Opciones":"Options","Panel de administración":"Admin panel","PIN de 4 números":"4-digit PIN","Poner X y enviar aviso RIVYZA":"Issue X strike and send RIVYZA notice","Privado 🔒":"Private 🔒","Publicado ·":"Posted ·","Quitar":"Remove","Quitar X":"Remove X","Registro":"Sign up","Reportar contenido":"Report content","Restablecer belleza":"Reset beauty settings","Restaurar LIVE":"Restore LIVE","Rotación del sticker":"Sticker rotation","Sin Efecto":"No effect","Solo seguidores":"Followers only","Suspender LIVE":"Suspend LIVE","Tamaño del sticker":"Sticker size","Te invitan a entrar al LIVE de":"You are invited to join the LIVE of","Te mencionó en":"Mentioned you in","Terminar":"End","Terminar grabación":"End recording","Toca la foto para cambiar de cuenta.":"Tap the photo to switch accounts.","Toca para entrar al LIVE":"Tap to join LIVE","Transmitiendo LIVE":"Streaming LIVE","Tu nombre":"Your name","Usuario:":"User:","Usuarios para mencionar":"Users to mention","Usuarios suspendidos de LIVE":"Users suspended from LIVE","Ver estado de cuenta":"View account status","Ver publicación compartida":"View shared post","Verificar y continuar":"Verify and continue","Vista previa":"Preview","Vistas previas de LIVE":"LIVE previews","Vive. Conecta. Transmite.":"Live. Connect. Stream.","Voltear sticker":"Flip sticker","Zoom de cámara":"Camera zoom","Zoom no disponible en este navegador":"Zoom is not available in this browser","activa":"active","de RIVYZA":"from RIVYZA","ejemplo.com":"example.com","ejemplo: djplus":"example: djplus","facebook.com/tuusuario":"facebook.com/yourusername","infracción":"violation","instagram.com/tuusuario":"instagram.com/yourusername","segundos":"seconds","te ha enviado una invitación":"sent you an invitation","youtube.com/@tuusuario":"youtube.com/@yourusername","¿Quieres entrar al LIVE de":"Do you want to join the LIVE of","↑ Nuevas publicaciones":"↑ New posts","▶ Escuchar fragmento":"▶ Listen to clip","● EN VIVO":"● LIVE","✓ Activa":"✓ Active","✦ RIVYZA Efectos":"✦ RIVYZA Effects","Nueva contraseña":"New password","Crear cuenta con correo":"Create account with email","Recuperar contraseña":"Reset password","Continuar con correo electrónico":"Continue with email","Ocultar contraseña":"Hide password","Mostrar contraseña":"Show password","Procesando…":"Processing…","Guardar contraseña":"Save password","Crear cuenta":"Create account","Iniciar sesión":"Sign in","Enviando…":"Sending…","Editar audio":"Edit audio","detectando…":"detecting…","Agregar música":"Add music","Mostrar opciones":"Show options","Ocultar opciones":"Hide options","Uniendo segmentos…":"Joining segments…","Tiempo completo":"Full time","En pausa":"Paused","Grabando…":"Recording…","Borrando…":"Deleting…","Borrar":"Delete","Guardando…":"Saving…","Aplicar":"Apply","Crear PIN privado":"Create private PIN","Introduce tu PIN":"Enter your PIN","Crear y entrar":"Create and enter","🎤 Mensaje de voz":"🎤 Voice message","RIVYZA · Aviso oficial":"RIVYZA · Official notice","🔴 RIVYZA · Nuevo aviso":"🔴 RIVYZA · New notice","un comentario":"a comment","una publicación":"a post","Le dio like a tu publicación.":"Liked your post.","Comentó tu publicación.":"Commented on your post.","Comenzó a seguirte.":"Started following you.","Dejó de seguirte.":"Unfollowed you.","Nueva actividad.":"New activity.","Pausar audio":"Pause audio","Reproducir audio":"Play audio","Bandeja administrativa":"Admin inbox"," (elige cuál abajo)":" (choose one below)","❌ X activa":"❌ Active X","X retirada":"X removed","En revisión":"Under review","Sin apelación":"No appeal","Permitido":"Allowed","Suspendido":"Suspended","Suspensión manual activa":"Manual suspension active","Suspensión por 3 X activas":"Suspended due to 3 active X strikes","Sin suspensión":"No suspension","3 X activas":"3 active X strikes","Por infracciones":"Due to violations","Reportes y apelaciones":"Reports and appeals","Apelaciones de esta cuenta":"Appeals for this account","Apelación":"Appeal","Reporte":"Report","X activa":"Active X","Perfil no disponible":"Profile unavailable","usuario":"user","Sin fecha":"No date","Cambiar a ":"Switch to ","No te sigue":"Does not follow you","Enviando...":"Sending...","Enviar reporte":"Send report","Guardando foto…":"Saving photo…","Usar esta foto":"Use this photo","Usuario RIVYZA":"RIVYZA user","este usuario":"this user","Todavía no hay publicaciones de amigos.":"No posts from friends yet.","EDITAR PERFIL":"EDIT PROFILE","PRIMER PASO":"FIRST STEP","Guardar cambios":"Save changes","Crear mi perfil":"Create my profile","Todavía no hay publicaciones.":"No posts yet.","Activar sonido":"Enable sound","Silenciar":"Mute","Buscar por nombre o @usuario":"Search by name or @username","Cancelar solicitud":"Cancel request","Cargando likes…":"Loading likes…","Comentario":"Comment","Dar Likes al LIVE":"Like the LIVE","EF · Filtros LIVE":"EF · LIVE filters","Enviar comentario":"Send comment","Filtros LIVE":"LIVE filters","Intensidad:":"Strength:","Invitación al LIVE":"LIVE invitation","Ir al mensaje más reciente":"Jump to latest message","Likes y espectadores del LIVE":"LIVE likes and viewers","Micrófono silenciado":"Microphone muted","No hay usuarios bloqueados.":"No blocked users.","Opciones de participante":"Participant options","Personalizar fondo":"Customize background","Personas en la sala":"People in room","Preparar cámara":"Set up camera","Seleccionado":"Selected","Sin DeepAR":"No DeepAR","Solicitudes para subir":"Camera requests","Toca fuera de la ventana para cerrar":"Tap outside the window to close","Top 8 de likes":"Top 8 likes","Usuarios bloqueados":"Blocked users","Ver Top 8 de likes":"View top 8 likes","Ver personas conectadas al LIVE":"View people connected to LIVE","Visible para todos":"Visible to everyone","⚠ AVISO OFICIAL DE RIVYZA":"⚠ OFFICIAL RIVYZA NOTICE","🎨 Personalizar fondo":"🎨 Customize background","👥 Compartir en RIVYZA":"👥 Share on RIVYZA","💗 Top 8 de Likes":"💗 Top 8 likes","Bienvenido a mi LIVE. Gracias por estar aquí. Disfruta de la música. 🎶":"Welcome to my LIVE. Thanks for being here. Enjoy the music. 🎶","Enlace del LIVE copiado":"LIVE link copied","Selecciona la posición de destino":"Select the destination position","Cargando…":"Loading…","↑ Ver mensajes anteriores":"↑ View previous messages","Solicitud aceptada. Conectando…":"Request accepted. Connecting…","Solicitud finalizada. Puedes solicitar subir de nuevo.":"Request ended. You can request to join again.","Apagar cámara":"Turn off camera","Encender cámara":"Turn on camera","Silenciar micrófono":"Mute microphone","Activar micrófono":"Unmute microphone","Resultados de búsqueda":"Search results","Personas que sigues":"People you follow","Sin seleccionar":"Not selected","Todavía no sigues a nadie.":"You haven't followed anyone yet.","No se pudo cargar el efecto DeepAR.":"Could not load the DeepAR effect.","No se pudo aplicar DeepAR.":"Could not apply DeepAR.","No se pudo abrir la vista previa. Revisa el permiso de cámara.":"Could not open preview. Check camera permission.","No se pudieron cargar los usuarios.":"Could not load users.","No se pudo enviar: ":"Could not send: ","¿Bloquear a esta persona del LIVE?":"Block this person from the LIVE?","¿Salir del LIVE? Pulsa Aceptar para terminarlo para todos.":"Leave the LIVE? Press OK to end it for everyone.","No se pudo cargar":"Could not load","Se perdió la conexión. Tienes 3 minutos para volver a entrar.":"Connection lost. You have 3 minutes to rejoin.","La sesión de esta cuenta venció. Agrégala nuevamente iniciando sesión.":"This account session expired. Add it again by signing in.","No se pudo abrir el inicio de sesión.":"Could not open sign-in.","Para quitar la cuenta activa, primero cambia a otra cuenta.":"To remove the active account, switch to another account first.","No se pudo eliminar la cuenta.":"Could not delete the account.","Si el correo está registrado, recibirás un enlace de recuperación.":"If the email address is registered, you will receive a recovery link.","Revisa tu correo para confirmar tu cuenta.":"Check your email to confirm your account.","No se pudo completar la solicitud.":"Could not complete the request.","Selecciona un país con prefijo configurado.":"Select a country with a configured calling code.","Escribe un número válido.":"Enter a valid number.","No se pudo enviar el código SMS.":"Could not send the SMS code.","Código incorrecto.":"Incorrect code.","No se pudo actualizar el bloqueo. Revisa el SQL de esta versión. ":"Could not update the block. Check this version's SQL. ","No se pudo actualizar el bloqueo. Verifica el SQL de la actualización.":"Could not update the block. Check the update SQL.","Falta configurar avisos de LIVE en Supabase.":"LIVE notifications must be configured in Supabase.","Falta configurar privacidad en Supabase.":"Privacy must be configured in Supabase.","Escribe tu correo electrónico.":"Enter your email address.","Se envió un enlace de recuperación, si el correo está registrado.":"A recovery link was sent if the email is registered.","Inicia sesión para entrar al LIVE.":"Sign in to join LIVE.","Este LIVE ya terminó.":"This LIVE has ended.","No se pudo abrir el LIVE. Intenta de nuevo.":"Could not open the LIVE. Try again.","Control LIVE no disponible: ejecuta el SQL v13.19.42.":"LIVE controls are unavailable: run SQL v13.19.42.","Error cargando moderación":"Error loading moderation","No se pudo completar":"Could not complete","No se pudo cargar la bandeja":"Could not load inbox","¿Eliminar este aviso de tu bandeja? La infracción y su historial permanecerán.":"Remove this notice from your inbox? The violation and its history will remain.","No se pudo eliminar el aviso. Verifica que ejecutaste el SQL v13.19.45.":"Could not remove notice. Check that SQL v13.19.45 was run.","No se pudo cargar la lista de cuentas bloqueadas.":"Could not load blocked accounts.","No se pudieron cargar algunos perfiles bloqueados.":"Could not load some blocked profiles.","No se pudo ajustar la fotografía.":"Could not adjust the photo.","Abre la cámara primero.":"Open the camera first.","Falta NEXT_PUBLIC_DEEPAR_LICENSE_KEY en Vercel.":"NEXT_PUBLIC_DEEPAR_LICENSE_KEY is missing in Vercel.","El efecto tardó demasiado. Selecciona otro efecto o inténtalo de nuevo.":"The effect timed out. Choose another effect or try again.","No se pudo cargar este efecto. Inténtalo de nuevo.":"Could not load this effect. Try again.","Desbloquea esta cuenta antes de seguirla.":"Unblock this account before following it.","No se pudo actualizar. Verifica que ejecutaste el SQL v13.9.":"Could not update. Check that SQL v13.9 was run.","No se pudo dejar de seguir a esta persona.":"Could not unfollow this person.","No se pudo guardar. Primero ejecuta el SQL v13.19.37.":"Could not save. First run SQL v13.19.37.","Inicia sesión para reportar.":"Sign in to report.","Todavía no sigues a nadie. Cuando sigas personas, sus publicaciones aparecerán aquí.":"You haven't followed anyone yet. Their posts will appear here when you do.","Todavía no tienes amigos mutuos. Cuando ambos se sigan, su contenido aparecerá aquí.":"You have no mutual friends yet. Their content will appear here when you follow each other.","Las personas que sigues todavía no tienen publicaciones públicas.":"The people you follow have no public posts yet.","Tus amigos mutuos todavía no tienen publicaciones públicas.":"Your mutual friends have no public posts yet.","Todavía no hay publicaciones públicas.":"No public posts yet.","No se pudieron cargar los comentarios. Comprueba la configuración de Supabase.":"Could not load comments. Check Supabase configuration.","No se pudo enviar el comentario. Es posible que el autor haya restringido quién puede comentar.":"Could not post the comment. The creator may have restricted who can comment.","No se pudo eliminar el comentario. Verifica el permiso de moderación en Supabase.":"Could not delete the comment. Check moderation permission in Supabase.","No se eliminó. Comprueba que ejecutaste el nuevo SQL de permisos.":"Could not remove. Check that the new permission SQL was run.","Los likes necesitan activar el SQL incluido en el paquete.":"Likes require the included SQL to be activated.","No se pudo cargar la lista de amigos: ":"Could not load friends: ","No se pudo abrir el menú de compartir.":"Could not open share menu.","Tu navegador no permite compartir ni copiar el enlace.":"Your browser cannot share or copy the link.","No se pudo copiar el enlace.":"Could not copy link.","No se pudo descargar la publicación.":"Could not download post.","La publicación no está disponible o no tienes permiso para verla.":"The post is unavailable or you don't have permission to view it.","No se pudo agregar a historia.":"Could not add to story.","Enlace copiado.":"Link copied.","Publicación desfijada.":"Post unpinned.","No se pudo cambiar el pin.":"Could not change pinned post.","No se pudo eliminar la publicación.":"Could not delete the post.","La cámara no está disponible en este navegador.":"Camera is unavailable in this browser.","No se pudo abrir la cámara. Revisa los permisos.":"Could not open camera. Check permissions.","La cámara todavía no está lista para tomar fotos.":"Camera is not ready to take photos.","No se pudo preparar la fotografía.":"Could not prepare the photo.","No se pudo capturar la foto. Intenta otra vez.":"Could not capture the photo. Try again.","No se pudo guardar el último tramo; el contador volvió al punto anterior.":"Could not save the last segment; the timer returned to its earlier position.","No se pudo iniciar la grabación: ":"Could not start recording: ","No se pudo continuar la grabación: ":"Could not resume recording: ","Espera un momento: el último segmento todavía no está guardado.":"Wait a moment: the last segment has not been saved yet.","Primero pausa la grabación para borrar el último tramo.":"Pause recording before deleting the last segment.","Guardando el último tramo para eliminarlo…":"Saving the last segment before removing it…","No se pudieron unir los segmentos en este dispositivo. La grabación sigue disponible; intenta terminar de nuevo. ":"Could not join the segments on this device. Your recording is still available; try finishing again. ","No se puede publicar: revisa tu sesión y selecciona una foto o video.":"Cannot post: check your session and choose a photo or video.","Preparando publicación…":"Preparing post…","Subiendo foto o video…":"Uploading photo or video…","Mezclando tu voz y la música…":"Mixing your voice and music…","Optimizando video…":"Optimizing video…","Guardando publicación…":"Saving post…","Publicado.":"Posted.","Error al publicar: ":"Error posting: ","No se pudo publicar. Revisa la conexión y las columnas de música en Supabase.":"Could not post. Check the connection and music columns in Supabase.","El @usuario debe tener por lo menos 3 caracteres.":"Your @username must have at least 3 characters.","Escribe tu nombre para mostrar.":"Enter your display name.","El @usuario ya está ocupado o hay una restricción de nombres en Supabase. ":"The @username is already taken or restricted in Supabase. ","No se pudo guardar el perfil: ":"Could not save profile: ","Error desconocido":"Unknown error","Usa JPG, PNG o WEBP.":"Use JPG, PNG or WEBP.","La foto no puede pesar más de 5 MB.":"Photo must not exceed 5 MB.","Foto de perfil actualizada.":"Profile photo updated.","Foto lista. Completa tus datos y pulsa Crear mi perfil.":"Photo ready. Complete your details and tap Create my profile.","No se pudo cambiar la foto.":"Could not change photo.","La publicación mencionada ya no está disponible.":"The mentioned post is no longer available.","Introduce cuatro números.":"Enter four digits.","Los PIN no coinciden.":"The PINs do not match.","Ya tienes un PIN. Introduce tus cuatro números para entrar.":"You already have a PIN. Enter your four digits.","PIN creado, pero no se pudo desbloquear. Inténtalo de nuevo.":"PIN created, but could not unlock. Try again.","PIN incorrecto":"Incorrect PIN","¿Mover toda esta conversación a Mensajes privados?":"Move this entire conversation to Private messages?","¿Devolver esta conversación a Mensajes normales?":"Return this conversation to regular messages?","Primero configura RIVYZA_SOCIAL_V1.sql en Supabase.":"First set up RIVYZA_SOCIAL_V1.sql in Supabase.","Este navegador no permite grabar audio. Usa Safari o Chrome actualizado con HTTPS.":"This browser cannot record audio. Use current Safari or Chrome over HTTPS.","No se grabó audio. Inténtalo nuevamente.":"No audio was recorded. Try again.","Error al grabar el audio.":"Error recording audio.","No se pudo usar el micrófono. Revisa los permisos del navegador.":"Could not use microphone. Check browser permissions.","No se pudo enviar el audio: ":"Could not send audio: ","No se pudo reproducir el audio.":"Could not play audio.","No se pudo abrir el audio: ":"Could not open audio: ","No se pudo enviar el mensaje: ":"Could not send message: ","Esta publicación ya no está disponible.":"This post is no longer available.","Configura primero el SQL de privacidad en Supabase.":"Set up the privacy SQL in Supabase first.","No se pudo guardar. Ejecuta el archivo SQL en Supabase antes de usar esta opción.":"Could not save. Run the SQL file in Supabase before using this option.","Configura primero el SQL de comentarios en Supabase.":"Set up the comment SQL in Supabase first.","No se pudo guardar. Ejecuta el SQL de comentarios en Supabase.":"Could not save. Run the comment SQL in Supabase.","Ejecuta primero el SQL de privacidad de Me gusta.":"Run the likes privacy SQL first.","No se pudo cargar la privacidad de favoritos.":"Could not load favorites privacy.","No se pudo guardar la privacidad de favoritos.":"Could not save favorites privacy.","No se pudo guardar. Ejecuta el SQL de esta versión en Supabase.":"Could not save. Run this version's SQL in Supabase.","Este perfil no está disponible.":"This profile is unavailable.","¿Asignar una X y notificar oficialmente al usuario?":"Issue an X strike and officially notify the user?","¿Retirar esta X y avisar al usuario?":"Remove this X strike and notify the user?","¿Restaurar permiso manual de LIVE? Las 3 X activas siguen aplicando.":"Restore manual LIVE permission? The 3 active X strikes still apply.","¿Suspender LIVE y notificar oficialmente a esta cuenta?":"Suspend LIVE and officially notify this account?","¿Quitar esta cuenta guardada del dispositivo?":"Remove this saved account from the device?","¿Bloquear a esta persona?":"Block this person?","No se pudo actualizar el aviso.":"Could not update the notice.","No se pudo eliminar la conversación. Ejecuta el SQL de esta actualización en Supabase.":"Could not delete the conversation. Run this update's SQL in Supabase.","¿Eliminar toda esta conversación solo para ti? La otra persona conservará sus mensajes.":"Delete this entire conversation for you only? The other person will keep their messages.","fecha no disponible":"Date unavailable","Sitio web":"Website","¿Qué es RIVYZA?":"What is RIVYZA?","RIVYZA es una comunidad para compartir fotos, videos, mensajes y conectar con otras personas.":"RIVYZA is a community for sharing photos, videos, messages, and connecting with other people.","En Configuración puedes gestionar quién te envía mensajes, comenta, ve tus Me gusta y consulta tus listas de seguidores y seguidos.":"In Settings you can manage who messages you, comments, sees your likes and views your follower and following lists.","Reportes":"Reports","Puedes reportar contenido inapropiado desde las opciones de una publicación. Un reporte no supone automáticamente una sanción.":"You can report inappropriate content from a post's options. A report does not automatically result in a penalty.","Normas de la comunidad":"Community guidelines","No se permiten amenazas, acoso, explotación sexual infantil, captación de menores ni contenido que ponga en peligro a otras personas. Las expresiones artísticas se evalúan según su contexto.":"Threats, harassment, child sexual exploitation, grooming of minors, and content that endangers others are prohibited. Artistic expression is evaluated in context.","Advertencias: 3 X":"Warnings: 3 X strikes","Las advertencias se revisan por la administración. La política propuesta restringe iniciar LIVE o participar como invitado al alcanzar tres X; la duración y la automatización están pendientes de implementación.":"Warnings are reviewed by administrators. The proposed policy restricts starting or joining LIVE as a guest after three X strikes; duration and automation are still pending implementation.","Protección de menores":"Child protection","Cero tolerancia a la explotación y abuso sexual de menores. Los casos graves pueden conllevar restricciones preventivas y revisión urgente.":"Zero tolerance for child sexual exploitation and abuse. Serious cases may result in precautionary restrictions and urgent review.","Apelaciones":"Appeals","Consulta Configuración > Estado de cuenta para ver las infracciones registradas, sus motivos y enviar una apelación. El reporte de otro usuario no asigna X automáticamente.":"Go to Settings > Account status to see recorded violations, their reasons, and submit an appeal. A report from another user does not automatically issue an X strike.","LIVE y creadores":"LIVE and creators","El anfitrión puede activar modo lento y filtros literales de comentarios para su LIVE. Un comentario filtrado no genera una infracción. La revisión de sanciones debe considerar el contexto de música, DJ, baile, efectos y actuaciones artísticas.":"Hosts can enable slow mode and literal comment filters for their LIVE. A filtered comment does not create a violation. Penalty review should consider the context of music, DJing, dancing, effects, and artistic performances.","Moderación por IA":"AI moderation","La moderación automática es una función planificada, no activa en esta versión. La IA no debe sancionar únicamente por palabras aisladas.":"Automatic moderation is planned and not active in this version. AI should not penalize isolated words alone.","Privacidad y términos":"Privacy and terms","Los textos legales completos y el canal de soporte oficial se publicarán antes del lanzamiento público.":"Full legal terms and the official support channel will be published before the public launch.","función todavía no disponible.":"feature not available yet.","Esta publicación no es pública.":"This post is not public.","Fijada en posición":"Pinned in position","Repost":"Repost","Reportar":"Report","No me interesa":"Not interested","Guardar video":"Save video","Descargar":"Download","Añadir a historia":"Add to story","Promocionar":"Promote","No se pudo verificar esta cuenta":"Could not verify this account","Inicia sesión nuevamente para continuar.":"Sign in again to continue.","Usa al menos 8 caracteres y confirma la contraseña.":"Use at least 8 characters and confirm your password.","No se pudo comprobar el LIVE.":"Could not check the LIVE.","No hay fotografía para publicar.":"No photo to post.","No se pudo preparar el filtro de la foto.":"Could not prepare the photo filter.","Filtro de fotografía desconocido.":"Unknown photo filter.","No se pudo guardar la fotografía con filtro.":"Could not save photo with filter.","No se pudo preparar el recorte.":"Could not prepare crop.","No se pudo guardar el recorte.":"Could not save crop.","No hay video para publicar.":"No video to post.","La cámara se cerró.":"Camera closed.","Este navegador no permite grabar los efectos en video. No se grabará sin el filtro.":"This browser cannot record video with effects. No recording will be made without the filter.","No se pudo preparar el video con efectos.":"Could not prepare video with effects.","No se pudo crear el video con efectos.":"Could not create video with effects.","Algún destinatario ya no está disponible como amigo.":"A recipient is no longer available as a friend.","No se pudo acceder a esta publicación.":"Could not access this post.","Esta publicación es privada.":"This post is private.","No se pudo identificar al creador. Inténtalo de nuevo.":"Could not identify the creator. Try again.","Archivo no disponible.":"File unavailable.","No se pudo obtener el archivo.":"Could not get the file.","DeepAR devolvió una imagen vacía. Prueba otra vez; no se guardó una foto negra.":"DeepAR returned an empty image. Try again; a black photo was not saved.","No se pudo guardar la fotografía.":"Could not save photo.","Tiempo agotado al crear portada":"Timed out creating cover","Video no disponible para portada":"Video unavailable for cover","Tu sesión venció. Inicia sesión otra vez.":"Your session expired. Sign in again.","No se pudo procesar la foto seleccionada.":"Could not process selected photo.","El audio supera el límite de 8 MB.":"Audio exceeds the 8 MB limit."};


 // Draft thresholds: finalize before enabling paid gifts. No client-side XP writes.
const RIVYZA_LEVEL_XP=Object.freeze([0,1,10,25,50,100,150,220,300,400,500,750,1100,1600,2200,3000,4200,6000,8500,11500,15000,21000,30000,42000,57000,75000,100000,135000,185000,250000,350000,450000,570000,710000,850000,1000000,1300000,1700000,2200000,2600000,3000000,3900000,5100000,6500000,8100000,10000000,13000000,17000000,21000000,25000000,30000000]);
function rivyzaLevelForXp(xp){let level=0;while(level<50&&xp>=RIVYZA_LEVEL_XP[level+1])level++;return level;}
function RivyzaLevelBadge({level=0,size=76,lang="es"}){
 const color=level===0?"#8993a8":level<10?"#cd8c50":level<20?"#c5d3ff":level<30?"#ffcb59":level<40?"#52dff5":level<50?"#bc82ff":"#ffcf66";
 return <svg viewBox="0 0 240 170" width={size} height={size*170/240} aria-label={uiText(lang,"Nivel ","Level ")+level}><path d="M72 48L5 20L25 84L74 124H166L215 84L235 20L168 48Z" fill={color} stroke="#fff" strokeOpacity=".6" strokeWidth="2"/><path d="M120 8L180 43L171 115L120 160L69 115L60 43Z" fill={color} stroke="#fff" strokeWidth="3"/><path d="M120 22L165 49L158 108L120 141L82 108L75 49Z" fill="#24174e" stroke={color} strokeWidth="2"/><path d="M10 27L72 55M230 27L168 55" stroke="#fff" strokeOpacity=".7" strokeWidth="4"/>{level===50&&<path d="M90 15L83 0L106 9L120 0L134 9L157 0L150 15Z" fill="#ffdf80"/>}<text x="120" y="59" fill={color} fontSize="14" fontWeight="bold" textAnchor="middle">{uiText(lang,"NIVEL","LEVEL")}</text><text x="120" y="112" fill="white" fontSize="61" fontWeight="900" textAnchor="middle">{level}</text></svg>;
}
function RivyzaChristmasArt({kind="garland"}){
 const uid=useId().replace(/:/g,"");
 const g=n=>"url(#"+uid+n+")";
 return <svg viewBox={kind==="garland"?"0 0 400 70":kind==="side"?"0 0 55 300":"0 0 100 110"} width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id={uid+"red"} x2="1" y2="1"><stop stopColor="#ff8279"/><stop offset=".35" stopColor="#d90020"/><stop offset=".8" stopColor="#65000e"/><stop offset="1" stopColor="#ff4350"/></linearGradient><radialGradient id={uid+"gold"} cx=".3" cy=".25"><stop stopColor="#fffbd0"/><stop offset=".35" stopColor="#ffd34c"/><stop offset=".75" stopColor="#b76800"/><stop offset="1" stopColor="#ffcf39"/></radialGradient><radialGradient id={uid+"snow"} cx=".3" cy=".2"><stop stopColor="white"/><stop offset="1" stopColor="#a9b9e8"/></radialGradient></defs>
 {kind==="garland"||kind==="side"?<>{Array.from({length:kind==="garland"?46:35},(_,i)=>{const x=kind==="garland"?i*9:8+Math.sin(i*1.8)*5,y=kind==="garland"?7+Math.sin(i*1.5)*5:i*9;return <g key={i} transform={"translate("+x+" "+y+") rotate("+(kind==="garland"?i%2?35:-35:-55+i%3*25)+")"}><path d="M0 -8 Q5 8 0 35" stroke="#775329" strokeWidth="2" fill="none"/>{Array.from({length:12},(_,j)=><path key={j} d={"M1 "+(j*3-5)+" l"+(j%2?16:-16)+" 12"} stroke={["#123e23","#276b35","#508b37","#92a85a"][j%4]} strokeWidth="2" strokeLinecap="round"/>)}{i%5===0&&<path d="M-12 0 Q-8 -8 0 -4 Q10 -9 15 1 L10 5 4 3 -3 8 -12 4Z" fill={g("snow")}/>}</g>})}{Array.from({length:kind==="garland"?12:9},(_,i)=><g key={i} transform={"translate("+(kind==="garland"?12+i*34:15+i%2*12)+" "+(kind==="garland"?19+i%3*7:15+i*32)+")"}><circle r="8" fill="#ffb000" opacity=".18"/><circle r="3" fill="#fff3a3" style={{filter:"drop-shadow(0 0 4px #ffb000)"}}/>{i%3===1&&<><path d="M0 0v10" stroke="#e4b45a"/><circle cy="17" r="8" fill={g("red")} stroke="#ffbc88" strokeWidth=".6"/><ellipse cx="-3" cy="13" rx="2" ry="3" fill="white" opacity=".8"/></>}</g>)}{kind==="garland"&&<g transform="translate(200 22)"><path d="M-9 -5 Q-43 -29 -40 -2 Q-37 14 -8 3 M9 -5 Q43 -29 40 -2 Q37 14 8 3 M-6 0 Q-24 14 -29 22 L-15 17 -10 24 0 5 M6 0 Q24 14 29 22 L15 17 10 24 0 5" fill={g("red")} stroke="#ff9b80"/><rect x="-7" y="-8" width="14" height="13" rx="4" fill={g("red")}/>{[-1,1].map(k=><g key={k} transform={"translate("+k*12+" 11) rotate("+k*-22+")"}><path d="M-9 0 Q0 -9 9 0 L13 19 Q0 26 -13 19Z" fill={g("gold")} stroke="#ffe28b"/><ellipse cy="19" rx="13" ry="4" fill="#a75b00" stroke="#ffdc64"/><circle cy="21" r="3" fill="#ffdc64"/></g>)}</g>}</>:kind==="hat"?<><path d="M9 62 Q14 8 59 12 Q88 16 91 72 L76 76 Q65 45 52 43 L48 68Z" fill={g("red")} stroke="#ff8c86"/><path d="M8 57 Q32 46 60 62 L64 77 Q35 64 8 75Z" fill={g("snow")}/><circle cx="85" cy="78" r="12" fill={g("snow")}/></>:kind==="tree"?<><rect x="44" y="84" width="12" height="18" fill="#78482a"/>{[0,1,2].map(i=><path key={i} d={"M50 "+(8+i*20)+" L"+(19-i*7)+" "+(51+i*19)+" Q50 "+(40+i*20)+" "+(81+i*7)+" "+(51+i*19)+"Z"} fill="#14632c" stroke="#8ab94b" strokeWidth="2"/>)}{Array.from({length:12},(_,i)=><circle key={i} cx={35+i*17%32} cy={35+i*13%50} r="3" fill={i%2?"#ffdf55":"#f22b36"}/>)}<path d="M50 0l4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1Z" fill={g("gold")}/></>:<><ellipse cx="50" cy="100" rx="48" ry="8" fill={g("snow")}/>{kind==="snowman"&&<><circle cx="57" cy="68" r="29" fill={g("snow")}/><circle cx="57" cy="34" r="22" fill={g("snow")}/><path d="M37 15h40v12H37z M44 0h26v20H44z" fill="#171923"/><path d="M44 14h26v6H44z M34 51q23 10 46 0v10H34z M67 58h10v25H67z" fill={g("red")}/><circle cx="49" cy="31" r="3"/><circle cx="65" cy="31" r="3"/><path d="M56 35l18 5-18 3Z" fill="#f88a18"/><path d="M48 43q9 8 18 0" stroke="#24242a" fill="none" strokeWidth="2"/><circle cx="56" cy="70" r="3"/></>}<rect x="5" y="76" width="39" height="28" rx="2" fill={g("gold")}/><path d="M22 76h8v28h-8z M5 84h39v6H5z M26 76q-24 -24 -19 -7 3 7 19 7 24 -24 19 -7-3 7-19 7" fill={g("red")}/></>}</svg>;
}
const rvCoverCache=new Map(),rvCoverPending=new Map();
function rvPreloadCover(supabase,id){
 if(!id||!supabase)return Promise.resolve({url:"",enabled:false});
 const cached=rvCoverCache.get(id);if(cached&&Date.now()-cached.time<60000)return Promise.resolve(cached);
 if(rvCoverPending.has(id))return rvCoverPending.get(id);
 const load=async()=>{let enabled=false;try{const {data}=await supabase.storage.from("avatars").download(id+"/profile-cover-state.json");if(data)enabled=JSON.parse(await data.text()).enabled===true;}catch{}
 const probe=ext=>new Promise(resolve=>{const img=new Image();const url=supabase.storage.from("avatars").getPublicUrl(id+"/profile-cover."+ext).data.publicUrl;const timer=setTimeout(()=>resolve(""),3500);img.onload=()=>{clearTimeout(timer);resolve(url);};img.onerror=()=>{clearTimeout(timer);resolve("");};img.src=url;});
 const url=enabled?(await probe("gif")||await probe("jpg")):"";const value={url,enabled,time:Date.now()};rvCoverCache.set(id,value);return value;};
 const pending=load().finally(()=>rvCoverPending.delete(id));rvCoverPending.set(id,pending);return pending;
}
function RivyzaProfileCover({supabase,userId,own,lang,enabled=true}){
 const [url,setUrl]=useState(()=>rvCoverCache.get(userId)?.url||""),[draft,setDraft]=useState(""),[busy,setBusy]=useState(false),[open,setOpen]=useState(false),[error,setError]=useState("");
 useEffect(()=>{if(!own||!enabled)return;const edit=()=>{setOpen(true);setDraft("");setGif(null);setError("");};window.addEventListener("rivyza-edit-profile-cover",edit);return()=>window.removeEventListener("rivyza-edit-profile-cover",edit);},[own,enabled]);
 const [position,setPosition]=useState(50),[zoom,setZoom]=useState(1);
 const path=userId+"/profile-cover.jpg",gifPath=userId+"/profile-cover.gif";
 const [gif,setGif]=useState(null),[visitorEnabled,setVisitorEnabled]=useState(()=>rvCoverCache.get(userId)?.enabled||false);
 useEffect(()=>{let active=true;setVisitorEnabled(rvCoverCache.get(userId)?.enabled||false);if(!own&&userId)supabase.storage.from("avatars").download(userId+"/profile-cover-state.json").then(async({data,error})=>{if(!error&&data){const state=JSON.parse(await data.text());if(active)setVisitorEnabled(state.enabled===true);}}).catch(()=>{});return()=>{active=false;};},[userId,own,supabase]);
 useEffect(()=>{let alive=true;setUrl(rvCoverCache.get(userId)?.url||"");setOpen(false);setDraft("");if(userId)rvPreloadCover(supabase,userId).then(v=>{if(alive)setUrl(v.url);});return()=>{alive=false;};},[userId,supabase,path]);
 const pick=e=>{const f=e.target.files?.[0];if(!f)return;if(!["image/jpeg","image/png","image/webp","image/gif"].includes(f.type)||f.size>5*1024*1024){setError(uiText(lang,"Usa JPG, PNG, WebP o GIF, máximo 5 MB.","Use JPG, PNG, WebP or GIF, up to 5 MB."));return;}setGif(f.type==="image/gif"?f:null);const reader=new FileReader();reader.onload=()=>{setDraft(String(reader.result));setPosition(50);setZoom(1);setError("");};reader.readAsDataURL(f);};
 const save=async()=>{setBusy(true);setError("");rvCoverCache.delete(userId);try{if(gif){const {error}=await supabase.storage.from("avatars").upload(gifPath,gif,{contentType:"image/gif",upsert:true,cacheControl:"60"});if(error)throw error;setUrl(supabase.storage.from("avatars").getPublicUrl(gifPath).data.publicUrl+"?v="+Date.now());setOpen(false);setDraft("");setGif(null);return;}const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=draft;});const c=document.createElement("canvas");c.width=1080;c.height=540;const scale=Math.max(1080/img.width,540/img.height)*zoom;const w=img.width*scale,h=img.height*scale;c.getContext("2d").drawImage(img,(1080-w)/2,(540-h)*position/100,w,h);const blob=await new Promise(resolve=>c.toBlob(resolve,"image/jpeg",.88));if(!blob)throw Error("Image processing failed");const {error}=await supabase.storage.from("avatars").upload(path,blob,{contentType:"image/jpeg",upsert:true,cacheControl:"60"});if(error)throw error;const removed=await supabase.storage.from("avatars").remove([gifPath]);if(removed.error)throw removed.error;setUrl(supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl+"?v="+Date.now());setOpen(false);setDraft("");}catch(e){setError(e.message||"Error");}finally{setBusy(false);}};
 const remove=async()=>{setBusy(true);rvCoverCache.delete(userId);try{const {error}=await supabase.storage.from("avatars").remove([path,gifPath]);if(error)throw error;setUrl("");setDraft("");setOpen(false);}catch(e){setError(e.message);}finally{setBusy(false);}};
 return <><style>{".public-profile-shell:has(>.rv-cover-topbar){padding-top:0!important}.public-profile-shell>.rv-own-topbar{display:flex!important;justify-content:space-between!important}.public-profile-shell>.rv-cover-topbar{background:transparent!important;pointer-events:none}.public-profile-shell>.rv-cover-topbar button{pointer-events:auto}.public-profile-shell:has(>.rv-cover-topbar) .rv-profile-cover:empty{top:46px}.public-profile-shell:has(>.rv-cover-topbar) .profile-hero:has(.rv-profile-cover:empty){padding-top:calc(46px + clamp(160px,43vw,240px))!important}.public-profile-shell:has(>.rv-cover-topbar) .profile-hero>button[data-rv-cover-edit]{margin-top:46px}.profile-hero:has(.rv-profile-cover){position:relative!important;isolation:isolate;padding-top:clamp(175px,50vw,280px)!important}.profile-hero:has(.rv-xmas-decor) .rv-profile-cover{display:none!important}.rv-profile-cover{position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:inherit;pointer-events:none}.rv-profile-cover:empty{inset:0 12px auto;height:clamp(148px,40vw,228px);border:1px dashed #777;border-radius:12px;background:linear-gradient(145deg,#28223b,#151923 65%,transparent)}.rv-profile-cover:not(:empty){inset:0 0 auto;height:auto;aspect-ratio:2/1;mask-image:linear-gradient(to bottom,#000 0%,#000 60%,transparent 100%);-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 60%,transparent 100%)}.rv-profile-cover img{width:100%;height:100%;object-fit:contain;object-position:center top;display:block}.rv-profile-cover:not(:empty):after{content:'';position:absolute;inset:0;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);mask-image:linear-gradient(to bottom,transparent 45%,#000 100%);-webkit-mask-image:linear-gradient(to bottom,transparent 45%,#000 100%);pointer-events:none}.rv-profile-cover button{pointer-events:auto}.profile-hero:has(.rv-profile-cover) .profile-heading-copy,.profile-hero:has(.rv-profile-cover) .profile-stats,.profile-hero:has(.rv-profile-cover) .public-bio{position:relative;text-shadow:0 1px 4px #0009}"}</style>{(own?enabled:visitorEnabled)&& (own||url)&&<div className="rv-profile-cover">{url&&<img src={url} alt=""/>}</div>}{enabled&&own&&!url&&<button type="button" onClick={e=>{e.preventDefault();e.stopPropagation();setOpen(true);setDraft("");setGif(null);setError("");}} data-rv-cover-edit aria-label={uiText(lang,"Editar portada","Edit cover")} style={url?{position:"absolute",top:12,left:12,zIndex:25,pointerEvents:"auto",border:0,borderRadius:20,background:"#0007",color:"white",width:36,height:36,fontSize:20,display:"grid",placeItems:"center"}:{position:"absolute",top:0,left:12,right:12,height:"clamp(148px,40vw,228px)",zIndex:25,pointerEvents:"auto",border:0,background:"transparent",color:"#fff",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:8,textAlign:"center"}}>{url?<span aria-hidden="true">✎</span>:<><span style={{fontSize:26}}>✎</span><strong style={{fontSize:18}}>{uiText(lang,"Añadir fondo","Add background")}</strong><span style={{fontSize:16}}>1080 × 540 px</span><span style={{fontSize:13}}>JPG · PNG · WebP · GIF</span><span style={{fontSize:12,opacity:.8}}>{uiText(lang,"Fotos o GIF animados · Máx. 5 MB","Photos or animated GIF · Max 5 MB")}</span></>}</button>}{enabled&&own&&open&&typeof document!=="undefined"&&createPortal(<div className="rivyza-sheet-overlay" style={{position:"fixed",inset:0,zIndex:2147483647,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"rgba(0,0,0,.65)",pointerEvents:"auto"}} onClick={()=>!busy&&setOpen(false)}><div className="rv-cover-editor" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()} style={{padding:20,width:"100%",maxWidth:560,maxHeight:"85dvh",overflowY:"auto",background:"linear-gradient(145deg,#211333,#10152c 65%,#23102c)",color:"#fff",borderRadius:"20px 20px 0 0",paddingBottom:"max(24px,env(safe-area-inset-bottom))"}}><div className="rv-ce-heading"><h3>{uiText(lang,"Fondo del perfil","Profile cover")}</h3><button type="button" aria-label={uiText(lang,"Cerrar","Close")} disabled={busy} onClick={()=>setOpen(false)}>×</button></div><p className="rv-ce-spec">1080 × 540 px · 2:1<br/>JPG / PNG / WebP / GIF · 5 MB</p><label className="rv-ce-picker"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} disabled={busy}/><span aria-hidden="true" style={{fontSize:28}}>↑</span><strong>{uiText(lang,"Selecciona un archivo","Select a file")}</strong><small>{uiText(lang,"Foto o GIF animado","Photo or animated GIF")}</small></label>{draft&&<><div style={{aspectRatio:"2/1",overflow:"hidden",margin:"12px 0"}}><img src={draft} alt="" style={{width:"100%",height:"100%",objectFit:"cover",objectPosition:"50% "+position+"%",transform:"scale("+zoom+")",transformOrigin:"50% "+position+"%"}}/></div>{!gif&&<><label>{uiText(lang,"Zoom","Zoom")}<input type="range" min="1" max="2" step=".05" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label><label>{uiText(lang,"Posición","Position")}<input type="range" min="0" max="100" value={position} onChange={e=>setPosition(+e.target.value)}/></label></>}</>}{error&&<p role="alert">{error}</p>}<div className="rv-ce-actions"><button className="rv-ce-save" disabled={busy||!draft} onClick={save}>{uiText(lang,"Guardar","Save")}</button>{url&&<button className="rv-ce-remove" disabled={busy} onClick={remove}>{uiText(lang,"Eliminar fondo","Remove cover")}</button>}<button disabled={busy} onClick={()=>setOpen(false)}>{uiText(lang,"Cancelar","Cancel")}</button></div></div></div>,document.body)}</>;
}
const LOVE_FRAME_WIDTH=1199;
// Keep the illustrated hearts, roses and bouquets at their native proportions.
// Only the gaps between the flowers grow with the height of each profile.
const LOVE_FRAME_HEIGHT=1312;
const LOVE_FRAME_BANDS=[[0,270,true],[270,400,true],[400,530,false],[530,655,true],[655,805,false],[805,900,true],[900,977,false],[977,1312,true]];
function RivyzaLoveFrame(){
 return <div className="rv-love-frame" aria-hidden="true">{LOVE_FRAME_BANDS.map(([start,end,fixed])=>{
  const size=end-start;
  return <span key={start} style={{flex:fixed?`0 0 calc(var(--rv-xmas-unit,.32px)*${size})`:`${size} 1 0px`,backgroundSize:`100% ${LOVE_FRAME_HEIGHT/size*100}%`,backgroundPosition:`center ${start/(LOVE_FRAME_HEIGHT-size)*100}%`}}/>;
 })}</div>;
}
function RivyzaLoveIcon(){
 const uid=useId().replace(/:/g,"");
 return <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id={uid} x2=".7" y2="1"><stop stopColor="#fff3df"/><stop offset=".22" stopColor="#ff839e"/><stop offset=".56" stopColor="#e93567"/><stop offset="1" stopColor="#9b1d44"/></linearGradient></defs><path d="M50 86C42 79 8 55 8 31 8 8 35 3 50 24 65 3 92 8 92 31 92 55 58 79 50 86Z" fill={"url(#"+uid+")"} stroke="#ffce9f" strokeWidth="4"/><path d="M19 30Q24 16 36 22" stroke="#fff3f5" strokeWidth="5" strokeLinecap="round" fill="none"/><path d="M75 12v12m-6-6h12" stroke="#fff1bc" strokeWidth="3" strokeLinecap="round"/></svg>;
}
function RivyzaChristmas({supabase,userId,own=false,lang}){
 const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[season,setSeason]=useState(null),[loaded,setLoaded]=useState(false);
 const cacheKey="rivyza-christmas-2026:"+userId;
 const frameRef=useRef(null);
 useEffect(()=>{if(!season||!enabled||!frameRef.current)return;const hero=frameRef.current.closest(".profile-hero");if(!hero)return;const end=own&&season==="christmas"?hero.querySelector("[data-rv-christmas-end]"):null;const measure=()=>{const bounds=hero.getBoundingClientRect();const height=end?Math.max(0,end.getBoundingClientRect().bottom-bounds.top):bounds.height;hero.style.setProperty("--rv-xmas-height",height+"px");hero.style.setProperty("--rv-xmas-unit",bounds.width/(season==="love"?LOVE_FRAME_WIDTH:1199)+"px");};measure();const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(measure):null;ro?.observe(hero);if(end)ro?.observe(end);window.addEventListener("resize",measure);return()=>{ro?.disconnect();window.removeEventListener("resize",measure);hero.style.removeProperty("--rv-xmas-height");hero.style.removeProperty("--rv-xmas-unit");};},[season,enabled,own,userId]);
 useEffect(()=>{let timer;const tick=()=>{clearTimeout(timer);const now=new Date();setSeason(seasonalProfileTheme(now));const boundary=nextSeasonBoundary(now);timer=setTimeout(tick,Math.max(1,Math.min(10000,boundary.getTime()-now.getTime())));};tick();window.addEventListener("focus",tick);document.addEventListener("visibilitychange",tick);return()=>{clearTimeout(timer);window.removeEventListener("focus",tick);document.removeEventListener("visibilitychange",tick);};},[]);
 useEffect(()=>{let alive=true;setLoaded(false);setEnabled(false);if(!userId||!season||!supabase)return;let cached=null;try{cached=localStorage.getItem(cacheKey);}catch{}if(cached!==null)setEnabled(cached==="true");(async()=>{try{const {data,error}=await supabase.from("rivyza_christmas_2026").select("enabled").eq("user_id",userId).maybeSingle();if(!alive)return;if(error)throw error;if(data){setEnabled(!!data.enabled);try{localStorage.setItem(cacheKey,String(!!data.enabled));}catch{}}else if(cached===null){setEnabled(false);}}catch(e){console.warn("Christmas preference read failed",e);}finally{if(alive)setLoaded(true);}})();return()=>{alive=false;};},[userId,season,supabase,cacheKey]);
 if(!season)return null;
 const toggle=async()=>{if(!own||busy||!loaded||!userId)return;const next=!enabled;setBusy(true);try{const {error}=await supabase.from("rivyza_christmas_2026").upsert({user_id:userId,enabled:next},{onConflict:"user_id"});if(error)throw error;try{localStorage.setItem(cacheKey,String(next));}catch{}setEnabled(next);}catch(e){console.warn("Christmas preference save failed",e);alert("No se pudo guardar / Could not save");}finally{setBusy(false);}};
 return <>{own&&<div style={{flex:"0 0 62px",textAlign:"center",zIndex:2}}><div style={{width:43,height:48,margin:"auto"}}>{season==="love"?<RivyzaLoveIcon/>:<RivyzaChristmasArt kind="tree"/>}</div><div style={{fontSize:11,fontWeight:700}}>{season==="love"?(uiText(lang,"Modo Amor y Amistad","Love & Friendship Mode")):(uiText(lang,"Modo Navidad","Christmas"))}</div><button type="button" role="switch" aria-checked={enabled} disabled={busy||!loaded} onClick={toggle} style={{margin:"5px auto 0",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:4,whiteSpace:"nowrap",border:"1px solid #e8ba55",borderRadius:20,padding:"7px 7px",fontSize:lang==="he"||lang==="zh-Hans"?11:15,color:"white",background:enabled?"linear-gradient(#168c42,#096a2b)":"#34303c"}}>{enabled?uiText(lang,"ON","ON"):uiText(lang,"OFF","OFF")} <span style={{display:"inline-block",width:15,height:15,flexShrink:0,borderRadius:"50%",background:"white",verticalAlign:"middle"}}/></button></div>}{enabled&&season==="love"&&<RivyzaLoveFrame/>}{enabled&&<div ref={frameRef} className="rv-xmas-decor" data-season={season} aria-hidden="true">{Array.from({length:season==="love"?18:22},(_,i)=><span className={season==="love"?"rv-love-heart":"rv-xmas-snow"} key={i} style={{left:(i*37%97)+"%",fontSize:10+i%4*3,animationDelay:-i*.63+"s",animationDuration:7+i%6+"s",...(season==="love"?{color:["#ff7295","#ffd1db","#ffbd78","#e73869"][i%4]}:{})}}>{season==="love"?"♥":"❄"}</span>)}<style>{`
.profile-hero:has(.rv-xmas-decor){position:relative;isolation:isolate;background-image:none!important;padding-top:56px!important;padding-bottom:48px!important;padding-left:24px!important;padding-right:24px!important;}
.profile-hero:has(.rv-xmas-decor)::before{content:"";position:absolute;left:0;top:0;width:100%;height:var(--rv-xmas-height,100%);box-sizing:border-box;z-index:-1;pointer-events:none;background:#0b1126;border-style:solid;border-color:transparent;border-width:calc(var(--rv-xmas-unit,.32px)*190) calc(var(--rv-xmas-unit,.32px)*150) calc(var(--rv-xmas-unit,.32px)*260);border-image:url("https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/Christmas/D2536589-7E96-476B-A010-9495E871270F.png") 190 150 260 150 fill stretch round;}
.public-profile-shell:has(.rv-xmas-decor){padding-top:0!important;}
.public-profile-shell:has(.rv-xmas-decor)>.profile-topbar.compact{background:transparent!important;top:env(safe-area-inset-top,0px)!important;pointer-events:none;}
.public-profile-shell:has(.rv-xmas-decor)>.profile-topbar.compact button{pointer-events:auto;}
.public-profile-shell:has(.rv-xmas-decor) .profile-hero:has(.rv-xmas-decor){padding-top:calc(82px + env(safe-area-inset-top,0px))!important;}
.public-profile-shell:has(.rv-xmas-decor) .profile-content-tabs{top:calc(46px + env(safe-area-inset-top,0px))!important;}
.rv-xmas-decor{position:absolute;top:0;left:0;width:100%;height:var(--rv-xmas-height,100%);pointer-events:none;overflow:hidden;z-index:1;border-radius:inherit;}
.profile-hero:has(.rv-xmas-decor[data-season="love"]){padding-left:18px!important;padding-right:18px!important;padding-bottom:18px!important;}
.profile-hero:has(.rv-xmas-decor[data-season="love"])>.rv-profile-fan-club{margin-top:5px!important;margin-bottom:5px!important;}
.profile-hero:has(.rv-xmas-decor[data-season="love"])>.rv-profile-fan-club+.edit-profile-main-btn{margin-top:4px!important;}
.profile-hero:has(.rv-xmas-decor[data-season="love"])::before{content:none;}
.rv-love-frame{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;z-index:-1;pointer-events:none;background:#0c0949;}
.rv-love-frame>span{display:block;min-height:0;width:100%;background-image:url("/seasonal/love-friendship.webp?v=2");background-repeat:no-repeat;}
.rv-love-heart{position:absolute;bottom:-25px;opacity:.65;text-shadow:0 0 7px #ff448e,0 0 14px #ff6fa9;animation:rv-love-rise ease-in-out infinite;}
@keyframes rv-love-rise{0%{bottom:-25px;opacity:0;transform:translateX(0) rotate(-12deg) scale(.65)}15%{opacity:.65}60%{transform:translateX(13px) rotate(12deg) scale(1)}85%{opacity:.65}100%{bottom:105%;opacity:0;transform:translateX(-10px) rotate(-8deg) scale(.7)}}
@media(prefers-reduced-motion:reduce){.rv-love-heart{animation:none;bottom:25%;}}
.rv-xmas-snow{position:absolute;top:-24px;color:#e1f3ff;opacity:.65;text-shadow:0 0 5px #8ccfff;animation:rv-xmas-fall linear infinite;}
@keyframes rv-xmas-fall{0%{top:-24px;transform:translateX(0) rotate(0deg)}50%{transform:translateX(12px) rotate(90deg)}100%{top:105%;transform:translateX(-8px) rotate(180deg)}}
@media(prefers-reduced-motion:reduce){.rv-xmas-snow{animation:none;top:25%;}}
`}</style></div>}</>;
}

function RivyzaProfileAchievements({lang,own=false,userId,supabase}){
 const [open,setOpen]=useState(false);
 const [xp,setXp]=useState(0);
 const [showChat,setShowChat]=useState(null),[savingChat,setSavingChat]=useState(false),[chatError,setChatError]=useState(false);
 useEffect(()=>{let active=true;setShowChat(null);if(!own||!userId)return;async function refresh(){const {data,error}=await supabase.from('rivyza_level_preferences').select('show_chat').eq('user_id',userId).maybeSingle();if(active&&!error)setShowChat(data?.show_chat!==false)}refresh();return()=>{active=false}},[own,userId,supabase]);
 async function toggleLevelChat(){if(savingChat||showChat===null)return;setSavingChat(true);setChatError(false);try{const next=!showChat;const {error}=await supabase.from('rivyza_level_preferences').upsert({user_id:userId,show_chat:next});if(error)throw error;setShowChat(next)}catch{setChatError(true)}finally{setSavingChat(false)}}
 useEffect(()=>{let active=true;setXp(0);if(!userId)return;async function refresh(){const {data,error}=await supabase.from('rivyza_level_progress').select('xp').eq('user_id',userId).maybeSingle();if(active&&!error)setXp(Number(data?.xp||0));}refresh();const t=setInterval(refresh,10000);return()=>{active=false;clearInterval(t)}},[userId]);
 const level=rivyzaLevelForXp(xp),en=lang==="en";
 return <><div style={{flex:"0 0 43%",minWidth:0,border:"1px solid #39304c",borderRadius:14,background:"linear-gradient(145deg,#211735,#0d0b17)",color:"white",padding:"7px 4px",display:"flex",flexDirection:"column",alignItems:"center",gap:3}}><button type="button" onClick={()=>setOpen(true)} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3,width:"100%",background:"transparent",border:0,color:"inherit",padding:0}}><span style={{fontSize:10,letterSpacing:1,color:"#d4baff"}}>{"RIVYZA LEGENDS"}</span><RivyzaLevelBadge lang={lang} level={level} size={100}/></button><div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6}}><strong style={{fontSize:13}}>{uiText(lang,"Nivel","Level")} {level}</strong>{own&&<button type="button" role="switch" aria-label={uiText(lang,"Mostrar nivel en el chat LIVE","Show level in LIVE chat")} aria-checked={showChat===true} disabled={savingChat||showChat===null} onClick={toggleLevelChat} style={{fontSize:10,fontWeight:700,border:"1px solid #74618e",borderRadius:10,padding:"3px 7px",background:showChat?"#6441a2":"#37313f",color:"white"}}>{showChat===null?"…":showChat?uiText(lang,"ON","ON"):uiText(lang,"OFF","OFF")}</button>}</div>{chatError&&<small role="status">{uiText(lang,"No se guardó","Could not save")}</small>}<button type="button" onClick={()=>setOpen(true)} style={{background:"transparent",border:0,padding:0,color:"inherit"}}><small style={{color:"#bcb3cc"}}>{uiText(lang,"Ver logros","View levels")} ›</small></button></div>{open&&typeof document!=="undefined"&&createPortal(<div role="dialog" aria-modal="true" aria-label={"RIVYZA LEGENDS"} onClick={()=>setOpen(false)} style={{position:"fixed",inset:0,zIndex:99999,background:"#000b",display:"flex",alignItems:"flex-end",justifyContent:"center"}}><section onClick={e=>e.stopPropagation()} className="rv-achievements-modern" style={{width:"100%",maxWidth:600,maxHeight:"96dvh",overflowY:"auto",overscrollBehavior:"contain",background:"radial-gradient(ellipse at 5% 0%,#152d55 0%,transparent 42%),radial-gradient(ellipse at 100% 15%,#471642 0%,transparent 40%),#0b0c18",color:"white",borderRadius:"28px 28px 0 0",borderTop:"1px solid #a36bff",boxShadow:"0 -8px 40px #7d3cff30",padding:"0 16px calc(24px + env(safe-area-inset-bottom))",boxSizing:"border-box"}}>
 <style>{`.rv-achievements-modern .rv-ach-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:80px;border-radius:13px;border:1px solid #ffffff16;background:linear-gradient(145deg,#20233c,#111222);padding:8px 2px;box-sizing:border-box}.rv-achievements-modern .rv-ach-tile svg{max-width:100%}.rv-achievements-modern .rv-ach-tile[data-earned=true]{border-color:#42d9ff88;box-shadow:inset 0 0 14px #219cff20}.rv-achievements-modern .rv-ach-tile[data-next=true]{border-color:#f260db;box-shadow:0 0 10px #f260db35}.rv-achievements-modern button:focus-visible{outline:2px solid #61dcff;outline-offset:3px}.rv-achievements-modern .rv-legends-hero{background:linear-gradient(180deg,#08051b33,#08051b55 55%,#08051bf5),url("https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-legends/legends-background.png") center 35%/cover no-repeat,#100a24!important;min-height:340px;display:flex;flex-direction:column;justify-content:flex-end;box-shadow:0 0 24px #a04bff55!important;border:1px solid #bf72ff!important}.rv-achievements-modern .rv-ach-tile{--led:#b36aff;min-height:120px;background:radial-gradient(ellipse at top,color-mix(in srgb,var(--led) 23%,transparent),transparent 75%),#100b20;border:1px solid color-mix(in srgb,var(--led) 50%,transparent);box-shadow:inset 0 0 16px color-mix(in srgb,var(--led) 14%,transparent);position:relative;overflow:hidden}.rv-achievements-modern .rv-ach-tile[data-tier=bronze]{--led:#ff9350}.rv-achievements-modern .rv-ach-tile[data-tier=silver]{--led:#b9dfff}.rv-achievements-modern .rv-ach-tile[data-tier=gold]{--led:#ffd34f}.rv-achievements-modern .rv-ach-tile[data-tier=diamond]{--led:#00e5ff}.rv-achievements-modern .rv-ach-tile[data-tier=elite]{--led:#c45aff}.rv-achievements-modern .rv-ach-tile[data-tier=legend]{--led:#ff43c7;animation:rvLegendGlow 3s ease-in-out infinite}.rv-achievements-modern .rv-ach-tile[data-earned=true],.rv-achievements-modern .rv-ach-tile[data-next=true]{border-color:var(--led);box-shadow:0 0 12px color-mix(in srgb,var(--led) 45%,transparent)}.rv-legends-number{font-size:11px;letter-spacing:1px;color:var(--led);text-shadow:0 0 8px var(--led)}@keyframes rvLegendGlow{50%{box-shadow:0 0 16px #00dfff;border-color:#00dfff}}@media(prefers-reduced-motion:reduce){.rv-achievements-modern .rv-ach-tile{animation:none!important}}`}</style>
 <header style={{position:"sticky",top:0,zIndex:3,background:"linear-gradient(110deg,#14223e,#26142f)",margin:"0 -16px 14px",padding:"12px 16px 14px",borderRadius:"28px 28px 0 0",borderBottom:"1px solid #ffffff16"}}><div style={{width:34,height:4,borderRadius:8,background:"#ffffff44",margin:"0 auto 12px"}}/><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}><div><div style={{fontSize:11,fontWeight:800,letterSpacing:3,color:"#72d9ff"}}>RIVYZA</div><h2 style={{fontSize:23,margin:"3px 0 0",fontWeight:800}}>{"RIVYZA LEGENDS"}</h2></div><button type="button" onClick={()=>setOpen(false)} aria-label={uiText(lang,"Cerrar","Close")} style={{width:36,height:36,borderRadius:12,background:"#ffffff12",color:"white",border:"1px solid #ffffff22",fontSize:25,lineHeight:1}}>×</button></div></header>
 <div className="rv-legends-hero" style={{position:"relative",textAlign:"center",padding:"14px 14px 17px",borderRadius:22,border:"1px solid #9364ff66",background:"radial-gradient(ellipse at 50% 20%,#5140a04d,transparent 65%),linear-gradient(130deg,#101d38,#24122f)",boxShadow:"0 5px 24px #0005"}}><div style={{fontSize:10,letterSpacing:2,fontWeight:800,color:"#d6b9ff"}}>{uiText(lang,"NIVEL ACTUAL","CURRENT LEVEL")}</div><div style={{display:"flex",justifyContent:"center",filter:"drop-shadow(0 0 14px #8d70ff77)",margin:"4px 0"}}><RivyzaLevelBadge lang={lang} level={level} size={132}/></div><h3 style={{fontSize:26,margin:"0 0 12px"}}>{uiText(lang,"Nivel","Level")} {level}</h3>{own&&<><div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#d9d9ef",marginBottom:7}}><strong>{xp.toLocaleString(localeFormat(lang))} XP</strong><span>{level>=50?(uiText(lang,"Nivel máximo","Max level")):RIVYZA_LEVEL_XP[Math.min(50,level+1)].toLocaleString(localeFormat(lang))+" XP"}</span></div><div role="progressbar" aria-label="XP" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level>=50?100:Math.max(0,Math.min(100,Math.round((xp-RIVYZA_LEVEL_XP[level])/(RIVYZA_LEVEL_XP[level+1]-RIVYZA_LEVEL_XP[level])*100)))} style={{height:8,borderRadius:10,background:"#ffffff15",overflow:"hidden"}}><div style={{height:"100%",width:(level>=50?100:Math.max(0,Math.min(100,(xp-RIVYZA_LEVEL_XP[level])/(RIVYZA_LEVEL_XP[level+1]-RIVYZA_LEVEL_XP[level])*100)))+"%",background:"linear-gradient(90deg,#26c9ff,#8863ff,#ff48b5)",borderRadius:10}}/></div></>}<div style={{marginTop:12,fontSize:11,lineHeight:1.5,color:"#c9c2db",background:"#ffffff09",borderRadius:9,padding:"7px 9px"}}>{uiText(lang,"La experiencia por regalos todavía no está activa.","Gift experience is not active yet.")}</div></div>
 <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"20px 0 10px"}}><strong style={{fontSize:15}}>{uiText(lang,"Colección de niveles","Level collection")}</strong><span style={{fontSize:11,color:"#86d9ff"}}>{level} / 50</span></div><div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:7}}>{RIVYZA_LEVEL_XP.slice(1).map((threshold,i)=><div key={i} className="rv-ach-tile" data-tier={i<9?"bronze":i<19?"silver":i<29?"gold":i<39?"diamond":i<49?"elite":"legend"} data-earned={i+1<=level} data-next={i+1===level+1}><RivyzaLevelBadge lang={lang} level={i+1} size={72}/><strong className="rv-legends-number">{uiText(lang,"NIVEL","LEVEL")} {i+1}</strong><div style={{fontSize:10,fontWeight:600,color:"#e0deef",whiteSpace:"nowrap"}}>{threshold.toLocaleString(localeFormat(lang))} XP</div>{i+1===level+1&&<span style={{fontSize:8,color:"#ff91e0",marginTop:3}}>{uiText(lang,"SIGUIENTE","NEXT")}</span>}</div>)}</div></section></div>,document.body)}</>;
}

export default function HomePage(){
 const [splash,setSplash]=useState(true),[fading,setFading]=useState(false);
 useEffect(()=>{const fade=setTimeout(()=>setFading(true),1700);const done=setTimeout(()=>setSplash(false),2000);return()=>{clearTimeout(fade);clearTimeout(done);};},[]);
 return <CallProvider><style>{`html,body,*{scrollbar-width:none!important;} ::-webkit-scrollbar{display:none!important;width:0!important;height:0!important;}`}</style><HomePageContent/>{splash&&<div role="status" aria-label="RIVYZA" style={{position:'fixed',inset:0,zIndex:2147483647,background:'#050509',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12,opacity:fading?0:1,transition:'opacity 300ms ease',pointerEvents:'auto',isolation:'isolate'}}><img src="/rivyza-splash.png" alt="RIVYZA" fetchPriority="high" loading="eager" style={{width:'100%',height:'100%',objectFit:'contain',objectPosition:'center',display:'block'}}/></div>}</CallProvider>;
}
function HomePageContent(){
  const [appLanguage,setAppLanguage]=useState("es");
  const languageRequest=useRef(0);
  useEffect(()=>{let alive=true;const chosen=readAppLanguage(window.localStorage);const request=++languageRequest.current;if(chosen==="es"||chosen==="en")setAppLanguage(chosen);else loadLocaleCatalog(chosen).then(()=>{if(alive&&request===languageRequest.current)setAppLanguage(chosen);}).catch(()=>{});return()=>{alive=false;};},[]);
  const changeAppLanguage=async(value)=>{let storage;try{storage=window.localStorage;}catch{}const request=++languageRequest.current;const selected=getLanguageDefinition(value);const chosen=selected.enabled?selected.code:"es";try{if(chosen!=="es"&&chosen!=="en")await loadLocaleCatalog(chosen);if(request===languageRequest.current)setAppLanguage(saveAppLanguage(storage,chosen));}catch{ /* Keep current language if a catalog cannot load. */ }};
  const localeFormat=getLanguageDefinition(appLanguage).format;
  const countryCodes=["AD","AE","AF","AG","AI","AL","AM","AO","AQ","AR","AS","AT","AU","AW","AX","AZ","BA","BB","BD","BE","BF","BG","BH","BI","BJ","BL","BM","BN","BO","BQ","BR","BS","BT","BV","BW","BY","BZ","CA","CC","CD","CF","CG","CH","CI","CK","CL","CM","CN","CO","CR","CU","CV","CW","CX","CY","CZ","DE","DJ","DK","DM","DO","DZ","EC","EE","EG","EH","ER","ES","ET","FI","FJ","FK","FM","FO","FR","GA","GB","GD","GE","GF","GG","GH","GI","GL","GM","GN","GP","GQ","GR","GS","GT","GU","GW","GY","HK","HM","HN","HR","HT","HU","ID","IE","IL","IM","IN","IO","IQ","IR","IS","IT","JE","JM","JO","JP","KE","KG","KH","KI","KM","KN","KP","KR","KW","KY","KZ","LA","LB","LC","LI","LK","LR","LS","LT","LU","LV","LY","MA","MC","MD","ME","MF","MG","MH","MK","ML","MM","MN","MO","MP","MQ","MR","MS","MT","MU","MV","MW","MX","MY","MZ","NA","NC","NE","NF","NG","NI","NL","NO","NP","NR","NU","NZ","OM","PA","PE","PF","PG","PH","PK","PL","PM","PN","PR","PS","PT","PW","PY","QA","RE","RO","RS","RU","RW","SA","SB","SC","SD","SE","SG","SH","SI","SJ","SK","SL","SM","SN","SO","SR","SS","ST","SV","SX","SY","SZ","TC","TD","TF","TG","TH","TJ","TK","TL","TM","TN","TO","TR","TT","TV","TW","TZ","UA","UG","UM","US","UY","UZ","VA","VC","VE","VG","VI","VN","VU","WF","WS","YE","YT","ZA","ZM","ZW"];
  const regionNames=useMemo(()=>new Intl.DisplayNames([localeFormat],{type:"region"}),[localeFormat]);
  const flagFromCode=(code)=>{
    if(!code || code.length!==2) return "";
    return [...code.toUpperCase()]
      .map(char=>String.fromCodePoint(127397 + char.charCodeAt()))
      .join("");
  };
  const countryOptions=useMemo(()=>countryCodes
    .map(code=>({code,name:regionNames.of(code)||code,flag:flagFromCode(code)}))
    .sort((a,b)=>a.name.localeCompare(b.name,localeFormat)),[regionNames,localeFormat]);

  const supabase=useMemo(()=>{
    const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    return u&&k?createClient(u,k,{
      auth:{
        persistSession:true,
        autoRefreshToken:true,
        detectSessionInUrl:true
      }
    }):null;
  },[]);

  // Cuenta seleccionada: cada sesión se guarda en el navegador de este dispositivo.
  // Nunca guardar contraseñas; Supabase administra los tokens y su renovación.
  const ACCOUNTS_KEY="rivyza-device-accounts-v1";
  const ACTIVE_KEY="rivyza-device-active-v1";
  const AUTH_KEY=`sb-${(process.env.NEXT_PUBLIC_SUPABASE_URL||"").split("//").pop().split(".")[0]}-auth-token`;
  const [savedAccounts,setSavedAccounts]=useState([]);
  const [accountBusy,setAccountBusy]=useState(false);
  const [accountError,setAccountError]=useState("");
  const readAccounts=()=>{try{return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)||"[]").filter(a=>a&&a.id);}catch{return [];}};
  const rememberAccount=(session)=>{
    if(!session?.user?.id||!session?.refresh_token)return;
    try{
      const existing=readAccounts();
      const u=session.user;
      const previous=existing.find(a=>a.id===u.id);
      const entry={...previous,id:u.id,name:previous?.name||u.user_metadata?.full_name||u.user_metadata?.name||u.email?.split("@")[0]||"Cuenta",email:u.email||"",avatar:previous?.avatar||u.user_metadata?.avatar_url||u.user_metadata?.picture||"",session};
      const updated=previous?existing.map(a=>a.id===u.id?entry:a):[...existing,entry].slice(-5);
      localStorage.setItem(ACCOUNTS_KEY,JSON.stringify(updated));
      localStorage.setItem(ACTIVE_KEY,u.id);
      setSavedAccounts(updated);
    }catch(e){console.warn("No se pudo recordar cuenta",e);}
  };
  useEffect(()=>{
    setSavedAccounts(readAccounts());
    if(!supabase)return;
    supabase.auth.getSession().then(({data})=>{if(data?.session)rememberAccount(data.session);});
    const {data}=supabase.auth.onAuthStateChange((event,session)=>{
      if(session && ["SIGNED_IN","TOKEN_REFRESHED","USER_UPDATED","INITIAL_SESSION"].includes(event))rememberAccount(session);
    });
    return()=>data.subscription.unsubscribe();
  },[supabase]);
  async function switchSavedAccount(item){
    if(!supabase||accountBusy)return;
    if(!item.session?.refresh_token){await addSavedAccount();return;}
    setAccountBusy(true);setAccountError("");
    try{
      const {data,error}=await supabase.auth.setSession({access_token:item.session.access_token,refresh_token:item.session.refresh_token});
      if(error||data?.user?.id!==item.id)throw error||new Error("No se pudo verificar esta cuenta");
      rememberAccount(data.session);
      // Reiniciar estado de perfiles, mensajes y suscripciones de la cuenta anterior.
      window.location.reload();
    }catch(e){setAccountError(t("La sesión de esta cuenta venció. Agrégala nuevamente iniciando sesión."));setAccountBusy(false);}
  }
  async function addSavedAccount(){
    if(accountBusy)return;
    try{
      const {data}=await supabase.auth.getSession();
      if(data?.session)rememberAccount(data.session);
      // Salir de la sesión activa del navegador sin revocar las sesiones guardadas.
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(ACTIVE_KEY);
      window.location.reload();
    }catch(e){setAccountError(t("No se pudo abrir el inicio de sesión."));}
  }
  function removeSavedAccount(item){
    if(item.id===user?.id){setAccountError(t("Para quitar la cuenta activa, primero cambia a otra cuenta."));return;}
    const updated=readAccounts().filter(a=>a.id!==item.id);
    localStorage.setItem(ACCOUNTS_KEY,JSON.stringify(updated));setSavedAccounts(updated);
  }
  const [friendsStoriesCompact,setFriendsStoriesCompact]=useState(false);
  const friendsFeedTouchY=useRef(null); // reservado para gestos futuros; RIVYZA Flow usa scroll real.
  const t=(value)=>uiText(appLanguage,value,RIVYZA_EN[value]||value);
  useEffect(()=>{if(typeof document!=="undefined")applyDocumentLanguage(document,appLanguage);},[appLanguage]);
  const [likedPosts,setLikedPosts]=useState([]);
  const [likedPostsLoading,setLikedPostsLoading]=useState(false);
  const [likedPostsError,setLikedPostsError]=useState("");
  const [socialNoticesRaw,setSocialNotices]=useState([]);
  const [socialMessages,setSocialMessages]=useState([]);
  const [storyReplyMedia,setStoryReplyMedia]=useState({});
  const [hiddenMessageIds,setHiddenMessageIds]=useState([]);
  const [conversationCutoffs,setConversationCutoffs]=useState({});
  const [swipedConversationId,setSwipedConversationId]=useState(null);
  const [privatePeers,setPrivatePeers]=useState([]);
  const [privateUnlocked,setPrivateUnlocked]=useState(false);
  const [privatePin,setPrivatePin]=useState("");
  const [privateConfirm,setPrivateConfirm]=useState("");
  const [privateMode,setPrivateMode]=useState("unlock");
  const [privateStatus,setPrivateStatus]=useState({configured:false,locked_until:null});
  const [privateError,setPrivateError]=useState("");
  const [privateSwipeId,setPrivateSwipeId]=useState(null);
  const conversationSwipeStartRef=useRef(null);
  const [swipedMessageId,setSwipedMessageId]=useState(null);
  const swipeStartRef=useRef(null);
  const [socialPeer,setSocialPeer]=useState(null);
  // Compartir v13.19.26: estado independiente del visor y de los mensajes.
  const [sharePost,setSharePost]=useState(null);
  const [sharePeople,setSharePeople]=useState([]);
  const [shareSearch,setShareSearch]=useState("");
  const [shareSearchOpen,setShareSearchOpen]=useState(false);
  const [shareSelected,setShareSelected]=useState([]);
  const [shareLoading,setShareLoading]=useState(false);
  const [shareSending,setShareSending]=useState(false);
  const [shareError,setShareError]=useState("");
  const [shareSuccess,setShareSuccess]=useState("");
  const sharePrivate=sharePost?.visibility && sharePost.visibility!=="public";
  const shareUrl=sharePost?.id && typeof window!=="undefined"?`${window.location.origin}/?post=${encodeURIComponent(sharePost.id)}`:"";

  const [socialChatReturnView,setSocialChatReturnView]=useState("alerts");
  const [socialInboxReturnView,setSocialInboxReturnView]=useState("alerts");
  const [profileReturnToChat,setProfileReturnToChat]=useState(false);
  const [profileReturnToActivity,setProfileReturnToActivity]=useState(false);
  const [settingsSheet,setSettingsSheet]=useState("");
  const [deleteAccountStep,setDeleteAccountStep]=useState(0);
  const [deleteAccountBusy,setDeleteAccountBusy]=useState(false);
  const [deleteAccountError,setDeleteAccountError]=useState("");
  async function permanentlyDeleteAccount(){
    if(deleteAccountBusy||!supabase||!user?.id)return;
    setDeleteAccountBusy(true);setDeleteAccountError("");
    try{
      const {data:{session},error:sessionError}=await supabase.auth.getSession();
      if(sessionError||!session?.access_token)throw new Error("Inicia sesión nuevamente para continuar.");
      const response=await fetch("/api/account/delete",{method:"POST",headers:{Authorization:`Bearer ${session.access_token}`},cache:"no-store"});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(result.error||"No se pudo eliminar la cuenta.");
      try{
        const accounts=readAccounts().filter(a=>a.id!==user.id);
        localStorage.setItem(ACCOUNTS_KEY,JSON.stringify(accounts));
        localStorage.removeItem(ACTIVE_KEY);
      }catch{}
      await supabase.auth.signOut().catch(()=>{});
      window.location.replace("/");
    }catch(error){setDeleteAccountError(error.message||t("No se pudo eliminar la cuenta."));}
    finally{setDeleteAccountBusy(false);}
  }
  const [communityPrivacy,setCommunityPrivacy]=useState({followers:"everyone",following:"only_me",mentions:"everyone"});
  const [communityPrivacyError,setCommunityPrivacyError]=useState("");
  const [reportTarget,setReportTarget]=useState(null);
  const [reportReason,setReportReason]=useState("harassment");
  const [reportDetails,setReportDetails]=useState("");
  const [reportBusy,setReportBusy]=useState(false);
  const [reportFeedback,setReportFeedback]=useState("");
  const [helpQuery,setHelpQuery]=useState("");
  const [messagePrivacy,setMessagePrivacy]=useState("everyone");
  const [messagePrivacyBusy,setMessagePrivacyBusy]=useState(false);
  const [messagePrivacyError,setMessagePrivacyError]=useState("");
  const [commentPrivacy,setCommentPrivacy]=useState("everyone");
  const [likesPrivacy,setLikesPrivacy]=useState("only_me");
  const [likesPrivacyBusy,setLikesPrivacyBusy]=useState(false);
  const [likesPrivacyError,setLikesPrivacyError]=useState("");
  const [viewedLikedPosts,setViewedLikedPosts]=useState([]);
  const [viewedLikesAllowed,setViewedLikesAllowed]=useState(false);
  const [viewedLikesLoading,setViewedLikesLoading]=useState(false);
  const [viewedProfileTab,setViewedProfileTab]=useState("posts");
  const [commentPrivacyBusy,setCommentPrivacyBusy]=useState(false);
  const [commentPrivacyError,setCommentPrivacyError]=useState("");
  const [postCommentPrivacy,setPostCommentPrivacy]=useState("everyone");
  const [blockedUsers,setBlockedUsers]=useState([]);
  const [blockedProfiles,setBlockedProfiles]=useState({});
  const [blockedProfilesLoading,setBlockedProfilesLoading]=useState(false);
  const [liveBellIds,setLiveBellIds]=useState([]);
  const [discoverLiveRooms,setDiscoverLiveRooms]=useState([]);
  const [discoverLiveError,setDiscoverLiveError]=useState('');
  const [selectedLiveRoom,setSelectedLiveRoom]=useState(null);
  const [liveLaunchCategory,setLiveLaunchCategory]=useState(null);
  const liveReturnToDjRef=useRef(false);
  const liveReturnToProfileRef=useRef(false);
  const liveExitHandledRef=useRef(false);
  const [profileFromLive,setProfileFromLive]=useState(false);
  function enterLiveById(id){
    if(!id)return;
    liveReturnToProfileRef.current=false;
    liveReturnToDjRef.current=false;
    setLiveLaunchCategory(null);
    liveExitHandledRef.current=false;
    setProfileFromLive(false);
    setSelectedLiveRoom(id);
    setView(String(id).startsWith("obs-")?"obsViewer":"liveStudio");
  }
  const [user,setUser]=useState(null);
  const hiddenPostsController=usePostHides(supabase,user?.id);
  const [friendMorePost,setFriendMorePost]=useState(null);
  const [friendHiddenList,setFriendHiddenList]=useState(false);
  useEffect(()=>{setFriendMorePost(null);setFriendHiddenList(false);},[user?.id]);

  const socialOwnerRef=useRef(null);socialOwnerRef.current=user?.id||null;
  const socialNotices=socialNoticesRaw.filter(n=>n.recipient_id===user?.id);
  useEffect(()=>{setSocialNotices([]);},[user?.id]);
  // RIVYZA: comprobar la sesión vigente en el servidor, sin renovar tokens a la fuerza.
  const [sessionNotice,setSessionNotice]=useState("");
  useEffect(()=>{
    try{setSessionNotice(sessionStorage.getItem("rivyza-session-notice")||"");sessionStorage.removeItem("rivyza-session-notice");}catch{}
  },[]);
  useEffect(()=>{
    if(!supabase||!user?.id)return;
    let active=true,busy=false;
    const check=async()=>{
      if(!active||busy)return;
      busy=true;
      try{
        const {data:before}=await supabase.auth.getSession();
        const session=before?.session;
        if(!session||session.user.id!==user.id)return;
        const {data,error}=await supabase.rpc("rivyza_session_is_current");
        if(!active||error||data!==false)return;
        const {data:after}=await supabase.auth.getSession();
        if(!active||after?.session?.access_token!==session.access_token)return;
        const notice="Tu sesión se ha cerrado porque ya no está activa. Es posible que hayas iniciado sesión en otro dispositivo.";
        try{
          sessionStorage.setItem("rivyza-session-notice",notice);
          const remaining=readAccounts().map(a=>a.id===user.id?{...a,session:null}:a);
          localStorage.setItem(ACCOUNTS_KEY,JSON.stringify(remaining));
          localStorage.removeItem(ACTIVE_KEY);
        }catch{}
        setSessionNotice(notice);setSelectedLiveRoom(null);setUser(null);setProfile(null);setView("home");
        try{await supabase.auth.signOut({scope:"local"});}catch{}
        try{localStorage.removeItem(AUTH_KEY);}catch{}
        window.location.reload();
      }catch{}finally{busy=false;}
    };
    const visible=()=>{if(document.visibilityState==="visible")check();};
    check();const timer=setInterval(check,10000);
    window.addEventListener("focus",check);document.addEventListener("visibilitychange",visible);
    return()=>{active=false;clearInterval(timer);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",visible);};
  },[supabase,user?.id]);

  const [liveFriendIds,setLiveFriendIds]=useState([]);
  const [activeLivePreview,setActiveLivePreview]=useState(0);
  const [livePreviewInvite,setLivePreviewInvite]=useState(false);
  const [view,setView]=useState("home"); const [profileFromControl,setProfileFromControl]=useState(false); const [profileTab,setProfileTab]=useState("posts");
  useEffect(()=>{if(view!=="friends")setFriendsStoriesCompact(false);},[view]);
  // v3.29: open shared LIVE room after login.
  useEffect(() => {
    if (!user?.id || typeof window === 'undefined') return;
    const liveId = new URLSearchParams(window.location.search).get('live');
    if (!liveId || !/^[a-zA-Z0-9_-]{1,100}$/.test(liveId)) return;
    enterLiveById(liveId);
    const url = new URL(window.location.href);
    url.searchParams.delete('live');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [user?.id]);

  useEffect(()=>{
    if(!["livePreview","alerts"].includes(view) || !supabase || !user?.id)return;
    let cancelled=false;
    const load=async()=>{
      const [out,incoming]=await Promise.all([
        supabase.from('follows').select('following_id').eq('follower_id',user.id),
        supabase.from('follows').select('follower_id').eq('following_id',user.id)
      ]);
      if(out.error||incoming.error)return;
      const mutual=new Set((incoming.data||[]).map(r=>r.follower_id));
      if(!cancelled)setLiveFriendIds((out.data||[]).map(r=>r.following_id).filter(id=>mutual.has(id)));
    };load();return()=>{cancelled=true};
  },[view,supabase,user?.id]);
  useEffect(()=>{
    if(view!=="livePreview" || !discoverLiveRooms.length)return;
    setLivePreviewInvite(false);
    const timeout=setTimeout(()=>setLivePreviewInvite(true),15000);
    return()=>clearTimeout(timeout);
  },[view,activeLivePreview,discoverLiveRooms.length]);

  const [privateAccount,setPrivateAccount]=useState(false);
  const [appearance,setAppearance]=useState("dark");
  const [settingsError,setSettingsError]=useState("");
  const [phoneCountry,setPhoneCountry]=useState("US");
  const [phoneNumber,setPhoneNumber]=useState("");
  const [phoneOtp,setPhoneOtp]=useState("");
  const [phoneStage,setPhoneStage]=useState("number");
  const [phoneBusy,setPhoneBusy]=useState(false);
  const [phoneError,setPhoneError]=useState("");
  const [passwordEmail,setPasswordEmail]=useState("");
  const [emailMode,setEmailMode]=useState("login");
  const [authEmail,setAuthEmail]=useState("");
  const [authPassword,setAuthPassword]=useState("");
  const [authConfirm,setAuthConfirm]=useState("");
  const [authShow,setAuthShow]=useState(false);
  const [authBusy,setAuthBusy]=useState(false);
  const [authMessage,setAuthMessage]=useState("");
  const [recovering,setRecovering]=useState(false);
  useEffect(()=>{
    if(!supabase)return;
    const {data}=supabase.auth.onAuthStateChange((event)=>{if(event==="PASSWORD_RECOVERY"){setRecovering(true);setAuthPassword("");setAuthConfirm("");setAuthMessage("");}});
    return ()=>data.subscription.unsubscribe();
  },[supabase]);
  function changeEmailMode(mode){setEmailMode(mode);setAuthPassword("");setAuthConfirm("");setAuthMessage("");setAuthShow(false);}
  async function submitEmailAuth(event){
    event.preventDefault();if(!supabase||authBusy)return;
    setAuthBusy(true);setAuthMessage("");
    try{
      const email=authEmail.trim();let result;
      if(recovering){
        if(authPassword.length<8||authPassword!==authConfirm)throw new Error("Usa al menos 8 caracteres y confirma la contraseña.");
        result=await supabase.auth.updateUser({password:authPassword});
      }else if(emailMode==="reset"){
        result=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});
      }else if(emailMode==="signup"){
        if(authPassword.length<8||authPassword!==authConfirm)throw new Error("Usa al menos 8 caracteres y confirma la contraseña.");
        result=await supabase.auth.signUp({email,password:authPassword,options:{emailRedirectTo:window.location.origin}});
      }else{result=await supabase.auth.signInWithPassword({email,password:authPassword});}
      if(result.error)throw result.error;
      if(result.data?.session)rememberAccount(result.data.session);
      setAuthPassword("");setAuthConfirm("");setAuthShow(false);
      if(recovering){setRecovering(false);setAuthMessage("");}
      else if(emailMode==="reset")setAuthMessage(t("Si el correo está registrado, recibirás un enlace de recuperación."));
      else if(emailMode==="signup"&&!result.data?.session)setAuthMessage(t("Revisa tu correo para confirmar tu cuenta."));
    }catch(e){setAuthMessage(e.message||t("No se pudo completar la solicitud."));}finally{setAuthBusy(false);}
  }
  function renderEmailAuth(){
    const confirm=recovering||emailMode==="signup", reset=!recovering&&emailMode==="reset";
    return <form className="rivyza-phone-auth" onSubmit={submitEmailAuth} style={{display:"grid",gap:10}}>
      <h3>{recovering?t("Nueva contraseña"):emailMode==="signup"?t("Crear cuenta con correo"):reset?t("Recuperar contraseña"):t("Continuar con correo electrónico")}</h3>
      {!recovering&&<input type="email" autoComplete="email" required placeholder={t("Correo electrónico")} value={authEmail} onChange={e=>setAuthEmail(e.target.value)}/>}
      {!reset&&<><input type={authShow?"text":"password"} autoComplete={confirm?"new-password":"current-password"} required placeholder={t("Contraseña")} value={authPassword} onChange={e=>setAuthPassword(e.target.value)}/>{confirm&&<input type={authShow?"text":"password"} autoComplete="new-password" required placeholder={t("Confirmar contraseña")} value={authConfirm} onChange={e=>setAuthConfirm(e.target.value)}/>}<button type="button" onClick={()=>setAuthShow(v=>!v)}>{authShow?t("Ocultar contraseña"):t("Mostrar contraseña")}</button></>}
      <button type="submit" disabled={authBusy}>{authBusy?t("Procesando…"):recovering?t("Guardar contraseña"):reset?t("Enviar enlace"):confirm?t("Crear cuenta"):t("Iniciar sesión")}</button>
      {authMessage&&<p role="status">{t(authMessage)}</p>}
      {!recovering&&<>{emailMode!=="login"&&<button type="button" disabled={authBusy} onClick={()=>changeEmailMode("login")}>{uiText(appLanguage,"Volver a iniciar sesión","Sign in again")}</button>}{emailMode==="login"&&<><button type="button" disabled={authBusy} onClick={()=>changeEmailMode("signup")}>{t("Crear una cuenta")}</button><button type="button" disabled={authBusy} onClick={()=>changeEmailMode("reset")}>{uiText(appLanguage,"¿Olvidaste tu contraseña?","Forgot your password?")}</button></>}</>}
    </form>;
  }

  useEffect(()=>{try{const saved=localStorage.getItem("rivyza-appearance");setAppearance(["dark","light","auto"].includes(saved)?saved:"dark");}catch(e){}},[]);
  useEffect(()=>{if(typeof document!=="undefined")document.documentElement.dataset.rivyzaAppearance=appearance;},[appearance]);
  const changeAppearance=(next)=>{setAppearance(next);try{localStorage.setItem("rivyza-appearance",next);}catch(e){}};
  const dialingCodes={US:"1",DO:"1",PR:"1",CA:"1",MX:"52",CO:"57",ES:"34",AR:"54",BR:"55",CL:"56",PE:"51",VE:"58",EC:"593",GB:"44",FR:"33",DE:"49",IT:"39",IN:"91",PK:"92",ID:"62",PH:"63",AU:"61",JP:"81",KR:"82",NG:"234",ZA:"27",HT:"509",JM:"1",PA:"507",CR:"506",GT:"502",SV:"503",HN:"504",NI:"505",CU:"53",UY:"598",PY:"595",BO:"591"};
  const e164Phone=()=>"+"+(dialingCodes[phoneCountry]||"")+phoneNumber.replace(/\D/g,"").replace(/^0+/,"");
  async function requestPhoneOtp(){if(!supabase)return;setPhoneError("");if(!dialingCodes[phoneCountry]){setPhoneError(t("Selecciona un país con prefijo configurado."));return;}if(phoneNumber.replace(/\D/g,"").length<6){setPhoneError(t("Escribe un número válido."));return;}setPhoneBusy(true);try{const {error}=await supabase.auth.signInWithOtp({phone:e164Phone()});if(error)throw error;setPhoneStage("otp");}catch(e){setPhoneError(e.message||t("No se pudo enviar el código SMS."));}finally{setPhoneBusy(false);}}
  async function verifyPhoneOtp(){setPhoneError("");setPhoneBusy(true);try{const {data,error}=await supabase.auth.verifyOtp({phone:e164Phone(),token:phoneOtp.trim(),type:"sms"});if(error)throw error;if(data?.session)rememberAccount(data.session);}catch(e){setPhoneError(e.message||t("Código incorrecto."));}finally{setPhoneBusy(false);}}
  async function loadSafetySettings(){if(!supabase||!user?.id)return;const [blocks,bells,priv]=await Promise.all([supabase.from("rivyza_user_blocks").select("blocked_id").eq("blocker_id",user.id),supabase.from("rivyza_live_alerts").select("creator_id").eq("subscriber_id",user.id),supabase.from("rivyza_account_preferences").select("is_private").eq("user_id",user.id).maybeSingle()]);if(!blocks.error)setBlockedUsers((blocks.data||[]).map(x=>x.blocked_id));if(!bells.error)setLiveBellIds((bells.data||[]).map(x=>x.creator_id));if(!priv.error)setPrivateAccount(!!priv.data?.is_private);}
  async function setBlocked(target,block){if(!user?.id||!target||target===user.id)return;setSettingsError("");try{if(block){const {error}=await supabase.from("rivyza_user_blocks").insert({blocker_id:user.id,blocked_id:target});if(error)throw error;setBlockedUsers(v=>[...new Set([...v,target])]);setIsFollowingViewed(false);}else{const {error}=await supabase.from("rivyza_user_blocks").delete().eq("blocker_id",user.id).eq("blocked_id",target);if(error)throw error;setBlockedUsers(v=>v.filter(id=>id!==target));}}catch(e){setSettingsError(t("No se pudo actualizar el bloqueo. Revisa el SQL de esta versión. ")+(e.message||""));alert(t("No se pudo actualizar el bloqueo. Verifica el SQL de la actualización."));}}
  async function toggleLiveBell(target){if(!user?.id||!target)return;const on=liveBellIds.includes(target);const q=supabase.from("rivyza_live_alerts");const {error}=on?await q.delete().eq("subscriber_id",user.id).eq("creator_id",target):await q.insert({subscriber_id:user.id,creator_id:target});if(error){alert(t("Falta configurar avisos de LIVE en Supabase."));return;}setLiveBellIds(v=>on?v.filter(id=>id!==target):[...v,target]);}
  async function togglePrivateAccount(on){const {error}=await supabase.from("rivyza_account_preferences").upsert({user_id:user.id,is_private:on},{onConflict:"user_id"});if(error){alert(t("Falta configurar privacidad en Supabase."));return;}setPrivateAccount(on);if(on&&onlinePreference)await saveOnlinePreference(false);}
  async function sendPasswordReset(){const email=passwordEmail.trim()||user?.email;if(!email){setSettingsError(t("Escribe tu correo electrónico."));return;}const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin});setSettingsError(error?error.message:t("Se envió un enlace de recuperación, si el correo está registrado."));}

  const [socialDraft,setSocialDraft]=useState("");
  const [voiceStage,setVoiceStage]=useState("idle");
  const [voiceSeconds,setVoiceSeconds]=useState(0);
  const [voiceBlob,setVoiceBlob]=useState(null);
  const [voiceUrl,setVoiceUrl]=useState("");
  const [voiceSending,setVoiceSending]=useState(false);
  const [voicePreviewPlaying,setVoicePreviewPlaying]=useState(false);
  const [voicePreviewTime,setVoicePreviewTime]=useState(0);
  const [voicePreviewDuration,setVoicePreviewDuration]=useState(0);
  const voicePreviewRef=useRef(null);
  const [voicePlayingId,setVoicePlayingId]=useState(null);
  const [voiceProgress,setVoiceProgress]=useState({});
  const [voiceLevels,setVoiceLevels]=useState(Array(26).fill(5));
  const voiceAudioContextRef=useRef(null);
  const voiceAnalyserRef=useRef(null);
  const voiceRecorderRef=useRef(null);
  const voiceStreamRef=useRef(null);
  const voiceChunksRef=useRef([]);
  const voiceStartedRef=useRef(0);
  const voiceTimerRef=useRef(null);
  const voiceAudioRef=useRef(null);
  const voiceStoppingRef=useRef(false);
  const [voiceLinks,setVoiceLinks]=useState({});
  const [socialBusy,setSocialBusy]=useState(false);
  const [socialError,setSocialError]=useState("");
  const [onlinePreference,setOnlinePreference]=useState(false);
  const [onlineIds,setOnlineIds]=useState([]);
  // El aro original cambia de color sin crear otro borde ni un punto verde.
  const [liveHostIds,setLiveHostIds]=useState([]);
  const [liveHostRooms,setLiveHostRooms]=useState([]);
  const onlineDot=(id)=>{
    if(!id)return null;
    const live=liveHostIds.includes(id);
    const online=id!==user?.id&&onlineIds.includes(id);
    return live?<span className="rivyza-status-ring-marker rivyza-status-live" title={t("Transmitiendo LIVE")}/>:online?<span className="rivyza-status-ring-marker rivyza-status-online" title={t("En línea")}/>:null;
  };
  useEffect(()=>{
    if(!supabase||!user?.id)return;
    let mounted=true, generation=0;
    async function updateLiveHosts(){
      const request=++generation;
      try{
        const {data}=await supabase.auth.getSession();
        if(!data?.session)return;
        const response=await fetch("/api/live",{headers:{Authorization:`Bearer ${data.session.access_token}`},cache:"no-store"});
        if(!response.ok)throw Error("No se pudieron cargar los LIVE");
        const result=await response.json();
        if(mounted&&request===generation){const rooms=result.rooms||[];setLiveHostRooms(rooms);setDiscoverLiveRooms(rooms);setLiveHostIds(rooms.map(room=>room.host_id).filter(Boolean));setDiscoverLiveError('');}
      }catch(e){if(mounted&&request===generation)setDiscoverLiveError(e.message||'Error');}
    }
    const channel=supabase.channel('rivyza-live-indicator-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'rivyza_live_rooms'},payload=>{
      if(!mounted)return;
      const row=payload.new||{}, id=row.id||payload.old?.id;
      if(id&&(payload.eventType==='DELETE'||row.status==='ended')){
        ++generation;
        setLiveHostRooms(rooms=>rooms.filter(r=>r.id!==id));
        setDiscoverLiveRooms(rooms=>rooms.filter(r=>r.id!==id));
        if(row.host_id)setLiveHostIds(ids=>ids.filter(x=>x!==row.host_id));
      }
      updateLiveHosts();
    }).subscribe(status=>{if(status==='SUBSCRIBED')updateLiveHosts()});
    updateLiveHosts();const interval=setInterval(updateLiveHosts,8000);
    return()=>{mounted=false;clearInterval(interval);supabase.removeChannel(channel)};
  },[supabase,user?.id]);

  // Tocar el avatar rojo abre el LIVE como espectador, nunca como invitado.
  async function enterProfileLive(hostId){
    if(!supabase||!hostId)return;
    try{
      const {data}=await supabase.auth.getSession();
      if(!data?.session){alert(t("Inicia sesión para entrar al LIVE."));return;}
      const response=await fetch("/api/live",{headers:{Authorization:`Bearer ${data.session.access_token}`},cache:"no-store"});
      if(!response.ok)throw new Error("No se pudo comprobar el LIVE.");
      const payload=await response.json();
      const room=(payload.rooms||[]).find(r=>r.host_id===hostId);
      if(!room?.id){setLiveHostIds(ids=>ids.filter(id=>id!==hostId));setLiveHostRooms(rooms=>rooms.filter(r=>r.host_id!==hostId));alert(t("Este LIVE ya terminó."));return;}
      enterLiveById(room.id);
    }catch(e){alert(e.message||t("No se pudo abrir el LIVE. Intenta de nuevo."));}
  }
  const socialPollBusy=useRef(false);
  const socialThreadRef=useRef(null);
  const unreadSocial=socialNotices.filter(n=>!n.read_at).length;
  // Moderación: las acciones reales se autorizan en funciones SQL, nunca por este botón.
  const [adminOwner,setAdminOwner]=useState(false);
  const [directoryOwnerId,setDirectoryOwnerId]=useState(null);
  const canCommunity=adminOwner&&directoryOwnerId===user?.id;
  const [adminPanel,setAdminPanel]=useState(false);
  const [adminTarget,setAdminTarget]=useState(null);
  const [adminStrikes,setAdminStrikes]=useState([]);
  const [adminLiveStatus,setAdminLiveStatus]=useState(null);
  const [adminSuspended,setAdminSuspended]=useState([]);
  const [adminCases,setAdminCases]=useState([]);
  const [adminReason,setAdminReason]=useState("");
  const [adminReply,setAdminReply]=useState("");
  const [adminBusy,setAdminBusy]=useState(false);
  const [adminError,setAdminError]=useState("");
  const [adminInbox,setAdminInbox]=useState(false);
  const [adminUnread,setAdminUnread]=useState(0);
  const [myInfractions,setMyInfractions]=useState([]);
  const [publicStrikeCount,setPublicStrikeCount]=useState(0);
  const [moderationLoadError,setModerationLoadError]=useState("");
  const [appealDrafts,setAppealDrafts]=useState({});
  const [adminNotice,setAdminNotice]=useState([]);
  const [storyCreateSignal,setStoryCreateSignal]=useState(0);
  const [sharedStoryFile,setSharedStoryFile]=useState(null);
  const [sharingStory,setSharingStory]=useState(false);
  const [welcomeNotice,setWelcomeNotice]=useState(null);
  useEffect(()=>{
    setWelcomeNotice(null);
    if(!supabase||!user?.id)return;
    let active=true;
    const load=async()=>{
      const {data,error}=await supabase.from("rivyza_welcome_notices").select("created_at,read_at,hidden_at").eq("recipient_id",user.id).maybeSingle();
      if(active&&!error)setWelcomeNotice(data);
    };
    load();const timer=setInterval(load,15000);
    return()=>{active=false;clearInterval(timer);};
  },[supabase,user?.id]);
  async function updateWelcomeNotice(hide=false){
    const patch={read_at:new Date().toISOString(),...(hide?{hidden_at:new Date().toISOString()}:{})};
    const {error}=await supabase.from("rivyza_welcome_notices").update(patch).eq("recipient_id",user.id);
    if(!error)setWelcomeNotice(prev=>prev?{...prev,...patch}:prev);
    else alert(t("No se pudo actualizar el aviso."));
  }
  const welcomeUnread=welcomeNotice&&!welcomeNotice.read_at&&!welcomeNotice.hidden_at?1:0;
  

  async function adminRpc(fn,args={}){const {data,error}=await supabase.rpc(fn,args);if(error)throw error;return data;}
  async function adminRefresh(target=adminTarget){
    if(!supabase||!target?.id)return;
    const [strikes,cases]=await Promise.all([adminRpc("rivyza_admin_strikes",{p_target:target.id}),adminRpc("rivyza_admin_cases",{p_target:target.id})]);
    setAdminStrikes(strikes||[]);setAdminCases(cases||[]);
    try{setAdminLiveStatus(await adminRpc("rivyza_admin_live_status",{p_target:target.id}));}catch(e){setAdminLiveStatus(null);setAdminError(t("Control LIVE no disponible: ejecuta el SQL v13.19.42."));}
  }
  async function adminOpen(target){setAdminError("");setAdminTarget(target);setAdminPanel(true);setAdminInbox(false);try{await adminRefresh(target);}catch(e){setAdminError(e.message||t("Error cargando moderación"));}}
  async function adminDo(fn,args){setAdminBusy(true);setAdminError("");try{await adminRpc(fn,args);if(adminInbox){const cases=await adminRpc("rivyza_admin_cases",{});setAdminCases(cases||[]);}else await adminRefresh();setAdminReason("");setAdminReply("");}catch(e){setAdminError(e.message||t("No se pudo completar"));}finally{setAdminBusy(false);}}
  async function adminOpenInbox(){setAdminError("");setAdminTarget(null);setAdminPanel(true);setAdminInbox(true);try{const rows=await adminRpc("rivyza_admin_cases",{});setAdminCases(rows||[]);try{setAdminSuspended(await adminRpc("rivyza_admin_suspended_live"));}catch(e){setAdminSuspended([]);}}catch(e){setAdminError(e.message||t("No se pudo cargar la bandeja"));}}
  useEffect(()=>{setAdminOwner(false);setDirectoryOwnerId(null);if(!supabase||!user?.id)return;let live=true;
    supabase.rpc("rivyza_is_owner").then(({data,error})=>{if(live){const allowed=!error&&data===true;setAdminOwner(allowed);setDirectoryOwnerId(allowed?user.id:null);}});
    return()=>{live=false;};
  },[supabase,user?.id]);
  useEffect(()=>{if(!supabase||!user?.id)return;let live=true;
    const refresh=async()=>{const [a,b,c]=await Promise.all([
      supabase.from("rivyza_moderation_notices").select("id,body,created_at,read_at,strike_id").eq("recipient_id",user.id).is("hidden_at",null).order("created_at",{ascending:false}).limit(40),
      supabase.rpc("rivyza_my_strikes"),
      adminOwner?supabase.rpc("rivyza_admin_unread_count"):Promise.resolve({data:0,error:null})
    ]);if(live){if(!a.error)setAdminNotice(a.data||[]);if(!b.error)setMyInfractions(b.data||[]);setModerationLoadError(a.error?.message||b.error?.message||"");if(!c.error)setAdminUnread(Number(c.data||0));}};
    refresh();const id=setInterval(refresh,30000);return()=>{live=false;clearInterval(id);};
  },[supabase,user?.id,adminOwner]);
  async function markModerationRead(id){
    // Actualizar lectura mediante RPC: la tabla no concede UPDATE directo al cliente.
    const {error}=await supabase.rpc("rivyza_mark_moderation_notice_read",{p_notice:id});
    if(!error)setAdminNotice(rows=>rows.map(n=>n.id===id?{...n,read_at:new Date().toISOString()}:n));
    setSettingsSheet("Estado de cuenta");setView("settings");
  }
  async function hideModerationNotice(id){
    if(!supabase||!user?.id)return;
    if(!window.confirm(t("¿Eliminar este aviso de tu bandeja? La infracción y su historial permanecerán.")))return;
    const {data,error}=await supabase.rpc("rivyza_hide_moderation_notice",{p_notice:id});
    if(error||data!==true){alert(t("No se pudo eliminar el aviso. Verifica que ejecutaste el SQL v13.19.45."));return;}
    setAdminNotice(rows=>rows.filter(n=>n.id!==id));
  }
  async function readOfficialNotice(id){
    const {error}=await supabase.rpc("rivyza_mark_moderation_notice_read",{p_notice:id});
    if(!error)setAdminNotice(rows=>rows.map(n=>n.id===id?{...n,read_at:new Date().toISOString()}:n));
  }
  async function submitAppeal(id){const message=(appealDrafts[id]||"").trim();if(message.length<10||message.length>1000){alert(uiText(appLanguage,"Explica tu apelación en 10–1000 caracteres.","Explain your appeal in 10–1000 characters."));return;}
    try{await adminRpc("rivyza_appeal_strike",{p_strike:id,p_message:message});alert(uiText(appLanguage,"Apelación recibida. Estado: En revisión.","Appeal received. Status: Under review."));setAppealDrafts(v=>({...v,[id]:""}));const {data}=await supabase.rpc("rivyza_my_strikes");setMyInfractions(data||[]);}catch(e){alert(uiText(appLanguage,"No se pudo enviar la apelación. Tu explicación se conservó.","Could not submit the appeal. Your explanation has been kept."));}}

  useEffect(()=>{
    if(settingsSheet!=="Cuentas bloqueadas"||!supabase||!user?.id)return;
    let cancelled=false;
    async function loadBlockedProfiles(){
      setBlockedProfilesLoading(true);
      const {data:blocks,error:blockError}=await supabase.from("rivyza_user_blocks").select("blocked_id").eq("blocker_id",user.id);
      if(cancelled)return;
      if(blockError){setSettingsError(t("No se pudo cargar la lista de cuentas bloqueadas."));setBlockedProfilesLoading(false);return;}
      const ids=(blocks||[]).map(b=>b.blocked_id).filter(Boolean);
      setBlockedUsers(ids);
      if(!ids.length){setBlockedProfiles({});setBlockedProfilesLoading(false);return;}
      const {data:people,error:peopleError}=await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",ids);
      if(cancelled)return;
      if(peopleError)setSettingsError(t("No se pudieron cargar algunos perfiles bloqueados."));
      setBlockedProfiles(Object.fromEntries((people||[]).map(person=>[person.id,person])));
      setBlockedProfilesLoading(false);
    }
    loadBlockedProfiles();
    return ()=>{cancelled=true;};
  },[settingsSheet,user?.id]);
  useEffect(()=>{if(user?.id)loadSafetySettings();},[user?.id]);
  const [profile,setProfile]=useState(null);
  const [coverPencilVisible,setCoverPencilVisible]=useState(true);

  const [profileCoverEnabled,setProfileCoverEnabled]=useState(false),[profileCoverSaving,setProfileCoverSaving]=useState(false);
  useEffect(()=>{const update=()=>{const header=document.querySelector(".rv-own-topbar,.rv-visitor-topbar");if(!header){setCoverPencilVisible(true);return;}const shell=header.parentElement;let top=true;for(let node=shell;node;node=node.parentElement){if(node.scrollTop>1){top=false;break;}}if(window.scrollY>1)top=false;const pencil=header.querySelector('button[data-rv-cover-toolbar-edit]');if(pencil)pencil.style.visibility=top?"visible":"hidden";setCoverPencilVisible(top);};window.addEventListener("scroll",update,true);window.addEventListener("resize",update);update();return()=>{window.removeEventListener("scroll",update,true);window.removeEventListener("resize",update);};},[profileCoverEnabled]);
  useEffect(()=>{let active=true;setProfileCoverEnabled(false);if(!user?.id)return;try{setProfileCoverEnabled(localStorage.getItem("rivyza-cover-enabled:"+user.id)==="true");}catch{}supabase.storage.from("avatars").download(user.id+"/profile-cover-state.json").then(async({data,error})=>{if(!error&&data){const state=JSON.parse(await data.text());if(active)setProfileCoverEnabled(state.enabled===true);}}).catch(()=>{});return()=>{active=false;};},[user?.id]);
  useEffect(()=>{if(user?.id&&profileCoverEnabled)rvPreloadCover(supabase,user.id);},[user?.id,profileCoverEnabled,supabase]);
  const toggleProfileCover=async()=>{if(!user?.id)return;const next=!profileCoverEnabled;setProfileCoverEnabled(next);try{localStorage.setItem("rivyza-cover-enabled:"+user.id,String(next));}catch{}try{const {error}=await supabase.storage.from("avatars").upload(user.id+"/profile-cover-state.json",new Blob([JSON.stringify({enabled:next})],{type:"application/json"}),{upsert:true,contentType:"application/json",cacheControl:"0"});if(error)console.warn("Background sync",error.message);}catch(e){console.warn("Background sync",e);}};

  useEffect(()=>{
    if(!user?.id||profile?.id!==user.id)return;
    const existing=readAccounts(),current=existing.find(a=>a.id===user.id);
    if(!current)return;
    const avatar=profile.avatar_url||"",name=profile.display_name||profile.username||current.name;
    if(current.avatar===avatar&&current.name===name)return;
    const updated=existing.map(a=>a.id===user.id?{...a,avatar,name}:a);
    try{localStorage.setItem(ACCOUNTS_KEY,JSON.stringify(updated));setSavedAccounts(updated);}catch{}
  },[user?.id,profile?.id,profile?.avatar_url,profile?.display_name,profile?.username,savedAccounts]);

  useScreenWakeLock(Boolean(user?.id && profile && ["home","friends","livePreview"].includes(view)));
  const [profilePosts,setProfilePosts]=useState([]);
  const [selectedPost,setSelectedPost]=useState(null);
  const [postOpenedFromAlert,setPostOpenedFromAlert]=useState(false);
  const [postMenuOpen,setPostMenuOpen]=useState(false);
  const [deleteConfirmOpen,setDeleteConfirmOpen]=useState(false);
  const postSwipeStartY=useRef(null);
  const postWheelLock=useRef(false);
  const [postSwipeTransition,setPostSwipeTransition]=useState(null);
  const postSwipeTimer=useRef(null);
  const postViewerVideoRef=useRef(null);
  const [postActionMessage,setPostActionMessage]=useState("");
  const [postLikeCount,setPostLikeCount]=useState(0);
  const [postLiked,setPostLiked]=useState(false);
  const [ownLikesCount,setOwnLikesCount]=useState(0);
  const [viewedLikesCount,setViewedLikesCount]=useState(0);
  const [likersOpen,setLikersOpen]=useState(false);
  const [likersRows,setLikersRows]=useState([]);
  const [likersLoading,setLikersLoading]=useState(false);
  const [postCommentCount,setPostCommentCount]=useState(0);
  const [commentsOpen,setCommentsOpen]=useState(false);
  const [commentRows,setCommentRows]=useState([]);
  const [commentDraft,setCommentDraft]=useState("");
  const [mentionMatches,setMentionMatches]=useState([]);
  const [mentionContext,setMentionContext]=useState(null);
  const [mentionNotices,setMentionNotices]=useState([]);
  const totalAlertUnread=unreadSocial+welcomeUnread+adminNotice.filter(n=>!n.read_at).length+mentionNotices.filter(n=>!n.read_at).length;
  const [commentsLoading,setCommentsLoading]=useState(false);
  const [commentSending,setCommentSending]=useState(false);
  const [commentError,setCommentError]=useState("");
  const [loading,setLoading]=useState(true);
  const [viewedProfile,setViewedProfile]=useState(null);
  useEffect(()=>{if(!supabase||!viewedProfile?.id||view!=="otherProfile")return;let active=true;
    setPublicStrikeCount(0);
    supabase.rpc("rivyza_public_strike_count",{p_target:viewedProfile.id}).then(({data,error})=>{if(active&&!error)setPublicStrikeCount(Number(data||0));});
    return()=>{active=false;};
  },[supabase,view,viewedProfile?.id]);
  useEffect(()=>{
    if(!supabase||!adminOwner||view!=="otherProfile"||!viewedProfile?.id)return;
    let mounted=true;
    async function refreshCount(){
      const {data,error}=await supabase.rpc("rivyza_public_strike_count",{p_target:viewedProfile.id});
      if(mounted&&!error)setPublicStrikeCount(Number(data||0));
    }
    refreshCount();const timer=setInterval(refreshCount,10000);
    return()=>{mounted=false;clearInterval(timer)};
  },[supabase,adminOwner,view,viewedProfile?.id]);
  const [viewedProfilePosts,setViewedProfilePosts]=useState([]);
  const [peopleSearchOpen,setPeopleSearchOpen]=useState(false);
  const [peopleSearch,setPeopleSearch]=useState("");
  const [peopleResults,setPeopleResults]=useState([]);
  const [peopleSearching,setPeopleSearching]=useState(false);
  const [peopleSearchMessage,setPeopleSearchMessage]=useState("");
  const [isFollowingViewed,setIsFollowingViewed]=useState(false);
  const [followBusy,setFollowBusy]=useState(false);
  const [quickFollowIds,setQuickFollowIds]=useState(null);
  const [quickFollowFlash,setQuickFollowFlash]=useState({});
  const quickFollowBusy=useRef(new Set());
  useEffect(()=>{
    if(!supabase||!user?.id||!["home","friends"].includes(view))return;
    let active=true;
    const load=async()=>{
      const ids=[];
      for(let offset=0;;offset+=500){
        const {data,error}=await supabase.from("follows").select("following_id").eq("follower_id",user.id).range(offset,offset+499);
        if(!active)return;
        if(error){console.warn("RIVYZA follow lookup",error);return;}
        ids.push(...(data||[]).map(row=>row.following_id));
        if((data||[]).length<500)break;
      }
      if(active)setQuickFollowIds(new Set(ids));
    };
    load();
    return()=>{active=false;};
  },[supabase,user?.id,view]);
  async function quickFollowCreator(event,id){
    event.stopPropagation();
    if(!supabase||!user?.id||!id||id===user.id||blockedUsers.includes(id)||quickFollowIds?.has(id)||quickFollowBusy.current.has(id))return;
    quickFollowBusy.current.add(id);
    try{
      const {error}=await supabase.from("follows").insert({follower_id:user.id,following_id:id});
      if(error){
        const {data,error:checkError}=await supabase.from("follows").select("following_id").eq("follower_id",user.id).eq("following_id",id).maybeSingle();
        if(checkError||!data)throw error;
      }
      setQuickFollowFlash(prev=>({...prev,[id]:true}));
      setQuickFollowIds(prev=>new Set([...(prev||[]),id]));
      setConnectionsRows(rows=>rows.map(p=>p.id===id?{...p,i_follow:true}:p));
      setCommunityRows(rows=>rows.map(p=>p.id===id?{...p,i_follow:true}:p));
      if(viewedProfile?.id===id)setIsFollowingViewed(true);
      void loadFollowCounts(user.id,{own:true});
      setTimeout(()=>setQuickFollowFlash(prev=>{const next={...prev};delete next[id];return next;}),850);
    }catch(e){console.error("Quick follow error",e);alert(uiText(appLanguage,"No se pudo seguir. Inténtalo nuevamente.","Could not follow. Try again."));}
    finally{quickFollowBusy.current.delete(id);}
  }
  function renderQuickFollow(post){
    const id=post.creator?.id||post.user_id;
    const done=!!quickFollowFlash[id];
    if(!user?.id||!id||id===user.id||blockedUsers.includes(id)||!quickFollowIds||(!done&&quickFollowIds.has(id)))return null;
    return <button type="button" aria-label={t(done?"Siguiendo":"Seguir")} title={t(done?"Siguiendo":"Seguir")} disabled={done} onClick={event=>quickFollowCreator(event,id)} style={{position:"absolute",bottom:-5,left:"50%",transform:"translateX(-50%)",zIndex:30,width:28,height:28,minWidth:28,minHeight:28,padding:0,margin:0,border:"2px solid #171020",borderRadius:"50%",background:"linear-gradient(135deg,#168cff,#913aff 50%,#ff329b)",color:"white",display:"grid",placeItems:"center",boxShadow:"0 2px 7px #0006",cursor:done?"default":"pointer",opacity:1}}>
      {done?<Check size={16} strokeWidth={3} style={{animation:"rivyzaQuickFollowPop .3s ease-out"}}/>:<Plus size={16} strokeWidth={3}/>}
      <style>{`@keyframes rivyzaQuickFollowPop{from{transform:scale(.45)}to{transform:scale(1)}} @media(prefers-reduced-motion:reduce){.rivyza-quick-follow-wrap svg{animation:none!important}}`}</style>
    </button>;
  }

  const [viewedFollowersCount,setViewedFollowersCount]=useState(0);
  const [viewedFollowingCount,setViewedFollowingCount]=useState(0);
  const [ownFollowersCount,setOwnFollowersCount]=useState(0);
  const [ownFollowingCount,setOwnFollowingCount]=useState(0);
  const [socialListOpen,setSocialListOpen]=useState(false);
  const [socialListTitle,setSocialListTitle]=useState("");
  const [connectionsRows,setConnectionsRows]=useState([]);
  const [connectionsLoading,setConnectionsLoading]=useState(false);
  const [connectionsSearch,setConnectionsSearch]=useState("");
  const [connectionsTab,setConnectionsTab]=useState("mine");
  const [communityRows,setCommunityRows]=useState([]);
  const [communityLoading,setCommunityLoading]=useState(false);
  const communityOwnerRef=useRef(null);
  communityOwnerRef.current=canCommunity?user?.id:null;
  useEffect(()=>{if(!canCommunity){setCommunityRows([]);setCommunityLoading(false);setConnectionsTab(v=>v==="all"?"mine":v);}},[canCommunity,user?.id]);
  const [socialListRows,setSocialListRows]=useState([]);
  const [socialListLoading,setSocialListLoading]=useState(false);
  const [feedTab,setFeedTab]=useState("forYou");
  const [feedPosts,setFeedPosts]=useState([]);
  const [feedStories,setFeedStories]=useState([]);
  useEffect(()=>{
    setFeedStories([]);
    if(!supabase||!user?.id||view!=="home"||feedTab!=="forYou")return;
    let alive=true,busy=false;
    const load=async()=>{
      if(busy)return;busy=true;
      try{
        const [out,inc]=await Promise.all([supabase.from("follows").select("following_id").eq("follower_id",user.id),supabase.from("follows").select("follower_id").eq("following_id",user.id)]);
        if(out.error||inc.error)throw Error("Story friends lookup failed");
        const mutual=new Set((inc.data||[]).map(x=>x.follower_id));
        const ids=[...new Set([user.id,...(out.data||[]).map(x=>x.following_id).filter(id=>mutual.has(id))])];
        if(!ids.length){if(alive)setFeedStories([]);return;}
        const [stories,profiles]=await Promise.all([supabase.from("rivyza_stories").select("id,user_id,media_path,media_type,created_at,expires_at").in("user_id",ids).gt("expires_at",new Date().toISOString()).order("created_at",{ascending:false}).limit(100),supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",ids)]);
        if(stories.error||profiles.error)throw Error("Story feed lookup failed");
        const people=new Map((profiles.data||[]).map(p=>[p.id,p]));
        const used=new Set();
        const rows=(stories.data||[]).filter(s=>{if(used.has(s.user_id)||!people.has(s.user_id))return false;used.add(s.user_id);return true;}).map(s=>({...s,person:people.get(s.user_id),url:supabase.storage.from("rivyza-stories").getPublicUrl(s.media_path).data.publicUrl}));
        if(alive)setFeedStories(rows);
      }catch(e){if(alive)setFeedStories([]);}finally{busy=false;}
    };
    load();const timer=setInterval(load,45000);
    return()=>{alive=false;clearInterval(timer);};
  },[supabase,user?.id,view,feedTab]);
  const feedMoreBusy=useRef(false);
  const [feedHasMore,setFeedHasMore]=useState(false);
  useEffect(()=>{
    if(!supabase||!user?.id||!["home","friends"].includes(view))return;
    const ids=[...new Set(feedPosts.map(p=>p.user_id).filter(id=>id&&id!==user.id))];
    if(!ids.length)return;
    let active=true;
    const load=async()=>{
      const {data,error}=await supabase.from("follows").select("following_id").eq("follower_id",user.id).in("following_id",ids);
      if(!active)return;
      if(error){console.warn("RIVYZA post follow lookup",error);return;}
      setQuickFollowIds(prev=>new Set([...(prev||[])].filter(id=>!ids.includes(id)).concat((data||[]).map(r=>r.following_id))));
    };
    load();
    return()=>{active=false;};
  },[supabase,user?.id,view,feedPosts.map(p=>p.user_id).join(",")]);

  // Preparar los primeros fotogramas antes de que el usuario deslice el feed.
  // El navegador puede reutilizar el recurso ya descargado al montar el reproductor.
  useEffect(()=>{
    if(typeof document==="undefined")return;
    const urls=[...new Set(feedPosts.filter(p=>p.media_type==="video"&&p.media_path).map(p=>p.media_path))].slice(0,3);
    const warmers=urls.map(src=>{
      const v=document.createElement("video");
      v.preload="auto";v.muted=true;v.playsInline=true;
      v.src=src;
      try{v.load();}catch(_){}
      return v;
    });
    return()=>warmers.forEach(v=>{v.removeAttribute("src");try{v.load();}catch(_){}});
  },[feedPosts]);

  const [newFeedPostsAvailable,setNewFeedPostsAvailable]=useState(false);
  const feedNewestIdRef=useRef(null);
  const feedCheckBusyRef=useRef(false);

  const [feedLoading,setFeedLoading]=useState(false);
  const [feedMessage,setFeedMessage]=useState("");
  const [feedLikeBusy,setFeedLikeBusy]=useState(null);
  const feedLikeBusyRef=useRef(null);
  const postLikeBusyRef=useRef(false);

  const [username,setUsername]=useState("");
  const [displayName,setDisplayName]=useState("");
  const [bio,setBio]=useState("");
  const [avatarUrl,setAvatarUrl]=useState("");
  const [websiteUrl,setWebsiteUrl]=useState("");
  const [youtubeUrl,setYoutubeUrl]=useState("");
  const [instagramUrl,setInstagramUrl]=useState("");
  const [facebookUrl,setFacebookUrl]=useState("");
  const [countryCode,setCountryCode]=useState("");
  const [countryName,setCountryName]=useState("");
  const [showCountry,setShowCountry]=useState(true);
  const [uploadOpen,setUploadOpen]=useState(false);
  const [reactionSourceId,setReactionSourceId]=useState(null);
  useEffect(()=>{if(!uploadOpen)setReactionSourceId(null);},[uploadOpen]);
  // Detener audio/video del feed mientras la cámara/editor de publicaciones está abierto.
  // Los medios dentro de .camera-composer siguen funcionando (vista previa y música).
  useEffect(()=>{
    if(!uploadOpen || typeof document==="undefined")return;
    const isBackgroundMedia=(node)=>node instanceof HTMLMediaElement && !node.closest(".camera-composer");
    const pauseBackground=()=>{
      document.querySelectorAll("video,audio").forEach(node=>{
        if(isBackgroundMedia(node) && !node.paused)node.pause();
      });
    };
    const preventBackgroundPlay=(event)=>{
      const node=event.target;
      if(isBackgroundMedia(node))node.pause();
    };
    pauseBackground();
    document.addEventListener("play",preventBackgroundPlay,true);
    return()=>document.removeEventListener("play",preventBackgroundPlay,true);
  },[uploadOpen]);
  const [uploadType,setUploadType]=useState("photo");
  const [uploadFile,setUploadFile]=useState(null);
  const [uploadPreview,setUploadPreview]=useState("");
  const [postStickers,setPostStickers]=useState([]);
  const [videoTexts,setVideoTexts]=useState([]),[videoTextId,setVideoTextId]=useState(null),[videoRatio,setVideoRatio]=useState(9/16);
  const textDrag=useRef(null);
  const [postStickerId,setPostStickerId]=useState(null),[postStickerOpen,setPostStickerOpen]=useState(0),[postStickerClose,setPostStickerClose]=useState(0);
  const [postPhotoRatio,setPostPhotoRatio]=useState(0);
  // Editor independiente para publicaciones fotográficas (no afecta LIVE ni video).
  const [postCropOpen,setPostCropOpen]=useState(false);
  const [postCrop,setPostCrop]=useState({x:0,y:0});
  const [postZoom,setPostZoom]=useState(1);
  const [postCropPixels,setPostCropPixels]=useState(null);
  const [postCropAspect,setPostCropAspect]=useState(9/16);
  const [postCropBusy,setPostCropBusy]=useState(false);
  const [postCropError,setPostCropError]=useState("");
  // Editor fotográfico: filtros no destructivos, con intensidad regulable.
  const [photoFilter,setPhotoFilter]=useState("original");
  const [photoFilterOpen,setPhotoFilterOpen]=useState(false);
  const [photoFilterStrength,setPhotoFilterStrength]=useState(70);
  const [photoFilterBusy,setPhotoFilterBusy]=useState(false);
  const [photoFilterError,setPhotoFilterError]=useState("");
  const photoFilterPresets=[
    {id:"original",name:"Original",css:"none"},
    {id:"vivid",name:"Vivo",css:"saturate(1.65) contrast(1.12)"},
    {id:"warm",name:"Cálido",css:"sepia(.28) saturate(1.22)"},
    {id:"cool",name:"Frío",css:"hue-rotate(14deg) saturate(1.12)"},
    {id:"mono",name:"B/N",css:"grayscale(1) contrast(1.12)"},
    {id:"soft",name:"Suave",css:"contrast(.92) brightness(1.07) saturate(.92)"}
  ];
   // La vista previa conserva el filtro al cerrar EF; solo se graba al publicar.
   const photoFilterCss=photoFilter==="original"?"none":({
     vivid:`saturate(${1+.65*photoFilterStrength/100}) contrast(${1+.12*photoFilterStrength/100})`,
     warm:`sepia(${.28*photoFilterStrength/100}) saturate(${1+.22*photoFilterStrength/100})`,
     cool:`hue-rotate(${14*photoFilterStrength/100}deg) saturate(${1+.12*photoFilterStrength/100})`,
     mono:`grayscale(${photoFilterStrength/100}) contrast(${1+.12*photoFilterStrength/100})`,
     soft:`contrast(${1-.08*photoFilterStrength/100}) brightness(${1+.07*photoFilterStrength/100}) saturate(${1-.08*photoFilterStrength/100})`
   }[photoFilter]||"none");
   // Grabar los filtros en los píxeles: ctx.filter no está soportado de forma
   // consistente por Safari/iOS y puede subir la foto original sin avisar.
   async function getPhotoForPublishing(){
     if(photoFilter==="original" || photoFilterStrength===0)return uploadFile;
     if(!uploadFile || !uploadPreview)throw new Error("No hay fotografía para publicar.");
     const image=await createImage(uploadPreview);
     const scale=Math.min(1,2560/Math.max(image.naturalWidth,image.naturalHeight));
     const canvas=document.createElement("canvas");
     canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
     canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
     const ctx=canvas.getContext("2d",{willReadFrequently:true});
     if(!ctx)throw new Error("No se pudo preparar el filtro de la foto.");
     ctx.drawImage(image,0,0,canvas.width,canvas.height);
     const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
     const pixels=frame.data;
     const intensity=Math.max(0,Math.min(1,photoFilterStrength/100));
     const clamp=v=>Math.max(0,Math.min(255,v));
     // Equivalentes matemáticos de saturate, contrast, sepia, hue-rotate,
     // grayscale y brightness utilizados en la vista previa CSS.
     const saturation=(rgb,f)=>{
       const [r,g,b]=rgb;
       return [(.213+.787*f)*r+(.715-.715*f)*g+(.072-.072*f)*b,
         (.213-.213*f)*r+(.715+.285*f)*g+(.072-.072*f)*b,
         (.213-.213*f)*r+(.715-.715*f)*g+(.072+.928*f)*b];
     };
     const contrast=(rgb,f)=>rgb.map(v=>(v-127.5)*f+127.5);
     const sepia=(rgb,f)=>{
       const [r,g,b]=rgb;
       return [r*(1-.607*f)+g*(.769*f)+b*(.189*f),
         r*(.349*f)+g*(1-.314*f)+b*(.168*f),
         r*(.272*f)+g*(.534*f)+b*(1-.869*f)];
     };
     const hue=(rgb,degrees)=>{
       const rad=degrees*Math.PI/180,c=Math.cos(rad),v=Math.sin(rad);
       const [r,g,b]=rgb;
       return [r*(.213+c*.787-v*.213)+g*(.715-c*.715-v*.715)+b*(.072-c*.072+v*.928),
         r*(.213-c*.213+v*.143)+g*(.715+c*.285+v*.140)+b*(.072-c*.072-v*.283),
         r*(.213-c*.213-v*.787)+g*(.715-c*.715+v*.715)+b*(.072+c*.928+v*.072)];
     };
     for(let i=0;i<pixels.length;i+=4){
       let rgb=[pixels[i],pixels[i+1],pixels[i+2]];
       switch(photoFilter){
         case "vivid": rgb=contrast(saturation(rgb,1+.65*intensity),1+.12*intensity);break;
         case "warm": rgb=saturation(sepia(rgb,.28*intensity),1+.22*intensity);break;
         case "cool": rgb=saturation(hue(rgb,14*intensity),1+.12*intensity);break;
         case "mono": rgb=contrast(saturation(rgb,1-intensity),1+.12*intensity);break;
         case "soft": rgb=saturation(contrast(rgb,1-.08*intensity).map(v=>v*(1+.07*intensity)),1-.08*intensity);break;
         default: throw new Error("Filtro de fotografía desconocido.");
       }
       pixels[i]=clamp(Math.round(rgb[0]));
       pixels[i+1]=clamp(Math.round(rgb[1]));
       pixels[i+2]=clamp(Math.round(rgb[2]));
     }
     ctx.putImageData(frame,0,0);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.95));
     if(!blob)throw new Error("No se pudo guardar la fotografía con filtro.");
     return new File([blob],`rivyza-photo-filtered-${Date.now()}.jpg`,{type:"image/jpeg"});
   }
async function applyPostCrop(){
    if(!uploadPreview||!postCropPixels||postCropBusy)return;
    setPostCropBusy(true);setPostCropError("");
    try{
      const image=await createImage(uploadPreview);
      const c=document.createElement("canvas");
      // No forzar 768x768: conservar los píxeles reales del recorte.
      const scale=Math.min(1,4096/Math.max(postCropPixels.width,postCropPixels.height));
      c.width=Math.max(1,Math.round(postCropPixels.width*scale));
      c.height=Math.max(1,Math.round(postCropPixels.height*scale));
      const ctx=c.getContext("2d");
      if(!ctx)throw new Error("No se pudo preparar el recorte.");
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
      ctx.drawImage(image,postCropPixels.x,postCropPixels.y,postCropPixels.width,postCropPixels.height,0,0,c.width,c.height);
      const blob=await new Promise(resolve=>c.toBlob(resolve,"image/jpeg",0.95));
      if(!blob)throw new Error("No se pudo guardar el recorte.");
      const file=new File([blob],`rivyza-photo-edited-${Date.now()}.jpg`,{type:"image/jpeg"});
      const next=URL.createObjectURL(file);
      setUploadFile(file);setUploadPreview(next);setPostCropOpen(false);
      // Revocar la vista anterior solo después de sustituirla.
      URL.revokeObjectURL(uploadPreview);
    }catch(e){setPostCropError(e.message||t("No se pudo ajustar la fotografía."));}
    finally{setPostCropBusy(false);}
  }

  const [uploadCaption,setUploadCaption]=useState("");
  const [musicSelected,setMusicSelected]=useState(false);
  const [musicPanel,setMusicPanel]=useState("");
  const [musicStart,setMusicStart]=useState(0);
  const [musicLength,setMusicLength]=useState(15);
  const [musicDuration,setMusicDuration]=useState(157);
  const [editorVideoDuration,setEditorVideoDuration]=useState(0);
  // Publicar el video grabado sin filtros ni recortes posteriores.
  const [videoTrimOpen,setVideoTrimOpen]=useState(false);
  const trimPreviewActive=useRef(false);
  const trimPreviewRequest=useRef(0);
  const [trimPreviewError,setTrimPreviewError]=useState("");
  const [videoTrimStart,setVideoTrimStart]=useState(0);
  const [videoTrimLength,setVideoTrimLength]=useState(60);
  async function getVideoForPublishing(){
    if(!uploadFile)throw new Error("No hay video para publicar.");
    const info=await readPostVideoDuration(uploadFile,true);
    const duration=info.duration;
    const optimize=uploadFile.size>50*1024*1024 || Math.min(info.width,info.height)>1080 || Math.max(info.width,info.height)>1920;
    const start=Math.min(Math.max(0,videoTrimStart),Math.max(0,duration-1));
    const length=Math.min(60,videoTrimLength, duration-start);
    const decorated=postStickers.length>0||videoTexts.some(t=>t.text.trim());
    if(!decorated && !optimize && start===0 && duration<=60 && length>=duration)return uploadFile;
    setPublishStage(uiText(appLanguage,"Optimizando video…","Optimizing video…"));
    const [{FFmpeg},{fetchFile,toBlobURL}]=await Promise.all([import("@ffmpeg/ffmpeg"),import("@ffmpeg/util")]);
    const ffmpeg=new FFmpeg();
    try{
      const base="https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";
      await ffmpeg.load({coreURL:await toBlobURL(`${base}/ffmpeg-core.js`,"text/javascript"),wasmURL:await toBlobURL(`${base}/ffmpeg-core.wasm`,"application/wasm")});
      await ffmpeg.writeFile("source-video",await fetchFile(uploadFile));
      let overlayArgs=null;
      if(decorated){
        const factor=Math.min(1,(info.width>=info.height?1920:1080)/info.width,(info.width>=info.height?1080:1920)/info.height);
        const c=document.createElement("canvas");c.width=Math.max(2,Math.floor(info.width*factor/2)*2);c.height=Math.max(2,Math.floor(info.height*factor/2)*2);
        const ctx=c.getContext("2d");
        for(const item of postStickers){
          const img=await new Promise((resolve,reject)=>{const im=new Image();im.crossOrigin="anonymous";im.onload=()=>resolve(im);im.onerror=()=>reject(new Error("Sticker could not load"));im.src=supabase.storage.from("rivyza-stickers").getPublicUrl(item.file).data.publicUrl;});
          const w=c.width*item.size/100,h=w*img.naturalHeight/img.naturalWidth;
          ctx.save();ctx.translate(c.width*item.x/100,c.height*item.y/100);ctx.rotate((item.rotation||0)*Math.PI/180);ctx.scale(item.flipX?-1:1,1);ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
        }
        for(const item of videoTexts){if(!item.text.trim())continue;ctx.save();ctx.translate(c.width*item.x/100,c.height*item.y/100);ctx.rotate(item.rotation*Math.PI/180);ctx.font="700 "+(c.width*item.size/100)+"px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=item.color;ctx.strokeStyle="#000";ctx.lineWidth=Math.max(2,c.width*.003);ctx.strokeText(item.text,0,0);ctx.fillText(item.text,0,0);ctx.restore();}
        const png=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error("Overlay export failed")),"image/png"));
        await ffmpeg.writeFile("overlay.png",await fetchFile(png));
        overlayArgs=["-i","overlay.png","-filter_complex",`[0:v]scale=${c.width}:${c.height}[v];[v][1:v]overlay=0:0:repeatlast=1[out]`,"-map","[out]","-map","0:a:0?"];
      }
      const plainArgs=["-map","0:v:0","-map","0:a:0?","-vf","scale=w=trunc(iw*min(1\\,min(if(gte(iw\\,ih)\\,1920\\,1080)/iw\\,if(gte(iw\\,ih)\\,1080\\,1920)/ih))/2)*2:h=trunc(ih*min(1\\,min(if(gte(iw\\,ih)\\,1920\\,1080)/iw\\,if(gte(iw\\,ih)\\,1080\\,1920)/ih))/2)*2"];
      const code=await ffmpeg.exec(["-ss",String(start),"-i","source-video",...(overlayArgs||plainArgs),"-t",String(length),"-c:v","libx264","-preset","ultrafast","-crf","21","-maxrate","5M","-bufsize","10M","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-movflags","+faststart","trimmed.mp4"]);
      if(code!==0)throw new Error(uiText(appLanguage,"No se pudo recortar el video.","Could not trim video."));
      const bytes=await ffmpeg.readFile("trimmed.mp4");
      const file=new File([bytes],"trimmed.mp4",{type:"video/mp4"});
      if(await readPostVideoDuration(file)>60.05)throw new Error(uiText(appLanguage,"Selecciona un fragmento un poco más corto.","Please select a shorter clip."));
      return file;
    }finally{ffmpeg.terminate();}
  }

  function readPostVideoDuration(file,withDimensions=false){
    return new Promise((resolve,reject)=>{
      const video=document.createElement("video");
      const url=URL.createObjectURL(file);
      let done=false;
      const finish=(duration)=>{
        if(done)return;done=true;clearTimeout(timer);
        video.onloadedmetadata=null;video.onerror=null;video.ondurationchange=null;
        const dimensions={duration,width:video.videoWidth,height:video.videoHeight};
        video.removeAttribute("src");video.load();URL.revokeObjectURL(url);
        if(duration>0)resolve(withDimensions?dimensions:duration);else reject(new Error(uiText(appLanguage,"No se pudo verificar la duración del video.","Unable to verify video duration.")));
      };
      const check=()=>{if(Number.isFinite(video.duration)&&video.duration>0)finish(video.duration);};
      const timer=setTimeout(()=>finish(0),15000);
      video.preload="metadata";video.onloadedmetadata=check;video.ondurationchange=check;video.onerror=()=>finish(0);video.src=url;
    });
  }

  const [originalVolume,setOriginalVolume]=useState(50);
  const [musicVolume,setMusicVolume]=useState(50);
  const editorMusicRef=useRef(null);
  const editorVideoRef=useRef(null);
  const editorMixRef=useRef(null);
  const musicPreviewRef=useRef(false);
  const musicDragRef=useRef(null);
  const [publishStage,setPublishStage]=useState("");
  const [uploadVisibility,setUploadVisibility]=useState("public");
  const [uploadingPost,setUploadingPost]=useState(false);
  const [uploadMessage,setUploadMessage]=useState("");
  const [cameraMode,setCameraMode]=useState("photo");
  const [cameraPanelCollapsed,setCameraPanelCollapsed]=useState(false);
  const cameraPanelTouchStartY=useRef(null);
  const [cameraFacing,setCameraFacing]=useState("user");
  const [cameraStream,setCameraStream]=useState(null);
  const [cameraError,setCameraError]=useState("");
  // v3.62: ajustes reales de imagen para fotos y videos; no simula geometría facial.
  const [cameraEffectsOpen,setCameraEffectsOpen]=useState(false);
  const [cameraEffectsTab,setCameraEffectsTab]=useState("filters");
  const [cameraTone,setCameraTone]=useState('natural');
  const [cameraToneIntensity,setCameraToneIntensity]=useState(100);
  const [cameraLight,setCameraLight]=useState(0);
  const [cameraSoft,setCameraSoft]=useState(0);
  const cameraEffectsRef=useRef({tone:'natural',intensity:100,light:0,soft:0});
  const cameraProcessedRef=useRef(null);
  const cameraProcessingRef=useRef(null);
  // DeepAR solo para la cámara de publicaciones; nunca se usa en LiveRoom.
  const deepARRef=useRef(null);
  const deepARContainerRef=useRef(null);
  const deepARBusyRef=useRef(false);
  const deepARRequestRef=useRef(0);
  const [deepAREffect,setDeepAREffect]=useState(null);
  const [makeupLayerOn,setMakeupLayerOn]=useState(false);
  const [eyesLayer,setEyesLayer]=useState(null);
  const makeupLayerRef=useRef(false);
  const eyesLayerRef=useRef(null);
  const makeupRestoreAttemptRef=useRef(false);
  const [deepARBusy,setDeepARBusy]=useState(false);
  const [deepARError,setDeepARError]=useState("");
  // Evitar que una promesa de DeepAR deje la interfaz en «Cargando» indefinidamente.
  function deepARWithTimeout(promise,ms=15000){
    let timer;
    return Promise.race([
      promise,
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("DEEPAR_TIMEOUT")),ms);})
    ]).finally(()=>clearTimeout(timer));
  }
  function resetDeepAREngine(){
    const engine=deepARRef.current;
    deepARRef.current=null;
    if(engine){try{engine.shutdown();}catch(e){console.warn("DeepAR shutdown:",e);}}
    setDeepAREffect(null);
    setMakeupLayerOn(false);makeupLayerRef.current=false;
    setEyesLayer(null);eyesLayerRef.current=null;
  }
  async function removeDeepAREffect(){
    if(deepARBusyRef.current)return;
    const engine=deepARRef.current;
    if(engine){try{await deepARWithTimeout(Promise.resolve().then(()=>engine.clearEffect()),8000);await deepARWithTimeout(Promise.resolve().then(()=>engine.clearEffect(1)),8000);}catch(e){resetDeepAREngine();}}
    setDeepAREffect(null);setDeepARError("");
    setMakeupLayerOn(false);makeupLayerRef.current=false;setEyesLayer(null);eyesLayerRef.current=null;
  }
  // Un único botón para volver a la cámara original, sin efectos ni ajustes.
  async function clearAllCameraEffects(){
    if(deepARBusyRef.current || recording || cameraSegmentSaving)return;
    await removeDeepAREffect();
    makeupRestoreAttemptRef.current=true;
    if(user?.id){try{localStorage.removeItem(`rivyza-saved-makeup:${user.id}`);}catch{}}
    setCameraTone('natural');
    setCameraToneIntensity(100);
    setCameraLight(0);
    setCameraSoft(0);
    cameraEffectsRef.current={tone:'natural',intensity:100,light:0,soft:0};
  }
  // Modo estable: un solo efecto DeepAR a la vez. Eyes 1–9 vuelven a usar el slot 0.
  async function chooseDeepAREffect(effect){
    if(deepARBusyRef.current || recording || cameraSegmentSaving)return;
    if(!effect){await removeDeepAREffect();return;}
    const isEyes=/^ojos-[1-9]$/.test(effect.id);
    if(deepAREffect===effect.id){
      await removeDeepAREffect();
      return;
    }
    const video=cameraVideoRef.current;
    const holder=deepARContainerRef.current;
    if(!video || !holder || !cameraStream){setDeepARError(t("Abre la cámara primero."));return;}
    const license=process.env.NEXT_PUBLIC_DEEPAR_LICENSE_KEY;
    if(!license){setDeepARError(t("Falta NEXT_PUBLIC_DEEPAR_LICENSE_KEY en Vercel."));return;}
    const request=++deepARRequestRef.current;
    deepARBusyRef.current=true;setDeepARBusy(true);setDeepARError("");
    try{
      if(!deepARRef.current){
        const deepar=await deepARWithTimeout(import('deepar'),15000);
        if(request!==deepARRequestRef.current || !holder.isConnected)throw new Error("La cámara se cerró.");
        const initialization=deepar.initialize({licenseKey:license,previewElement:holder,additionalOptions:{cameraConfig:{disableDefaultCamera:true}}});
        initialization.then(engine=>{if(request!==deepARRequestRef.current || !holder.isConnected){try{engine.shutdown();}catch(e){}}}).catch(()=>{});
        const engine=await deepARWithTimeout(initialization,15000);
        if(request!==deepARRequestRef.current || !holder.isConnected){try{engine.shutdown();}catch(e){}throw new Error("La cámara se cerró.");}
        deepARRef.current=engine;
        engine.setVideoElement(video,cameraFacing==="user");
      }
      // Limpiar el slot adicional de la prueba de capas y usar el slot principal.
      await deepARWithTimeout(Promise.resolve().then(()=>deepARRef.current.clearEffect(1)),8000);
      await deepARWithTimeout(Promise.resolve().then(()=>deepARRef.current.switchEffect(effect.url,0)),15000);
      if(request===deepARRequestRef.current){
        setDeepAREffect(effect.id);
        makeupLayerRef.current=false;setMakeupLayerOn(false);
        eyesLayerRef.current=isEyes?effect.id:null;setEyesLayer(isEyes?effect.id:null);

      }
    }catch(e){
      console.error("DeepAR:",e);
      resetDeepAREngine();
      if(request===deepARRequestRef.current)setDeepARError(e?.message==="DEEPAR_TIMEOUT"?t("El efecto tardó demasiado. Selecciona otro efecto o inténtalo de nuevo."):t("No se pudo cargar este efecto. Inténtalo de nuevo."));
    }finally{
      if(request===deepARRequestRef.current){deepARBusyRef.current=false;setDeepARBusy(false);}
    }
  }

  // La distorsión es temporal: siempre inicia en cero al abrir la cámara.
  useEffect(()=>{
    if(!uploadOpen)return;
    cameraEffectsRef.current={...cameraEffectsRef.current,soft:0};
    setCameraSoft(0);
  },[uploadOpen]);
  useEffect(()=>{
    cameraEffectsRef.current={tone:cameraTone,intensity:cameraToneIntensity,light:cameraLight,soft:cameraSoft};
    if(!user?.id)return;
    try{localStorage.setItem(`rivyza-camera-effects:${user.id}`,JSON.stringify({intensity:cameraToneIntensity,light:cameraLight}));}catch{}
  },[cameraTone,cameraToneIntensity,cameraLight,cameraSoft,user?.id]);
  useEffect(()=>{
    if(!user?.id)return;
    try{
      const saved=JSON.parse(localStorage.getItem(`rivyza-camera-effects:${user.id}`)||'null');
      if(saved){setCameraToneIntensity(Math.max(0,Math.min(100,saved.intensity===undefined?100:Number(saved.intensity)||0)));setCameraLight(Math.max(-30,Math.min(30,Number(saved.light)||0)));}
    }catch{}
  },[user?.id]);
  function cameraFilterValue(){
    const {tone,intensity=100,light,soft}=cameraEffectsRef.current;
    const strength=intensity/100;
    const tones={natural:'',warm:`sepia(${.18*strength}) saturate(${1+.12*strength})`,cool:`hue-rotate(${12*strength}deg) saturate(${1+.06*strength})`,vivid:`saturate(${1+.45*strength}) contrast(${1+.08*strength})`,mono:`grayscale(${strength})`};
    return `${tones[tone]||''} brightness(${Math.max(.7,1+light/100)}) blur(${soft/30*.65}px)`;
  }
  // Pixel-based effects: iOS Safari may ignore ctx.filter when exporting video.
  // This path applies all color presets and lighting to the actual recorded pixels.
  function paintCameraEffects(ctx,video,dx,dy,dw,dh){
    const {tone,intensity=100,light,soft}=cameraEffectsRef.current;
    const strength=intensity/100;
    ctx.filter='none';
    ctx.drawImage(video,dx,dy,dw,dh);
    const frame=ctx.getImageData(dx,dy,dw,dh);
    const px=frame.data;
    const brightness=Math.max(.7,1+light/100);
    for(let i=0;i<px.length;i+=4){
      let r=px[i],g=px[i+1],b=px[i+2];
      if(tone==='mono'){
        r=g=b=.2126*r+.7152*g+.0722*b;
      }else if(tone==='warm'){
        const nr=.947*r+.045*g+.008*b;
        const ng=.025*r+.960*g+.015*b;
        const nb=.020*r+.085*g+.895*b;
        r=nr*1.045;g=ng;b=nb*.96;
      }else if(tone==='cool'){
        r=r*.94;g=g*1.012;b=b*1.095+3;
      }else if(tone==='vivid'){
        const gray=.2126*r+.7152*g+.0722*b;
        r=(gray+(r-gray)*1.45-128)*1.08+128;
        g=(gray+(g-gray)*1.45-128)*1.08+128;
        b=(gray+(b-gray)*1.45-128)*1.08+128;
      }
      px[i]=Math.max(0,Math.min(255,Math.round((px[i]+(r-px[i])*strength)*brightness)));
      px[i+1]=Math.max(0,Math.min(255,Math.round((px[i+1]+(g-px[i+1])*strength)*brightness)));
      px[i+2]=Math.max(0,Math.min(255,Math.round((px[i+2]+(b-px[i+2])*strength)*brightness)));
    }
    ctx.putImageData(frame,dx,dy);
    // Gentle overall softening (not face-aware beauty retouch).
    // Downscale and blend, independent of unsupported canvas blur filters.
    if(soft>0){
      const helper=ctx.canvas._rivyzaSoftCanvas||(ctx.canvas._rivyzaSoftCanvas=document.createElement('canvas'));
      const factor=soft>=20?0.48:0.72;
      helper.width=Math.max(1,Math.round(dw*factor));
      helper.height=Math.max(1,Math.round(dh*factor));
      const hctx=helper.getContext('2d',{alpha:false});
      if(hctx){
        hctx.drawImage(ctx.canvas,dx,dy,dw,dh,0,0,helper.width,helper.height);
        ctx.save();ctx.globalAlpha=(soft/30)*.28;ctx.imageSmoothingEnabled=true;
        ctx.drawImage(helper,0,0,helper.width,helper.height,dx,dy,dw,dh);
        ctx.restore();
      }
    }
  }
  function stopCameraProcessing(){
    const state=cameraProcessingRef.current;
    if(state){cancelAnimationFrame(state.raf);state.stream?.getVideoTracks().forEach(t=>t.stop());}
    cameraProcessingRef.current=null;
    cameraProcessedRef.current=null;
  }
  function cameraRecordingStream(){
    const source=cameraStream;
    const video=deepAREffect && deepARRef.current?.getCanvas?.() || cameraVideoRef.current;
    if(!source||!video||!cameraEffectsRef.current)return source;
    if(typeof HTMLCanvasElement.prototype.captureStream!=="function")throw new Error("Este navegador no permite grabar los efectos en video. No se grabará sin el filtro.");
    if(cameraProcessedRef.current)return cameraProcessedRef.current;
    const canvas=document.createElement('canvas');
    canvas.width=Math.min(720,video.videoWidth||720);
    canvas.height=Math.round(canvas.width*(video.videoHeight||1280)/(video.videoWidth||720));
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw new Error("No se pudo preparar el video con efectos.");
    const state={raf:0,stream:null};
    const draw=()=>{
      if(video instanceof HTMLCanvasElement || video.readyState>=2){
        ctx.save();
        const effects=cameraEffectsRef.current;
        paintCameraEffects(ctx,video,0,0,canvas.width,canvas.height);
        ctx.restore();
      }
      state.raf=requestAnimationFrame(draw);
    };
    draw();
    const processed=canvas.captureStream(24);
    if(!processed.getVideoTracks().length)throw new Error("No se pudo crear el video con efectos.");
    const combined=new MediaStream([...processed.getVideoTracks(),...source.getAudioTracks()]);
    state.stream=processed;
    cameraProcessingRef.current=state;
    cameraProcessedRef.current=combined;
    return combined;
  }

  const [recording,setRecording]=useState(false);
  const [recordPaused,setRecordPaused]=useState(false);
  const recordElapsedRef=useRef(0);
  const recordStartedAtRef=useRef(0);
  const cameraMusicRef=useRef(null);
  const [recordSeconds,setRecordSeconds]=useState(0);
  const [recordLimit,setRecordLimit]=useState(60);
  const cameraVideoRef=useRef(null);
  const [cameraZoom,setCameraZoom]=useState(1);
  const [cameraZoomRange,setCameraZoomRange]=useState(null);
  const cameraZoomGestureRef=useRef(null);
  const cameraZoomTrackRef=useRef(null);
  const mediaRecorderRef=useRef(null);
  const recordedChunksRef=useRef([]);
  const cameraSegmentsRef=useRef([]);
  const cameraSegmentStartRef=useRef(0);
  const [cameraSegmentCount,setCameraSegmentCount]=useState(0);
  const [cameraSegmentBoundaries,setCameraSegmentBoundaries]=useState([]);
  const [cameraExporting,setCameraExporting]=useState(false);
  const cameraFinishRef=useRef(false);
  const cameraDeletePendingRef=useRef(false);
  const cameraSegmentDurationRef=useRef(0);
  const [cameraSegmentSaving,setCameraSegmentSaving]=useState(false);
  const cameraSegmentSavingRef=useRef(false);
  const recordTimerRef=useRef(null);
  const [message,setMessage]=useState("");
  const [saving,setSaving]=useState(false);

  const [cropOpen,setCropOpen]=useState(false);
  const [cropSrc,setCropSrc]=useState("");
  const [crop,setCrop]=useState({x:0,y:0});
  const [zoom,setZoom]=useState(1);
  const [croppedPixels,setCroppedPixels]=useState(null);
  const [uploadingAvatar,setUploadingAvatar]=useState(false);

  function chooseCameraMode(mode,limit=null){
    if(mode==="photo")setReactionSourceId(null);
    setCameraMode(mode);
    setUploadType(mode==="photo"?"photo":"video");
    if(limit)setRecordLimit(limit);
    setCameraPanelCollapsed(true);
  }

  function cameraPanelTouchStart(e){
    cameraPanelTouchStartY.current=e.touches?.[0]?.clientY ?? null;
  }

  function cameraPanelTouchEnd(e){
    const start=cameraPanelTouchStartY.current;
    const end=e.changedTouches?.[0]?.clientY;
    cameraPanelTouchStartY.current=null;
    if(start==null || end==null)return;
    const dy=end-start;
    if(dy < -35)setCameraPanelCollapsed(false);
    if(dy > 35)setCameraPanelCollapsed(true);
  }

  const loadProfile=useCallback(async(currentUser)=>{
    if(!supabase||!currentUser)return null;

    const {data,error}=await supabase
      .from("profiles")
      .select("*")
      .eq("id",currentUser.id)
      .maybeSingle();

    if(error){
      console.error("Profile load error:",error);
      return null;
    }

    if(data){
      setProfile(data);
      setUsername(data.username||"");
      setDisplayName(data.display_name||"");
      setBio(data.bio||"");
      setAvatarUrl(data.avatar_url||currentUser.user_metadata?.avatar_url||currentUser.user_metadata?.picture||"");
      setWebsiteUrl(data.website_url||"");
      setYoutubeUrl(data.youtube_url||"");
      setInstagramUrl(data.instagram_url||"");
      setFacebookUrl(data.facebook_url||"");
      setCountryCode(data.country_code||"");
      setCountryName(data.country_name||"");
      setShowCountry(data.show_country!==false);
      return data;
    }

    setProfile(null);
    setUsername("");
    setDisplayName(currentUser.user_metadata?.full_name||currentUser.user_metadata?.name||"");
    setBio("");
    setAvatarUrl(currentUser.user_metadata?.avatar_url||currentUser.user_metadata?.picture||"");
    setWebsiteUrl("");
    setYoutubeUrl("");
    setInstagramUrl("");
    setFacebookUrl("");
    setCountryCode("");
    setCountryName("");
    setShowCountry(true);
    return null;
  },[supabase]);

  // Contadores reales desde Supabase, sin depender de abrir la hoja de comentarios.
  async function getCommentCounts(postIds){
    const ids=[...new Set((postIds||[]).filter(Boolean))];
    if(!supabase||!ids.length)return {};
    const counts={};
    // Procesar por lotes para evitar solicitudes demasiado grandes.
    for(let i=0;i<ids.length;i+=80){
      const {data,error}=await supabase.from("post_comments").select("post_id").in("post_id",ids.slice(i,i+80));
      if(error){console.warn("Comment counts:",error);return null;}
      (data||[]).forEach(row=>{counts[row.post_id]=(counts[row.post_id]||0)+1;});
    }
    return counts;
  }
  async function getLikeStats(postIds){
    const ids=[...new Set(postIds.filter(Boolean))];
    const counts={}, mine=new Set();
    for(let i=0;i<ids.length;i+=12){
      const batch=ids.slice(i,i+12);
      const [results,own]=await Promise.all([
        Promise.all(batch.map(id=>supabase.rpc("get_post_like_count",{target_post_id:id}))),
        supabase.from("post_likes").select("post_id").eq("user_id",user.id).in("post_id",batch)
      ]);
      if(own.error||results.some(r=>r.error||r.data==null))return null;
      batch.forEach((id,j)=>{counts[id]=Number(results[j].data)||0;});
      (own.data||[]).forEach(r=>mine.add(r.post_id));
    }
    return {counts,mine};
  }
  function syncLike(postId,count,mine){
    const apply=rows=>rows.map(p=>p.id===postId?{...p,like_count:count,liked_by_me:mine}:p);
    setFeedPosts(apply);setProfilePosts(apply);setViewedProfilePosts(apply);
    if(liveDataRef.current.selectedPost?.id===postId){setPostLikeCount(count);setPostLiked(mine);}
  }
  function profileLikeBadge(post){
    return <span style={{position:"absolute",right:4,bottom:4,zIndex:2,display:"inline-flex",alignItems:"center",gap:3,padding:"2px 5px",borderRadius:4,background:"rgba(0,0,0,.55)",color:"white",fontSize:11,lineHeight:"14px",pointerEvents:"none"}}><Heart size={12} fill="#ff4389" color="#ff4389"/><span>{Number(post.like_count||0).toLocaleString("en-US")}</span></span>;
  }
  function syncCommentCount(postId,count){
    setFeedPosts(rows=>rows.map(row=>row.id===postId?{...row,comment_count:count}:row));
    setProfilePosts(rows=>rows.map(row=>row.id===postId?{...row,comment_count:count}:row));
    setViewedProfilePosts(rows=>rows.map(row=>row.id===postId?{...row,comment_count:count}:row));
    setSelectedPost(row=>row?.id===postId?{...row,comment_count:count}:row);
  }
  async function openCommentAuthor(author){
    if(!author?.id)return;
    setCommentsOpen(false);
    setSelectedPost(null);
    await openUserProfile(author);
  }

  async function loadProfilePosts(){
    if(!supabase || !user?.id)return;

    const {data,error}=await supabase
      .from("posts")
      .select("*")
      .eq("user_id",user.id)
      .order("created_at",{ascending:false});

    if(error){
      console.error("Profile posts load error:",error);
      return;
    }

    const sorted=[...(data||[])].sort((a,b)=>{
      const ap=a.pinned_position ?? 99;
      const bp=b.pinned_position ?? 99;
      if(ap!==bp)return ap-bp;
      return new Date(b.created_at)-new Date(a.created_at);
    });

    const [counts,likes]=await Promise.all([getCommentCounts(sorted.map(p=>p.id)),getLikeStats(sorted.map(p=>p.id))]);
    setProfilePosts(sorted.map(p=>({...p,like_count:likes?.counts[p.id]??p.like_count,liked_by_me:likes?.mine.has(p.id)??p.liked_by_me,creator:{username:profile?.username,display_name:profile?.display_name},comment_count:counts===null?Number(p.comment_count||0):(counts[p.id]||0)})));
  }

  const [favoriteState,setFavoriteState]=useState({owner:null,ids:[],ready:false});
  const [favoritePosts,setFavoritePosts]=useState([]);
  const [favoriteLoading,setFavoriteLoading]=useState(false);
  const [favoriteError,setFavoriteError]=useState("");
  const favoriteBusy=useRef(new Set());
  const favoriteOwner=useRef(user?.id);
  favoriteOwner.current=user?.id;
  const favoriteIds=favoriteState.owner===user?.id?favoriteState.ids:[];
  useEffect(()=>{
    let active=true;
    const owner=user?.id;
    setFavoriteState({owner,ids:[],ready:false});
    setFavoritePosts([]);
    if(!supabase||!owner)return;
    (async()=>{
      try{
        const ids=[];
        for(let offset=0;;offset+=500){
          const {data,error}=await supabase.from("rivyza_favorites").select("post_id").eq("user_id",owner).order("created_at",{ascending:false}).order("post_id").range(offset,offset+499);
          if(error)throw error;
          ids.push(...(data||[]).map(x=>x.post_id));
          if(!data||data.length<500)break;
        }
        if(active)setFavoriteState({owner,ids,ready:true});
      }catch(e){if(active)setFavoriteError(uiText(appLanguage,"No se pudieron cargar tus favoritos.","Could not load favorites."));}
    })();
    return()=>{active=false;};
  },[supabase,user?.id]);
  useEffect(()=>{
    if(view!=="publicProfile"||profileTab!=="favorites"||!favoriteState.ready||favoriteState.owner!==user?.id)return;
    let active=true;
    setFavoriteLoading(true);setFavoriteError("");
    (async()=>{
      try{
        const posts=[];
        for(let i=0;i<favoriteIds.length;i+=100){
          const {data,error}=await supabase.from("posts").select("*").in("id",favoriteIds.slice(i,i+100));
          if(error)throw error;
          posts.push(...(data||[]));
        }
        const byId=new Map(posts.map(p=>[p.id,p]));
        if(active)setFavoritePosts(favoriteIds.map(id=>byId.get(id)).filter(Boolean));
      }catch(e){if(active)setFavoriteError(uiText(appLanguage,"No se pudieron cargar tus favoritos.","Could not load favorites."));}
      finally{if(active)setFavoriteLoading(false);}
    })();
    return()=>{active=false;};
  },[view,profileTab,favoriteState,user?.id,supabase]);
  async function toggleFavorite(post){
    const owner=user?.id;
    if(!supabase||!owner||!post?.id||post.user_id===owner||!favoriteState.ready||favoriteState.owner!==owner)return;
    const key=owner+":"+post.id;
    if(favoriteBusy.current.has(key))return;
    favoriteBusy.current.add(key);
    const saved=favoriteIds.includes(post.id);
    try{
      const q=supabase.from("rivyza_favorites");
      const {error}=saved?await q.delete().eq("user_id",owner).eq("post_id",post.id):await q.insert({user_id:owner,post_id:post.id});
      if(error)throw error;
      rememberDiscovery(owner,post,"saved",!saved);
      if(favoriteOwner.current===owner)setFavoriteState(s=>s.owner!==owner?s:{...s,ids:saved?s.ids.filter(id=>id!==post.id):[post.id,...s.ids.filter(id=>id!==post.id)]});
    }catch(e){if(favoriteOwner.current===owner)alert(uiText(appLanguage,"No se pudo actualizar favoritos. Intenta nuevamente.","Could not update favorites. Try again."));}
    finally{favoriteBusy.current.delete(key);}
  }
  function favoriteButton(post,detail=false){
    if(!user?.id||!post?.id||post.user_id===user.id)return null;
    const saved=favoriteIds.includes(post.id);
    const label=saved?uiText(appLanguage,"Quitar favorito","Remove favorite"):uiText(appLanguage,"Guardar favorito","Save favorite");
    return <button type="button" aria-label={label} title={label} aria-pressed={saved} disabled={!favoriteState.ready||favoriteState.owner!==user.id} onClick={e=>{e.stopPropagation();toggleFavorite(post);}}><Bookmark size={detail?23:undefined} fill={saved?"#FFD43B":"none"} color={saved?"#FFD43B":"currentColor"}/><span>{uiText(appLanguage,"Favoritos","Favorites")}</span></button>;
  }

  async function loadMyLikedPosts(){
    if(!supabase||!user?.id)return;
    setLikedPostsLoading(true);setLikedPostsError("");
    try{
      const {data:likes,error}=await supabase.from("post_likes").select("post_id,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(500);
      if(error)throw error;
      const ids=[...new Set((likes||[]).map(x=>x.post_id).filter(Boolean))];
      if(!ids.length){setLikedPosts([]);return;}
      const posts=[];
      for(let i=0;i<ids.length;i+=100){
        const {data,error:pe}=await supabase.from("posts").select("*").in("id",ids.slice(i,i+100));
        if(pe)throw pe;
        posts.push(...(data||[]));
      }
      const byId=new Map(posts.map(post=>[post.id,post]));
      // Posts may have been deleted or made private since the like was recorded.
      setLikedPosts(ids.map(id=>byId.get(id)).filter(post=>post&&(post.user_id===user.id||post.visibility==="public")));
    }catch(e){console.error("Liked posts error",e);setLikedPostsError(t("No se pudieron cargar tus me gusta."));}
    finally{setLikedPostsLoading(false);}
  }
  useEffect(()=>{if(view==="publicProfile"&&profileTab==="likes"&&user?.id)loadMyLikedPosts();},[view,profileTab,user?.id]);

  async function loadProfileLikeCount(profileId,{own=false}={}){
    if(!supabase || !profileId)return;
    try{
      const {data,error}=await supabase.rpc("get_profile_like_count",{target_profile_id:profileId});
      if(error)throw error;
      if(own)setOwnLikesCount(Number(data)||0);
      else setViewedLikesCount(Number(data)||0);
    }catch(e){console.warn("Profile likes todavía no configurados:",e);}
  }

  async function openPostLikers(){
    if(!selectedPost || selectedPost.user_id!==user?.id || !supabase)return;
    setLikersOpen(true);
    setLikersLoading(true);
    setLikersRows([]);
    try{
      const {data:likes,error}=await supabase.from("post_likes").select("user_id,created_at").eq("post_id",selectedPost.id).order("created_at",{ascending:false});
      if(error)throw error;
      const ids=[...new Set((likes||[]).map(x=>x.user_id))];
      if(!ids.length){setLikersRows([]);return;}
      const {data:people,error:pe}=await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",ids);
      if(pe)throw pe;
      const map=new Map((people||[]).map(x=>[x.id,x]));
      setLikersRows(ids.map(id=>map.get(id)).filter(Boolean));
    }catch(e){console.error("Likers load error:",e);setLikersRows([]);}
    finally{setLikersLoading(false);}
  }

  async function loadFollowCounts(profileId,{own=false}={}){
    if(!supabase || !profileId)return;
    const [{count:followers,error:fe},{count:following,error:fge}]=await Promise.all([
      supabase.from("follows").select("*",{count:"exact",head:true}).eq("following_id",profileId),
      supabase.from("follows").select("*",{count:"exact",head:true}).eq("follower_id",profileId)
    ]);
    if(fe||fge){ console.error("Follow count error:",fe||fge); return; }
    if(own){ setOwnFollowersCount(followers||0); setOwnFollowingCount(following||0); }
    else { setViewedFollowersCount(followers||0); setViewedFollowingCount(following||0); }
  }

  async function loadFollowingState(profileId){
    if(!supabase || !user?.id || !profileId || profileId===user.id){setIsFollowingViewed(false);return;}
    const {data,error}=await supabase.from("follows").select("follower_id")
      .eq("follower_id",user.id).eq("following_id",profileId).maybeSingle();
    if(error){console.error("Follow state error:",error);setIsFollowingViewed(false);return;}
    setIsFollowingViewed(!!data);
  }

  async function toggleFollowViewed(){
    if(viewedProfile?.id && blockedUsers.includes(viewedProfile.id)){alert(t("Desbloquea esta cuenta antes de seguirla."));return;}
    if(!supabase || !user?.id || !viewedProfile?.id || viewedProfile.id===user.id || followBusy)return;
    setFollowBusy(true);
    try{
      if(isFollowingViewed){
        const {error}=await supabase.from("follows").delete()
          .eq("follower_id",user.id).eq("following_id",viewedProfile.id);
        if(error)throw error;
        setIsFollowingViewed(false);
        setQuickFollowIds(prev=>new Set([...(prev||[])].filter(id=>id!==viewedProfile.id)));
      }else{
        const {error}=await supabase.from("follows")
          .insert({follower_id:user.id,following_id:viewedProfile.id});
        if(error)throw error;
        setIsFollowingViewed(true);
        setQuickFollowIds(prev=>new Set([...(prev||[]),viewedProfile.id]));
      }
      await Promise.all([loadFollowCounts(viewedProfile.id),loadFollowCounts(user.id,{own:true})]);
    }catch(e){
      console.error("Follow action error:",e);
      setPostActionMessage(t("No se pudo actualizar. Verifica que ejecutaste el SQL v13.9."));
    }finally{setFollowBusy(false);}
  }

  async function unfollowFromList(person){
    if(!supabase || !user?.id || !person?.id)return;
    const ok=window.confirm(`¿Dejar de seguir a ${person.display_name||person.username||"este usuario"}?`);
    if(!ok)return;
    try{
      const {error}=await supabase.from("follows").delete()
        .eq("follower_id",user.id).eq("following_id",person.id);
      if(error)throw error;
      setSocialListRows(rows=>rows.filter(row=>row.id!==person.id));
      await loadFollowCounts(user.id,{own:true});
      if(viewedProfile?.id===person.id){
        setIsFollowingViewed(false);
        await loadFollowCounts(person.id);
      }
    }catch(e){
      console.error("Unfollow list error:",e);
      setPostActionMessage(t("No se pudo dejar de seguir a esta persona."));
    }
  }

  async function loadConnections(){
    if(!supabase || !user?.id)return;
    setConnectionsLoading(true);
    try{
      const [{data:out,error:oe},{data:incoming,error:ie}]=await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id",user.id),
        supabase.from("follows").select("follower_id").eq("following_id",user.id)
      ]);
      if(oe||ie)throw oe||ie;
      const outIds=new Set((out||[]).map(x=>x.following_id));
      const inIds=new Set((incoming||[]).map(x=>x.follower_id));
      const ids=[...new Set([...outIds,...inIds])].filter(id=>id&&id!==user.id);
      if(!ids.length){setConnectionsRows([]);return;}
      const {data,error}=await supabase.from("profiles").select("id,username,display_name,avatar_url,bio").in("id",ids);
      if(error)throw error;
      setConnectionsRows((data||[]).map(p=>({...p,i_follow:outIds.has(p.id),follows_me:inIds.has(p.id)})).sort((a,b)=>Number(b.i_follow&&b.follows_me)-Number(a.i_follow&&a.follows_me)));
    }catch(e){console.error("Connections error:",e);}
    finally{setConnectionsLoading(false);}
  }
  async function followFromConnections(person){
    if(!supabase||!user?.id||!person?.id)return;
    const {error}=await supabase.from("follows").insert({follower_id:user.id,following_id:person.id});
    if(error){console.error("Follow connection error:",error);return;}
    setConnectionsRows(rows=>rows.map(p=>p.id===person.id?{...p,i_follow:true}:p));
    setCommunityRows(rows=>rows.map(p=>p.id===person.id?{...p,i_follow:true}:p));
    loadFollowCounts(user.id,{own:true});
  }
  async function loadCommunity(){
    if(!supabase||!user?.id||!canCommunity)return;
    const owner=user.id;
    setCommunityLoading(true);
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session||session.user.id!==owner||communityOwnerRef.current!==owner)return;
      const people=[];let offset=0;
      // The full directory is now checked by a server endpoint against the
      // existing single owner role on every page. It is not loaded for viewers.
      while(offset!==null){
        const res=await fetch("/api/community-directory?offset="+offset,{headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
        if(!res.ok)throw Error("No autorizado");
        const page=await res.json();
        if(communityOwnerRef.current!==owner)return;
        people.push(...(page.people||[]));offset=page.nextOffset;
      }
      const [{data:out,error:oe},{data:incoming,error:ie}]=await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id",owner),
        supabase.from("follows").select("follower_id").eq("following_id",owner)
      ]);
      if(oe||ie)throw oe||ie;
      if(communityOwnerRef.current!==owner)return;
      const outIds=new Set((out||[]).map(x=>x.following_id)),inIds=new Set((incoming||[]).map(x=>x.follower_id));
      setCommunityRows(people.filter(p=>p.id!==owner).map(p=>({...p,i_follow:outIds.has(p.id),follows_me:inIds.has(p.id)})));
    }catch(e){if(communityOwnerRef.current===owner)setCommunityRows([]);}
    finally{if(communityOwnerRef.current===owner)setCommunityLoading(false);}
  }
  function openConnections(){setConnectionsSearch("");setConnectionsTab("mine");setView("connections");loadConnections();}

  useEffect(()=>{
    if(!supabase||!user?.id)return;
    let alive=true;
    supabase.from("rivyza_community_preferences").select("followers,following,mentions").eq("user_id",user.id).maybeSingle().then(({data,error})=>{
      if(alive&&!error&&data)setCommunityPrivacy({followers:data.followers,following:data.following,mentions:data.mentions});
    });
    return ()=>{alive=false;};
  },[supabase,user?.id]);
  async function saveCommunityPrivacy(key,value){
    if(!supabase||!user?.id)return;
    setCommunityPrivacyError("");
    const {error}=await supabase.from("rivyza_community_preferences").upsert({user_id:user.id,[key]:value},{onConflict:"user_id"});
    if(error){setCommunityPrivacyError(t("No se pudo guardar. Primero ejecuta el SQL v13.19.37."));return;}
    setCommunityPrivacy(v=>({...v,[key]:value}));
  }
  function startReport(kind,id){
    if(!user?.id){alert(t("Inicia sesión para reportar."));return;}
    setReportTarget({kind,id});setReportReason("harassment");setReportDetails("");setReportFeedback("");setPostMenuOpen(false);
  }
  async function submitReport(){
    if(!reportTarget||!supabase||!user?.id||reportBusy)return;
    setReportBusy(true);setReportFeedback("");
    const {error}=await supabase.from("rivyza_reports").insert({reporter_id:user.id,target_type:reportTarget.kind,target_id:reportTarget.id,reason:reportReason,details:reportDetails.trim().slice(0,1000)});
    setReportBusy(false);
    if(error){setReportFeedback(uiText(appLanguage,"No se pudo enviar el reporte. Inténtalo de nuevo.","Could not submit this report. Please try again."));return;}
    setReportTarget(null);alert(uiText(appLanguage,"Reporte recibido para revisión. Un reporte por sí solo no implica una sanción.","Report received for review. A report alone is not a penalty."));
  }
  async function openSocialList(profileId,type){
    if(!supabase || !profileId)return;
    setSocialListOpen(true);
    setSocialListTitle(type==="followers"?"Seguidores":"Siguiendo");
    setSocialListRows([]); setSocialListLoading(true);
    try{
      // Verificar privacidad en el servidor antes de cargar perfiles.
      const {data:allowed,error:permissionError}=await supabase.rpc("rivyza_can_view_social_list",{target_user:profileId,list_kind:type});
      if(permissionError||!allowed){setSocialListRows([]);setSocialListTitle("Lista privada");return;}
      const filterColumn=type==="followers"?"following_id":"follower_id";
      const personColumn=type==="followers"?"follower_id":"following_id";
      const {data:links,error}=await supabase.from("follows").select(personColumn).eq(filterColumn,profileId);
      if(error)throw error;
      const ids=(links||[]).map(r=>r[personColumn]).filter(Boolean);
      if(!ids.length){setSocialListRows([]);return;}
      const {data:profiles,error:pe}=await supabase.from("profiles")
        .select("id,username,display_name,bio,avatar_url,website_url,youtube_url,instagram_url,facebook_url,country_code,country_name,show_country")
        .in("id",ids);
      if(pe)throw pe;

      let enriched=profiles||[];
      if(user?.id && enriched.length){
        const profileIds=enriched.map(p=>p.id);
        const [{data:iFollow},{data:followsMe}]=await Promise.all([
          supabase.from("follows").select("following_id").eq("follower_id",user.id).in("following_id",profileIds),
          supabase.from("follows").select("follower_id").eq("following_id",user.id).in("follower_id",profileIds)
        ]);
        const iFollowSet=new Set((iFollow||[]).map(r=>r.following_id));
        const followsMeSet=new Set((followsMe||[]).map(r=>r.follower_id));
        enriched=enriched.map(p=>({
          ...p,
          i_follow:iFollowSet.has(p.id),
          follows_me:followsMeSet.has(p.id)
        }));
      }
      setSocialListRows(enriched);
    }catch(e){console.error("Social list error:",e);setSocialListRows([]);}
    finally{setSocialListLoading(false);}
  }

  async function openProfileFromLive(identity){
    if(!identity || !supabase)return;
    const {data,error}=await supabase.from('profiles').select('*').eq('id',identity).maybeSingle();
    if(error || !data){console.warn('No se pudo abrir el perfil desde LIVE',error);return;}
    setProfileFromLive(true);
    await openUserProfile(data);
  }
  function returnToLive(){
    setSelectedPost(null);
    setProfileReturnToChat(false);
    setProfileFromLive(false);
    setView('liveStudio');
  }

  async function openUserProfile(targetProfile){
    if(!targetProfile?.id)return;
    setProfileReturnToActivity(view==="activity");
    if(targetProfile.id===user?.id){
      setViewedProfile(null);
      setViewedProfilePosts([]);
      setPeopleSearchOpen(false);
      setView("publicProfile");
      return;
    }
    await Promise.race([rvPreloadCover(supabase,targetProfile.id),new Promise(resolve=>setTimeout(resolve,1800))]);
    setViewedProfile(targetProfile);
    setViewedProfilePosts([]);
    setPeopleSearchOpen(false);
    setSelectedPost(null);
    setView("otherProfile");
    setPostActionMessage("");
    loadFollowCounts(targetProfile.id);
    loadFollowingState(targetProfile.id);
    loadProfileLikeCount(targetProfile.id);

    const {data,error}=await supabase
      .from("posts")
      .select("*")
      .eq("user_id",targetProfile.id)
      .eq("visibility","public")
      .order("created_at",{ascending:false});

    if(error){
      console.error("Public profile posts load error:",error);
      return;
    }
    const sorted=[...(data||[])].sort((a,b)=>{
      const ap=a.pinned_position ?? 99;
      const bp=b.pinned_position ?? 99;
      if(ap!==bp)return ap-bp;
      return new Date(b.created_at)-new Date(a.created_at);
    });
    const [counts,likes]=await Promise.all([getCommentCounts(sorted.map(p=>p.id)),getLikeStats(sorted.map(p=>p.id))]);
    setViewedProfilePosts(sorted.map(p=>({...p,like_count:likes?.counts[p.id]??p.like_count,liked_by_me:likes?.mine.has(p.id)??p.liked_by_me,creator:{username:targetProfile.username,display_name:targetProfile.display_name},comment_count:counts===null?Number(p.comment_count||0):(counts[p.id]||0)})));
  }

  async function searchPeople(term=peopleSearch){
    const q=String(term||"").trim().replace(/^@/,"");
    if(!supabase || q.length<2){
      setPeopleResults([]);
      const message=q.length ? "Escribe por lo menos 2 caracteres." : "";
      setPeopleSearchMessage(message);
      return {rows:[],message};
    }
    setPeopleSearching(true);
    setPeopleSearchMessage("");
    try{
      const safe=q.replace(/[%_,()]/g,"");
      const {data,error}=await supabase
        .from("profiles")
        .select("id,username,display_name,bio,avatar_url,website_url,youtube_url,instagram_url,facebook_url,country_code,country_name,show_country")
        .or(`username.ilike.%${safe}%,display_name.ilike.%${safe}%`)
        .limit(20);
      if(error)throw error;
      const rows=(data||[]).filter(row=>row.id!==user?.id);
      setPeopleResults(rows);
      const message=rows.length ? "" : "No encontramos usuarios con ese nombre.";
      setPeopleSearchMessage(message);
      return {rows,message};
    }catch(e){
      console.error("People search error:",e);
      setPeopleResults([]);
      const message="No se pudo buscar. Si es la primera vez, ejecuta el SQL v13.8 incluido.";
      setPeopleSearchMessage(message);
      return {rows:[],message};
    }finally{
      setPeopleSearching(false);
    }
  }

  const feedRequestRef=useRef(0);
  // Count raw chronological database rows, not rendered/personalized results.
  const discoveryCursorRef=useRef(0);
  const discoverySafeFeedRef=useRef({owner:null,tab:null});
  async function loadHomeFeed(tab=feedTab,append=false){
    if(!supabase || !user?.id)return;
    const requestId=++feedRequestRef.current;
    if(!append){
      setFeedHasMore(false);
      if(discoverySafeFeedRef.current.owner!==user.id||discoverySafeFeedRef.current.tab!==tab)setFeedPosts([]);
    }
    setFeedLoading(true);
    setFeedMessage("");
    try{
      let allowedIds=null;
      if(tab==="following"){
        const {data:links,error:followError}=await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id",user.id);
        if(followError)throw followError;
        allowedIds=(links||[]).map(row=>row.following_id).filter(Boolean);
        if(!allowedIds.length){
          setFeedPosts([]);
          setFeedMessage(t("Todavía no sigues a nadie. Cuando sigas personas, sus publicaciones aparecerán aquí."));
          return;
        }
      }else if(tab==="friends"){
        const [{data:iFollow,error:iFollowError},{data:followsMe,error:followsMeError}]=await Promise.all([
          supabase.from("follows").select("following_id").eq("follower_id",user.id),
          supabase.from("follows").select("follower_id").eq("following_id",user.id)
        ]);
        if(iFollowError)throw iFollowError;
        if(followsMeError)throw followsMeError;

        const followsMeSet=new Set((followsMe||[]).map(row=>row.follower_id).filter(Boolean));
        allowedIds=(iFollow||[])
          .map(row=>row.following_id)
          .filter(id=>id && id!==user.id && followsMeSet.has(id));

        if(!allowedIds.length){
          setFeedPosts([]);
          setFeedMessage(t("Todavía no tienes amigos mutuos. Cuando ambos se sigan, su contenido aparecerá aquí."));
          return;
        }
      }

      let rows=[],newestPublicId=null;
      if(tab==="forYou"){
        const pref=readDiscovery(user.id);
        const blocked=blockedUsers;
        const pageSize=hasPersonalSignals(pref)?(append?10:15):(append?5:10);
        const cutoff=Date.now()-30*86400000;
        let offset=append?discoveryCursorRef.current:0,more=true,rawCount=0;
        const candidates=[];
        // Preserve public/RLS access and the chronological pagination window,
        // even when hidden posts are removed or the visible batch is reordered.
        while(more&&offset<100){
          const limit=Math.min(pageSize,100-offset);
          const result=await supabase.rpc("rivyza_discovery_posts",{p_mode:"feed",p_query:"",p_offset:offset,p_limit:limit});
          if(result.error)throw result.error;
          if(requestId!==feedRequestRef.current)return;
          const raw=result.data||[];
          if(!append&&rawCount===0)newestPublicId=raw[0]?.id||null;
          rawCount+=raw.length;offset+=raw.length;
          const eligible=discoveryEligible(raw,pref,blocked);
          const recent=eligible.filter(p=>Date.parse(p.created_at)>=cutoff);
          candidates.push(...(append||recent.length>=5?recent:eligible));
          more=raw.length===limit&&offset<100;
          if(append&&raw.length&&raw.every(p=>Date.parse(p.created_at)<cutoff))more=false;
          if(candidates.length>=Math.min(pageSize,5)||!more)break;
        }
        if(requestId!==feedRequestRef.current)return;
        discoveryCursorRef.current=offset;
        setFeedHasMore(more);
        rows=rankDiscovery(candidates,pref,blocked);
      }else{
        const {data:posts,error:postsError}=await supabase.rpc("rivyza_discovery_posts",{p_mode:"feed",p_query:"",p_offset:0,p_limit:60,p_author_ids:allowedIds});
        if(postsError)throw postsError;
        if(requestId!==feedRequestRef.current)return;
        rows=discoveryEligible(posts||[],readDiscovery(user.id),blockedUsers).filter(p=>tab!=="friends"||p.user_id!==user.id);
        newestPublicId=rows[0]?.id||null;
      }
      if(!rows.length){
        if(append)return;
        discoverySafeFeedRef.current={owner:user.id,tab};
        feedNewestIdRef.current=newestPublicId;
        setNewFeedPostsAvailable(false);
        setFeedPosts([]);
        setFeedMessage(tab==="following"
          ?t("Las personas que sigues todavía no tienen publicaciones públicas.")
          :tab==="friends"
            ?t("Tus amigos mutuos todavía no tienen publicaciones públicas.")
            :t("Todavía no hay publicaciones públicas."));
        return;
      }

      const creatorIds=[...new Set(rows.map(post=>post.user_id).filter(Boolean))];
      const postIds=rows.map(post=>post.id);
      const [{data:creators,error:creatorError},likes]=await Promise.all([
        supabase.from("profiles")
          .select("id,username,display_name,bio,avatar_url,website_url,youtube_url,instagram_url,facebook_url,country_code,country_name,show_country")
          .in("id",creatorIds),
        getLikeStats(postIds)
      ]);
      if(creatorError)throw creatorError;
      if(!likes)console.warn("RIVYZA: no se pudo consultar Likes");
      if(requestId!==feedRequestRef.current)return;

      const creatorMap=new Map((creators||[]).map(person=>[person.id,person]));
      const commentCounts=await getCommentCounts(postIds);
      if(requestId!==feedRequestRef.current)return;
      if(!append){feedNewestIdRef.current=newestPublicId;setNewFeedPostsAvailable(false);}
      const hydrated=rows.map(post=>({
        ...post,
        creator:creatorMap.get(post.user_id)||null,
        like_count:likes?.counts[post.id]??post.like_count??0,
        liked_by_me:likes?.mine.has(post.id)??false,
        comment_count:commentCounts===null?Number(post.comment_count||0):(commentCounts[post.id]||0)
      }));
      discoverySafeFeedRef.current={owner:user.id,tab};
      setFeedPosts(old=>append?[...old,...hydrated.filter(p=>!old.some(q=>q.id===p.id))].slice(0,100):hydrated);
    }catch(e){
      if(requestId!==feedRequestRef.current)return;
      console.error("Home feed load error:",e);
      // Never bypass visibility checks. Retain the previously checked feed
      // only for the very same account/tab, rather than fetching raw posts.
      if(!append&&(discoverySafeFeedRef.current.owner!==user.id||discoverySafeFeedRef.current.tab!==tab))setFeedPosts([]);
      setFeedMessage(uiText(appLanguage,"No se pudo actualizar el feed. Toca Para ti para intentar de nuevo.","Could not refresh your feed. Tap For You to try again."));
    }finally{
      if(requestId===feedRequestRef.current)setFeedLoading(false);
    }
  }

  function goHomeTop(){
    setProfileFromControl(false);
    setUploadOpen(false);
    setView("home");
    if(feedTab!=="forYou")changeFeedTab("forYou");
    else loadHomeFeed("forYou");
    const scrollTop=()=>{
      const feed=document.querySelector(".feed-shell > .home-real-feed");
      if(feed)feed.scrollTo({top:0,behavior:"instant"});
    };
    scrollTop();
    requestAnimationFrame(scrollTop);
  }

  function changeFeedTab(tab){
    setFeedPosts([]); // Nunca mostrar publicaciones de la pestaña anterior mientras carga la nueva.
    setFeedMessage("");
    setFeedTab(tab);
    loadHomeFeed(tab);
  }

  async function hideFriendPost(post){
    if(!post?.id)return;
    const owner=user?.id;
    const ok=await hiddenPostsController.hide(post.id);
    if(owner!==socialOwnerRef.current)return;
    if(!ok){alert(copyPostMore(appLanguage).error);return;}
    setFriendMorePost(null);
    setSharePost(null);
    setFeedPosts(rows=>rows.filter(p=>p.id!==post.id));
    await loadHomeFeed(feedTab);
  }
  async function restoreHiddenPost(id){
    const owner=user?.id,ok=await hiddenPostsController.restore(id);
    if(owner!==socialOwnerRef.current)return;
    if(!ok){alert(copyPostMore(appLanguage).error);return;}
    if(view==="friends"||view==="home")await loadHomeFeed(feedTab);
  }
  async function openFeedCreator(post){
    if(!post?.creator)return;
    await openUserProfile(post.creator);
  }

  async function toggleFeedLike(post){
    if(!supabase || !user?.id || !post?.id || feedLikeBusyRef.current || postLikeBusyRef.current)return;
    feedLikeBusyRef.current=post.id;
    setFeedLikeBusy(post.id);
    const wasLiked=!!post.liked_by_me;
    setFeedPosts(rows=>rows.map(row=>row.id===post.id
      ? {...row,liked_by_me:!wasLiked,like_count:Math.max(0,Number(row.like_count||0)+(wasLiked?-1:1))}
      : row));
    try{
      if(wasLiked){
        const {error}=await supabase.from("post_likes").delete()
          .eq("post_id",post.id).eq("user_id",user.id);
        if(error)throw error;
      }else{
        const {error}=await supabase.from("post_likes").insert({post_id:post.id,user_id:user.id});
        if(error)throw error;
      }
      rememberDiscovery(user.id,post,"liked",!wasLiked);
      const stats=await getLikeStats([post.id]);
      syncLike(post.id,stats?.counts[post.id]??Math.max(0,Number(post.like_count||0)+(wasLiked?-1:1)),stats?.mine.has(post.id)??!wasLiked);
    }catch(e){
      console.error("Feed like error:",e);
      setFeedPosts(rows=>rows.map(row=>row.id===post.id
        ? {...row,liked_by_me:wasLiked,like_count:Math.max(0,Number(row.like_count||0)+(wasLiked?1:-1))}
        : row));
    }finally{
      feedLikeBusyRef.current=null;
      setFeedLikeBusy(null);
    }
  }

  useEffect(()=>{
    if(view==="home" && user?.id)loadHomeFeed(feedTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[view,user?.id]);

  // Check for new public posts every 30 seconds without resetting the scroll position.
  // A pending refresh is applied only when the user returns to the top of the feed.
  useEffect(()=>{
    if(view!=="home" || !user?.id || !supabase)return;
    let active=true;
    const feedEl=document.querySelector(".feed-shell > .home-real-feed");
    const isBusy=()=>recording || uploadingPost || uploadOpen;
    const atTop=()=>feedEl && feedEl.scrollTop<=12;
    const refreshAtTop=()=>{
      if(!active || !newFeedPostsAvailable || !atTop() || isBusy())return;
      loadHomeFeed(feedTab);
    };
    const check=async()=>{
      if(!active || feedCheckBusyRef.current || isBusy())return;
      feedCheckBusyRef.current=true;
      try{
        if(feedTab!=="forYou")return;
        const {data,error}=await supabase.rpc("rivyza_discovery_posts",{p_mode:"feed",p_query:"",p_offset:0,p_limit:1})
          .select("id,created_at,user_id");
        if(error || !active || !data?.length || !feedNewestIdRef.current)return;
        if(data[0].id!==feedNewestIdRef.current){
          setNewFeedPostsAvailable(true);
        }
      }catch(e){console.warn("RIVYZA feed refresh check:",e);}
      finally{feedCheckBusyRef.current=false;}
    };
    refreshAtTop();
    const timer=setInterval(check,10000);
    const onScroll=()=>refreshAtTop();
    feedEl?.addEventListener("scroll",onScroll,{passive:true});
    return ()=>{active=false;clearInterval(timer);feedEl?.removeEventListener("scroll",onScroll);};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[view,user?.id,feedTab,newFeedPostsAvailable,recording,uploadingPost,uploadOpen]);

  useEffect(()=>{
    if(view==="publicProfile" && user?.id){
      loadProfilePosts();
      loadProfileLikeCount(user.id,{own:true});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[view,user?.id]);

  async function loadComments(postId,{silent=false}={}){
    if(!supabase||!postId)return;
    if(!silent){setCommentsLoading(true);setCommentError("");}
    const {data,error}=await supabase.from("post_comments")
      .select("id,post_id,user_id,body,created_at").eq("post_id",postId)
      .order("created_at",{ascending:false}).limit(200);
    if(error){if(!silent){setCommentError(t("No se pudieron cargar los comentarios. Comprueba la configuración de Supabase."));setCommentsLoading(false);}return;}
    const ids=[...new Set((data||[]).map(c=>c.user_id))];
    let people=[];
    if(ids.length){const {data:rows}=await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",ids);people=rows||[];}
    const byId=Object.fromEntries(people.map(person=>[person.id,person]));
    setCommentRows((data||[]).map(c=>({...c,author:byId[c.user_id]||null})));
    setPostCommentCount((data||[]).length);
    syncCommentCount(postId,(data||[]).length);
    setCommentsLoading(false);
  }
  // Sincronización de datos entre dispositivos: no recarga la página ni mueve el feed.
  // Las referencias evitan reiniciar el temporizador cada vez que cambian los contadores.
  const liveDataRef=useRef({});
  liveDataRef.current={feedPosts,profilePosts,viewedProfilePosts,selectedPost,commentsOpen,commentSending,view,viewedProfile};
  useEffect(()=>{
    if(!supabase || !user?.id)return;
    let active=true;
    let running=false;
    const update=async()=>{
      if(!active || running || (typeof document!=="undefined" && document.hidden))return;
      running=true;
      try{
        const current=liveDataRef.current;
        const ids=[...new Set([
          ...(current.feedPosts||[]).map(p=>p.id),
          ...(current.profilePosts||[]).map(p=>p.id),
          ...(current.viewedProfilePosts||[]).map(p=>p.id),
          current.selectedPost?.id
        ].filter(Boolean))];
        if(ids.length){
          const counts=await getCommentCounts(ids);
          if(active && counts!==null){
            const apply=rows=>rows.map(p=>p.comment_count===(counts[p.id]||0)?p:{...p,comment_count:counts[p.id]||0});
            setFeedPosts(apply);
            setProfilePosts(apply);
            setViewedProfilePosts(apply);
            setSelectedPost(p=>p && p.comment_count!==(counts[p.id]||0)?{...p,comment_count:counts[p.id]||0}:p);
            if(current.selectedPost?.id)setPostCommentCount(counts[current.selectedPost.id]||0);
          }
        }
        // Sincronizar likes en las mismas publicaciones, sin recargar ni mover el feed.
        if(ids.length){
          const stats=await getLikeStats(ids);
          const likeCounts=stats?.counts||{};
          const likedByMe=stats?.mine||new Set();
          const likesOk=!!stats;
          if(active && likesOk){
            const applyLikes=rows=>rows.map(p=>{
              if(!ids.includes(p.id)||feedLikeBusyRef.current===p.id || (postLikeBusyRef.current && current.selectedPost?.id===p.id))return p;
              const n=likeCounts[p.id]||0;
              const mine=likedByMe.has(p.id);
              return p.like_count===n && p.liked_by_me===mine?p:{...p,like_count:n,liked_by_me:mine};
            });
            setFeedPosts(applyLikes);
            setProfilePosts(applyLikes);
            setViewedProfilePosts(applyLikes);
            if(current.selectedPost?.id && liveDataRef.current.selectedPost?.id===current.selectedPost.id && !postLikeBusyRef.current && feedLikeBusyRef.current!==current.selectedPost.id){
              const id=current.selectedPost.id;
              setPostLikeCount(likeCounts[id]||0);
              setPostLiked(likedByMe.has(id));
            }
          }
        }
        if(active && current.view==="profile")await loadProfileLikeCount(user.id,{own:true});
        if(active && current.view==="viewProfile" && current.viewedProfile?.id)
          await loadProfileLikeCount(current.viewedProfile.id);
        if(active && current.commentsOpen && current.selectedPost?.id && !current.commentSending){
          await loadComments(current.selectedPost.id,{silent:true});
        }
      }catch(err){console.warn("RIVYZA live comment sync:",err);}
      finally{running=false;}
    };
    update();
    const timer=setInterval(update,5000);
    const onReturn=()=>{if(!document.hidden)update();};
    document.addEventListener("visibilitychange",onReturn);
    window.addEventListener("focus",onReturn);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",onReturn);window.removeEventListener("focus",onReturn);};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[supabase,user?.id]);

  function openComments(post){
    setSelectedPost(post);setPostMenuOpen(false);setCommentsOpen(true);
    setCommentDraft("");setCommentRows([]);setCommentError("");
    setPostCommentCount(Number(post.comment_count||0));
    setPostCommentPrivacy("everyone");
    if(supabase&&post.user_id){
      supabase.from("rivyza_comment_preferences").select("who_can_comment").eq("user_id",post.user_id).maybeSingle()
        .then(({data})=>setPostCommentPrivacy(data?.who_can_comment||"everyone"));
    }
    loadComments(post.id);
  }
  // Menciones: sugerencias en descripciones y comentarios, respetando privacidad.
  useEffect(()=>{
    if(!supabase||!user?.id||!mentionContext){setMentionMatches([]);return;}
    const source=mentionContext==="comment"?commentDraft:uploadCaption;
    const match=source.match(/(?:^|\s)@([a-zA-Z0-9_.]{1,30})$/);
    if(!match){setMentionMatches([]);return;}
    let active=true;
    const timer=setTimeout(async()=>{
      const {data,error}=await supabase.rpc("rivyza_search_mentionable",{search_term:match[1]});
      if(active)setMentionMatches(error?[]:(data||[]));
    },220);
    return()=>{active=false;clearTimeout(timer);};
  },[supabase,user?.id,mentionContext,commentDraft,uploadCaption]);
  function pickMention(person){
    if(!person?.username)return;
    const update=old=>old.replace(/(^|\s)@[a-zA-Z0-9_.]{1,30}$/,(_,prefix)=>prefix+"@"+person.username+" ");
    if(mentionContext==="comment")setCommentDraft(update);
    else setUploadCaption(update);
    setMentionMatches([]);
    setMentionContext(null);
  }
  function mentionSuggestions(context){
    return mentionContext===context&&mentionMatches.length>0?<div className="rivyza-mention-suggestions" role="listbox" aria-label={t("Usuarios para mencionar")}>{mentionMatches.map(person=><button type="button" role="option" aria-selected="false" key={person.id} onClick={()=>pickMention(person)}>@{person.username} <small>{person.display_name||""}</small></button>)}</div>:null;
  }
  function renderMentionText(value){
    return String(value||"").split(/(@[a-zA-Z0-9_.]+)/g).map((part,index)=>{
      if(!/^@[a-zA-Z0-9_.]+$/.test(part))return part;
      return <button key={index} type="button" className="rivyza-mention-link" onClick={async(e)=>{e.stopPropagation();const {data}=await supabase.from("profiles").select("id,username,display_name,avatar_url").ilike("username",part.slice(1)).limit(1).maybeSingle();if(data&&data.username.toLowerCase()===part.slice(1).toLowerCase())openUserProfile(data);}}>{part}</button>;
    });
  }
  async function sendComment(e){
    e?.preventDefault?.();
    const body=commentDraft.trim();
    if(!supabase||!user?.id||!selectedPost?.id||!body||commentSending)return;
    setCommentSending(true);setCommentError("");
    const postId=selectedPost.id;
    const {error}=await supabase.from("post_comments").insert({post_id:postId,user_id:user.id,body});
    if(error){setCommentError(error.message?.includes("mención")?error.message:t("No se pudo enviar el comentario. Es posible que el autor haya restringido quién puede comentar."));}
    else{setCommentDraft("");await loadComments(postId);}
    setCommentSending(false);
  }
  async function deleteComment(id){
    if(!supabase||!user?.id||!selectedPost?.id)return;
    const isPostOwner=selectedPost.user_id===user.id;
    const request=supabase.from("post_comments").delete().eq("id",id);
    const {data,error}=await (isPostOwner?request:request.eq("user_id",user.id)).select("id");
    if(error)setCommentError(t("No se pudo eliminar el comentario. Verifica el permiso de moderación en Supabase."));
    else if(!data?.length)setCommentError(t("No se eliminó. Comprueba que ejecutaste el nuevo SQL de permisos."));
    else await loadComments(selectedPost.id);
  }
  function renderCommentsSheet(){return (
    <div className="post-menu-backdrop" onClick={()=>setCommentsOpen(false)}>
      <div className="post-menu-sheet comments-sheet rivyza-comments" onClick={e=>e.stopPropagation()}>
        <div className="rivyza-comments-heading"><strong>{t("Comentarios")}</strong><button type="button" onClick={()=>setCommentsOpen(false)} aria-label={t("Cerrar comentarios")}>×</button></div>
        <div className="rivyza-comments-list">
          {commentsLoading&&<p>{t("Cargando comentarios…")}</p>}
          {!commentsLoading&&!commentRows.length&&!commentError&&<p>{uiText(appLanguage,"Sé la primera persona en comentar.","Be the first to comment.")}</p>}
          {commentRows.map(c=><div className="rivyza-comment" key={c.id}>
            <button type="button" className="rivyza-comment-avatar rivyza-comment-profile-link rivyza-presence-anchor" onClick={()=>openCommentAuthor(c.author)} disabled={!c.author?.id} aria-label={uiTemplate(appLanguage,"Ver perfil de {name}","View {name}’s profile",{name:isolateUserText(c.author?.display_name||c.author?.username||t("Usuario"))})}>{c.author?.avatar_url?<img src={c.author.avatar_url} alt="" decoding="async"/>:(c.author?.display_name||c.author?.username||"U").slice(0,1).toUpperCase()}{onlineDot(c.author?.id)}</button>
            <div className="rivyza-comment-content"><button type="button" className="rivyza-comment-name rivyza-comment-profile-link" onClick={()=>openCommentAuthor(c.author)} disabled={!c.author?.id}>{c.author?.display_name||c.author?.username||t("Usuario")}</button><span translate="no" className="notranslate">{renderMentionText(c.body)}</span><small>{formatPostDate(c.created_at)}</small></div>
            {(c.user_id===user?.id||selectedPost?.user_id===user?.id)&&<button type="button" className="rivyza-comment-delete" onClick={()=>deleteComment(c.id)} aria-label={t("Eliminar comentario")}>{t("Eliminar")}</button>}
          </div>)}
        </div>
        {commentError&&<p className="rivyza-comment-error">{t(commentError)}</p>}
        {postCommentPrivacy==="nobody"&&selectedPost?.user_id!==user?.id?<p className="rivyza-comment-error">{uiText(appLanguage,"El autor desactivó los comentarios.","The author disabled comments.")}</p>:null}
        <form className="rivyza-comment-compose" onSubmit={sendComment}>
          <input aria-label={t("Escribir comentario")} placeholder={t("Escribe un comentario…")} disabled={postCommentPrivacy==="nobody"&&selectedPost?.user_id!==user?.id} value={commentDraft} maxLength={1000} onChange={e=>{setCommentDraft(e.target.value);setMentionContext("comment");}}/>
          <button type="submit" disabled={!commentDraft.trim()||commentSending||(postCommentPrivacy==="nobody"&&selectedPost?.user_id!==user?.id)}>{commentSending?t("Enviando…"):t("Enviar")}</button>
        </form>
        {mentionSuggestions("comment")}
      </div>
    </div>
  );}

  function formatPostDate(value){
    if(!value)return t("fecha no disponible");
    const d=new Date(value);
    if(Number.isNaN(d.getTime()))return t("fecha no disponible");
    return new Intl.DateTimeFormat(localeFormat,{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit",hour12:true})
      .format(d).replace(",", " ·").replace("a. m.","AM").replace("p. m.","PM");
  }

  async function openPost(post){
    // Resolver el autor de la publicación, no el usuario que la está mirando.
    const knownCreator = post?.creator?.username
      ? post.creator
      : post?.user_id === user?.id && profile?.username
        ? {username:profile.username,display_name:profile.display_name}
        : post?.user_id === viewedProfile?.id && viewedProfile?.username
          ? {username:viewedProfile.username,display_name:viewedProfile.display_name}
          : null;
    setSelectedPost(knownCreator ? {...post,creator:knownCreator} : post);
    if(!knownCreator?.username && post?.user_id && supabase){
      supabase.from("profiles").select("username,display_name")
        .eq("id",post.user_id).maybeSingle()
        .then(({data,error})=>{
          if(!error && data?.username){
            setSelectedPost(current=>current?.id===post.id
              ? {...current,creator:{...current.creator,...data}} : current);
          }
        });
    }
    setPostMenuOpen(false);
    setCommentsOpen(false);
    setPostActionMessage("");
    setPostLikeCount(Number(post.like_count||0));
    setPostCommentCount(Number(post.comment_count||0));
    setPostLiked(false);
    if(!supabase)return;
    getCommentCounts([post.id]).then(counts=>{if(counts!==null){const n=counts[post.id]||0;setPostCommentCount(n);syncCommentCount(post.id,n);}});
    try{
      const {data:countData}=await supabase.rpc("get_post_like_count",{target_post_id:post.id});
      if(countData!==null && countData!==undefined)setPostLikeCount(Number(countData)||0);
      if(user?.id){
        const {data:mine}=await supabase.from("post_likes").select("post_id").eq("post_id",post.id).eq("user_id",user.id).maybeSingle();
        setPostLiked(!!mine);
      }
    }catch(e){ console.warn("Likes todavía no configurados:",e); }
  }

  useEffect(()=>{
    if(!selectedPost)return;
    const previousOverflow=document.body.style.overflow;
    const previousHtmlOverflow=document.documentElement.style.overflow;
    document.body.style.overflow="hidden";
    document.documentElement.style.overflow="hidden";
    return ()=>{
      document.body.style.overflow=previousOverflow;
      document.documentElement.style.overflow=previousHtmlOverflow;
    };
  },[selectedPost]);

  useEffect(()=>{
    if(user?.id)loadFollowCounts(user.id,{own:true});
  },[user?.id]);

  useEffect(()=>{
    if(selectedPost?.media_type!=="video")return;
    const video=postViewerVideoRef.current;
    if(!video)return;
    video.currentTime=0;
    const attempt=video.play();
    if(attempt?.catch)attempt.catch(()=>{});
  },[selectedPost?.id,selectedPost?.media_type]);

  useEffect(()=>()=>{if(postSwipeTimer.current)clearTimeout(postSwipeTimer.current);},[]);

  function movePost(direction){
    const activePosts=view==="otherProfile" ? viewedProfilePosts : profilePosts;
    if(!selectedPost || activePosts.length<2)return;
    const currentIndex=activePosts.findIndex(post=>post.id===selectedPost.id);
    if(currentIndex<0)return;
    const nextIndex=currentIndex+direction;
    if(nextIndex<0 || nextIndex>=activePosts.length)return;
    if(postSwipeTransition)return;
    const outgoing=selectedPost;
    setPostSwipeTransition({outgoing,direction});
    // Keep the outgoing frame visible while the next post enters smoothly.
    openPost(activePosts[nextIndex]);
    if(postSwipeTimer.current)clearTimeout(postSwipeTimer.current);
    postSwipeTimer.current=setTimeout(()=>setPostSwipeTransition(null),310);
  }

  function handlePostTouchStart(e){
    postSwipeStartY.current=e.touches?.[0]?.clientY??null;
  }

  function handlePostTouchEnd(e){
    if(postSwipeStartY.current===null)return;
    const endY=e.changedTouches?.[0]?.clientY;
    if(typeof endY!=="number"){postSwipeStartY.current=null;return;}
    const delta=endY-postSwipeStartY.current;
    postSwipeStartY.current=null;
    if(Math.abs(delta)<45)return;
    movePost(delta<0?1:-1);
  }

  function handlePostWheel(e){
    if(Math.abs(e.deltaY)<18 || postWheelLock.current)return;
    postWheelLock.current=true;
    movePost(e.deltaY>0?1:-1);
    window.setTimeout(()=>{postWheelLock.current=false;},420);
  }

  async function togglePostLike(){
    if(!selectedPost || !supabase || !user?.id || postLikeBusyRef.current)return;
    postLikeBusyRef.current=true;
    try{
      if(postLiked){
        const {error}=await supabase.from("post_likes").delete().eq("post_id",selectedPost.id).eq("user_id",user.id);
        if(error)throw error;
        setPostLiked(false);setPostLikeCount(v=>Math.max(0,v-1));
      }else{
        const {error}=await supabase.from("post_likes").insert({post_id:selectedPost.id,user_id:user.id});
        if(error)throw error;
        setPostLiked(true);setPostLikeCount(v=>v+1);
      }
      rememberDiscovery(user.id,selectedPost,"liked",!postLiked);
      const stats=await getLikeStats([selectedPost.id]);
      syncLike(selectedPost.id,stats?.counts[selectedPost.id]??Math.max(0,postLikeCount+(postLiked?-1:1)),stats?.mine.has(selectedPost.id)??!postLiked);
      if(view==="publicProfile"&&profileTab==="likes")loadMyLikedPosts();
      if(selectedPost.user_id===user.id)loadProfileLikeCount(user.id,{own:true});
      else if(viewedProfile?.id===selectedPost.user_id)loadProfileLikeCount(viewedProfile.id);
    }catch(e){setPostActionMessage(t("Los likes necesitan activar el SQL incluido en el paquete."));}
    finally{postLikeBusyRef.current=false;}
  }

  async function openShare(post){
    if(!post?.id)return;
    setSharePost(post);setShareSearchOpen(false);setShareSearch("");setShareSelected([]);setShareError("");setShareSuccess("");setSharePeople([]);
    setPostMenuOpen(false);
    if(!supabase || !user?.id)return;
    setShareLoading(true);
    try{
      // Amigos: seguimiento mutuo. Consultamos los perfiles reales.
      const [{data:following,error:e1},{data:followers,error:e2}]=await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id",user.id),
        supabase.from("follows").select("follower_id").eq("following_id",user.id)
      ]);
      if(e1||e2)throw e1||e2;
      const incoming=new Set((followers||[]).map(x=>x.follower_id));
      const friendIds=(following||[]).map(x=>x.following_id).filter(id=>incoming.has(id) && id!==user.id && !blockedUsers.includes(id));
      if(friendIds.length){
        const all=[];
        for(let i=0;i<friendIds.length;i+=100){const {data,error}=await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",friendIds.slice(i,i+100));if(error)throw error;all.push(...(data||[]));}
        setSharePeople(all.sort((a,b)=>(a.display_name||a.username||"").localeCompare(b.display_name||b.username||"")));
      }
    }catch(e){setShareError(t("No se pudo cargar la lista de amigos: ")+(e.message||"Error"));}
    finally{setShareLoading(false);}
  }
  function toggleShareRecipient(id){setShareSelected(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);setShareError("");}
  async function sendSharedPost(){
    if(!supabase||!user?.id||!sharePost?.id||!shareSelected.length||shareSending)return;
    setShareSending(true);setShareError("");setShareSuccess("");
    try{
      // Revalidar la relación antes de enviar, y no permitir destinatarios bloqueados.
      const [{data:out,error:outError},{data:incoming,error:inError}]=await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id",user.id).in("following_id",shareSelected),
        supabase.from("follows").select("follower_id").eq("following_id",user.id).in("follower_id",shareSelected)
      ]);
      if(outError||inError)throw outError||inError;
      const a=new Set((out||[]).map(x=>x.following_id));
      const b=new Set((incoming||[]).map(x=>x.follower_id));
      const recipients=shareSelected.filter(id=>a.has(id)&&b.has(id)&&!blockedUsers.includes(id));
      if(recipients.length!==shareSelected.length)throw new Error("Algún destinatario ya no está disponible como amigo.");
      const rows=recipients.map(id=>({sender_id:user.id,recipient_id:id,body:"Te compartió una publicación",shared_post_id:sharePost.id}));
      const {error}=await supabase.from("rivyza_messages").insert(rows);
      if(error)throw error;
      setShareSuccess(`Publicación enviada a ${recipients.length} ${recipients.length===1?"amigo":"amigos"}.`);
      setShareSelected([]);
      await loadSocial();
    }catch(e){setShareError(t("No se pudo enviar: ")+(e.message||"Error"));}
    finally{setShareSending(false);}
  }
  async function shareOutside(){
    if(!sharePost?.id)return;
    if(sharePrivate){setShareError("Esta publicación no es pública. No se puede compartir fuera de RIVYZA.");return;}
    const url=`${window.location.origin}/?post=${encodeURIComponent(sharePost.id)}`;
    if(navigator.share){
      try{await navigator.share({title:"RIVYZA",text:"Mira esta publicación en RIVYZA",url});}
      catch(e){if(e?.name!=="AbortError")setShareError(t("No se pudo abrir el menú de compartir."));}
    }else{
      try{await navigator.clipboard.writeText(url);setShareSuccess("Enlace copiado. Puedes pegarlo en otra aplicación.");}
      catch{setShareError(t("Tu navegador no permite compartir ni copiar el enlace."));}
    }
  }
  async function copyShareLink(){
    if(!sharePost?.id)return;
    if(sharePrivate){setShareError(t("Esta publicación no es pública."));return;}
    try{await navigator.clipboard.writeText(`${window.location.origin}/?post=${encodeURIComponent(sharePost.id)}`);setShareSuccess("Enlace copiado.");setShareError("");}
    catch{setShareError(t("No se pudo copiar el enlace."));}
  }
  // Descargas: publicaciones públicas para todos; privadas solo para su autor.
  const [shareDownloading,setShareDownloading]=useState(false);
  const [shareDownloadStage,setShareDownloadStage]=useState("");
  const [preparedMusicVideo,setPreparedMusicVideo]=useState(null);
  async function downloadSharedPost(){
    if(!sharePost?.id || !user?.id || shareDownloading)return;
    setShareError("");setShareSuccess("");
    setShareDownloading(true);
    try{
      // No confiar en la copia de la publicación recibida desde el feed.
      const {data:post,error}=await supabase.from("posts")
        .select("id,user_id,visibility,media_path,media_type,music_path,music_title,music_start_seconds,music_clip_seconds,music_volume")
        .eq("id",sharePost.id).maybeSingle();
      if(error || !post?.media_path)throw new Error("No se pudo acceder a esta publicación.");
      if(post.user_id!==user.id && post.visibility!=="public")throw new Error("Esta publicación es privada.");
      const {data:ownerProfile}=await supabase.from("profiles").select("username").eq("id",post.user_id).maybeSingle();
      if(!ownerProfile?.username && !sharePost?.creator?.username)
        throw new Error("No se pudo identificar al creador. Inténtalo de nuevo.");
      post.creator={username:ownerProfile?.username || sharePost.creator.username};
      // Para fotos con música, primero se prepara el MP4. Safari exige un segundo
      // toque del usuario para abrir la hoja nativa «Guardar video».
      if(post.media_type==="photo" && post.music_path && preparedMusicVideo?.postId!==post.id){
        const videoFile=await exportPhotoWithMusic(post,setShareDownloadStage);
        setPreparedMusicVideo({postId:post.id,file:videoFile});
        setShareDownloadStage("");
        setShareSuccess("Video con música preparado. Toca «Guardar video» para enviarlo a Fotos.");
        return;
      }
      if(post.media_type==="video" && preparedMusicVideo?.postId!==post.id){
        const videoFile=await exportVideoWithMark(post,setShareDownloadStage);
        setPreparedMusicVideo({postId:post.id,file:videoFile});
        setShareSuccess("Video con marca preparado. Toca «Guardar video».");
        return;
      }
      const readyFile=preparedMusicVideo?.postId===post.id?preparedMusicVideo.file:null;
      if(readyFile){
        if(typeof navigator.share==="function" && navigator.canShare?.({files:[readyFile]})){
          try{await navigator.share({files:[readyFile]});setShareSuccess("Selecciona «Guardar video» en tu iPhone.");return;}
          catch(e){if(e?.name==="AbortError")return;}
        }
        const videoUrl=URL.createObjectURL(readyFile);
        const link=document.createElement("a");link.href=videoUrl;link.download=readyFile.name;
        document.body.appendChild(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(videoUrl),60000);
        setShareSuccess("Video descargado. Si es necesario, ábrelo desde Archivos y guárdalo en Fotos.");
        return;
      }
      if(post.media_type==="photo" && !post.music_path){
        const photoFile=await markPhoto(post);
        if(navigator.canShare?.({files:[photoFile]})){
          try{await navigator.share({files:[photoFile]});setShareSuccess("Selecciona «Guardar imagen».");return;}
          catch(e){if(e?.name==="AbortError")return;}
        }
        const u=URL.createObjectURL(photoFile);const a=document.createElement("a");a.href=u;a.download=photoFile.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
        setShareSuccess("Foto con marca descargada.");return;
      }
      const mediaUrl=new URL(post.media_path,window.location.origin);
      if(!["http:","https:"].includes(mediaUrl.protocol))throw new Error("Archivo no disponible.");
      const response=await fetch(mediaUrl.toString(),{mode:"cors",credentials:"omit"});
      if(!response.ok)throw new Error("No se pudo obtener el archivo.");
      const blob=await response.blob();
      const ext=post.media_type==="photo"?(blob.type.includes("png")?"png":blob.type.includes("webp")?"webp":"jpg"):(blob.type.includes("quicktime")?"mov":"mp4");
      // iOS: compartir el archivo real (no un enlace) permite ofrecer Guardar imagen/video.
      const mime=blob.type || (ext==="jpg"?"image/jpeg":ext==="png"?"image/png":ext==="webp"?"image/webp":ext==="mov"?"video/quicktime":"video/mp4");
      const file=new File([blob],`RIVYZA-${post.id}.${ext}`,{type:mime});
      let shared=false;
      if(typeof navigator.share==="function" && typeof navigator.canShare==="function" && navigator.canShare({files:[file]})){
        try{
          await navigator.share({files:[file]});
          shared=true;
          setShareSuccess("Archivo enviado al menú de compartir. Si aparece, selecciona Guardar imagen o Guardar video.");
        }catch(shareErr){
          if(shareErr?.name==="AbortError")return;
          // Safari puede rechazar el menú si se perdió la activación de usuario.
        }
      }
      if(!shared){
        const objectUrl=URL.createObjectURL(blob);
        try{
          const link=document.createElement("a");
          link.href=objectUrl;link.download=file.name;
          document.body.appendChild(link);link.click();link.remove();
          setShareSuccess("El navegador descargó el archivo. Si no aparece Guardar en Fotos, ábrelo desde Archivos y usa Compartir allí.");
        }finally{setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);}
      }
    }catch(e){setShareError(e.message||t("No se pudo descargar la publicación."));}
    finally{setShareDownloading(false);setShareDownloadStage("");}
  }
  useEffect(()=>{
    if(!user?.id||!supabase||typeof window==="undefined")return;
    const postId=new URLSearchParams(window.location.search).get("post");
    if(!postId)return;
    let cancelled=false;
    (async()=>{
      const {data,error}=await supabase.from("posts").select("*").eq("id",postId).maybeSingle();
      if(cancelled)return;
      if(!error&&data){setView("home");openPost(data);}
      else setPostActionMessage(t("La publicación no está disponible o no tienes permiso para verla."));
      window.history.replaceState({},"",window.location.pathname);
    })();
    return()=>{cancelled=true;};
  },[user?.id,supabase]);

  useEffect(()=>{
    if(!user?.id||!supabase||typeof window==="undefined")return;
    const id=new URLSearchParams(window.location.search).get("profile");
    if(!id||! /^[0-9a-f-]{36}$/i.test(id))return;
    let cancelled=false;
    (async()=>{
      const {data,error}=await supabase.from("profiles").select("*").eq("id",id).maybeSingle();
      if(cancelled)return;
      if(!error&&data)await openUserProfile(data);
      const url=new URL(window.location.href);url.searchParams.delete("profile");window.history.replaceState({},"",url);
    })();
    return()=>{cancelled=true;};
  },[user?.id,supabase]);

  async function addPostToStory(){
    const post=sharePost;
    if(!post||!user?.id||sharingStory)return;
    if(post.visibility!=="public"&&post.user_id!==user.id){setShareError(t("Esta publicación no es pública."));return;}
    setSharingStory(true);setShareError("");
    try{
      const url=new URL(post.media_path,window.location.origin);
      if(!["http:","https:"].includes(url.protocol))throw Error("Archivo no disponible.");
      const response=await fetch(url.href,{mode:"cors",credentials:"omit"});
      if(!response.ok)throw Error("No se pudo obtener el archivo.");
      const blob=await response.blob();
      const photo=post.media_type==="photo";
      const mime=blob.type.startsWith(photo?"image/":"video/")?blob.type:(photo?"image/jpeg":"video/mp4");
      const ext=mime.includes("png")?"png":mime.includes("webp")?"webp":mime.includes("quicktime")?"mov":mime.includes("webm")?"webm":photo?"jpg":"mp4";
      setSharedStoryFile(new File([blob],"RIVYZA-"+post.id+"."+ext,{type:mime}));
      setSharePost(null);setView("alerts");
    }catch(e){setShareError(e.message||t("No se pudo agregar a historia."));}
    finally{setSharingStory(false);}
  }
  function startLinkedReaction(post){
    if(!post?.id||recording||cameraSegmentSaving||cameraExporting||uploadingPost)return;
    resetUpload();
    setReactionSourceId(post.id);
    setUploadType("video");
    setCameraMode("video");
    setRecordLimit(30);
    setSharePost(null);
    setSelectedPost(null);
    setCommentsOpen(false);
    setView("home");
    setUploadOpen(true);
  }
  function renderShareSheet(){
    if(!sharePost)return <HideUndo controller={hiddenPostsController} lang={appLanguage} onRestore={restoreHiddenPost}/>;
    const people=sharePeople.filter(p=>`${p.display_name||""} ${p.username||""}`.toLocaleLowerCase().includes(shareSearch.trim().replace(/^@/,"").toLocaleLowerCase()));
    const url=()=>`${window.location.origin}/?post=${encodeURIComponent(sharePost.id)}`;
    const external=(kind)=>{if(sharePrivate){setShareError(t("Esta publicación no es pública."));return;}const u=encodeURIComponent(url());if(kind==="wa")window.open(`https://wa.me/?text=${u}`,"_blank","noopener,noreferrer");else if(kind==="fb")window.open(`https://www.facebook.com/sharer/sharer.php?u=${u}`,"_blank","noopener,noreferrer");else shareOutside();};
    const pending=(name)=>()=>setShareError(t(name)+": "+t("función todavía no disponible."));
    const action=(name,Icon,color,fn,disabled=false)=> <button key={name} type="button" className="rv-share-action" onClick={fn} disabled={disabled}><span style={{background:color}}><Icon size={22}/></span><small>{t(name)}</small></button>;
    return createPortal(<div className="rv-share-overlay" onClick={()=>{if(!shareSending)setSharePost(null);}}>
      <style>{` .rv-share-overlay{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:flex-end;background:transparent;color:white;font-family:inherit} .rv-share-panel{box-sizing:border-box;width:100%;max-height:50dvh;overflow-y:auto;background:#292c33;border-radius:20px 20px 0 0;padding:10px 8px max(10px,env(safe-area-inset-bottom));color:white;overscroll-behavior:contain} .rv-share-panel button{border:0;background:none;color:inherit;padding:0;cursor:pointer;font:inherit;min-width:0} .rv-share-head{display:flex;align-items:center;justify-content:space-between;padding:0 8px 8px} .rv-share-head button{width:32px;height:32px;display:grid;place-items:center} .rv-share-head input{min-width:0;flex:1;background:#41444c;color:white;border:0;border-radius:10px;padding:7px;font-size:16px} .rv-share-people{display:flex;flex-wrap:nowrap;gap:8px;width:100%;max-width:100%;min-width:0;box-sizing:border-box;overflow-x:scroll;overflow-y:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 4px 8px;touch-action:pan-x}.rv-share-people::-webkit-scrollbar{display:none}.rv-share-panel .rv-share-person{flex:0 0 58px;width:58px;min-width:58px;max-width:58px} .rv-share-person{flex:0 0 58px;display:flex;flex-direction:column;align-items:center;gap:4px} .rv-share-avatar{width:46px;height:46px;border-radius:50%;background:#474b58;display:grid;place-items:center;position:relative} .rv-share-avatar img{width:100%;height:100%;object-fit:cover;border-radius:50%} .rv-share-person small{font-size:10px;line-height:12px;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .rv-share-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;padding:5px 0} .rv-share-action{display:flex;flex-direction:column;align-items:center;gap:4px} .rv-share-action span{width:clamp(30px,10vw,44px);aspect-ratio:1;border-radius:50%;display:grid;place-items:center} .rv-share-action small{font-size:10px;line-height:12px;text-align:center;overflow-wrap:anywhere} .rv-share-action:disabled{opacity:.4} .rv-share-note{font-size:11px;margin:4px 8px} .rv-share-send{display:block;margin:2px auto 5px!important;padding:5px 14px!important;background:#e82b75!important;border-radius:16px} `}</style>
      <section className="rv-share-panel" role="dialog" aria-modal="true" aria-label={t("Enviar a")} onClick={e=>e.stopPropagation()}>
        <header className="rv-share-head"><button type="button" aria-label={t("Buscar amigos")} onClick={()=>{setShareSearchOpen(v=>!v);setShareSearch("");}}><Search size={22}/></button>{shareSearchOpen?<input autoFocus placeholder={t("Nombre o @usuario")} value={shareSearch} onChange={e=>setShareSearch(e.target.value)}/>:<strong>{t("Enviar a")}</strong>}<button type="button" aria-label={t("Cerrar")} disabled={shareSending} onClick={()=>setSharePost(null)}><X size={22}/></button></header>
        <div className="rv-share-people" onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()} onPointerDown={e=>e.stopPropagation()} onPointerMove={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}>{shareLoading?<small>{t("Buscando amigos…")}</small>:people.length?people.map(person=><button key={person.id} type="button" className="rv-share-person" onClick={()=>toggleShareRecipient(person.id)}><span className="rv-share-avatar" style={{outline:shareSelected.includes(person.id)?"2px solid #f52b88":"none"}}>{person.avatar_url?<img src={person.avatar_url} alt="" decoding="async"/>:(person.display_name||person.username||"R").slice(0,1).toUpperCase()}{shareSelected.includes(person.id)&&<Check size={16} style={{position:"absolute",bottom:0,right:0,background:"#e82b75",borderRadius:"50%"}}/>}</span><small>{person.display_name||person.username||t("Usuario")}</small></button>):<small>{t("No hay amigos disponibles.")}</small>}</div>
        {shareSelected.length>0&&<button type="button" className="rv-share-send" disabled={shareSending} onClick={sendSharedPost}>{shareSending?t("Enviando…"):`${t("Enviar")} (${shareSelected.length})`}</button>}
        <div className="rv-share-grid">{action("Repost",RefreshCw,"#d8b900",pending("Repost"))}{action("WhatsApp",MessageCircle,"#20ba60",()=>external("wa"))}{action("SMS",MessageSquare,"#23c86b",()=>external("sms"))}{action("Copiar enlace",LinkIcon,"#2166ef",copyShareLink)}{action("Facebook",Facebook,"#1877f2",()=>external("fb"))}{action("Estado",MessageCircle,"#20ba60",()=>external("status"))}</div>
        <div className="rv-share-grid">{action("Reportar",ShieldCheck,"#484c55",()=>{const id=sharePost.id;openPost(sharePost);setSharePost(null);startReport("post",id);},sharePost.user_id===user?.id)}{action("No me interesa",Ban,"#484c55",()=>hideFriendPost(sharePost),!!hiddenPostsController.pending||!hiddenPostsController.ready||sharePost.user_id===user?.id)}{action(preparedMusicVideo?.postId===sharePost.id?"Guardar video":"Descargar",Download,"#484c55",downloadSharedPost,shareDownloading||!user?.id||(sharePost.user_id!==user.id&&sharePost.visibility!=="public"))}{action(sharingStory?(uiText(appLanguage,"Cargando…","Loading…")):(uiText(appLanguage,"Añadir a historia","Add to Story")),Plus,"#484c55",addPostToStory,sharingStory||!user?.id||(sharePost.visibility!=="public"&&sharePost.user_id!==user.id))}{action("Promocionar",Radio,"#484c55",pending("Promocionar"))}<ReactionStartButton supabase={supabase} userId={user?.id} post={sharePost} lang={appLanguage} onReact={startLinkedReaction}/></div>
        <ReactionPermission supabase={supabase} userId={user?.id} post={sharePost} lang={appLanguage}/>
        {(shareError||shareSuccess||shareDownloadStage)&&<p className="rv-share-note" role="status">{shareError||shareDownloadStage||shareSuccess}</p>}
      </section></div>,document.body);
  }

  async function copyPostLink(){
    const url=`${window.location.origin}/?post=${selectedPost?.id||""}`;
    try{await navigator.clipboard.writeText(url);setPostActionMessage(t("Enlace copiado."));}
    catch{setPostActionMessage(t("No se pudo copiar el enlace."));}
    setPostMenuOpen(false);
  }

  async function setPostPin(position){
    if(!selectedPost || selectedPost.user_id!==user?.id)return;
    try{
      if(position){
        await supabase.from("posts").update({pinned_position:null}).eq("user_id",user.id).eq("pinned_position",position);
      }
      const {error}=await supabase.from("posts").update({pinned_position:position}).eq("id",selectedPost.id).eq("user_id",user.id);
      if(error)throw error;
      setSelectedPost(p=>({...p,pinned_position:position}));
      setPostMenuOpen(false);
      await loadProfilePosts();
      setPostActionMessage(position?`${t("Fijada en posición")} ${position}.`:t("Publicación desfijada."));
    }catch(e){setPostActionMessage(t("No se pudo cambiar el pin."));}
  }

  async function deleteSelectedPost(){
    if(!selectedPost || selectedPost.user_id!==user?.id)return;
    try{
      const {error}=await supabase.from("posts").delete().eq("id",selectedPost.id).eq("user_id",user.id);
      if(error)throw error;
      const marker="/storage/v1/object/public/media/";
      if(selectedPost.media_path?.includes(marker)){
        const path=decodeURIComponent(selectedPost.media_path.split(marker)[1]);
        await supabase.storage.from("media").remove([path]);
      }
      setSelectedPost(null);setPostMenuOpen(false);await loadProfilePosts();
    }catch(e){setPostActionMessage(t("No se pudo eliminar la publicación."));}
  }

  useEffect(()=>{
    if(!supabase){setLoading(false);return;}

    let alive=true;
    let initialized=false;
    let initialRouteChosen=false;

    async function routeSignedInUser(u){
      if(!u || !alive)return;
      setUser(u);
      const existingProfile=await loadProfile(u);
      if(!alive)return;
      setView(existingProfile ? "home" : "profile");
      initialRouteChosen=true;
    }

    async function initialize(){
      // getSession() restores the saved browser/device session from storage.
      const {data,error}=await supabase.auth.getSession();
      if(!alive)return;

      if(error){
        console.error("Session restore error:",error);
      }

      const session=data?.session??null;

      if(session?.user){
        // Validate against Supabase Auth: a cached session may belong to a deleted user.
        const {data:verified,error:verifyError}=await supabase.auth.getUser();
        if(!alive)return;
        if(verifyError || !verified?.user || verified.user.id!==session.user.id){
          await supabase.auth.signOut({scope:"local"});
          if(!alive)return;
          setUser(null);
          setProfile(null);
          setView("home");
        }else{
          await routeSignedInUser(verified.user);
        }
      }else{
        setUser(null);
        setProfile(null);
      }

      initialized=true;
      if(alive)setLoading(false);
    }

    initialize();

    const {data:l}=supabase.auth.onAuthStateChange((event,session)=>{
      if(!alive)return;

      // Initial session is already handled by getSession() above.
      if(event==="INITIAL_SESSION" && !initialized)return;

      const u=session?.user??null;

      if(!u){
        setUser(null);
        setProfile(null);
        setView("home");
        setLoading(false);
        return;
      }

      // Route only once. Later Supabase session events must preserve the current screen.
      if(!initialRouteChosen){
        routeSignedInUser(u);
      }else{
        setUser(u);
      }
      setLoading(false);
    });

    return()=>{
      alive=false;
      l.subscription.unsubscribe();
    };
  },[supabase,loadProfile]);

  useEffect(()=>{
    if(!uploadOpen || uploadFile)return;
    startCamera(cameraFacing);
    return()=>{ stopCamera(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[uploadOpen,cameraMode]);


  async function signInWithGoogle(){
    await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin,queryParams:{prompt:"select_account"}}});
  }

  async function signOut(){await supabase.auth.signOut();}

  function norm(v){
    return v.replace(/\s+/g,"").replace(/[^A-Za-z0-9._]/g,"").slice(0,24);
  }

  


 async function applyCameraZoom(next){
   const track=cameraZoomTrackRef.current;
   const range=cameraZoomRange;
   if(!track || !range)return;
   const value=Math.max(range.min,Math.min(range.max,Number(next)));
   try{
     await track.applyConstraints({advanced:[{zoom:value}]});
     setCameraZoom(value);
   }catch(err){console.warn("Zoom no disponible:",err);}
 }
 function zoomGestureStart(e){
   if(!cameraZoomRange)return;
   const y=e.touches?.[0]?.clientY;
   if(y!==undefined)cameraZoomGestureRef.current={y,zoom:cameraZoom};
 }
 function zoomGestureMove(e){
   const start=cameraZoomGestureRef.current;
   if(!start || !cameraZoomRange)return;
   e.preventDefault();
   const y=e.touches?.[0]?.clientY;
   if(y===undefined)return;
   const delta=(start.y-y)/240*(cameraZoomRange.max-cameraZoomRange.min);
   applyCameraZoom(start.zoom+delta);
 }

 async function stopCamera(){
   stopCameraProcessing();
   deepARRequestRef.current++;
   deepARBusyRef.current=false;setDeepARBusy(false);
   resetDeepAREngine();
   setDeepAREffect(null);setDeepARError("");
   cameraZoomTrackRef.current=null;
   setCameraZoomRange(null);
   setCameraZoom(1);
   if(cameraStream){
     cameraStream.getTracks().forEach(t=>t.stop());
   }
   setCameraStream(null);
   if(recordTimerRef.current){
     clearInterval(recordTimerRef.current);
     recordTimerRef.current=null;
   }
   setRecording(false);
   setRecordPaused(false);
   recordElapsedRef.current=0;
   setRecordSeconds(0);
   cameraMusicRef.current?.pause();
 }

 async function startCamera(facing=cameraFacing){
   setCameraError("");
   try{
     await stopCamera();
     if(!navigator?.mediaDevices?.getUserMedia){
       setCameraError(t("La cámara no está disponible en este navegador."));
       return;
     }

     const stream=await navigator.mediaDevices.getUserMedia({
       video:cameraMode==="photo"
         ? {facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:960},aspectRatio:{ideal:4/3}}
         : {facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:960},aspectRatio:{ideal:4/3}},
       audio:cameraMode==="video"
     });

     const track=stream.getVideoTracks()[0];
     cameraZoomTrackRef.current=track || null;
     const caps=track?.getCapabilities?.();
     const range=caps?.zoom;
     if(range && Number.isFinite(range.min) && Number.isFinite(range.max) && range.max>range.min){
       setCameraZoomRange({min:range.min,max:range.max});
       const current=track.getSettings?.().zoom ?? Math.max(1,range.min);
       setCameraZoom(current);
     }else{
       setCameraZoomRange(null);
       setCameraZoom(1);
     }
     setCameraStream(stream);
     setTimeout(()=>{
       if(cameraVideoRef.current){
         cameraVideoRef.current.srcObject=stream;
         cameraVideoRef.current.play().catch(()=>{});
       }
     },0);
   }catch(err){
     console.error(err);
     setCameraError(t("No se pudo abrir la cámara. Revisa los permisos."));
   }
 }

 async function flipCamera(){
   const next=cameraFacing==="user"?"environment":"user";
   setCameraFacing(next);
   await startCamera(next);
 }

 async function capturePhoto(){
   // Solo fotografía. No modificar la ruta de grabación de video.
   const rawVideo=cameraVideoRef.current;
   const arCanvas=deepAREffect ? deepARRef.current?.getCanvas?.() : null;
   const source=arCanvas||rawVideo;
   if(!source)return;
   const sourceW=source.videoWidth||source.width;
   const sourceH=source.videoHeight||source.height;
   if(!sourceW||!sourceH){setCameraError(t("La cámara todavía no está lista para tomar fotos."));return;}
   const bounds=rawVideo?.getBoundingClientRect?.()||source.getBoundingClientRect();
   const displayW=bounds.width||9,displayH=bounds.height||16;
   const ratio=cameraMode==="photo" && !deepAREffect ? sourceW/sourceH : displayW/displayH;
   let cropW=sourceW,cropH=sourceH;
   if(sourceW/sourceH>ratio)cropW=sourceH*ratio;
   else cropH=sourceW/ratio;
   const cropX=(sourceW-cropW)/2,cropY=(sourceH-cropH)/2;
   const canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(cropW));
   canvas.height=Math.max(1,Math.round(cropH));
   const ctx=canvas.getContext("2d",{willReadFrequently:true});
   if(!ctx){setCameraError(t("No se pudo preparar la fotografía."));return;}
   try{
     if(deepAREffect){
       // WebGL puede entregar un buffer negro al leerlo fuera de su renderizado.
       // El SDK proporciona una captura sincronizada con su renderizador.
       const engine=deepARRef.current;
       let screenshot=null;
       if(typeof engine?.takeScreenshot==="function"){
         screenshot=await engine.takeScreenshot();
       }
       if(screenshot){
         let image=null,objectUrl=null;
         try{
           if(typeof screenshot==="string"){
             image=await createImage(screenshot.startsWith("data:")||screenshot.startsWith("blob:")?screenshot:`data:image/png;base64,${screenshot}`);
           }else if(screenshot instanceof Blob){
             objectUrl=URL.createObjectURL(screenshot);
             image=await createImage(objectUrl);
           }else if(screenshot instanceof HTMLCanvasElement||screenshot instanceof HTMLImageElement||screenshot instanceof ImageBitmap){
             image=screenshot;
           }
           if(image){
             const iw=image.naturalWidth||image.videoWidth||image.width;
             const ih=image.naturalHeight||image.videoHeight||image.height;
             const sw=iw/ih>ratio?ih*ratio:iw;
             const sh=iw/ih>ratio?ih:iw/ratio;
             ctx.drawImage(image,(iw-sw)/2,(ih-sh)/2,sw,sh,0,0,canvas.width,canvas.height);
           }else ctx.drawImage(source,cropX,cropY,cropW,cropH,0,0,canvas.width,canvas.height);
         }finally{if(objectUrl)URL.revokeObjectURL(objectUrl);}
       }else{
         // Dar oportunidad a DeepAR de renderizar un fotograma reciente.
         await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
         ctx.drawImage(source,cropX,cropY,cropW,cropH,0,0,canvas.width,canvas.height);
       }
       // Evitar guardar silenciosamente un fotograma WebGL vacío.
       const sample=ctx.getImageData(0,0,canvas.width,canvas.height).data;
       let lit=0;
       for(let i=0;i<sample.length;i+=Math.max(4,Math.floor(sample.length/1600/4)*4)){
         if(sample[i]+sample[i+1]+sample[i+2]>24){lit++;if(lit>8)break;}
       }
       if(lit<=8)throw new Error("DeepAR devolvió una imagen vacía. Prueba otra vez; no se guardó una foto negra.");
     }else{
       // Invertir una sola vez en el lienzo de origen, nunca en el lienzo
       // que aplica los filtros (suavidad usaba esa transformación de nuevo).
       const photoSource=document.createElement("canvas");
       photoSource.width=canvas.width;photoSource.height=canvas.height;
       const pctx=photoSource.getContext("2d");
       if(cameraFacing==="user"){
         pctx.translate(photoSource.width,0);
         pctx.scale(-1,1);
       }
       pctx.drawImage(source,cropX,cropY,cropW,cropH,0,0,photoSource.width,photoSource.height);
       // Aplicar color/luz una sola vez. Evitar el segundo dibujo de
       // suavizado en fotografías, que puede dejar una imagen fantasma.
       const previousEffects=cameraEffectsRef.current;
       try{
         cameraEffectsRef.current={...previousEffects,soft:0};
         paintCameraEffects(ctx,photoSource,0,0,canvas.width,canvas.height);
       }finally{
         cameraEffectsRef.current=previousEffects;
       }
     }
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.92));
     if(!blob)throw new Error("No se pudo guardar la fotografía.");
     const file=new File([blob],`rivyza-photo-${Date.now()}.jpg`,{type:"image/jpeg"});
     setUploadType("photo");
     setUploadFile(file);
     if(uploadPreview)URL.revokeObjectURL(uploadPreview);
     setUploadPreview(URL.createObjectURL(file));
     await stopCamera();
   }catch(err){
     console.error("RIVYZA foto:",err);
     setCameraError(err?.message||t("No se pudo capturar la foto. Intenta otra vez."));
   }
 }

 // Cada tramo se graba en su propio archivo; así X realmente puede descartarlo.
 function createCameraSegment(){
   const preferred=["video/mp4;codecs=h264,aac","video/mp4","video/webm;codecs=vp8,opus","video/webm"];
   const mime=preferred.find(t=>window.MediaRecorder && MediaRecorder.isTypeSupported?.(t))||"";
   const recorder=new MediaRecorder(cameraRecordingStream(),mime?{mimeType:mime}:undefined);
   const chunks=[];
   recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
   recorder.onstop=()=>{
     const duration=Math.max(0,cameraSegmentDurationRef.current || (recordElapsedRef.current-cameraSegmentStartRef.current));
     if(chunks.length && duration>.05){
       cameraSegmentsRef.current.push({blob:new Blob(chunks,{type:recorder.mimeType||mime||"video/mp4"}),duration});
       setCameraSegmentCount(cameraSegmentsRef.current.length);
       setCameraSegmentBoundaries(cameraSegmentsRef.current.map((part,i,arr)=>arr.slice(0,i+1).reduce((n,p)=>n+p.duration,0)));
     }
     cameraSegmentSavingRef.current=false;
     setCameraSegmentSaving(false);
     if(cameraDeletePendingRef.current){
       cameraDeletePendingRef.current=false;
       if(cameraSegmentsRef.current.length)removeLastSavedCameraSegment();
       else {recordElapsedRef.current=Math.max(0,cameraSegmentStartRef.current);setRecordSeconds(recordElapsedRef.current);setCameraError(t("No se pudo guardar el último tramo; el contador volvió al punto anterior."));}
     }
     if(cameraFinishRef.current){cameraFinishRef.current=false;void finishCameraSegments();}
   };
   mediaRecorderRef.current=recorder;
   cameraSegmentStartRef.current=recordElapsedRef.current;
   cameraSegmentDurationRef.current=0;
   recordStartedAtRef.current=Date.now();
   recorder.start(250);
 }
 function cameraTick(){
   if(recordTimerRef.current)clearInterval(recordTimerRef.current);
   recordTimerRef.current=setInterval(()=>{
     const elapsed=recordElapsedRef.current+(Date.now()-recordStartedAtRef.current)/1000;
     setRecordSeconds(Math.min(recordLimit,elapsed));
     if(elapsed>=recordLimit){
       // Auto-pause at the selected limit, including uninterrupted recordings.
       // Do not finalize/export: show the existing Terminar button first.
       clearInterval(recordTimerRef.current);
       recordTimerRef.current=null;
       const rec=mediaRecorderRef.current;
       if(rec?.state==="recording" && !cameraSegmentSavingRef.current){
         recordElapsedRef.current=recordLimit;
         setRecordSeconds(recordLimit);
         cameraMusicRef.current?.pause();
         setRecordPaused(true);
         cameraSegmentDurationRef.current=Math.max(0,recordLimit-cameraSegmentStartRef.current);
         cameraSegmentSavingRef.current=true;
         setCameraSegmentSaving(true);
         rec.stop();
       }
     }
   },80);
 }
 async function startRecording(){
   if(!cameraStream || recording || cameraExporting)return;
   try{
     cameraSegmentsRef.current=[];setCameraSegmentCount(0);setCameraSegmentBoundaries([]);
     cameraDeletePendingRef.current=false;cameraSegmentSavingRef.current=false;setCameraSegmentSaving(false);
     recordElapsedRef.current=0;setRecordSeconds(0);
     setRecordPaused(false);setRecording(true);
     createCameraSegment();cameraTick();
     if(musicSelected && cameraMusicRef.current){
       cameraMusicRef.current.currentTime=Math.max(0,Number(musicStart)||0);
       cameraMusicRef.current.play().catch(()=>{});
     }
   }catch(err){setRecording(false);setCameraError(t("No se pudo iniciar la grabación: ")+(err.message||err));}
 }
 function pauseOrResumeRecording(){
   const rec=mediaRecorderRef.current;
   if(!recording || cameraExporting)return;
   if(!recordPaused){
     if(!rec || rec.state!=="recording")return;
     recordElapsedRef.current+=Math.max(0,(Date.now()-recordStartedAtRef.current)/1000);
     setRecordSeconds(recordElapsedRef.current);
     clearInterval(recordTimerRef.current);recordTimerRef.current=null;
     cameraMusicRef.current?.pause();
     setRecordPaused(true);
     cameraSegmentDurationRef.current=recordElapsedRef.current-cameraSegmentStartRef.current;
     cameraSegmentSavingRef.current=true;setCameraSegmentSaving(true);
     rec.stop();
   }else{
     if(recordElapsedRef.current>=recordLimit-0.01)return;
     if(rec?.state!=="inactive" || cameraSegmentSavingRef.current || cameraDeletePendingRef.current)return;
     try{
       createCameraSegment();setRecordPaused(false);cameraTick();
       if(musicSelected)cameraMusicRef.current?.play().catch(()=>{});
     }catch(err){setCameraError(t("No se pudo continuar la grabación: ")+(err.message||err));}
   }
 }
 function removeLastSavedCameraSegment(){
   const segments=cameraSegmentsRef.current;
   if(!segments.length){setCameraError(t("Espera un momento: el último segmento todavía no está guardado."));return;}
   segments.pop();
   setCameraError("");
   setCameraSegmentCount(segments.length);
   setCameraSegmentBoundaries(segments.map((part,i)=>segments.slice(0,i+1).reduce((n,p)=>n+p.duration,0)));
   // Restar la duración del último segmento, sin borrar los anteriores.
   recordElapsedRef.current=Math.max(0,segments.reduce((sum,part)=>sum+part.duration,0));
   cameraSegmentStartRef.current=recordElapsedRef.current;
   cameraSegmentDurationRef.current=0;
   setRecordSeconds(recordElapsedRef.current);
   if(cameraMusicRef.current){
     cameraMusicRef.current.pause();
     try{cameraMusicRef.current.currentTime=Math.max(0,(Number(musicStart)||0)+recordElapsedRef.current);}catch{}
   }
 }
 function deleteLastCameraSegment(){
   if(cameraExporting)return;
   if(!recording || !recordPaused){setCameraError(t("Primero pausa la grabación para borrar el último tramo."));return;}
   setCameraError("");
   // Si MediaRecorder aún está cerrando el segmento, solicitar borrado al onstop.
   if(cameraSegmentSavingRef.current || (mediaRecorderRef.current && mediaRecorderRef.current.state!=="inactive")){
     cameraDeletePendingRef.current=true;
     setCameraError(t("Guardando el último tramo para eliminarlo…"));
     return;
   }
   removeLastSavedCameraSegment();
 }
 function stopRecording(){
   if(!recording || cameraExporting)return;
   cameraMusicRef.current?.pause();
   clearInterval(recordTimerRef.current);recordTimerRef.current=null;
   const rec=mediaRecorderRef.current;
   cameraFinishRef.current=true;
   if(rec?.state==="recording"){
     cameraSegmentSavingRef.current=true;setCameraSegmentSaving(true);
     recordElapsedRef.current+=Math.max(0,(Date.now()-recordStartedAtRef.current)/1000);
     setRecordSeconds(recordElapsedRef.current);
     cameraSegmentDurationRef.current=recordElapsedRef.current-cameraSegmentStartRef.current;
     rec.stop();
   }else if(rec?.state==="inactive" && !cameraSegmentSavingRef.current){
     cameraFinishRef.current=false;void finishCameraSegments();
   }
 }
 async function finishCameraSegments(){
   const segments=cameraSegmentsRef.current;
   if(!segments.length){setRecording(false);setRecordPaused(false);return;}
   setCameraExporting(true);
   try{
     let blob=segments[0].blob;
     if(segments.length>1){
       // FFmpeg re-multiplexa cada segmento: nunca concatenar MP4 a ciegas.
       const [{FFmpeg},{fetchFile,toBlobURL}]=await Promise.all([import("@ffmpeg/ffmpeg"),import("@ffmpeg/util")]);
       const ffmpeg=new FFmpeg();
       const base="https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";
       await ffmpeg.load({coreURL:await toBlobURL(`${base}/ffmpeg-core.js`,"text/javascript"),wasmURL:await toBlobURL(`${base}/ffmpeg-core.wasm`,"application/wasm")});
       const extension=segments[0].blob.type.includes("webm")?"webm":"mp4";
       let concat="";
       for(let i=0;i<segments.length;i++){
         const name=`segment${i}.${extension}`;
         await ffmpeg.writeFile(name,await fetchFile(segments[i].blob));
         concat+=`file '${name}'\n`;
       }
       await ffmpeg.writeFile("segments.txt",new TextEncoder().encode(concat));
       await ffmpeg.exec(["-f","concat","-safe","0","-i","segments.txt","-c","copy",`joined.${extension}`]);
       const bytes=await ffmpeg.readFile(`joined.${extension}`);
       blob=new Blob([bytes],{type:segments[0].blob.type});
       ffmpeg.terminate();
     }
     const type=blob.type||"video/mp4";
     const ext=type.includes("webm")?"webm":"mp4";
     const file=new File([blob],`rivyza-video-${Date.now()}.${ext}`,{type});
     setUploadType("video");setUploadFile(file);
     setUploadPreview(old=>{if(old)URL.revokeObjectURL(old);return URL.createObjectURL(file);});
     await stopCamera();
     cameraSegmentsRef.current=[];setCameraSegmentCount(0);
   }catch(err){
     console.error("RIVYZA segment export",err);
     setCameraError(t("No se pudieron unir los segmentos en este dispositivo. La grabación sigue disponible; intenta terminar de nuevo. ")+(err.message||""));
     setRecordPaused(true);
   }finally{setCameraExporting(false);}
 }

 async function openLiveCreator(fromCamera=false,fromProfile=false,launchCategory=null){
   if(profileFromControl){setProfileFromControl(false);setSelectedPost(null);setView("control");return;}if(profileFromLive){returnToLive();return;}
   if(fromCamera){
     if(recording||cameraSegmentSaving||cameraExporting)return;
     await stopCamera();
     resetUpload();
     setUploadOpen(false);
   }
   liveReturnToProfileRef.current=fromProfile;
   liveReturnToDjRef.current=launchCategory==='dj';
   setLiveLaunchCategory(launchCategory==='dj'?'dj':null);
   liveExitHandledRef.current=false;
   setSelectedLiveRoom(null);
   setProfileFromLive(false);
   setView("liveStudio");
 }

 function resetUpload(){
   setReactionSourceId(null);
   setVideoTexts([]);setVideoTextId(null);setPostStickers([]);setPostStickerId(null);
   setCameraTone("natural");
   cameraEffectsRef.current={...cameraEffectsRef.current,tone:"natural"};
   setCameraEffectsTab("filters");
   setCameraEffectsOpen(false);
   if(uploadPreview) URL.revokeObjectURL(uploadPreview);
   setUploadFile(null);
   setUploadPreview("");
   setPostCropOpen(false);setPostCropPixels(null);
   setUploadCaption("");
   setMusicSelected(false);setMusicPanel("");setMusicStart(0);setMusicLength(15);setEditorVideoDuration(0);setVideoTrimStart(0);setVideoTrimLength(60);setVideoTrimOpen(false);trimPreviewActive.current=false;setTrimPreviewError("");
   setOriginalVolume(50);setMusicVolume(50);setVideoFilter("original");setVideoFilterStrength(70);setVideoFilterOpen(false);setVideoTrimOpen(false);trimPreviewActive.current=false;++trimPreviewRequest.current;setTrimPreviewError("");setVideoTrimStart(0);setVideoTrimEnd(0);
   setUploadVisibility("public");
   setUploadMessage("");
 }

 function chooseUploadType(type){
   resetUpload();
   setUploadType(type);
 }

 function onPickPostFile(e){
   const file=e.target.files?.[0];
   if(!file)return;

   const isVideo=file.type.startsWith("video/") || (!file.type && /\.(mp4|mov|webm|m4v)$/i.test(file.name));
   const isPhoto=file.type.startsWith("image/") || (!file.type && /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name));

   if(!isPhoto && !isVideo){
     setUploadMessage(uiText(appLanguage,"Selecciona una foto o video.","Select a photo or video."));
     return;
   }

   if(file.size > (isVideo?500:50)*1024*1024){
     setUploadMessage(uiTemplate(appLanguage,"El archivo supera el límite de {limit} MB.","File exceeds the {limit} MB limit.",{limit:isVideo?500:50}));
     return;
   }

   if(!isVideo)setReactionSourceId(null);
   setUploadType(isVideo?"video":"photo");
   setEditorVideoDuration(0);setVideoTrimStart(0);setVideoTrimLength(60);setVideoTrimOpen(false);trimPreviewActive.current=false;setTrimPreviewError("");
   setVideoTexts([]);setVideoTextId(null);setPostStickers([]);setPostStickerId(null);setPostStickerClose(v=>v+1);setPostPhotoRatio(0);
   setUploadFile(file);
   setUploadPreview(URL.createObjectURL(file));
   setUploadMessage("");
 }

 function prepareEditorMix(){
   // Safari en iPhone no respeta HTMLMediaElement.volume; Web Audio permite mezclar ambos.
   const video=editorVideoRef.current, audio=editorMusicRef.current;
   const Ctx=typeof window!=="undefined"&&(window.AudioContext||window.webkitAudioContext);
   if(!Ctx || !audio)return false;
   try{
     let mix=editorMixRef.current;
     if(!mix){
       const ctx=new Ctx();
       mix={ctx,videoNode:null,audioNode:null,videoGain:null,audioGain:null,videoElement:null,audioElement:null};
       editorMixRef.current=mix;
     }
     if(mix.audioElement!==audio){
       mix.audioNode=mix.ctx.createMediaElementSource(audio);
       mix.audioGain=mix.ctx.createGain();
       mix.audioNode.connect(mix.audioGain).connect(mix.ctx.destination);
       mix.audioElement=audio;
     }
     if(video && mix.videoElement!==video){
       mix.videoNode=mix.ctx.createMediaElementSource(video);
       mix.videoGain=mix.ctx.createGain();
       mix.videoNode.connect(mix.videoGain).connect(mix.ctx.destination);
       mix.videoElement=video;
     }
     // Con MediaElementSource, volumen nativo a 100%; la mezcla se controla con GainNode.
     audio.volume=1;
     if(video)video.volume=1;
     mix.audioGain.gain.value=musicVolume/100;
     if(mix.videoGain)mix.videoGain.gain.value=musicSelected?originalVolume/100:1;
     if(mix.ctx.state==="suspended")mix.ctx.resume().catch(()=>{});
     return true;
   }catch(err){
     console.warn("RIVYZA MUSIC: Web Audio no disponible",err);
     return false;
   }
 }
 function setEditorMixVolume(kind,value){
   const mix=editorMixRef.current;
   const gain=kind==="music"?mix?.audioGain:mix?.videoGain;
   if(gain){gain.gain.value=value/100;return;}
   const el=kind==="music"?editorMusicRef.current:editorVideoRef.current;
   if(el)el.volume=value/100;
 }
 async function withPublishTimeout(promise,seconds,stage){
   let timer;
   try{
     return await Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{
       timer=setTimeout(()=>reject(new Error(`La operación "${stage}" tardó más de ${seconds} segundos.`)),seconds*1000);
     })]);
   }finally{clearTimeout(timer);}
 }
 // Supabase Storage resumable upload: 6MB chunks, retry on temporary network errors.
 async function uploadVideoResumable(file,path){
   const contentType=path.toLowerCase().endsWith(".webm")?"video/webm":path.toLowerCase().endsWith(".mov")?"video/quicktime":"video/mp4";
   await turboUpload(supabase,"media",path,file,{contentType,onProgress:p=>setPublishStage(`Subiendo video… ${p}%`)});
 }
 // Portada del primer fotograma: archivo JPG independiente, sin alterar el video ni su audio.
 async function createVideoCover(file){
   if(typeof document==="undefined")return null;
   const url=URL.createObjectURL(file);
   const v=document.createElement("video");
   v.muted=true;v.playsInline=true;v.preload="auto";
   try{
     const frame=await new Promise((resolve,reject)=>{
       const timeout=setTimeout(()=>reject(new Error("Tiempo agotado al crear portada")),12000);
       let done=false;
       const finish=(error)=>{if(done)return;done=true;clearTimeout(timeout);error?reject(error):resolve(true);};
       v.onloadeddata=()=>{
         if(v.videoWidth&&v.videoHeight){
           if(v.duration>0.15){try{v.currentTime=0.08;}catch(e){finish();}}
           else finish();
         }
       };
       v.onseeked=()=>finish();
       v.onerror=()=>finish(new Error("Video no disponible para portada"));
       v.src=url;v.load();
     });
     if(!v.videoWidth||!v.videoHeight)return null;
     const c=document.createElement("canvas"),scale=Math.min(1,900/Math.max(v.videoWidth,v.videoHeight));
     c.width=Math.max(1,Math.round(v.videoWidth*scale));c.height=Math.max(1,Math.round(v.videoHeight*scale));
     c.getContext("2d").drawImage(v,0,0,c.width,c.height);
     return await new Promise(resolve=>c.toBlob(resolve,"image/jpeg",0.83));
   }catch(e){console.warn("RIVYZA: portada no disponible",e);return null;}
   finally{v.removeAttribute("src");try{v.load();}catch(e){}URL.revokeObjectURL(url);}
 }
 async function framePostPhoto(file){
   const url=URL.createObjectURL(file);
   try{
     const img=await createImage(url);
     const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;
     const ctx=canvas.getContext("2d");if(!ctx)throw Error("No se pudo preparar el encuadre.");
     ctx.fillStyle="#000";ctx.fillRect(0,0,1080,1920);
     const scale=Math.min(1080/img.naturalWidth,1920/img.naturalHeight);
     const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
     ctx.drawImage(img,(1080-w)/2,(1920-h)/2,w,h);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
     if(!blob)throw Error("No se pudo guardar el encuadre.");
     return new File([blob],"rivyza-frame.png",{type:"image/png"});
   }finally{URL.revokeObjectURL(url);}
 }
 async function publishPost(){
   if(!user || !supabase || !uploadFile){
     setUploadMessage(t("No se puede publicar: revisa tu sesión y selecciona una foto o video."));
     return;
   }

   setUploadingPost(true);
   if(reactionSourceId&&uploadType==="video"){
     try{
       const {data,error}=await supabase.rpc("rivyza_can_react",{p_source:reactionSourceId});
       if(error||data!==true)throw error||Error("permission");
     }catch(e){
       setUploadMessage(uiText(appLanguage,"El original ya no permite reacciones. Cierra o elimina el enlace antes de publicar.","The original no longer allows reactions. Close or clear the link before posting."));
       setUploadingPost(false);return;
     }
   }
   setUploadMessage(t("Preparando publicación…"));
   setPublishStage(t("Subiendo foto o video…"));

   try{
     const baseFile=uploadType==="photo"?await framePostPhoto(await getPhotoForPublishing()):await getVideoForPublishing();
     const publishFile=uploadType==="photo"&&postStickers.length?await bakeStickers(baseFile,postStickers,supabase):baseFile;
     const videoCover=uploadType==="video"?await createVideoCover(publishFile):null;
     const ext=(publishFile.name.split(".").pop()|| (uploadType==="photo"?"jpg":"mp4")).toLowerCase();
     const path=`${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}${uploadType==="photo"?"-frame916":""}.${ext}`;

     if(uploadType==="video"){
       await uploadVideoResumable(publishFile,path);
     }else{
       const {error:uploadError}=await withPublishTimeout(
         supabase.storage.from("media").upload(path,publishFile,{
           cacheControl:mediaCacheControl("media"),upsert:false,contentType:publishFile.type
         }),90,"Subir foto"
       );
       if(uploadError)throw uploadError;
     }

     // v8.7: renderizar voz + música dentro del MP4 ANTES de publicar.
     // Si el render falla, no publicar el video sin la mezcla solicitada.
     let finalPath=path;
     if(uploadType==="video" && musicSelected){
       setPublishStage(t("Mezclando tu voz y la música…"));
       const {data:{session},error:authError}=await supabase.auth.getSession();
       if(authError||!session?.access_token)throw new Error("Tu sesión venció. Inicia sesión otra vez.");
       const renderResponse=await withPublishTimeout(fetch("/api/render-video",{
         method:"POST",
         headers:{"Content-Type":"application/json",Authorization:`Bearer ${session.access_token}`},
         body:JSON.stringify({
           videoPath:path,
           musicStartSeconds:Math.max(0,Math.floor(Number(musicStart)||0)),
           originalVolume:Number(originalVolume),
           musicVolume:Number(musicVolume)
         })
       }),240,"Mezclar audio");
       const renderResult=await renderResponse.json().catch(()=>({}));
       if(!renderResponse.ok||!renderResult.ok||!renderResult.outputPath){
         throw new Error(renderResult.error||"No se pudo mezclar la voz con la música.");
       }
       finalPath=renderResult.outputPath;
     }

     if(uploadType==="video"&&!musicSelected&&publishFile.size>12*1024*1024){
       setPublishStage(t("Optimizando video…"));
       try{
         const {data:{session}}=await supabase.auth.getSession();
         if(session?.access_token){
           const response=await fetch("/api/compress-video",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({videoPath:path}),signal:AbortSignal.timeout(130000)});
           const result=await response.json();
           if(response.ok&&result.ok&&typeof result.outputPath==="string"&&result.outputPath.startsWith(user.id+"/"))finalPath=result.outputPath;
         }
       }catch(e){console.warn("Media Engine: using original video",e);}
     }

     // El JPG comparte la ruta final del video con sufijo .jpg; no requiere columna SQL.
     // Si el iPhone no permite extraer un fotograma, publicar normalmente sin portada.
     if(uploadType==="video"&&videoCover){
       const {error:coverError}=await supabase.storage.from("media").upload(`${finalPath}.jpg`,videoCover,{
         cacheControl:"31536000",upsert:true,contentType:"image/jpeg"
       });
       if(coverError)console.warn("RIVYZA: no se pudo subir portada",coverError);
     }

     setPublishStage(t("Guardando publicación…"));
     const {data:pub}=supabase.storage.from("media").getPublicUrl(finalPath);
     const publicUrl=pub?.publicUrl;

     const {data:newPost,error:postError}=await withPublishTimeout(
       supabase.from("posts").insert({
         user_id:user.id,
         media_type:uploadType,
         ...(reactionSourceId&&uploadType==="video"?{reaction_source_id:reactionSourceId}:{}),
         media_path:publicUrl || finalPath,
         caption:uploadCaption.trim() || null,
         visibility:uploadVisibility,
         duration_seconds:uploadType==="video" ? Math.min(60,Math.ceil(Math.min(videoTrimLength,Math.max(0,editorVideoDuration-videoTrimStart))||recordLimit)) : null,
         music_path:musicSelected&&uploadType!=="video"?"/music/muevelo-sin-pensar.mp3":null,
         music_title:musicSelected?"Muévelo Sin Pensar (Remastered)":null,
         music_start_seconds:musicSelected?Math.max(0,Math.floor(Number(musicStart)||0)):null,
         music_clip_seconds:musicSelected?(uploadType==="video"&&editorVideoDuration>0?Math.ceil(editorVideoDuration):musicLength):null,
         original_volume:musicSelected?originalVolume:null,
         music_volume:musicSelected?musicVolume:null
       }).select("*").single(),
       30,"Guardar publicación"
     );

     if(postError){
       await supabase.storage.from("media").remove(finalPath===path?[path]:[path,finalPath]);
       throw postError;
     }

     setPublishStage(t("Publicado."));
     setUploadMessage(t("Publicado."));
     if(newPost){
       setProfilePosts(prev=>{
         const next=[newPost,...prev.filter(p=>p.id!==newPost.id)];
         return next.sort((a,b)=>{
           const ap=a.pinned_position ?? 99, bp=b.pinned_position ?? 99;
           if(ap!==bp)return ap-bp;
           return new Date(b.created_at)-new Date(a.created_at);
         });
       });
     }
     // Cerrar la cámara y regresar al feed tras una publicación confirmada.
     // La actualización del perfil no debe impedir la navegación.
     setUploadOpen(false);
     setSelectedPost(null);
     setFeedTab("forYou");
     setView("home");
     // La limpieza de la cámara no puede impedir volver al feed tras guardar.
     try{await stopCamera();}catch(cleanupError){console.warn("Cierre de cámara:",cleanupError);}
     try{resetUpload();}catch(cleanupError){console.warn("Limpieza de editor:",cleanupError);}
     void loadProfilePosts().catch(error=>console.warn("No se pudo actualizar el perfil tras publicar",error));
   }catch(err){
     console.error(err);
     setUploadMessage(t("Error al publicar: ")+(err?.message || t("No se pudo publicar. Revisa la conexión y las columnas de música en Supabase.")));
   }finally{
     setUploadingPost(false);
     setPublishStage("");
   }
 }


 function renderMusicSheet(inCamera){
   const clip=uploadType==="video"&&editorVideoDuration>0?editorVideoDuration:musicLength;
   const maxStart=Math.max(0,Math.floor(musicDuration-clip));
   const formatMusicTime=(seconds)=>{
     const v=Math.max(0,Math.floor(Number(seconds)||0));
     return `${Math.floor(v/60)}:${String(v%60).padStart(2,"0")}`;
   };
   const playMixedPreview=(next=musicStart)=>{
     const a=editorMusicRef.current,v=editorVideoRef.current;
     musicPreviewRef.current=true;
     const mixed=prepareEditorMix();
     if(v){
       v.pause();
       try{v.currentTime=0;}catch(_){}
       if(!mixed)v.volume=originalVolume/100;
     }
     if(a){
       a.pause();
       try{a.currentTime=next;}catch(_){}
       if(!mixed)a.volume=musicVolume/100;
     }
     if(v){
       // The video is the clock: start its original audio and the music together.
       v.play().then(()=>{
         if(a&&!v.paused){
           try{a.currentTime=next+v.currentTime;}catch(_){}
           a.play().catch(()=>void 0);
         }
       }).catch(()=>void 0);
     }else if(a){a.play().catch(()=>void 0);}
   };
   const seekMusicStart=(n)=>{
     const next=Math.max(0,Math.min(maxStart,Number(n)||0));
     setMusicStart(next);
     playMixedPreview(next);
   };
   const dragTimeline=(e)=>{
     const r=e.currentTarget.getBoundingClientRect();
     if(!r.width)return;
     const ratio=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
     const next=(ratio*musicDuration)-(musicDragRef.current?.offset??clip/2);
     seekMusicStart(next);
   };
   const musicTimeline=musicSelected&&<div className="rivyza-music-timeline">
     <div className="rivyza-music-timeline-heading"><strong>{t("Arrastra el fragmento")}</strong><span>{formatMusicTime(musicStart)} – {formatMusicTime(musicStart+clip)} · {clip.toFixed(1)} s</span></div>
     <div className="rivyza-music-wave-viewport" role="slider" tabIndex={0} aria-label={t("Arrastra el fragmento de música sobre la canción completa")} aria-valuemin={0} aria-valuemax={maxStart} aria-valuenow={musicStart}
       onPointerDown={e=>{const r=e.currentTarget.getBoundingClientRect();const at=(e.clientX-r.left)/Math.max(1,r.width)*musicDuration;musicDragRef.current={offset:at>=musicStart&&at<=musicStart+clip?at-musicStart:clip/2};e.currentTarget.setPointerCapture?.(e.pointerId);dragTimeline(e);}}
       onPointerMove={e=>{if(musicDragRef.current)dragTimeline(e);}}
       onPointerUp={e=>{musicDragRef.current=null;e.currentTarget.releasePointerCapture?.(e.pointerId);}}
       onPointerCancel={()=>{musicDragRef.current=null;}}
       onKeyDown={e=>{if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();seekMusicStart(musicStart+(e.key==="ArrowRight"?.5:-.5));}}}>
       <div className="rivyza-music-wave-track">
         {Array.from({length:90},(_,i)=><span key={i} style={{height:`${20+Math.abs(Math.sin(i*1.67)*Math.cos(i*.37))*70}%`}}/>)}
       </div>
       <div className="rivyza-music-selection-window" style={{left:`${musicStart/Math.max(1,musicDuration)*100}%`,width:`${Math.min(100,clip/Math.max(1,musicDuration)*100)}%`,transform:"none",minWidth:0,maxWidth:"none"}} aria-hidden="true"><span className="rivyza-music-handle"/><strong>{Math.round(clip)} s</strong><span className="rivyza-music-handle"/></div>
     </div>
     <div className="rivyza-music-timeline-times"><span>0:00</span><span>{t("Canción completa:")} {formatMusicTime(musicDuration)}</span></div>
     <small>{uiText(appLanguage,"Arrastra la zona rosa a cualquier parte de la canción. Escucharás la música y el audio original del video al mismo tiempo.","Drag the pink area to any part of the song. You will hear both the music and original video audio.")}</small>
   </div>;
   const close=()=>{musicPreviewRef.current=false;editorMusicRef.current?.pause();editorVideoRef.current?.pause();setMusicPanel("");};
   const listen=()=>playMixedPreview(musicStart);
   return <div className="rivyza-music-modal" role="dialog" aria-modal="true" aria-label="RIVYZA MUSIC">
     <div className="rivyza-music-modal-backdrop" onClick={close}/>
     <div className="rivyza-music-modal-content">
       <div className="rivyza-music-modal-heading"><strong>{musicPanel==="library"?"RIVYZA MUSIC":t("Editar audio")}</strong><button type="button" onClick={close} aria-label={t("Cerrar")}>✕</button></div>
       {musicPanel==="library"?<>
         <button type="button" className="rivyza-music-track" onClick={()=>{setMusicSelected(true);setMusicPanel(inCamera?"":"audio");}}>♫ Muévelo Sin Pensar (Remastered) — DJ Plus</button>
         {!inCamera&&<>
           <div className="rivyza-music-help">{uiText(appLanguage,"Mueve la barra para elegir el pedazo exacto de la canción.","Move the bar to select the exact part of the song.")}</div>
           {uploadType==="photo"?<><label>{uiText(appLanguage,"Duración de foto con música","Photo duration with music")}</label><div className="rivyza-music-length">{[15,30,60].map(n=><button type="button" key={n} className={musicLength===n?"active":""} onClick={()=>{setMusicLength(n);setMusicStart(v=>Math.min(v,Math.max(0,Math.floor(musicDuration-n))));}}>{n}s</button>)}</div></>:<div className="rivyza-music-help">{t("Duración del video:")} {editorVideoDuration>0?Math.ceil(editorVideoDuration):t("detectando…")} {t("segundos")}</div>}
           {musicTimeline}
           <button type="button" className="rivyza-music-listen" onClick={listen}>{t("▶ Escuchar fragmento")}</button>
         </>}
       </>:<>
         <div className="rivyza-music-length"><button type="button" onClick={()=>{const n=originalVolume===0?50:0;setOriginalVolume(n);setEditorMixVolume("original",n);}}>{uiText(appLanguage,"Original","Original")} {originalVolume===0?"🔇":"🎤"}</button><button type="button" onClick={()=>{const n=musicVolume===0?50:0;setMusicVolume(n);setEditorMixVolume("music",n);}}>{t("Música")} {musicVolume===0?"🔇":"♫"}</button><button type="button" onClick={()=>setMusicPanel("library")}>{t("Elegir fragmento")}</button></div>
         {musicSelected&&<>
           {musicTimeline}
           {uploadType==="photo"&&<div className="rivyza-music-length">{[15,30,60].map(n=><button key={n} type="button" className={musicLength===n?"active":""} onClick={()=>{setMusicLength(n);setMusicStart(v=>Math.min(v,Math.max(0,musicDuration-n)));}}>{n} s</button>)}</div>}
         </>}
         <label>{uiText(appLanguage,"Original ·","Original ·")} {originalVolume}%</label><input type="range" min="0" max="100" value={originalVolume} onChange={e=>{const n=Number(e.target.value);setOriginalVolume(n);setEditorMixVolume("original",n);}}/>
         <label>{t("Música ·")} {musicVolume}%</label><input type="range" min="0" max="100" value={musicVolume} onChange={e=>{const n=Number(e.target.value);setMusicVolume(n);setEditorMixVolume("music",n);}}/>
         {musicSelected&&<button type="button" className="rivyza-music-listen" onClick={listen}>{uiText(appLanguage,"▶ Escuchar selección","▶ Preview selection")}</button>}
         {!musicSelected&&<small>{uiText(appLanguage,"Primero selecciona una canción.","Select a song first.")}</small>}
       </>}
       <button type="button" className="rivyza-music-done" onClick={close}>{t("Listo ✓")}</button>
     </div>
   </div>;
 }

 function renderUploadModal(){
   if(!uploadOpen || typeof document==="undefined") return null;

   const composer=(
     <div className="camera-composer">
       {reactionSourceId&&<div role="status" style={{position:"absolute",left:12,right:12,top:"max(66px,calc(env(safe-area-inset-top) + 60px))",zIndex:20,display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:"8px 12px",borderRadius:10,background:"#281741e8",border:"1px solid #9764e2",color:"white",fontSize:12}}>
          <strong>{uiText(appLanguage,"Reacción enlazada: graba o elige tu propio video","Linked video reaction: record or choose your own video")}</strong>
          <button type="button" aria-label={uiText(appLanguage,"Quitar enlace al original","Remove original link")} onClick={()=>setReactionSourceId(null)} style={{border:0,background:"transparent",color:"white",fontSize:18}}>×</button>
       </div>}
       {!uploadFile ? (
         <>
           <div className="camera-stage">
             <video
               ref={cameraVideoRef}
               className={`camera-live ${cameraFacing==="user"?"mirror":""}`}
               autoPlay
               muted
               playsInline
               style={{filter:cameraFilterValue(),opacity:deepAREffect?0:1,objectFit:"contain"}}
             />
             <div ref={deepARContainerRef} style={{position:"absolute",inset:0,pointerEvents:"none",opacity:deepAREffect?1:0,filter:cameraFilterValue()}}/>

             <div className="rivyza-camera-zoom" aria-label={t("Zoom de cámara")}>
               {!cameraPanelCollapsed ? (
                 <div className="rivyza-zoom-presets">
                   {[0.5,1,2,4,8].map(level=>(
                     <button key={level} type="button"
                       disabled={!cameraZoomRange || level<cameraZoomRange.min || level>cameraZoomRange.max}
                       className={Math.abs(cameraZoom-level)<0.12?"active":""}
                       onClick={()=>applyCameraZoom(level)}>{level}×</button>
                   ))}
                 </div>
               ) : cameraZoomRange ? (
                 <div className="rivyza-zoom-swipe"
                   onTouchStart={zoomGestureStart}
                   onTouchMove={zoomGestureMove}
                   onTouchEnd={()=>{cameraZoomGestureRef.current=null;}}
                   onTouchCancel={()=>{cameraZoomGestureRef.current=null;}}
                   aria-label={t("Desliza hacia arriba para acercar y abajo para alejar")}>
                   <span>↕ {cameraZoom.toFixed(1)}×</span>
                 </div>
               ) : <span className="rivyza-zoom-unavailable">{t("Zoom no disponible en este navegador")}</span>}
             </div>

             <div className="camera-topbar">
               <button className="camera-icon-btn" onClick={async()=>{await stopCamera();setUploadOpen(false);}}>
                 <X size={30}/>
               </button>
               <button type="button" className="rivyza-camera-add-sound" onClick={()=>setMusicPanel("library")}>♫ {musicSelected?"Muévelo Sin Pensar":t("Agregar música")} <span>⌄</span></button>
               <button className="camera-icon-btn" onClick={flipCamera}>↻</button>
             </div>
{cameraError && <div className="camera-error">{t(cameraError)}</div>}
             {uploadMessage && <div className="camera-error" role="alert">{t(uploadMessage)}</div>}
             {musicPanel==="library"&&renderMusicSheet(true)}
             {cameraEffectsOpen&&<div style={{position:'absolute',left:8,right:8,top:'calc(88px + env(safe-area-inset-top, 0px))',maxHeight:'calc(100dvh - 190px)',overflowY:'auto',zIndex:60,background:'rgba(12,12,22,.13)',color:'#fff',border:'1px solid rgba(255,255,255,.25)',borderRadius:18,padding:'10px 10px 12px',boxShadow:'0 3px 16px rgba(0,0,0,.10)',textShadow:'0 1px 3px rgba(0,0,0,.85)'}}>
               <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}><strong style={{fontSize:15}}>{t("✦ RIVYZA Efectos")}</strong><button type="button" aria-label={t("Cerrar efectos")} onClick={()=>setCameraEffectsOpen(false)} style={{color:'#fff',background:'rgba(0,0,0,.22)',border:'1px solid #ffffff55',borderRadius:20,fontSize:21,width:30,height:30}}>×</button></div>
               <div style={{display:'flex',gap:5,overflowX:'auto',paddingBottom:5,marginBottom:8,WebkitOverflowScrolling:'touch'}}><button type="button" disabled={deepARBusy||recording||cameraSegmentSaving} onClick={clearAllCameraEffects} style={{flex:'0 0 auto',background:'rgba(233,47,156,.85)',border:'1px solid rgba(255,255,255,.4)',borderRadius:20,color:'#fff',padding:'7px 10px',fontSize:12,fontWeight:700,whiteSpace:'nowrap'}}>{t("Sin Efecto")}</button>{[['filters','Filtros'],['beauty','Belleza'],['face','Rostro'],['accessories','Accesorios'],['fun','Divertidos']].map(([key,label])=><button key={key} type="button" onClick={()=>setCameraEffectsTab(key)} style={{background:cameraEffectsTab===key?'rgba(233,47,156,.85)':'rgba(0,0,0,.22)',border:'1px solid rgba(255,255,255,.32)',borderRadius:20,color:'#fff',padding:'7px 10px',fontSize:12,fontWeight:cameraEffectsTab===key?700:500,whiteSpace:'nowrap',textShadow:'0 1px 2px #0009'}}>{t(label)}</button>)}</div>
               {deepARBusy&&<div style={{fontSize:12}}>{t("Cargando efecto DeepAR…")}</div>}
               {deepARError&&<div role="alert" style={{fontSize:12,color:'#ffb3c9'}}>{t(deepARError)}</div>}
               {cameraEffectsTab==='filters'&&<div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:3}}>{[['natural','Original'],['warm','Cálido'],['cool','Frío'],['vivid','Vivo'],['mono','B/N']].map(([key,label])=><button key={key} type="button" onClick={()=>setCameraTone(key)} style={{background:cameraTone===key?'rgba(233,47,156,.88)':'rgba(0,0,0,.24)',border:'1px solid rgba(255,255,255,.4)',borderRadius:12,color:'#fff',padding:'9px 11px',whiteSpace:'nowrap',fontWeight:cameraTone===key?700:500}}>{label}</button>)}</div>}
               {cameraEffectsTab==='filters'&&<div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:6}}>{DEEPAR_EFFECTS.filter(effect=>effect.category==='filters').map(effect=><button key={effect.id} type='button' disabled={deepARBusy||recording} onClick={()=>chooseDeepAREffect(effect)} style={{flex:'0 0 auto',borderRadius:12,padding:'10px 12px',background:deepAREffect===effect.id?'#e92f9c':'rgba(0,0,0,.4)',color:'white',border:'1px solid #ffffff66'}}>{uiText(appLanguage,effect.label,effect.labelEn||effect.label)} {deepAREffect===effect.id?'✓':''}</button>)}</div>}
               {cameraEffectsTab==='filters'&&cameraTone!=='natural'&&<label style={{display:'block',marginTop:12,padding:'6px 8px',background:'rgba(0,0,0,.20)',borderRadius:10,fontSize:13}}>{t("Intensidad del filtro:")} {cameraToneIntensity}%<input type="range" min="0" max="100" step="1" value={cameraToneIntensity} onChange={e=>setCameraToneIntensity(Number(e.target.value))} style={{display:'block',width:'100%',marginTop:7,accentColor:'#ed3b9f',touchAction:'auto'}} aria-label={t("Ajustar intensidad del filtro")}/></label>}
               {cameraEffectsTab==='beauty'&&<div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:8}}>{DEEPAR_EFFECTS.filter(effect=>effect.category==='beauty').map(effect=><button key={effect.id} type="button" disabled={deepARBusy||recording} onClick={()=>chooseDeepAREffect(effect)} style={{flex:'0 0 auto',borderRadius:12,padding:'10px 12px',background:deepAREffect===effect.id?'#e92f9c':'rgba(0,0,0,.4)',color:'white',border:'1px solid #ffffff66'}}>{uiText(appLanguage,effect.label,effect.labelEn||effect.label)}</button>)}</div>}
               {cameraEffectsTab==='beauty'&&<div style={{background:'rgba(0,0,0,.16)',borderRadius:12,padding:'8px 10px'}}>
                 <label style={{display:'block',fontSize:13}}>{t("Iluminación:")} {cameraLight} <input style={{width:'100%',accentColor:'#ed3b9f'}} type="range" min="-30" max="30" value={cameraLight} onChange={e=>setCameraLight(Number(e.target.value))}/></label>
                 <label style={{display:'block',fontSize:13,marginTop:7}}>{t("Distorsión:")} {cameraSoft} <input style={{width:'100%',accentColor:'#ed3b9f'}} type="range" min="0" max="30" value={cameraSoft} onChange={e=>setCameraSoft(Number(e.target.value))}/></label>
                 <small style={{fontSize:11,opacity:.95}}>{uiText(appLanguage,"Estos ajustes se guardan para la próxima vez. Selecciona un efecto de belleza arriba o ajusta estos controles.","These settings are saved for next time. Select a beauty effect above or adjust these controls.")}</small>
                 <button type="button" onClick={()=>{setCameraLight(0);setCameraSoft(0)}} style={{display:'block',background:'rgba(0,0,0,.24)',border:'1px solid #ffffff66',borderRadius:10,color:'#fff',padding:'5px 10px',marginTop:6}}>{t("Restablecer belleza")}</button>
               </div>}
                                             {cameraEffectsTab==='face'&&<div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:6}}>{DEEPAR_EFFECTS.filter(effect=>effect.category==='face').map(effect=><button key={effect.id} type="button" disabled={deepARBusy||recording} onClick={()=>chooseDeepAREffect(effect)} style={{flex:'0 0 auto',borderRadius:12,padding:'10px 12px',background:(/^ojos-[1-9]$/.test(effect.id)?eyesLayer===effect.id:deepAREffect===effect.id)?'#e92f9c':'rgba(0,0,0,.4)',color:'white',border:'1px solid #ffffff66'}}>{uiText(appLanguage,effect.label,effect.labelEn||effect.label)}</button>)}</div>}
               {cameraEffectsTab==='accessories'&&<div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:6}}>{DEEPAR_EFFECTS.filter(effect=>effect.category==='accessories').map(effect=><button key={effect.id} type="button" disabled={deepARBusy||recording} onClick={()=>chooseDeepAREffect(effect)} style={{flex:'0 0 auto',borderRadius:12,padding:'10px 12px',background:deepAREffect===effect.id?'#e92f9c':'rgba(0,0,0,.4)',color:'white',border:'1px solid #ffffff66'}}>{uiText(appLanguage,effect.label,effect.labelEn||effect.label)}</button>)}</div>}
               {cameraEffectsTab==='fun'&&<div style={{display:'flex',gap:6,overflowX:'auto',paddingBottom:6}}>{DEEPAR_EFFECTS.filter(effect=>effect.category==='fun').map(effect=><button key={effect.id} type="button" disabled={deepARBusy||recording} onClick={()=>chooseDeepAREffect(effect)} style={{flex:'0 0 auto',borderRadius:12,padding:'10px 12px',background:deepAREffect===effect.id?'#e92f9c':'rgba(0,0,0,.4)',color:'white',border:'1px solid #ffffff66'}}>{uiText(appLanguage,effect.label,effect.labelEn||effect.label)}</button>)}</div>}
             </div>}

             <div
               className={`camera-bottom ${cameraPanelCollapsed?"collapsed":""}`}
               onTouchStart={cameraPanelTouchStart}
               onTouchEnd={cameraPanelTouchEnd}
             >
               <button
                 className="camera-panel-handle"
                 type="button"
                 aria-label={cameraPanelCollapsed?t("Mostrar opciones"):t("Ocultar opciones")}
                 onClick={()=>setCameraPanelCollapsed(v=>!v)}
               ><span></span></button>
               <div className="camera-mode-tabs">
                  <button
                    className={cameraMode==="photo"?"active":""}
                    onClick={()=>chooseCameraMode("photo")}
                  >
                    {t("FOTO")}
                  </button>
                  <button
                    className={cameraMode==="video" && recordLimit===10?"active":""}
                    onClick={()=>chooseCameraMode("video",10)}
                  >
                    10s
                  </button>
                  <button
                    className={cameraMode==="video" && recordLimit===30?"active":""}
                    onClick={()=>chooseCameraMode("video",30)}
                  >
                    30s
                  </button>
                  <button
                    className={cameraMode==="video" && recordLimit===60?"active":""}
                    onClick={()=>chooseCameraMode("video",60)}
                  >
                    60s
                  </button>
                </div>

               {cameraMode==="video"&&<div className="rivyza-record-status">
                 <span>{Math.floor(recordSeconds)}s / {recordLimit}s</span>
                 {recording&&<span>{cameraExporting?t("Uniendo segmentos…"):recordPaused?(recordSeconds>=recordLimit?t("Tiempo completo"):t("En pausa")):t("Grabando…")}</span>}
               </div>}
               <div className="camera-controls-row">
                 {recording&&recordPaused?<button type="button" className="rivyza-delete-segment" onClick={deleteLastCameraSegment} disabled={cameraExporting} aria-label={t("Borrar último segmento")}><X size={34} strokeWidth={4}/><small>{cameraSegmentSaving?t("Borrando…"):t("Borrar")}</small></button>:<label className="gallery-button camera-profile-thumb" aria-label={t("Abrir galería")}>
                   {avatarUrl ? <img src={avatarUrl} alt="" /> : <span>{(displayName||username||"R").charAt(0).toUpperCase()}</span>}
                   <small>{uiText(appLanguage,"Galería","Gallery")}</small>
                   <input
                     type="file"
                     accept="image/*,video/*"
                     onChange={(e)=>{onPickPostFile(e);e.target.value="";}}
                     hidden
                   />
                 </label>}

                 {cameraMode==="photo" ? (
                   <button className="shutter-button" onClick={capturePhoto}><span></span></button>
                 ) : (
                   <button
                     className={`record-button ${recording?"recording":""} ${recordPaused?"paused":""}`}
                     onClick={recording?pauseOrResumeRecording:startRecording} disabled={cameraExporting||cameraSegmentSaving}
                   >
                     {recording && (
                       <svg
                         className="record-progress-ring"
                         viewBox="0 0 100 100"
                         aria-hidden="true"
                         style={{"--record-duration":`${recordLimit}s`}}
                       >
                         <defs>
                           <linearGradient id="rivyzaRecordGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                             <stop offset="0%" stopColor="#ff2bd6"/>
                             <stop offset="100%" stopColor="#00a8ff"/>
                           </linearGradient>
                         </defs>
                         <circle
                           className="record-progress-track"
                           cx="50" cy="50" r="46"
                           pathLength="100"
                           transform="rotate(-90 50 50)"
                         />
                         <circle
                           className="record-progress-value"
                           cx="50" cy="50" r="46"
                           pathLength="100"
                           transform="rotate(-90 50 50)"
                           style={{animation:"none",strokeDasharray:100,strokeDashoffset:100-100*Math.min(1,recordSeconds/recordLimit),transition:recordPaused?"none":"stroke-dashoffset 80ms linear"}}
                         />
                         {cameraSegmentBoundaries.filter(time=>time>0.05 && time<recordLimit-0.05).map((time,index)=>{
                           const angle=(time/recordLimit)*Math.PI*2-Math.PI/2;
                           return <circle key={`split-${index}`} cx={50+46*Math.cos(angle)} cy={50+46*Math.sin(angle)} r="2.5" fill="#fff" stroke="#151515" strokeWidth=".6" />;
                         })}
                       </svg>
                     )}
                     <span>{recording?(recordPaused?(recordSeconds>=recordLimit?<Check size={23}/>:<Play size={23}/>):<Pause size={23}/>):null}</span>
                   </button>
                 )}

                 {recording&&recordPaused?<button className="rivyza-finish-record" type="button" onClick={stopRecording} disabled={cameraExporting||cameraSegmentSaving} aria-label={t("Terminar grabación")}><Check size={27}/><small>{t("Terminar")}</small></button>:<button className="camera-effects-placeholder" type="button" onClick={()=>setCameraEffectsOpen(v=>!v)}>
                   <span>✦</span>
                   <small>{t("Efectos")}</small>
                 </button>}
               </div>

             </div>
           </div>
         </>
       ) : (
         <div className="post-editor-screen rivyza-transparent-review">
           <style>{`
             .camera-composer .rivyza-transparent-review{position:fixed!important;inset:0!important;width:100%!important;height:100dvh!important;min-height:0!important;overflow:auto!important;background:#090a12!important;display:flex!important;flex-direction:column!important;gap:8px!important;isolation:isolate;color:white!important;box-sizing:border-box;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)!important}
             .rivyza-transparent-review .upload-header{position:relative!important;inset:auto!important;flex:0 0 auto;display:flex!important;align-items:center;justify-content:space-between;padding:8px 14px!important;background:#090a12!important;color:white!important}
             .rivyza-transparent-review .upload-header button{background:transparent!important;color:white!important;border:0!important}
             .camera-composer .rivyza-transparent-review .rivyza-music-stage{position:relative!important;inset:auto!important;flex:1 0 220px;min-height:220px!important;width:100%!important;height:auto!important;margin:0!important;padding:0!important;background:#000!important;overflow:visible!important;display:flex!important;align-items:center;justify-content:center}
             .camera-composer .rivyza-transparent-review .upload-preview.editor-preview{position:relative!important;inset:auto!important;width:100%!important;height:100%!important;max-height:none!important;aspect-ratio:auto!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:#000!important;overflow:visible!important}
             .camera-composer .rivyza-transparent-review .upload-preview.editor-preview>img,.camera-composer .rivyza-transparent-review .upload-preview.editor-preview>video{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-height:none!important;object-fit:contain!important;border-radius:0!important;background:transparent!important}
             .rivyza-transparent-review .rv-post-tools{display:flex;gap:7px;overflow-x:auto;flex:0 0 auto;margin:0 10px;padding:7px;border:1px solid #514078;border-radius:16px;background:#141422;scrollbar-width:none}
             .rivyza-transparent-review .rv-post-tools button{flex:1 0 62px;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:1px solid #ffffff20;border-radius:12px;background:#10111b;color:white;font-size:11px;font-weight:700;padding:5px}
             .rivyza-transparent-review .rv-post-tools svg{color:#c19aff;width:21px;height:21px}
             .rivyza-transparent-review .rv-post-fields{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:8px;margin:0 10px;flex:0 0 auto}
             .camera-composer .rivyza-transparent-review .rv-post-fields .upload-field{position:relative!important;inset:auto!important;display:flex!important;flex-direction:column;gap:5px;width:auto!important;min-width:0;margin:0!important;padding:9px!important;border:1px solid #41466c!important;border-radius:14px!important;background:#141927!important;color:white!important;box-sizing:border-box;font-size:12px}
             .rivyza-transparent-review .upload-field textarea,.rivyza-transparent-review .upload-field select{width:100%!important;min-width:0;box-sizing:border-box;background:#202536!important;color:white!important;border:1px solid #ffffff20!important;border-radius:9px!important;padding:7px!important;font-size:16px!important;resize:none!important}
             .rivyza-transparent-review .upload-field textarea{height:44px!important;min-height:44px!important}
             .rivyza-transparent-review .rivyza-publish-footer{position:relative!important;inset:auto!important;flex:0 0 auto;padding:0 10px 8px!important;background:transparent!important}
             .rivyza-transparent-review .publish-post-btn{width:100%;min-height:48px;border:0;border-radius:24px;background:linear-gradient(100deg,#ff159e,#792cff,#00a8ff)!important;color:white;font-weight:800;font-size:17px}
             .rivyza-transparent-review .upload-message{position:relative!important;inset:auto!important;margin:0 10px;color:white!important}
             .rivyza-transparent-review .rivyza-music-sheet{z-index:30!important}

             .camera-composer .rivyza-transparent-review .rivyza-music-stage{container-type:size;flex:1 0 220px!important;overflow:hidden!important}
             .camera-composer .rivyza-transparent-review .upload-preview.editor-preview[style*="--rv-photo-ratio"]{width:100%!important;height:auto!important;aspect-ratio:9/16!important;flex:none!important;overflow:hidden!important}
             .camera-composer .rivyza-transparent-review .rivyza-music-stage:has([style*="--rv-photo-ratio"]){container-type:normal;flex:0 0 auto!important;min-height:0!important;height:auto!important;overflow:hidden!important}
             .rivyza-transparent-review .rv-post-tools button{flex:1 1 0;min-width:0;padding:5px 1px;font-size:10px}
             .rivyza-transparent-review .rv-post-tools{gap:4px;padding:5px}
             .rivyza-transparent-review .rv-sticker-adjust{display:flex;align-items:center;gap:6px;margin:0 10px;padding:8px;border:1px solid #514078;border-radius:14px;background:#141422;flex:0 0 auto}
             .rivyza-transparent-review .rv-sticker-adjust label{display:flex;flex:1;min-width:0;flex-direction:column;font-size:11px;gap:4px}
             .rivyza-transparent-review .rv-sticker-adjust input{width:100%;min-width:0;accent-color:#ec29a9}
             .rivyza-transparent-review .rv-sticker-adjust button{flex:0 0 34px;height:38px;border:1px solid #ffffff30;border-radius:9px;background:#242337;color:white;display:grid;place-items:center;padding:0}
             .rivyza-transparent-review .rv-sticker-adjust button:nth-last-child(2){background:#a92349}
             .rivyza-transparent-review .upload-field textarea{height:58px!important;min-height:58px!important;font-size:16px!important}

             /* V4: fixed canvas; tools never participate in media sizing. */
             .camera-composer .rivyza-transparent-review{overflow:hidden!important;overscroll-behavior:none;display:block!important;padding:0!important;--rv-top:env(safe-area-inset-top,0px);--rv-bottom:env(safe-area-inset-bottom,0px)}
             .camera-composer .rivyza-transparent-review .rivyza-music-stage{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:0!important;container-type:size!important;overflow:hidden!important;z-index:auto}
             .camera-composer .rivyza-transparent-review .upload-preview.editor-preview[style*="--rv-photo-ratio"]{width:min(100cqw,calc(100cqh * 9 / 16))!important;height:auto!important;aspect-ratio:9/16!important;max-height:100%!important;overflow:hidden!important}
             .camera-composer .rivyza-transparent-review .upload-header{position:absolute!important;top:var(--rv-top)!important;left:0!important;right:0!important;height:48px;box-sizing:border-box;background:linear-gradient(#000b,#0002)!important;z-index:25}
             .rivyza-transparent-review .rv-post-tools{position:absolute;top:calc(var(--rv-top) + 54px);left:10px;right:10px;margin:0;z-index:25;background:#141422aa;backdrop-filter:blur(12px);overflow:hidden}
             .rivyza-transparent-review .rv-post-tools button{background:#10111b99;min-height:44px}
             .rivyza-transparent-review .rv-post-bottom{position:absolute;bottom:var(--rv-bottom);left:0;right:0;z-index:25;display:flex;flex-direction:column;gap:7px;padding:0 0 8px;pointer-events:none;background:linear-gradient(transparent,#0008)}
             .rivyza-transparent-review .rv-post-bottom>*{pointer-events:auto}
             .camera-composer .rivyza-transparent-review .rv-post-fields .upload-field{background:#141927bb!important;backdrop-filter:blur(12px);padding:7px!important}
             .rivyza-transparent-review .upload-field textarea{height:58px!important;min-height:58px!important;font-size:14px!important;line-height:18px!important;padding:6px!important;overflow-y:auto!important;font-weight:400!important}
             .rivyza-transparent-review .upload-field textarea::placeholder{font-size:14px!important;line-height:18px!important;font-weight:400!important}
             .rivyza-transparent-review .rv-sticker-adjust{background:#141422bb;backdrop-filter:blur(12px)}
             .rivyza-transparent-review .rivyza-publish-footer{padding-bottom:0!important}
             .rivyza-transparent-review .rivyza-music-sheet{z-index:40!important}
             .rivyza-transparent-review .rv-post-bottom:has(.rv-sticker-adjust) .rv-post-fields{opacity:.95}
             .rivyza-transparent-review input:not([type=range]),.rivyza-transparent-review textarea,.rivyza-transparent-review select{font-size:16px!important;box-sizing:border-box;max-width:100%;min-width:0}
             .rivyza-transparent-review .rv-video-text-panel{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;box-sizing:border-box;max-width:calc(100% - 20px);overflow:hidden}
             .rivyza-transparent-review .rv-video-text-input{width:100%;padding:10px;color:white;background:#222;border:1px solid #ffffff55;border-radius:9px;line-height:22px}
             .rivyza-transparent-review .rv-video-colors{display:flex;align-items:center;gap:9px;overflow-x:auto;padding:4px;min-width:0;scrollbar-width:none}
             .rivyza-transparent-review .rv-video-colors button{flex:0 0 29px;width:29px;height:29px;border-radius:50%;padding:0}
             .rivyza-transparent-review .rv-video-text-sliders{display:flex;align-items:center;gap:7px;min-width:0}
             .rivyza-transparent-review .rv-video-text-sliders label{flex:1 1 0;min-width:0}
             .rivyza-transparent-review .rv-video-text-sliders input{max-width:100%;margin:0}
             .rivyza-transparent-review .rv-post-bottom:has(.rv-video-text-panel:focus-within) .rv-post-fields{display:none}
             .rivyza-transparent-review .rv-post-bottom:has(.rv-video-text-panel:focus-within) .rivyza-publish-footer{display:none}

           `}</style>
           <div className="upload-header">
             <button onClick={()=>{resetUpload();setTimeout(()=>startCamera(cameraFacing),0);}}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>
             <strong>{uiText(appLanguage,"Nueva publicación","New post")}</strong>
             <button onClick={async()=>{resetUpload();await stopCamera();setUploadOpen(false);}}><X/></button>
           </div>

           <div className="rv-post-tools">
             {uploadType==="video"&&<button type="button" onClick={()=>{setVideoTrimOpen(v=>!v);}}><Crop size={21}/>{uiText(appLanguage,"Recortar","Trim")}</button>}
             {uploadType==="photo"&&<button type="button" onClick={()=>{setPostStickerId(null);setPostStickerClose(v=>v+1);setPhotoFilterOpen(false);setPostCrop({x:0,y:0});setPostZoom(1);setPostCropPixels(null);setPostCropAspect(9/16);setPostCropError("");setPostCropOpen(true);}}><Crop size={21}/>{t("Ajustar")}</button>}
             {uploadType==="photo"&&<button type="button" onClick={()=>{setPostStickerId(null);setPostStickerClose(v=>v+1);setPhotoFilterOpen(v=>!v);}}><SlidersHorizontal size={21}/>{t("Filtros")}</button>}
             <button type="button" onClick={()=>{setPostStickerId(null);setPostStickerClose(v=>v+1);setPhotoFilterOpen(false);setMusicPanel("library");}}><Music2 size={21}/>{uiText(appLanguage,"Música","Music")}</button>
             <button type="button" onClick={()=>{setPostStickerId(null);setPostStickerClose(v=>v+1);setPhotoFilterOpen(false);setMusicPanel("audio");}}><Mic size={21}/>{uiText(appLanguage,"Audio","Audio")}</button>
             <button type="button" onClick={()=>{setVideoTextId(null);setPhotoFilterOpen(false);setPostStickerId(null);setPostStickerOpen(v=>v+1);}}><span style={{fontSize:21,color:"#c19aff"}}>✧</span>{uiText(appLanguage,"Stickers","Stickers")}</button>
             {uploadType==="video"&&<button type="button" onClick={()=>{const id=crypto.randomUUID();setPostStickerId(null);setPostStickerClose(v=>v+1);setVideoTexts(v=>[...v,{id,text:"",x:50,y:50,size:6,color:"#ffffff",rotation:0}]);setVideoTextId(id);}}>Aa {uiText(appLanguage,"Texto","Text")}</button>}
           </div>
           <div className="rivyza-music-stage">
             <div className={`upload-preview editor-preview ${uploadType === "video" ? "editor-preview-video" : ""}`} style={uploadType==="photo"?{"--rv-photo-ratio":9/16}:{position:"relative",width:`min(100cqw, calc(100cqh * ${videoRatio}))`,aspectRatio:videoRatio,height:"auto",maxHeight:"100%"}}>
               <MediaStickers lang={appLanguage} supabase={supabase} items={postStickers} onChange={setPostStickers} positionOnly hideLauncher openSignal={postStickerOpen} closeSignal={postStickerClose} selectedId={postStickerId} onSelect={id=>{setPostStickerId(id);if(id){setVideoTextId(null);setPhotoFilterOpen(false);}}}/>
               {uploadType==="video"&&<div style={{position:"absolute",inset:0,zIndex:8,pointerEvents:"none",containerType:"inline-size"}}>{videoTexts.map(item=><div key={item.id} style={{position:"absolute",left:item.x+"%",top:item.y+"%",transform:`translate(-50%,-50%) rotate(${item.rotation}deg)`,fontSize:item.size+"cqw",fontWeight:700,color:item.color,whiteSpace:"pre",lineHeight:1,textShadow:"0 0 2px black, 1px 1px 2px black",pointerEvents:"auto",touchAction:"none",outline:videoTextId===item.id?"1px dashed white":"none"}} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setVideoTextId(item.id);setPostStickerId(null);const r=e.currentTarget.parentElement.getBoundingClientRect();textDrag.current={id:item.id,x:item.x,y:item.y,cx:e.clientX,cy:e.clientY,w:r.width,h:r.height};}} onPointerMove={e=>{const d=textDrag.current;if(d?.id!==item.id)return;setVideoTexts(v=>v.map(t=>t.id===item.id?{...t,x:Math.max(0,Math.min(100,d.x+(e.clientX-d.cx)/d.w*100)),y:Math.max(0,Math.min(100,d.y+(e.clientY-d.cy)/d.h*100))}:t));}} onPointerUp={()=>textDrag.current=null} onPointerCancel={()=>textDrag.current=null}>{item.text||"Aa"}</div>)}</div>}
               {uploadType==="photo"
                 ? <img src={uploadPreview} alt={t("Vista previa")} onLoad={e=>setPostPhotoRatio(e.currentTarget.naturalWidth/e.currentTarget.naturalHeight)} style={{filter:photoFilterCss,transition:"filter .15s"}}/>
                 : <video ref={editorVideoRef} src={uploadPreview} controls playsInline preload="auto" style={{width:"100%"}}
                     onLoadedMetadata={e=>{const v=e.currentTarget,d=v.duration;if(v.videoWidth&&v.videoHeight)setVideoRatio(v.videoWidth/v.videoHeight);if(Number.isFinite(d)&&d>0){setEditorVideoDuration(d);/* iOS: seek to a decoded frame so the editor does not open black. */try{v.currentTime=Math.min(0.18,Math.max(0,d-0.05));}catch(_){}}}}
                     onPlaying={()=>{const v=editorVideoRef.current,a=editorMusicRef.current;if(!v)return;const mixed=musicSelected&&prepareEditorMix();if(!mixed)v.volume=musicSelected?originalVolume/100:1;if(musicSelected&&a){a.currentTime=Math.min(musicStart+v.currentTime,Math.max(0,musicDuration-0.2));if(!mixed)a.volume=musicVolume/100;a.play().catch(()=>{});}}}
                     onSeeked={()=>{const v=editorVideoRef.current,a=editorMusicRef.current;if(v&&a&&musicSelected)a.currentTime=Math.min(musicStart+v.currentTime,Math.max(0,musicDuration-0.2));}}
                     onTimeUpdate={()=>{const v=editorVideoRef.current,a=editorMusicRef.current;if(v&&trimPreviewActive.current&&!v.seeking&&v.currentTime>=videoTrimStart+Math.min(videoTrimLength,editorVideoDuration-videoTrimStart)&&!v.paused){trimPreviewActive.current=false;v.pause();return;}if(!v||!a||!musicSelected||v.paused)return;const target=musicStart+v.currentTime;if(!a.seeking&&Math.abs(a.currentTime-target)>.75&&target<a.duration)a.currentTime=target;}}
                     onPause={()=>editorMusicRef.current?.pause()}
                     onEnded={()=>{editorMusicRef.current?.pause();}}/>
               }
               {musicSelected&&<audio ref={editorMusicRef} src="/music/muevelo-sin-pensar.mp3" preload="metadata"
                 onLoadedMetadata={e=>{const d=e.currentTarget.duration;if(Number.isFinite(d)&&d>0)setMusicDuration(d);}}
                 onTimeUpdate={e=>{const a=e.currentTarget;const clip=uploadType==="video"&&editorVideoDuration>0?editorVideoDuration:musicLength;if(a.currentTime>=musicStart+clip){if(musicPreviewRef.current || uploadType==="photo"){a.currentTime=musicStart;if(musicPreviewRef.current && a.paused)a.play().catch(()=>{});}else a.pause();}}}/>}
             </div>
           </div>
           <div className="rv-post-bottom">
           {uploadType==="video"&&videoTexts.filter(t=>t.id===videoTextId).map(item=><div key={item.id} className="rv-sticker-adjust rv-video-text-panel">
             <input className="rv-video-text-input" value={item.text} maxLength={100} placeholder={uiText(appLanguage,"Escribe tu texto","Write text")} onChange={e=>setVideoTexts(v=>v.map(t=>t.id===item.id?{...t,text:e.target.value}:t))} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();e.currentTarget.blur();}}}/>
             <div className="rv-video-colors" role="group" aria-label={uiText(appLanguage,"Color del texto","Text color")}>{["#ffffff","#000000","#ff3838","#ff8a00","#ffdf35","#36df75","#26d9ff","#387bff","#a855f7","#ff43b5"].map(color=><button key={color} type="button" aria-label={color} aria-pressed={item.color===color} onPointerDown={e=>e.preventDefault()} onClick={()=>setVideoTexts(v=>v.map(t=>t.id===item.id?{...t,color}:t))} style={{background:color,border:item.color===color?"3px solid #fff":"1px solid #ffffff55",boxShadow:item.color===color?"0 0 0 2px #ec29a9":"none"}}/>)}</div>
             <div className="rv-video-text-sliders"><label>{uiText(appLanguage,"Tamaño","Size")}<input type="range" min="2" max="20" value={item.size} onChange={e=>setVideoTexts(v=>v.map(t=>t.id===item.id?{...t,size:Number(e.target.value)}:t))}/></label><label>{uiText(appLanguage,"Girar","Rotate")}<input type="range" min="-180" max="180" value={item.rotation} onChange={e=>setVideoTexts(v=>v.map(t=>t.id===item.id?{...t,rotation:Number(e.target.value)}:t))}/></label><button type="button" aria-label={uiText(appLanguage,"Eliminar texto","Delete text")} onClick={()=>{setVideoTexts(v=>v.filter(t=>t.id!==item.id));setVideoTextId(null);}}><Trash2 size={19}/></button><button type="button" aria-label={uiText(appLanguage,"Listo","Done")} onClick={()=>{document.activeElement?.blur?.();setVideoTextId(null);}}><Check size={19}/></button></div>
           </div>)}
           {uploadType==="video"&&editorVideoDuration>0&&videoTrimOpen&&<div style={{padding:12,background:"#17152b",borderRadius:12,color:"white"}}>
             <strong>{uiText(appLanguage,"El límite de RIVYZA es de 60 segundos. Selecciona tu fragmento.","RIVYZA video limit: 60 seconds. Select your clip.")}</strong>
             <label style={{display:"block"}}>{uiText(appLanguage,"Inicio","Start")}: {videoTrimStart.toFixed(1)} s<input style={{width:"100%"}} type="range" min="0" max={Math.max(0,editorVideoDuration-videoTrimLength)} step="0.1" value={videoTrimStart} onChange={e=>{const n=Number(e.target.value);trimPreviewActive.current=false;++trimPreviewRequest.current;setTrimPreviewError("");setVideoTrimStart(n);const v=editorVideoRef.current;if(v){v.pause();v.currentTime=n;}}}/></label>
             <label style={{display:"block"}}>{uiText(appLanguage,"Duración del fragmento","Clip length")}: {Math.min(videoTrimLength,editorVideoDuration).toFixed(1)} s<input style={{width:"100%"}} type="range" min={Math.min(1,editorVideoDuration)} max={Math.min(60,editorVideoDuration)} step="0.1" value={Math.min(videoTrimLength,editorVideoDuration)} onChange={e=>{const n=Number(e.target.value);trimPreviewActive.current=false;++trimPreviewRequest.current;setTrimPreviewError("");setVideoTrimLength(n);const start=Math.min(videoTrimStart,Math.max(0,editorVideoDuration-n));setVideoTrimStart(start);const v=editorVideoRef.current;if(v){v.pause();v.currentTime=start;}}}/></label>
             <button type="button" style={{pointerEvents:"auto",touchAction:"manipulation",padding:"10px 18px",background:"#7839b9",color:"white",border:0,borderRadius:10}} onClick={e=>{e.stopPropagation();const v=editorVideoRef.current;if(!v)return;setTrimPreviewError("");trimPreviewActive.current=false;musicPreviewRef.current=false;const request=++trimPreviewRequest.current;const start=Math.max(0,Math.min(videoTrimStart,v.duration-0.05));v.pause();const fail=err=>{if(request!==trimPreviewRequest.current||editorVideoRef.current!==v)return;trimPreviewActive.current=false;setTrimPreviewError(uiText(appLanguage,"No se pudo reproducir el fragmento: ","Could not play clip: ")+err.message);};const play=()=>{if(request!==trimPreviewRequest.current||editorVideoRef.current!==v)return;trimPreviewActive.current=true;v.play()?.catch(fail);};try{v.currentTime=start;play();}catch(err){fail(err);}}}>{uiText(appLanguage,"Ver fragmento","Preview clip")}</button>{trimPreviewError&&<div role="alert">{trimPreviewError}</div>}
           </div>}
           {postStickers.some(s=>s.id===postStickerId)&&<div className="rv-sticker-adjust">
             <label>{uiText(appLanguage,"Tamaño","Size")}<input aria-label={t("Tamaño del sticker")} type="range" min="8" max="100" value={postStickers.find(s=>s.id===postStickerId).size} onChange={e=>setPostStickers(v=>v.map(s=>s.id===postStickerId?{...s,size:Number(e.target.value)}:s))}/></label>
             <label>{t("Girar")}<input aria-label={t("Rotación del sticker")} type="range" min="-180" max="180" value={((postStickers.find(s=>s.id===postStickerId).rotation||0)%360+540)%360-180} onChange={e=>setPostStickers(v=>v.map(s=>s.id===postStickerId?{...s,rotation:Number(e.target.value)}:s))}/></label>
             <button type="button" aria-label={t("Voltear sticker")} onClick={()=>setPostStickers(v=>v.map(s=>s.id===postStickerId?{...s,flipX:!s.flipX}:s))}>⇆</button>
             <button type="button" aria-label={t("Eliminar sticker")} onClick={()=>{setPostStickers(v=>v.filter(s=>s.id!==postStickerId));setPostStickerId(null);}}><Trash2 size={19}/></button>
             <button type="button" aria-label={t("Cerrar ajustes")} onClick={()=>setPostStickerId(null)}><Check size={19}/></button>
           </div>}
           {uploadType==="photo"&&photoFilterOpen&&<div style={{position:"relative",flex:"0 0 auto",margin:"0 10px",background:"rgba(15,15,20,.94)",backdropFilter:"blur(14px)",borderRadius:16,padding:12,color:"white"}}>
             <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,fontWeight:700,fontSize:13}}><span>{uiText(appLanguage,"EF · Filtros de fotografía","EF · Photo filters")}</span><button type="button" onClick={()=>setPhotoFilterOpen(false)} style={{color:"white",background:"transparent",border:0,fontSize:20}}>×</button></div>
             <div style={{display:"flex",gap:7,overflowX:"auto",paddingBottom:8}}>{photoFilterPresets.map(p=><button key={p.id} type="button" onClick={()=>{setPhotoFilter(p.id);setPhotoFilterError("");}} style={{flex:"0 0 auto",fontSize:12,color:"white",border:photoFilter===p.id?"2px solid #ff37ad":"1px solid #777",borderRadius:12,background:photoFilter===p.id?"#642453":"#292930",padding:"9px 12px"}}>{p.name}</button>)}</div>
             {photoFilter!=="original"&&<label style={{display:"flex",alignItems:"center",gap:9,fontSize:12,marginTop:8}}>{t("Intensidad")} <input aria-label={t("Intensidad del filtro")} type="range" min="0" max="100" value={photoFilterStrength} onChange={e=>setPhotoFilterStrength(Number(e.target.value))} style={{flex:1}}/>{photoFilterStrength}%</label>}
             {photoFilterError&&<small style={{color:"#ff9999"}}>{photoFilterError}</small>}
           </div>}
           <div className="rv-post-fields">
           <label className="upload-field">
             <span>{uiText(appLanguage,"Descripción","Description")}</span>
             <textarea
               value={uploadCaption}
               onChange={(e)=>{setUploadCaption(e.target.value.slice(0,220));setMentionContext("caption");}}
               placeholder={t("Escribe algo sobre tu publicación…")}
               rows={3}
             />
             <small>{uploadCaption.length}/220</small>
             {mentionSuggestions("caption")}
           </label>

           <label className="upload-field">
             <span>{t("Privacidad")}</span>
             <select value={uploadVisibility} onChange={(e)=>setUploadVisibility(e.target.value)}>
               <option value="public">{uiText(appLanguage,"Público","Public")}</option>
               <option value="followers">{t("Solo seguidores")}</option>
               <option value="private">{t("Solo yo")}</option>
             </select>
           </label>

           </div>
           {(uploadMessage || publishStage) && <div className="upload-message" role="status" aria-live="polite">{uploadMessage.startsWith("Error")?uploadMessage:(publishStage||uploadMessage)}</div>}

           <div className="rivyza-publish-footer">
             <button
               className="publish-post-btn"
               onClick={publishPost}
               disabled={!uploadFile || uploadingPost}
             >
               {uploadingPost ? (publishStage||t("Publicando…")) : t("Publicar")}
             </button>
           </div>
           </div>
           {postCropOpen && uploadType==="photo" && <div style={{position:"fixed",inset:0,zIndex:100000,background:"#080808",display:"flex",flexDirection:"column",color:"white"}}>
             <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"calc(12px + env(safe-area-inset-top)) 16px 12px"}}><button onClick={()=>setPostCropOpen(false)} style={{color:"white",background:"none",border:0,fontSize:18}}>{t("Cancelar")}</button><strong>{uiText(appLanguage,"Ajustar fotografía","Adjust photo")}</strong><button onClick={applyPostCrop} disabled={postCropBusy||!postCropPixels} style={{background:"#ec29a9",color:"white",border:0,borderRadius:16,padding:"9px 13px",fontWeight:700}}>{postCropBusy?t("Guardando…"):t("Aplicar")}</button></div>
             <div style={{position:"relative",flex:1,minHeight:150,background:"#151515"}}><Cropper image={uploadPreview} crop={postCrop} zoom={postZoom} aspect={postCropAspect} onCropChange={setPostCrop} onZoomChange={setPostZoom} onCropComplete={(_,pixels)=>setPostCropPixels(pixels)} showGrid={true}/></div>
             <div style={{padding:"15px 20px calc(24px + env(safe-area-inset-bottom))",display:"flex",flexDirection:"column",gap:14}}><div style={{display:"flex",gap:8,justifyContent:"center"}}>{[[9/16,"Pantalla 9:16"],[3/4,"Foto 3:4"],[1,"Cuadrada"]].map(([aspect,label])=><button key={label} onClick={()=>{setPostCropAspect(aspect);setPostCrop({x:0,y:0});setPostZoom(1);setPostCropPixels(null);}} style={{padding:"9px",borderRadius:12,border:postCropAspect===aspect?"2px solid #ec29a9":"1px solid #777",background:"#252525",color:"white"}}>{label}</button>)}</div><label style={{display:"flex",alignItems:"center",gap:12}}>{uiText(appLanguage,"Zoom","Zoom")} <input type="range" min="1" max="3" step="0.01" value={postZoom} onChange={e=>setPostZoom(Number(e.target.value))} style={{flex:1}}/></label><small style={{textAlign:"center",color:"#bbb"}}>{t("Arrastra para mover la imagen. Usa dos dedos para acercar o alejar.")}</small>{postCropError&&<p style={{color:"#ff8888"}}>{postCropError}</p>}</div>
           </div>}
           {musicPanel&&renderMusicSheet(false)}

         </div>
       )}
     </div>
   );

   return createPortal(composer,document.body);
 }

 function normalizeExternalUrl(value){
   const v=(value||"").trim();
   if(!v)return null;
   if(/^https?:\/\//i.test(v))return v;
   return `https://${v}`;
 }

 async function saveProfile(e){
    e.preventDefault();
    const clean=profile?.username||norm(username);

    if(!profile && clean.length<3){
      setMessage(t("El @usuario debe tener por lo menos 3 caracteres."));
      return;
    }

    if(!displayName.trim()){
      setMessage(t("Escribe tu nombre para mostrar."));
      return;
    }

    setSaving(true);setMessage("");

    // Display names may repeat; only @username must be unique.
    const desiredName=displayName.trim().replace(/\s+/g," ");
    const {data:authData,error:authError}=await supabase.auth.getUser();
    if(authError || !authData?.user || authData.user.id!==user?.id){
      setMessage("La sesión de esta cuenta ya no es válida. Cierra sesión e inicia el registro nuevamente.");
      setSaving(false);
      return;
    }

    const payload={
      id:user.id,
      username:clean,
      display_name:desiredName,
      bio:bio.trim().slice(0,160),
      avatar_url:avatarUrl||null,
     website_url:normalizeExternalUrl(websiteUrl),
     youtube_url:normalizeExternalUrl(youtubeUrl),
     instagram_url:normalizeExternalUrl(instagramUrl),
     facebook_url:normalizeExternalUrl(facebookUrl),
     country_code:countryCode||null,
     country_name:countryName||null,
     show_country:showCountry
    };

    const {data,error}=await supabase.from("profiles").upsert(payload,{onConflict:"id"}).select().single();

    if(error){
      console.error("RIVYZA profile save error:",error);
      setMessage(error.code==="23505"
        ? t("El @usuario ya está ocupado o hay una restricción de nombres en Supabase. ") + (error.message||"")
        : t("No se pudo guardar el perfil: ") + (error.message||t("Error desconocido")));
    }else{
      setProfile(data);
      setUsername(data.username||"");
      setCountryCode(data.country_code||"");
      setCountryName(data.country_name||"");
      setShowCountry(data.show_country!==false);
      setView("home");
    }
    setSaving(false);
  }

  function onPickPhoto(e){
    const f=e.target.files?.[0];
    if(!f)return;
    if(!["image/jpeg","image/png","image/webp"].includes(f.type)){
      setMessage(t("Usa JPG, PNG o WEBP."));return;
    }
    if(f.size>5*1024*1024){
      setMessage(t("La foto no puede pesar más de 5 MB."));return;
    }
    const r=new FileReader();
    r.onload=()=>{setCropSrc(r.result);setCrop({x:0,y:0});setZoom(1);setCroppedPixels(null);setCropOpen(true);};
    r.readAsDataURL(f);
  }

  const onCropComplete=useCallback((_a,p)=>setCroppedPixels(p),[]);

  async function uploadAvatar(){
    if(!croppedPixels)return;
    setUploadingAvatar(true);setMessage("");
    try{
      const blob=await getCroppedBlob(cropSrc,croppedPixels);
      if(!blob)throw new Error("No se pudo procesar la foto seleccionada.");
      const path=`${user.id}/avatar.jpg`;

      const {error:upErr}=await supabase.storage.from("avatars").upload(path,blob,{
        contentType:"image/jpeg",upsert:true,cacheControl:"3600"
      });
      if(upErr)throw upErr;

      const {data:p}=supabase.storage.from("avatars").getPublicUrl(path);
      const url=`${p.publicUrl}?v=${Date.now()}`;

      // En el primer registro aún no existe una fila en profiles.
      // Guardar el avatar en Storage y conservar su URL hasta Crear mi perfil.
      // Si el perfil ya existe, actualizar su foto inmediatamente.
      if(profile){
        const {data:updated,error:profErr}=await supabase.from("profiles")
          .update({avatar_url:url}).eq("id",user.id).select().single();
        if(profErr)throw profErr;
        setProfile(updated);
      }

      setAvatarUrl(url);
      setCropOpen(false);
      setMessage(profile?t("Foto de perfil actualizada."):t("Foto lista. Completa tus datos y pulsa Crear mi perfil."));
    }catch(e){
      console.error(e);
      setMessage(t("No se pudo cambiar la foto."));
    }finally{
      setUploadingAvatar(false);
    }
  }

  async function loadMentionNotices(){
    if(!supabase||!user?.id)return;
    const {data,error}=await supabase.from("rivyza_mention_notifications").select("id,actor_id,post_id,source_type,created_at,read_at").eq("recipient_id",user.id).order("created_at",{ascending:false}).limit(80);
    if(error)return;
    const actors=[...new Set((data||[]).map(n=>n.actor_id))];
    const {data:profiles}=actors.length?await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",actors):{data:[]};
    const byId=Object.fromEntries((profiles||[]).map(x=>[x.id,x]));
    setMentionNotices((data||[]).map(n=>({...n,kind:"mention",actor:byId[n.actor_id]})));
  }
  async function openMentionNotice(notice){
    const {error}=await supabase.from("rivyza_mention_notifications").update({read_at:new Date().toISOString()}).eq("id",notice.id).eq("recipient_id",user.id);
    if(!error)setMentionNotices(old=>old.map(n=>n.id===notice.id?{...n,read_at:new Date().toISOString()}:n));
    const {data:post}=await supabase.from("posts").select("*").eq("id",notice.post_id).maybeSingle();
    if(!post){setSocialError(t("La publicación mencionada ya no está disponible."));return;}
    setPostOpenedFromAlert(true);setProfileTab("posts");setView("publicProfile");await openPost(post);
    if(notice.source_type==="comment")openComments(post);
  }
  async function loadPrivateStatus(){
    if(!supabase||!user?.id)return;
    const {data,error}=await supabase.rpc("rivyza_private_status");
    if(!error&&data){setPrivateStatus(data);setPrivateMode(data.configured?"unlock":"create");}
  }
  async function unlockPrivate(){
    setPrivateError("");
    if(!/^\d{4}$/.test(privatePin)){setPrivateError(t("Introduce cuatro números."));return;}
    if(privateMode==="create"){
      if(privatePin!==privateConfirm){setPrivateError(t("Los PIN no coinciden."));return;}
      const {error}=await supabase.rpc("rivyza_private_create_pin",{p_pin:privatePin});
      if(error){
        if(/Ya tienes un PIN configurado/i.test(error.message||"")){setPrivateMode("unlock");setPrivateConfirm("");await loadPrivateStatus();setPrivateError(t("Ya tienes un PIN. Introduce tus cuatro números para entrar."));return;}
        setPrivateError(error.message);return;
      }
      const {data:createdUnlock,error:createdUnlockError}=await supabase.rpc("rivyza_private_unlock",{p_pin:privatePin});
      if(createdUnlockError||!createdUnlock?.ok){setPrivateError(t("PIN creado, pero no se pudo desbloquear. Inténtalo de nuevo."));setPrivateMode("unlock");return;}
    }else{
      const {data,error}=await supabase.rpc("rivyza_private_unlock",{p_pin:privatePin});
      if(error||!data?.ok){setPrivateError(data?.message||error?.message||t("PIN incorrecto"));await loadPrivateStatus();setPrivatePin("");return;}
    }
    setPrivatePin("");setPrivateConfirm("");setPrivateUnlocked(true);await loadPrivatePeers();setView("privateInbox");
  }
  async function loadPrivatePeers(){
    const {data,error}=await supabase.rpc("rivyza_private_peers");
    if(!error)setPrivatePeers((data||[]).map(x=>x.peer_id));
  }
  async function openPrivateInbox(){
    setPrivateError("");setPrivatePin("");setPrivateConfirm("");setPrivateUnlocked(false);
    await loadPrivateStatus();setView("privateGate");
  }
  async function togglePrivatePeer(peerId,makePrivate){
    if(!window.confirm(makePrivate?t("¿Mover toda esta conversación a Mensajes privados?"):t("¿Devolver esta conversación a Mensajes normales?")))return;
    const {error}=await supabase.rpc("rivyza_private_set_peer",{p_peer_id:peerId,p_private:makePrivate});
    if(error){setSocialError(error.message);return;}
    setPrivatePeers(old=>makePrivate?[...new Set([...old,peerId])]:old.filter(id=>id!==peerId));
    setPrivateSwipeId(null);setSwipedConversationId(null);
  }
  async function loadSocial(){
    if(!supabase || !user?.id || socialPollBusy.current)return;
    const owner=user.id;socialPollBusy.current=true;
    try{
      const [notices,messages,hidden,cleared,liveAlerts]=await Promise.all([
        supabase.from("rivyza_notifications").select("*").eq("recipient_id",user.id).order("created_at",{ascending:false}).limit(80),
        supabase.from("rivyza_messages").select("*").or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order("created_at",{ascending:false}).limit(150),
        supabase.from("rivyza_hidden_messages").select("message_id").eq("user_id",user.id),
        supabase.from("rivyza_cleared_conversations").select("peer_id,cleared_at").eq("user_id",user.id),
        supabase.from("rivyza_live_start_notices").select("id,recipient_id,actor_id,live_room_id,created_at,read_at").eq("recipient_id",owner).order("created_at",{ascending:false}).limit(50)
      ]);
      if(socialOwnerRef.current!==owner)return;
      if(notices.error || messages.error){setSocialError(t("Primero configura RIVYZA_SOCIAL_V1.sql en Supabase."));return;}
      const noticeRows=[...(notices.data||[]),...(!liveAlerts.error?(liveAlerts.data||[]).map(n=>({...n,kind:"live"})):[])].filter(n=>n.recipient_id===owner);
      const ids=[...new Set([...noticeRows.map(n=>n.actor_id),...(messages.data||[]).flatMap(m=>[m.sender_id,m.recipient_id])])];
      const {data:people}=ids.length?await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id",ids):{data:[]};
      const byId=Object.fromEntries((people||[]).map(x=>[x.id,x]));
      const postIds=[...new Set((notices.data||[]).filter(n=>(n.kind==="like"||n.kind==="comment"||n.kind==="favorite")&&n.post_id).map(n=>n.post_id))];
      const {data:noticePosts}=postIds.length?await supabase.from("posts").select("id,media_path,media_type").in("id",postIds):{data:[]};
      const postsById=Object.fromEntries((noticePosts||[]).map(post=>[post.id,post]));
      if(socialOwnerRef.current!==owner)return;
      setSocialNotices(noticeRows.map(n=>({...n,actor:byId[n.actor_id],relatedPost:postsById[n.post_id]||null})));
      // Miniaturas de historias respondidas: consultar únicamente historias aún vigentes.
      // No almacenar copias de imágenes en mensajes; al expirar desaparecen.
      const storyIds=[...new Set((messages.data||[]).map(m=>m.story_id||String(m.body||"").match(/[?&]story=([a-f0-9-]{36})/i)?.[1]).filter(Boolean))];
      if(storyIds.length){
        const {data:replyStories,error:storyLookupError}=await supabase.from("rivyza_stories")
          .select("id,user_id,media_path,media_type,expires_at").in("id",storyIds)
          .gt("expires_at",new Date().toISOString());
        if(!storyLookupError){
          const storyMap={};
          (replyStories||[]).forEach(st=>{storyMap[st.id]={...st,url:supabase.storage.from("rivyza-stories").getPublicUrl(st.media_path).data.publicUrl};});
          setStoryReplyMedia(storyMap);
        }
      }else setStoryReplyMedia({});
      setSocialMessages((messages.data||[]).filter(m=>!m.deleted_for_all && (!m.audio_path || !m.audio_expires_at || new Date(m.audio_expires_at)>new Date())).map(m=>({...m,sender:byId[m.sender_id],recipient:byId[m.recipient_id]})));
      if(!hidden.error)setHiddenMessageIds((hidden.data||[]).map(x=>x.message_id));
      if(!cleared.error)setConversationCutoffs(Object.fromEntries((cleared.data||[]).map(x=>[x.peer_id,x.cleared_at])));
      setSocialError("");
      await loadMentionNotices();
      await loadPrivatePeers();
    }catch(e){console.warn("RIVYZA social:",e);}finally{socialPollBusy.current=false;}
  }
  useEffect(()=>{
    if(!user?.id || !supabase)return;
    loadSocial();
    const t=setInterval(()=>{if(document.visibilityState==="visible")loadSocial();},10000);
    const focus=()=>loadSocial();
    document.addEventListener("visibilitychange",focus);
    return()=>{clearInterval(t);document.removeEventListener("visibilitychange",focus);};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[user?.id,supabase]);
  // Mantener el chat abajo cuando se abre y cuando llegan mensajes nuevos.
  const activeThreadLastId=socialMessages.find(m=>socialPeer && ((m.sender_id===socialPeer.id && m.recipient_id===user?.id)||(m.recipient_id===socialPeer.id && m.sender_id===user?.id)))?.id;
  useEffect(()=>{
    if(view!=="messages" || !socialPeer?.id)return;
    const el=socialThreadRef.current;
    if(el)el.scrollTop=el.scrollHeight;
  },[view,socialPeer?.id,activeThreadLastId]);
  async function markSocialRead(ids){
    const owner=user?.id;if(!owner||!ids?.length)return;
    const liveIds=new Set(socialNotices.filter(n=>n.kind==="live"&&n.recipient_id===owner).map(n=>n.id));
    const groups=[["rivyza_notifications",ids.filter(id=>!liveIds.has(id))],["rivyza_live_start_notices",ids.filter(id=>liveIds.has(id))]];
    const now=new Date().toISOString(),updated=[];
    await Promise.all(groups.map(async([table,list])=>{if(!list.length)return;const {error}=await supabase.from(table).update({read_at:now}).eq("recipient_id",owner).in("id",list);if(!error)updated.push(...list);}));
    if(socialOwnerRef.current===owner&&updated.length)setSocialNotices(rows=>rows.map(n=>n.recipient_id===owner&&updated.includes(n.id)?{...n,read_at:now}:n));
  }
  async function openLiveStartNotice(n){
    const owner=user?.id;if(!owner||n?.recipient_id!==owner||n.kind!=="live")return;
    await markSocialRead([n.id]);
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(session?.user?.id!==owner||socialOwnerRef.current!==owner)return;
      const response=await fetch("/api/live?mode=fan_notice_target&notice="+encodeURIComponent(n.id),{headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
      const data=await response.json();
      if(!response.ok||!data.roomId)throw Error("LIVE_UNAVAILABLE");
      if(socialOwnerRef.current===owner)enterLiveById(data.roomId);
    }catch{if(socialOwnerRef.current===owner){const message=uiText(appLanguage,"Este LIVE terminó o ya no está disponible.","This LIVE has ended or is no longer available.");setSocialError(message);setFeedMessage(message);}}
  }
  function renderFanLiveAlert(){
    if(!user?.id||uploadOpen||sharePost||commentsOpen||selectedPost)return null;
    const active=new Set(discoverLiveRooms.map(r=>r.id));
    const notice=socialNotices.filter(n=>n.recipient_id===user.id&&n.kind==="live"&&!n.read_at&&active.has(n.live_room_id)&&Date.now()-Date.parse(n.created_at)<1800000).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))[0];
    if(!notice)return null;
    return <aside role="status" aria-live="polite" style={{position:"fixed",zIndex:55,bottom:"calc(76px + env(safe-area-inset-bottom,0px))",left:"50%",transform:"translateX(-50%)",width:"min(94vw,500px)",boxSizing:"border-box",padding:"10px 12px",borderRadius:15,border:"1px solid #c974ef",background:"linear-gradient(120deg,#2a1a49f8,#421d40f8)",boxShadow:"0 6px 22px #0009",color:"#fff",display:"flex",alignItems:"center",gap:8}}><span aria-hidden="true">🔴</span><button type="button" onClick={()=>openLiveStartNotice(notice)} style={{flex:1,minWidth:0,textAlign:"left",border:0,background:"transparent",color:"white",padding:0}}><strong style={{display:"block",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{notice.actor?.display_name||notice.actor?.username||"RIVYZA"}</strong><small>{uiText(appLanguage,"Está en vivo · Toca para entrar","Is live now · Tap to join")}</small></button><button type="button" onClick={()=>markSocialRead([notice.id])} aria-label={uiText(appLanguage,"Cerrar aviso del LIVE","Dismiss LIVE alert")} style={{background:"transparent",border:0,color:"#fff",padding:5,fontSize:21}}>×</button></aside>;
  }
  // RIVYZA: marcar actividad visible, nunca mensajes ni avisos oficiales.
  const activityPendingKey=socialNotices.filter(n=>!n.read_at&&["like","comment","favorite","follow","unfollow","live"].includes(n.kind)).map(n=>n.id).sort().join(",");
  useEffect(()=>{
    if(view!=="activity"||!user?.id||!supabase||!activityPendingKey)return;
    let timer;
    const schedule=()=>{clearTimeout(timer);if(document.visibilityState!=="visible")return;
      timer=setTimeout(()=>{if(document.visibilityState==="visible")markSocialRead(activityPendingKey.split(","));},3000);
    };
    schedule();document.addEventListener("visibilitychange",schedule);
    return()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",schedule);};
  },[view,user?.id,supabase,activityPendingKey]);
  // Mensajes recibidos mientras el chat está abierto.
  const activeUnreadKey=socialNotices.filter(n=>n.kind==="message"&&!n.read_at&&n.actor_id===socialPeer?.id).map(n=>n.id).sort().join(",");
  useEffect(()=>{
    if(view!=="messages"||!user?.id||!socialPeer?.id||!activeUnreadKey||(privatePeers.includes(socialPeer.id)&&!privateUnlocked))return;
    const read=()=>{if(document.visibilityState==="visible")markSocialRead(activeUnreadKey.split(","));};
    read();document.addEventListener("visibilitychange",read);
    return()=>document.removeEventListener("visibilitychange",read);
  },[view,user?.id,socialPeer?.id,activeUnreadKey,privatePeers,privateUnlocked]);
  function cleanupVoiceVisualizer(){
    voiceAnalyserRef.current=null;
    if(voiceAudioContextRef.current){voiceAudioContextRef.current.close().catch(()=>{});voiceAudioContextRef.current=null;}
  }
  function resetVoice(){
    if(voicePreviewRef.current){voicePreviewRef.current.pause();voicePreviewRef.current.currentTime=0;}
    setVoicePreviewPlaying(false);setVoicePreviewTime(0);setVoicePreviewDuration(0);
    cleanupVoiceVisualizer();
    setVoiceLevels(Array(26).fill(5));
    if(voiceTimerRef.current)clearInterval(voiceTimerRef.current);
    voiceTimerRef.current=null;
    const recorder=voiceRecorderRef.current;
    if(recorder && recorder.state!=="inactive"){recorder.onstop=null;recorder.stop();}
    voiceStreamRef.current?.getTracks().forEach(track=>track.stop());
    voiceRecorderRef.current=null;voiceStreamRef.current=null;
    if(voiceUrl)URL.revokeObjectURL(voiceUrl);
    setVoiceUrl("");setVoiceBlob(null);setVoiceSeconds(0);setVoiceStage("idle");voiceStoppingRef.current=false;
  }
  async function startVoice(){
    if(voiceStage!=="idle" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==="undefined"){
      setSocialError(t("Este navegador no permite grabar audio. Usa Safari o Chrome actualizado con HTTPS."));return;
    }
    try{
      setSocialError("");
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      try{
        const AudioContextClass=window.AudioContext||window.webkitAudioContext;
        if(AudioContextClass){
          const ctx=new AudioContextClass();
          const analyser=ctx.createAnalyser();analyser.fftSize=256;analyser.smoothingTimeConstant=.65;
          ctx.createMediaStreamSource(stream).connect(analyser);
          voiceAudioContextRef.current=ctx;voiceAnalyserRef.current=analyser;
        }
      }catch(_e){cleanupVoiceVisualizer();}
      const formats=["audio/mp4","audio/webm;codecs=opus","audio/webm"];
      const mime=formats.find(x=>MediaRecorder.isTypeSupported(x));
      const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
      voiceStreamRef.current=stream;voiceRecorderRef.current=recorder;voiceChunksRef.current=[];voiceStoppingRef.current=false;
      recorder.ondataavailable=e=>{if(e.data?.size)voiceChunksRef.current.push(e.data);};
      recorder.onstop=()=>{
        stream.getTracks().forEach(track=>track.stop());voiceStreamRef.current=null;cleanupVoiceVisualizer();
        const blob=new Blob(voiceChunksRef.current,{type:recorder.mimeType||"audio/webm"});
        if(blob.size){setVoiceBlob(blob);setVoiceUrl(URL.createObjectURL(blob));setVoiceStage("preview");}
        else {setVoiceStage("idle");setSocialError(t("No se grabó audio. Inténtalo nuevamente."));}
      };
      recorder.onerror=()=>{setSocialError(t("Error al grabar el audio."));resetVoice();};
      recorder.start(250);voiceStartedRef.current=Date.now();setVoiceSeconds(0);setVoiceStage("recording");
      voiceTimerRef.current=setInterval(()=>{
        const analyser=voiceAnalyserRef.current;
        if(analyser){
          const samples=new Uint8Array(analyser.frequencyBinCount);analyser.getByteTimeDomainData(samples);
          const levels=Array.from({length:26},(_,i)=>{
            let peak=0;const a=Math.floor(i*samples.length/26),b=Math.floor((i+1)*samples.length/26);
            for(let j=a;j<b;j++)peak=Math.max(peak,Math.abs(samples[j]-128)/128);
            return Math.min(26,Math.max(5,Math.round(5+peak*65)));
          });setVoiceLevels(levels);
        }
        const elapsed=Math.min(60,Math.floor((Date.now()-voiceStartedRef.current)/1000));
        setVoiceSeconds(elapsed);
        if(elapsed>=60)stopVoice();
      },250);
    }catch(e){setSocialError(t("No se pudo usar el micrófono. Revisa los permisos del navegador."));}
  }
  function stopVoice(){
    if(voiceStoppingRef.current)return;
    const recorder=voiceRecorderRef.current;
    if(!recorder || recorder.state==="inactive")return;
    voiceStoppingRef.current=true;
    if(voiceTimerRef.current)clearInterval(voiceTimerRef.current);
    voiceTimerRef.current=null;
    cleanupVoiceVisualizer();
    setVoiceSeconds(Math.min(60,Math.max(1,Math.ceil((Date.now()-voiceStartedRef.current)/1000))));
    recorder.stop();
  }
  async function sendVoice(){
    if(!voiceBlob || !user?.id || !socialPeer?.id || voiceSending)return;
    setVoiceSending(true);setSocialError("");
    const ext=voiceBlob.type.includes("mp4")?"m4a":"webm";
    const path=`${user.id}/${crypto.randomUUID()}.${ext}`;
    try{
      if(voiceBlob.size>8*1024*1024)throw new Error("El audio supera el límite de 8 MB.");
      const {error:uploadError}=await supabase.storage.from("rivyza-voice").upload(path,voiceBlob,{contentType:voiceBlob.type||"audio/webm",upsert:false});
      if(uploadError)throw uploadError;
      const {error:insertError}=await supabase.from("rivyza_messages").insert({sender_id:user.id,recipient_id:socialPeer.id,body:"",audio_path:path,audio_duration:Math.min(60,voiceSeconds)});
      if(insertError){await supabase.storage.from("rivyza-voice").remove([path]);throw insertError;}
      resetVoice();await loadSocial();
    }catch(e){setSocialError(t("No se pudo enviar el audio: ")+(e?.message||t("Error desconocido")));}
    finally{setVoiceSending(false);}
  }
  async function playVoice(message){
    if(!message.audio_path)return;
    try{
      if(voiceAudioRef.current){voiceAudioRef.current.pause();voiceAudioRef.current=null;}
      if(voicePlayingId===message.id){setVoicePlayingId(null);return;}
      let url=voiceLinks[message.id];
      if(!url){
        const {data,error}=await supabase.storage.from("rivyza-voice").createSignedUrl(message.audio_path,120);
        if(error)throw error;
        url=data.signedUrl;
        setVoiceLinks(old=>({...old,[message.id]:url}));
      }
      const audio=new Audio(url);voiceAudioRef.current=audio;
      audio.ontimeupdate=()=>{if(Number.isFinite(audio.duration)&&audio.duration>0)setVoiceProgress(old=>({...old,[message.id]:Math.min(1,audio.currentTime/audio.duration)}));};
      audio.onended=()=>{setVoiceProgress(old=>({...old,[message.id]:0}));setVoicePlayingId(null);voiceAudioRef.current=null;};
      audio.onerror=()=>{setVoicePlayingId(null);setSocialError(t("No se pudo reproducir el audio."));};
      await audio.play();setVoicePlayingId(message.id);
      if(message.recipient_id===user.id && !message.audio_listened_at){
        const {error}=await supabase.rpc("rivyza_mark_voice_listened",{p_message_id:message.id});
        if(!error)setSocialMessages(old=>old.map(m=>m.id===message.id?{...m,audio_listened_at:new Date().toISOString()}:m));
      }
    }catch(e){setVoicePlayingId(null);setSocialError(t("No se pudo abrir el audio: ")+(e?.message||"Error"));}
  }
  async function seekVoice(message,fraction){
    const value=Math.max(0,Math.min(1,fraction));
    setVoiceProgress(old=>({...old,[message.id]:value}));
    if(voicePlayingId===message.id && voiceAudioRef.current){
      const audio=voiceAudioRef.current;
      if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=value*audio.duration;
      return;
    }
    // Si no está reproduciéndose, iniciar desde la posición seleccionada.
    await playVoice(message);
    const audio=voiceAudioRef.current;
    if(audio){
      const apply=()=>{if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=value*audio.duration;};
      if(audio.readyState>=1)apply();else audio.addEventListener("loadedmetadata",apply,{once:true});
    }
  }
  useEffect(()=>()=>{
    if(voiceTimerRef.current)clearInterval(voiceTimerRef.current);
    cleanupVoiceVisualizer();
    voiceRecorderRef.current?.state!=="inactive"&&voiceRecorderRef.current?.stop();
    voiceStreamRef.current?.getTracks().forEach(track=>track.stop());
    voiceAudioRef.current?.pause();
  },[]);
  async function openSocialPeer(person){
    if(!person?.id || person.id===user?.id)return;
    if(privatePeers.includes(person.id)&&(!privateUnlocked||view!=="privateInbox")){await openPrivateInbox();return;}
    setSocialChatReturnView(view==="alerts"?"alerts":view==="inbox"?"inbox":view==="privateInbox"?"privateInbox":view==="messages"?socialChatReturnView:view==="otherProfile"?"otherProfile":view==="publicProfile"?"publicProfile":"alerts");
    resetVoice();setVoiceLinks({});setProfileReturnToChat(false);setSocialPeer(person);setSocialDraft("");setSocialError("");setView("messages");
    await loadSocial();
  }
  async function clearSocialConversation(peerId){
    if(!user?.id || !peerId)return;
    if(!window.confirm(t("¿Eliminar toda esta conversación solo para ti? La otra persona conservará sus mensajes.")))return;
    const {data,error}=await supabase.rpc("rivyza_clear_conversation",{p_peer_id:peerId});
    if(error){setSocialError(t("No se pudo eliminar la conversación. Ejecuta el SQL de esta actualización en Supabase."));return;}
    const cutoff=data||new Date().toISOString();
    setConversationCutoffs(old=>({...old,[peerId]:cutoff}));
    setSwipedConversationId(null);
    // Remove old message notifications from the inbox badge for this conversation.
    const unreadIds=socialNotices.filter(n=>n.kind==="message"&&n.actor_id===peerId&&!n.read_at).map(n=>n.id);
    if(unreadIds.length)await markSocialRead(unreadIds);
  }
  function conversationSwipeProps(peerId){
    return {
      onTouchStart:e=>{conversationSwipeStartRef.current={id:peerId,x:e.touches[0].clientX,y:e.touches[0].clientY};},
      onTouchEnd:e=>{const start=conversationSwipeStartRef.current;conversationSwipeStartRef.current=null;if(!start||start.id!==peerId)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dy)>Math.abs(dx))return;if(dx< -55){setSwipedConversationId(peerId);setPrivateSwipeId(null);}else if(dx>55){setPrivateSwipeId(peerId);setSwipedConversationId(null);}}
    };
  }
  async function deleteSocialMessageForEveryone(message){
    if(!user?.id || !message?.id || message.sender_id!==user.id)return;
    if(Date.now()-new Date(message.created_at).getTime()>=180000){
      setSocialError(t("Solo puedes eliminar para todos tus mensajes durante los primeros 3 minutos."));return;
    }
    if(!window.confirm(t("¿Eliminar este mensaje para todos?")))return;
    const {error}=await supabase.rpc("rivyza_delete_message_for_everyone",{p_message_id:message.id});
    if(error){setSocialError(t("No se pudo eliminar para todos.")+" "+error.message);return;}
    setSocialMessages(old=>old.filter(m=>m.id!==message.id));
    setSwipedMessageId(null);
    await loadSocial();
  }
  async function hideSocialMessage(messageId){
    if(!user?.id || !messageId)return;
    if(!window.confirm(t("¿Eliminar este mensaje solo para ti?")))return;
    const {error}=await supabase.from("rivyza_hidden_messages").insert({user_id:user.id,message_id:messageId});
    if(error){setSocialError(t("No se pudo eliminar el mensaje. Ejecuta el SQL de esta actualización en Supabase."));return;}
    setHiddenMessageIds(ids=>[...new Set([...ids,messageId])]);
    setSwipedMessageId(null);
  }
    async function sendSocialMessage(sharedPostId=null){
    const body=socialDraft.trim();
    if(!socialPeer?.id || (!body && !sharedPostId) || socialBusy)return;
    setSocialBusy(true);
    const {error}=await supabase.from("rivyza_messages").insert({sender_id:user.id,recipient_id:socialPeer.id,body:body||(sharedPostId?"Te compartió una publicación":""),shared_post_id:sharedPostId});
    if(error)setSocialError(t("No se pudo enviar el mensaje: ")+error.message);
    else{setSocialDraft("");await loadSocial();}
    setSocialBusy(false);
  }
  async function openSharedPostFromChat(postId){
    if(!postId||!supabase)return;
    setSocialError("");
    const {data,error}=await supabase.from("posts").select("*").eq("id",postId).maybeSingle();
    if(error||!data){setSocialError(t("La publicación no está disponible o no tienes permiso para verla."));return;}
    setProfileReturnToChat(true);
    setView("publicProfile");
    await openPost(data);
  }
  async function openNotificationPost(notice){
    if(!notice?.post_id || !supabase)return;
    setSocialError("");
    const {data:post,error}=await supabase.from("posts").select("*").eq("id",notice.post_id).maybeSingle();
    if(error || !post){setSocialError(t("Esta publicación ya no está disponible."));return;}
    // Las notificaciones de likes y comentarios pertenecen al dueño de la publicación.
    // Usamos su vista de perfil, que ya tiene el visor y el panel de comentarios.
    await markSocialRead([notice.id]);
    setPostOpenedFromAlert(true);
    setProfileTab("posts");
    setView("publicProfile");
    await openPost(post);
    if(notice.kind==="comment")openComments(post);
  }
  function closeNotificationPost(){
    setCommentsOpen(false);setSelectedPost(null);setPostMenuOpen(false);
    setPostOpenedFromAlert(false);setView("activity");
  }
  function openSocialInbox(fromView){
    setSocialInboxReturnView(fromView === "alerts" ? "alerts" : "home");
    setView("inbox");
  }
  async function openSocialAlerts(){
    setView("alerts");await loadSocial();
  }
  useEffect(()=>{
    if(!supabase||!user?.id){setMessagePrivacy("everyone");return;}
    let active=true;
    supabase.from("rivyza_message_preferences").select("who_can_message").eq("user_id",user.id).maybeSingle()
      .then(({data,error})=>{if(!active)return;if(error){setMessagePrivacyError(t("Configura primero el SQL de privacidad en Supabase."));return;}setMessagePrivacy(data?.who_can_message||"everyone");});
    return ()=>{active=false;};
  },[supabase,user?.id]);
  async function saveMessagePrivacy(value){
    if(!supabase||!user?.id||messagePrivacyBusy)return;
    const previous=messagePrivacy;
    setMessagePrivacy(value);setMessagePrivacyBusy(true);setMessagePrivacyError("");
    const {error}=await supabase.from("rivyza_message_preferences").upsert({user_id:user.id,who_can_message:value,updated_at:new Date().toISOString()},{onConflict:"user_id"});
    if(error){setMessagePrivacy(previous);setMessagePrivacyError(t("No se pudo guardar. Ejecuta el archivo SQL en Supabase antes de usar esta opción."));}
    setMessagePrivacyBusy(false);
  }
  useEffect(()=>{
    if(!supabase||!user?.id){setCommentPrivacy("everyone");return;}
    let active=true;
    supabase.from("rivyza_comment_preferences").select("who_can_comment").eq("user_id",user.id).maybeSingle()
      .then(({data,error})=>{if(!active)return;if(error){setCommentPrivacyError(t("Configura primero el SQL de comentarios en Supabase."));return;}setCommentPrivacy(data?.who_can_comment||"everyone");});
    return ()=>{active=false;};
  },[supabase,user?.id]);
  async function saveCommentPrivacy(value){
    if(!supabase||!user?.id||commentPrivacyBusy)return;
    const previous=commentPrivacy;
    setCommentPrivacy(value);setCommentPrivacyBusy(true);setCommentPrivacyError("");
    const {error}=await supabase.from("rivyza_comment_preferences").upsert({user_id:user.id,who_can_comment:value,updated_at:new Date().toISOString()},{onConflict:"user_id"});
    if(error){setCommentPrivacy(previous);setCommentPrivacyError(t("No se pudo guardar. Ejecuta el SQL de comentarios en Supabase."));}
    setCommentPrivacyBusy(false);
  }
  useEffect(()=>{
    if(!supabase||!user?.id){setLikesPrivacy("only_me");return;}
    let active=true;
    supabase.from("rivyza_likes_preferences").select("who_can_see_likes").eq("user_id",user.id).maybeSingle().then(({data,error})=>{
      if(!active)return;
      if(error){setLikesPrivacyError(t("Ejecuta primero el SQL de privacidad de Me gusta."));return;}
      setLikesPrivacy(data?.who_can_see_likes||"only_me");
    });
    return ()=>{active=false;};
  },[supabase,user?.id]);
  const [favoritesPrivacy,setFavoritesPrivacy]=useState({owner:null,value:"only_me",ready:false});
  const [favoritesPrivacyBusy,setFavoritesPrivacyBusy]=useState(false);
  const [favoritesPrivacyError,setFavoritesPrivacyError]=useState("");
  const [visitorFavorites,setVisitorFavorites]=useState({owner:null,viewer:null,allowed:false,posts:[],loading:false});
  const visitorFavoritesAllowed=view==="otherProfile"&&visitorFavorites.owner===viewedProfile?.id&&visitorFavorites.viewer===user?.id&&visitorFavorites.allowed;
  useEffect(()=>{
    let active=true;
    const owner=user?.id;
    setFavoritesPrivacy({owner,value:"only_me",ready:false});setFavoritesPrivacyError("");
    if(!supabase||!owner)return;
    supabase.from("rivyza_favorite_preferences").select("visibility").eq("user_id",owner).maybeSingle().then(({data,error})=>{
      if(!active)return;
      if(error){setFavoritesPrivacyError(t("No se pudo cargar la privacidad de favoritos."));return;}
      setFavoritesPrivacy({owner,value:data?.visibility||"only_me",ready:true});
    });
    return()=>{active=false;};
  },[supabase,user?.id]);
  async function saveFavoritesPrivacy(value){
    const owner=user?.id;
    if(!supabase||!owner||favoritesPrivacyBusy||!favoritesPrivacy.ready||favoritesPrivacy.owner!==owner)return;
    setFavoritesPrivacyBusy(true);setFavoritesPrivacyError("");
    try{
      const {error}=await supabase.from("rivyza_favorite_preferences").upsert({user_id:owner,visibility:value,updated_at:new Date().toISOString()},{onConflict:"user_id"});
      if(error)throw error;
      if(favoriteOwner.current===owner)setFavoritesPrivacy({owner,value,ready:true});
    }catch(e){if(favoriteOwner.current===owner)setFavoritesPrivacyError(t("No se pudo guardar la privacidad de favoritos."));}
    finally{setFavoritesPrivacyBusy(false);}
  }
  useEffect(()=>{
    const owner=viewedProfile?.id,viewer=user?.id;
    if(view!=="otherProfile"||!owner||!viewer||!supabase)return;
    let active=true;
    setVisitorFavorites({owner,viewer,allowed:false,posts:[],loading:true});
    async function refresh(){
      try{
        const {data:pref,error}=await supabase.from("rivyza_favorite_preferences").select("visibility").eq("user_id",owner).maybeSingle();
        if(!active)return;
        if(error||!["friends","everyone"].includes(pref?.visibility)){setVisitorFavorites({owner,viewer,allowed:false,posts:[],loading:false});setViewedProfileTab(t=>t==="favorites"?"posts":t);return;}
        const ids=[];
        for(let offset=0;;offset+=500){
          const {data,error}=await supabase.from("rivyza_favorites").select("post_id").eq("user_id",owner).order("created_at",{ascending:false}).order("post_id").range(offset,offset+499);
          if(error)throw error;
          ids.push(...(data||[]).map(x=>x.post_id));
          if(!data||data.length<500)break;
        }
        const posts=[];
        for(let i=0;i<ids.length;i+=100){
          const {data,error}=await supabase.from("posts").select("*").in("id",ids.slice(i,i+100)).eq("visibility","public");
          if(error)throw error;
          posts.push(...(data||[]));
        }
        const byId=new Map(posts.map(p=>[p.id,p]));
        if(active)setVisitorFavorites({owner,viewer,allowed:true,posts:ids.map(id=>byId.get(id)).filter(Boolean),loading:false});
      }catch(e){if(active){setVisitorFavorites({owner,viewer,allowed:false,posts:[],loading:false});setViewedProfileTab(t=>t==="favorites"?"posts":t);}}
    }
    refresh();
    const timer=setInterval(refresh,15000);
    return()=>{active=false;clearInterval(timer);};
  },[view,viewedProfile?.id,user?.id,supabase]);
  async function saveLikesPrivacy(value){
    if(!supabase||!user?.id||likesPrivacyBusy)return;
    const previous=likesPrivacy;
    setLikesPrivacy(value);setLikesPrivacyBusy(true);setLikesPrivacyError("");
    const {error}=await supabase.from("rivyza_likes_preferences").upsert({user_id:user.id,who_can_see_likes:value,updated_at:new Date().toISOString()},{onConflict:"user_id"});
    if(error){setLikesPrivacy(previous);setLikesPrivacyError(t("No se pudo guardar. Ejecuta el SQL de esta versión en Supabase."));}
    setLikesPrivacyBusy(false);
  }
  useEffect(()=>{
    if(view!=="otherProfile"||!viewedProfile?.id||!user?.id||!supabase)return;
    let active=true;
    setViewedLikedPosts([]);setViewedLikesAllowed(false);setViewedProfileTab("posts");setViewedLikesLoading(true);
    supabase.rpc("rivyza_visible_liked_post_ids",{target_user:viewedProfile.id}).then(async({data,error})=>{
      if(!active)return;
      if(error){setViewedLikesLoading(false);return;}
      setViewedLikesAllowed((data||[]).some(x=>x.post_id===null));
      const ids=(data||[]).map(x=>x.post_id).filter(Boolean);
      if(!ids.length){setViewedLikesLoading(false);return;}
      const posts=[];
      for(let i=0;i<ids.length;i+=100){
        const {data:rows,error:pe}=await supabase.from("posts").select("*").in("id",ids.slice(i,i+100));
        if(pe)break;
        posts.push(...(rows||[]));
      }
      if(active){const byId=new Map(posts.map(x=>[x.id,x]));setViewedLikedPosts(ids.map(id=>byId.get(id)).filter(x=>x&&x.visibility==="public"));setViewedLikesLoading(false);}
    });
    return ()=>{active=false;};
  },[view,viewedProfile?.id,user?.id,supabase]);
  async function saveOnlinePreference(value){
    const {error}=await supabase.from("rivyza_presence_preferences").upsert({user_id:user.id,show_online:value,updated_at:new Date().toISOString()});
    if(!error)setOnlinePreference(value);else setSocialError(error.message);
  }
  useEffect(()=>{
    if(!user?.id || !supabase)return;
    supabase.from("rivyza_presence_preferences").select("show_online").eq("user_id",user.id).maybeSingle().then(({data})=>setOnlinePreference(Boolean(data?.show_online)));
  },[user?.id,supabase]);
  // Presence heartbeat: only opted-in users are visible, and stale sessions expire.
  useEffect(()=>{
    if(!supabase||!user?.id)return;
    let active=true;
    const refresh=async()=>{
      const since=new Date(Date.now()-75000).toISOString();
      const {data,error}=await supabase.from("rivyza_online_sessions").select("user_id").gte("last_seen_at",since);
      if(active&&!error)setOnlineIds((data||[]).map(r=>r.user_id));
    };
    const heartbeat=async()=>{
      if(!document.hidden&&onlinePreference){
        await supabase.from("rivyza_online_sessions").upsert({user_id:user.id,last_seen_at:new Date().toISOString()});
      }else{
        await supabase.from("rivyza_online_sessions").delete().eq("user_id",user.id);
      }
      if(active)refresh();
    };
    heartbeat();
    const timer=setInterval(heartbeat,25000);
    const onVisibility=()=>heartbeat();
    document.addEventListener("visibilitychange",onVisibility);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",onVisibility);};
  },[supabase,user?.id,onlinePreference]);
  function socialNav(){return <nav className="bottom-nav">
    <button onClick={goHomeTop}><Home/><span>{t("Inicio")}</span></button>
    <button onClick={()=>{setView("friends");changeFeedTab("friends");}}><AmigosIcon/><span>{t("Amigos")}</span></button>
    <button onClick={()=>openSocialInbox(view)}><MessageCircle/><span>{t("Mensajes")}</span></button>
    <button onClick={openSocialAlerts}><Bell/><span>{t("Alertas")}</span>{totalAlertUnread>0&&<b className="social-badge">{totalAlertUnread>99?"99+":totalAlertUnread}</b>}</button>
    <button onClick={()=>setView("publicProfile")}><User/><span>{t("Perfil")}</span></button>
  </nav>;}
  useCallBridge(supabase,user?.id,appLanguage,view);
  if(loading)return <div className="center">{t("Cargando RIVYZA…")}</div>;

  function authLanguagePicker(){return <label className="rv-auth-language"><Languages size={18} aria-hidden="true"/><span>{t("Idioma")}</span><select aria-label={t("Idioma")} value={appLanguage} onChange={e=>void changeAppLanguage(e.target.value)}>{LANGUAGE_OPTIONS.filter(option=>option.enabled).map(option=><option key={option.code} value={option.code} lang={option.code} dir={option.dir}>{option.nativeName}</option>)}</select></label>;}
  if(recovering)return <main className="auth-shell"><section className="auth-card"><h1>RIVYZA</h1>{authLanguagePicker()}{renderEmailAuth()}</section></main>;
  if(!user){
    return <main className="auth-shell">
      <section className="auth-card">
        <div className="logo-mark">R</div>
        <h1>RIVYZA</h1>
        <p className="tagline">{t("Vive. Conecta. Transmite.")}</p>
        {authLanguagePicker()}
        {sessionNotice&&<p role="alert" style={{color:"#ffb4b4",padding:10}}>{sessionNotice} <button type="button" onClick={()=>setSessionNotice("")}>OK</button></p>}
        <button className="google-btn" onClick={signInWithGoogle}>{t("Continuar con Google")}</button>
        {renderEmailAuth()}
        <div className="rivyza-phone-auth"><h3>{uiText(appLanguage,"Continuar con teléfono","Continue with phone")}</h3><select value={phoneCountry} onChange={e=>setPhoneCountry(e.target.value)}>{countryOptions.map(c=><option key={c.code} value={c.code}>{c.flag} {c.name} {dialingCodes[c.code]?"(+"+dialingCodes[c.code]+")":""}</option>)}</select>{phoneStage==="number"?<><input type="tel" inputMode="tel" placeholder={t("Número de teléfono")} value={phoneNumber} onChange={e=>setPhoneNumber(e.target.value)}/><button disabled={phoneBusy} onClick={requestPhoneOtp}>{uiText(appLanguage,"Enviar código SMS","Send SMS code")}</button></>:<><input inputMode="numeric" placeholder={t("Código de verificación")} value={phoneOtp} onChange={e=>setPhoneOtp(e.target.value)}/><button disabled={phoneBusy} onClick={verifyPhoneOtp}>{t("Verificar y continuar")}</button><button onClick={()=>setPhoneStage("number")}>{uiText(appLanguage,"Cambiar número","Change number")}</button></>}{phoneError&&<p role="alert">{t(phoneError)}</p>}<small>{uiText(appLanguage,"Disponible en países habilitados para SMS en Supabase/Twilio.","Available in countries enabled for SMS in Supabase/Twilio.")}</small></div>
      </section>
    </main>;
  }

  
  if(["alerts","activity","officialNotices","inbox","privateInbox","privateGate","messages","socialSettings"].includes(view)){
    const conversations=new Map();
    [...socialMessages].filter(m=>!hiddenMessageIds.includes(m.id)).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).forEach(m=>{const peer=m.sender_id===user.id?m.recipient:m.sender;if(peer?.id && (!conversationCutoffs[peer.id] || new Date(m.created_at)>new Date(conversationCutoffs[peer.id])) && !conversations.has(peer.id))conversations.set(peer.id,{peer,last:m});});
    // Mensajes y actividad son dos bandejas independientes.
    // Cada remitente ocupa una sola fila; el último mensaje decide su posición.
    const allConversations=[...conversations.values()].sort((a,b)=>new Date(b.last.created_at)-new Date(a.last.created_at));
    const recentConversations=allConversations.filter(x=>!privatePeers.includes(x.peer.id));
    const privateConversations=allConversations.filter(x=>privatePeers.includes(x.peer.id));
    const unreadBySender=new Map();
    socialNotices.forEach(n=>{
      if(n.kind==="message" && n.actor_id && !n.read_at){
        unreadBySender.set(n.actor_id,(unreadBySender.get(n.actor_id)||0)+1);
      }
    });
    const unreadMessages=[...unreadBySender.values()].reduce((sum,count)=>sum+count,0);
    // Solo cuenta notificaciones no leídas de conversaciones clasificadas como privadas.
    const privateUnreadCount=[...unreadBySender.entries()].reduce((total,[peerId,count])=>total+(privatePeers.includes(peerId)?count:0),0);
    const activityAlerts=socialNotices.filter(n=>n.kind!=="message").sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
    const activityUnread=activityAlerts.filter(n=>!n.read_at).length+mentionNotices.filter(n=>!n.read_at).length;
    const officialUnread=adminNotice.filter(n=>!n.read_at).length+welcomeUnread;
    async function openActivityNotice(n){
      if(n.kind==="live"){await openLiveStartNotice(n);return;}
      if(n.kind==="like"||n.kind==="comment"||n.kind==="favorite"){await openNotificationPost(n);return;}
      await markSocialRead([n.id]);
      if(n.actor){openUserProfile(n.actor);}else setSocialError(t("Este perfil no está disponible."));
    }
    const thread=socialMessages.filter(m=>!hiddenMessageIds.includes(m.id) && socialPeer && (!conversationCutoffs[socialPeer.id] || new Date(m.created_at)>new Date(conversationCutoffs[socialPeer.id])) && (m.sender_id===socialPeer.id&&m.recipient_id===user.id || m.recipient_id===socialPeer.id&&m.sender_id===user.id)).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
    return <main className="social-screen">
      <header className="social-top" style={view==="messages"?{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6}:undefined}><button style={view==="alerts"?{visibility:"hidden",pointerEvents:"none"}:undefined} disabled={view==="alerts"} aria-hidden={view==="alerts"?true:undefined} onClick={()=>setView(view==="messages"?socialChatReturnView:view==="activity"||view==="officialNotices"?"alerts":view==="inbox"?socialInboxReturnView:view==="privateInbox"||view==="privateGate"?"alerts":"publicProfile")}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button><h2 style={view==="messages"?{flex:"1 1 0",minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",textAlign:"left",margin:0}:undefined}>{view==="alerts"?(uiText(appLanguage,"Alertas","Alerts")):view==="activity"?(uiText(appLanguage,"Actividad y seguidores","Activity & followers")):view==="officialNotices"?(uiText(appLanguage,"Notificaciones de RIVYZA","RIVYZA notifications")):view==="inbox"?(uiText(appLanguage,"Mensajes","Messages")):view==="privateInbox"||view==="privateGate"?(uiText(appLanguage,"Mensajes privados","Private messages")):view==="messages"?(socialPeer?.display_name||socialPeer?.username||"Chat"):t("Configuración y privacidad")}</h2>{view==="messages"&&socialPeer?.id&&<CallButtons peer={socialPeer} lang={appLanguage}/>}{view==="alerts"||view==="inbox"?<button type="button" onClick={()=>setStoryCreateSignal(v=>v+1)} aria-label={uiText(appLanguage,"Crear historia","Create story")}><Plus size={24}/></button>:<button onClick={()=>openSocialInbox(view)} aria-label={(uiText(appLanguage,"Mensajes","Messages"))}><MessageCircle size={22}/></button>}</header>
      {socialError&&<p className="social-error">{socialError}</p>}
      {(view==="alerts"||view==="inbox")&&<RivyzaStories key={view} supabase={supabase} user={user} profile={profile} language={appLanguage} onOpenProfile={openUserProfile} createSignal={storyCreateSignal} sharedFile={sharedStoryFile} onSharedFileConsumed={()=>setSharedStoryFile(null)}/>}
      {view==="alerts"&&<div className="social-list rivyza-alerts-organized">
        

        <button type="button" className="rivyza-activity-entry" onClick={openPrivateInbox}>
          <span className="rivyza-activity-logo"><Lock size={21}/></span>
          <span className="rivyza-activity-copy"><strong>{(uiText(appLanguage,"Mensajes privados","Private messages"))}</strong><small>{(uiText(appLanguage,"Acceso con PIN de 4 dígitos","Access with a 4-digit PIN"))}</small></span>{privateUnreadCount>0&&<b className="rivyza-message-count" aria-label={`${privateUnreadCount} ${uiText(appLanguage,"mensajes privados sin leer","unread private messages")}`}>{privateUnreadCount>99?"99+":privateUnreadCount}</b>}<span aria-hidden="true">›</span>
        </button>
        <button type="button" className="rivyza-activity-entry" onClick={()=>setView("activity")}>
          <span className="rivyza-activity-logo"><Heart size={20}/><User size={16}/></span>
          <span className="rivyza-activity-copy"><strong>{(uiText(appLanguage,"Actividad y seguidores","Activity & followers"))}</strong><small>{(uiText(appLanguage,"Me gusta, comentarios, favoritos y seguidores","Likes, comments, favorites and followers"))}</small></span>
          {activityUnread>0&&<b className="rivyza-message-count">{activityUnread>99?"99+":activityUnread}</b>}
          <span aria-hidden="true">›</span>
        </button>
        <button type="button" className="rivyza-activity-entry" onClick={()=>setView("officialNotices")}>
          <span className="rivyza-activity-logo">🛡️</span>
          <span className="rivyza-activity-copy"><strong>{(uiText(appLanguage,"Notificaciones de RIVYZA","RIVYZA notifications"))}</strong><small>{(uiText(appLanguage,"Infracciones, apelaciones y avisos oficiales","Violations, appeals and official notices"))}</small></span>
          {officialUnread>0&&<b className="rivyza-message-count">{officialUnread>99?"99+":officialUnread}</b>}
          <span aria-hidden="true">›</span>
        </button>

        <div className="rivyza-alerts-messages-heading"><strong>{(uiText(appLanguage,"Mensajes","Messages"))}</strong><button type="button" onClick={()=>openSocialInbox("alerts")}>{(uiText(appLanguage,"Ver todos ›","See all ›"))}</button></div>
        {recentConversations.length===0?<p className="social-empty">{(uiText(appLanguage,"Todavía no tienes mensajes normales.","You have no regular messages yet."))}</p>:recentConversations.map(({peer,last})=><div key={"alert-message-"+peer.id} className={"rivyza-conversation-swipe"+(swipedConversationId===peer.id?" is-open":"")+(privateSwipeId===peer.id?" is-private-open":"")} {...conversationSwipeProps(peer.id)}><button type="button" className="rivyza-conversation-delete" onClick={()=>clearSocialConversation(peer.id)}>{t("Eliminar")}</button><button type="button" className="rivyza-conversation-make-private" onClick={()=>togglePrivatePeer(peer.id,true)}>{(uiText(appLanguage,"Privado 🔒","Private 🔒"))}</button><button type="button" className={"rivyza-alerts-message-row"+(unreadBySender.has(peer.id)?" is-unread":"")} onClick={()=>{if(swipedConversationId===peer.id||privateSwipeId===peer.id){setSwipedConversationId(null);setPrivateSwipeId(null);return;}openSocialPeer(peer);}}>
          <span className="rivyza-alerts-message-avatar">{peer.avatar_url?<img src={peer.avatar_url} alt="" loading="lazy" decoding="async"/>:<User size={22}/>}</span>
          <span className="rivyza-alerts-message-info"><strong>{peer.display_name||peer.username||(uiText(appLanguage,"Usuario","User"))}</strong><small>{last.audio_path?(uiText(appLanguage,"🎤 Mensaje de voz","🎤 Voice message")):last.body?<span translate="no" className="notranslate">{last.body}</span>:(uiText(appLanguage,"Mensaje","Message"))}</small></span>
          {unreadBySender.has(peer.id)?<b className="rivyza-message-count">{Math.min(unreadBySender.get(peer.id),99)}{unreadBySender.get(peer.id)>99?"+":""}</b>:<span className="rivyza-alerts-message-time">{formatPostDateTime(last.created_at,appLanguage)}</span>}
        </button></div>)}
      </div>}
      {view==="privateGate"&&<section className="rivyza-private-gate">
        <Lock size={36}/><h3>{privateMode==="create"?t("Crear PIN privado"):t("Introduce tu PIN")}</h3>
        <p>{uiText(appLanguage,"Protege tus conversaciones con cuatro números.","Protect your conversations with four digits.")}</p>
        {privateStatus.locked_until&&new Date(privateStatus.locked_until)>new Date()&&<p className="social-error">{t("Acceso bloqueado hasta")} {new Date(privateStatus.locked_until).toLocaleString()}.</p>}
        <input type="password" inputMode="numeric" pattern="[0-9]*" maxLength={4} placeholder={t("PIN de 4 números")} value={privatePin} onChange={e=>setPrivatePin(e.target.value.replace(/\D/g,"").slice(0,4))}/>
        {privateMode==="create"&&<input type="password" inputMode="numeric" maxLength={4} placeholder={t("Confirma el PIN")} value={privateConfirm} onChange={e=>setPrivateConfirm(e.target.value.replace(/\D/g,"").slice(0,4))}/>}
        {privateError&&<p className="social-error">{t(privateError)}</p>}
        <button type="button" disabled={privatePin.length!==4||(privateMode==="create"&&privateConfirm.length!==4)||(privateStatus.locked_until&&new Date(privateStatus.locked_until)>new Date())} onClick={unlockPrivate}> {privateMode==="create"?t("Crear y entrar"):t("Desbloquear")}</button>
        <p className="rivyza-private-hint">{uiText(appLanguage,"¿Olvidaste tu PIN? Por ahora solicita recuperación verificada al soporte de RIVYZA. No compartas tu contraseña ni tu PIN.","Forgot your PIN? Request verified recovery from RIVYZA support. Never share your password or PIN.")}</p>
      </section>}
      {view==="privateInbox"&&privateUnlocked&&<div className="social-list">
        {privateConversations.map(({peer,last})=><div className="rivyza-conversation-swipe" key={peer.id}>
          <button className="social-item" onClick={()=>openSocialPeer(peer)}><span className="social-icon"><Lock size={19}/></span><span><strong>{peer.display_name||peer.username||t("Usuario")}</strong><small>{last.audio_path?t("🎤 Mensaje de voz"):<span translate="no" className="notranslate">{last.body}</span>}</small></span>{unreadBySender.has(peer.id)&&<b className="rivyza-message-count">{unreadBySender.get(peer.id)>99?"99+":unreadBySender.get(peer.id)}</b>}</button>
          <button type="button" className="rivyza-private-restore" onClick={()=>togglePrivatePeer(peer.id,false)}>{t("Devolver a normales")}</button>
        </div>)}
        {!privateConversations.length&&<p className="social-empty">{uiText(appLanguage,"Todavía no tienes conversaciones privadas.","You have no private conversations yet.")}</p>}
      </div>}
      {view==="officialNotices"&&<div className="social-list rivyza-activity-list">
        {adminNotice.length===0&&(!welcomeNotice||welcomeNotice.hidden_at)&&<p className="social-empty">{t("No tienes notificaciones oficiales de RIVYZA.")}</p>}
        {welcomeNotice&&!welcomeNotice.hidden_at&&<div className="rivyza-official-row">
          <div className={"rivyza-activity-notice"+(!welcomeNotice.read_at?" is-unread":"")}>
            <span className="rivyza-welcome-logo">R</span>
            <span className="rivyza-notice-copy"><strong>RIVYZA <ShieldCheck size={16} color="#168cff"/> · {uiText(appLanguage,"Cuenta oficial","Official account")}</strong>
              <strong>{uiText(appLanguage,"¡Bienvenido a la familia RIVYZA! 🎉","Welcome to the RIVYZA family! 🎉")}</strong>
              <span className="rivyza-welcome-body">{uiTemplate(appLanguage,`Hola, {name}.\n\nGracias por formar parte de esta nueva comunidad. Aquí podrás conectar con amigos, compartir tus mejores momentos, descubrir nuevos talentos y disfrutar de transmisiones en vivo.\n\nQueremos que seas tú mismo, que disfrutes, crees y compartas experiencias inolvidables.\n\nTu historia comienza hoy. ¡Nos alegra tenerte aquí!\n\nRIVYZA — Una nueva era de conexión.\nCon cariño, el equipo de RIVYZA. 💙💜🩷`,`Hello, {name}.\n\nThank you for joining our community. Connect with friends, share your best moments, discover new talent and enjoy live streams.\n\nBe yourself, create and share unforgettable experiences. Your story begins today!\n\nRIVYZA — A new era of connection.\nThe RIVYZA team. 💙💜🩷`,{name:isolateUserText(profile?.display_name||profile?.username||uiText(appLanguage,"amigo","friend"))})}</span><small>{formatPostDateTime(welcomeNotice.created_at,appLanguage)}</small></span>
          </div><div className="rivyza-official-actions">{!welcomeNotice.read_at&&<button onClick={()=>updateWelcomeNotice()}>{uiText(appLanguage,"Marcar como leído","Mark as read")}</button>}<button onClick={()=>{if(window.confirm(uiText(appLanguage,"¿Eliminar este aviso?","Delete this notice?")))updateWelcomeNotice(true);}}>{t("Eliminar")}</button></div>
        </div>}
        {[...adminNotice].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(n=><div key={"official-"+n.id} className="rivyza-official-row">
          <div className={"rivyza-activity-notice"+(!n.read_at?" is-unread":"")}>
            <span className="rivyza-notice-avatar">🛡️</span>
            <span className="rivyza-notice-copy"><strong>{n.read_at?t("RIVYZA · Aviso oficial"):t("🔴 RIVYZA · Nuevo aviso")}</strong><span>{n.body}</span><small>{formatPostDateTime(n.created_at,appLanguage)}</small></span>
          </div>
          <div className="rivyza-official-actions">
            {!n.read_at&&<button type="button" onClick={()=>readOfficialNotice(n.id)}>{uiText(appLanguage,"Marcar como leído","Mark as read")}</button>}
            {n.strike_id&&<button type="button" onClick={()=>{readOfficialNotice(n.id);setSettingsSheet("Estado de cuenta");setView("settings");}}>{t("Ver estado de cuenta")}</button>}
            <button type="button" onClick={()=>hideModerationNotice(n.id)}>{t("Eliminar")}</button>
          </div>
        </div>)}
      </div>}
      {view==="activity"&&<div className="social-list rivyza-activity-list">
        {activityAlerts.length===0&&mentionNotices.length===0&&<p className="social-empty">{uiText(appLanguage,"Todavía no tienes actividad.","No activity yet.")}</p>}
        {[...mentionNotices].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).map(n=><button key={"mention-"+n.id} type="button" className={"rivyza-activity-notice"+(!n.read_at?" is-unread":"")} onClick={()=>openMentionNotice(n)}><span className="rivyza-notice-avatar">{n.actor?.avatar_url?<img src={n.actor.avatar_url} alt="" decoding="async"/>:<AtSign size={23}/>}</span><span className="rivyza-notice-copy"><strong>{n.actor?.display_name||n.actor?.username||t("Usuario")}</strong><span>{t("Te mencionó en")} {n.source_type==="comment"?t("un comentario"):t("una publicación")}.</span><small>{formatPostDateTime(n.created_at,appLanguage)}</small></span><AtSign size={21}/></button>)}
        {activityAlerts.map(n=><button key={n.id} type="button" className={"rivyza-activity-notice"+(!n.read_at?" is-unread":"")} onClick={()=>openActivityNotice(n)}>
          <span className="rivyza-notice-avatar rivyza-presence-anchor" onClick={e=>{if(n.kind==="favorite"&&n.actor){e.stopPropagation();markSocialRead([n.id]);openUserProfile(n.actor);}}}>{n.actor?.avatar_url?<img src={n.actor.avatar_url} alt="" loading="lazy" decoding="async"/>:<User size={24}/>}{onlineDot(n.actor?.id)}</span>
          <span className="rivyza-notice-copy"><strong>{n.actor?.display_name||n.actor?.username||t("Usuario")}</strong><span>{n.kind==="live"?(uiText(appLanguage,"Inició un LIVE. Toca para entrar.","Started a LIVE. Tap to join.")):n.kind==="favorite"?(n.relatedPost?.media_type==="photo"?uiText(appLanguage,"Guardó tu foto en favoritos.","Saved your photo to favorites."):uiText(appLanguage,"Guardó tu video en favoritos.","Saved your video to favorites.")):n.kind==="like"?t("Le dio like a tu publicación."):n.kind==="comment"?t("Comentó tu publicación."):n.kind==="follow"?t("Comenzó a seguirte."):n.kind==="unfollow"?t("Dejó de seguirte."):t("Nueva actividad.")}</span><small>{formatPostDateTime(n.created_at,appLanguage)}</small></span>
          <span className="rivyza-notice-end">{(n.kind==="like"||n.kind==="comment"||n.kind==="favorite")&&n.relatedPost?.media_path?<span className="rivyza-notice-thumb">{n.relatedPost.media_type==="photo"?<img src={n.relatedPost.media_path} alt={t("Publicación")} loading="lazy"/>:<video src={`${n.relatedPost.media_path}#t=0.1`} muted playsInline preload="metadata"/>}</span>:null}<span className={"rivyza-notice-type rivyza-notice-type-"+n.kind}>{n.kind==="live"?<Radio size={20} color="#ff567c"/>:n.kind==="favorite"?<Bookmark size={20} color="#b47aff"/>:n.kind==="like"?<Heart size={20}/>:n.kind==="comment"?<MessageCircle size={20}/>:n.kind==="follow"?<UserRoundPlus size={21}/>:n.kind==="unfollow"?<UserRoundMinus size={21}/>:<Bell size={20}/>}</span>{!n.read_at&&<i className="rivyza-notice-unread"/>}</span>
        </button>)}
      </div>}
      {view==="inbox"&&<div className="social-list">
        <button className="social-quick" onClick={()=>{setView("home");setPeopleSearchOpen(true);}}>{t("+ Buscar personas para enviar un mensaje")}</button>
        {recentConversations.map(({peer,last})=><div className={"rivyza-conversation-swipe"+(swipedConversationId===peer.id?" is-open":"")+(privateSwipeId===peer.id?" is-private-open":"")} key={peer.id} {...conversationSwipeProps(peer.id)}><button type="button" className="rivyza-conversation-delete" onClick={()=>clearSocialConversation(peer.id)}>{t("Eliminar")}</button><button type="button" className="rivyza-conversation-make-private" onClick={()=>togglePrivatePeer(peer.id,true)}>{t("Privado 🔒")}</button><button className="social-item" onClick={()=>{if(swipedConversationId===peer.id||privateSwipeId===peer.id){setSwipedConversationId(null);setPrivateSwipeId(null);return;}openSocialPeer(peer);}}><span className="social-icon rivyza-presence-anchor">{peer.avatar_url?<img className="rivyza-inbox-photo" src={peer.avatar_url} alt="" decoding="async"/>:<User size={21}/>} {onlineDot(peer.id)}</span><span><strong>{peer.display_name||peer.username||t("Usuario")}</strong><small>{last.audio_path?t("🎤 Mensaje de voz"):<span translate="no" className="notranslate">{last.body}</span>}</small></span>{unreadBySender.has(peer.id)&&<b className="rivyza-message-count">{unreadBySender.get(peer.id)>99?"99+":unreadBySender.get(peer.id)}</b>}</button></div>)}
        {recentConversations.length===0&&<p className="social-empty">{uiText(appLanguage,"Aún no tienes conversaciones. Visita el perfil de una persona y toca «Enviar mensaje».","No conversations yet. Visit a profile and tap Send message.")}</p>}
      </div>}
      {view==="messages"&&<section className="social-chat-layout"><button type="button" className="rivyza-chat-peer rivyza-chat-peer-link" onClick={()=>{if(socialPeer?.id){setProfileReturnToChat(true);openUserProfile(socialPeer);}}} aria-label={t("Ver perfil")}><span className="rivyza-chat-peer-avatar rivyza-presence-anchor">{socialPeer?.avatar_url?<img src={socialPeer.avatar_url} alt="" decoding="async"/>:<User size={21}/>} {onlineDot(socialPeer?.id)}</span><strong>{socialPeer?.display_name||socialPeer?.username||t("Usuario")}</strong><span className="rivyza-chat-chevron">›</span></button><div className="social-thread" ref={socialThreadRef}>
        {thread.map(m=><div key={m.id} className={"rivyza-swipe-row "+(m.sender_id===user.id?"mine":"theirs")+ (swipedMessageId===m.id?" is-open":"")}
          onTouchStart={e=>{swipeStartRef.current={id:m.id,x:e.touches[0].clientX,y:e.touches[0].clientY};}}
          onTouchEnd={e=>{const start=swipeStartRef.current;swipeStartRef.current=null;if(!start||start.id!==m.id)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dy)>Math.abs(dx))return;if(dx< -55)setSwipedMessageId(m.id);else if(dx>35)setSwipedMessageId(null);}}>
          <div className="rivyza-swipe-actions"><button type="button" onClick={()=>hideSocialMessage(m.id)}>{t("Eliminar para mí")}</button>{m.sender_id===user.id&&Date.now()-new Date(m.created_at).getTime()<180000&&<button type="button" className="rivyza-delete-everyone" onClick={()=>deleteSocialMessageForEveryone(m)}>{t("Eliminar para todos")}</button>}</div>
          <div className={"social-bubble"+(m.audio_path?" rivyza-audio-message":"")}>
            {m.story_id&&<div className="rivyza-story-reply-context" style={{display:'flex',alignItems:'center',gap:10,padding:'8px',marginBottom:8,borderRadius:12,background:'rgba(255,255,255,.1)',borderLeft:'3px solid #38bdf8'}}>
              {storyReplyMedia[m.story_id] ? <>
                <div style={{width:55,height:72,flexShrink:0,overflow:'hidden',borderRadius:8,background:'#141925'}}>
                  {storyReplyMedia[m.story_id].media_type==='video'?<video src={storyReplyMedia[m.story_id].url+'#t=0.1'} muted playsInline preload="metadata" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<img src={storyReplyMedia[m.story_id].url} alt={t("Historia respondida")} loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover'}}/>}
                </div><span style={{fontSize:12,lineHeight:1.35}}>{uiText(appLanguage,"Respuesta a esta historia","Reply to this story")}{storyReplyMedia[m.story_id].media_type==='video'?' ▶':''}</span>
              </>:<span style={{fontSize:12,opacity:.8}}>{uiText(appLanguage,"Historia caducada o eliminada","Story expired or deleted")}</span>}
            </div>}
            {m.audio_path?<div className="rivyza-voice-bubble"><button type="button" onClick={()=>playVoice(m)} aria-label={voicePlayingId===m.id?t("Pausar audio"):t("Reproducir audio")}>{voicePlayingId===m.id?<Pause size={20}/>:<Play size={20}/>}</button><div className="rivyza-voice-seek" role="slider" tabIndex={0} aria-label={t("Adelantar o retroceder mensaje de voz")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((voiceProgress[m.id]||0)*100)} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();seekVoice(m,(e.clientX-r.left)/r.width);}} onKeyDown={e=>{if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();seekVoice(m,(voiceProgress[m.id]||0)+(e.key==="ArrowRight"?.05:-.05));}}}>
            {Array.from({length:30},(_,i)=><span key={i} className={i/30<=(voiceProgress[m.id]||0)?"played":""} style={{height:(6+Math.round(Math.abs(Math.sin((i+1)*1.71)*Math.cos((i+2)*.49))*18))+"px"}}/>)}
          </div><small>{Math.min(60,m.audio_duration||0)}s</small></div> : /[?&]story=([a-f0-9-]{36})/i.test(m.body||'') ? (()=>{
            const id=m.body.match(/[?&]story=([a-f0-9-]{36})/i)[1], st=storyReplyMedia[id];
            const owner=st?.user_id===user?.id?(profile?.display_name||profile?.username):st?.user_id===m.sender_id?(m.sender?.display_name||m.sender?.username):null;
            const available=st&&Date.parse(st.expires_at)>Date.now();
            return <button type="button" disabled={!available} onClick={()=>{const url=new URL(window.location.href);url.searchParams.set('story',id);window.history.replaceState(null,'',url);setSocialPeer(null);setView('home');}} style={{display:'flex',flexDirection:'column',width:210,maxWidth:'100%',padding:0,overflow:'hidden',border:'1px solid #a855f766',borderRadius:18,background:'linear-gradient(145deg,#21152f,#101827)',color:'#fff',textAlign:'left',cursor:available?'pointer':'default',boxShadow:'0 5px 18px #0004'}}>
              <div style={{display:'flex',alignItems:'center',gap:8,padding:'12px 12px 10px'}}><span style={{display:'grid',placeItems:'center',width:28,height:28,borderRadius:9,background:'linear-gradient(135deg,#22b8ed,#a855f7,#ec4899)',fontWeight:900,color:'#fff'}}>R</span><div><strong style={{display:'block',fontSize:11,letterSpacing:1.4}}>RIVYZA STORIES</strong><span style={{fontSize:11,color:'#c9b6df'}}>{uiText(appLanguage,"Historia compartida","Shared story")}</span></div></div>
              {available?<><div style={{position:'relative',width:'100%',aspectRatio:'3 / 4',overflow:'hidden',background:'#111'}}>{st.media_type==='video'?<video src={st.url+'#t=0.1'} muted playsInline preload="metadata" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<img src={st.url} alt="" loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover'}}/>}<div style={{position:'absolute',inset:0,background:'linear-gradient(transparent 55%,#080612dd)',pointerEvents:'none'}}/>{st.media_type==='video'&&<span style={{position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',display:'grid',placeItems:'center',width:46,height:46,borderRadius:'50%',background:'#0007',border:'1px solid #fff9',color:'#fff'}}>▶</span>}{owner&&<strong style={{position:'absolute',bottom:12,left:12,right:12,fontSize:14,overflowWrap:'anywhere'}}>{owner}</strong>}</div><div style={{padding:10}}><span style={{display:'flex',justifyContent:'center',alignItems:'center',gap:8,padding:'11px 8px',borderRadius:11,background:'linear-gradient(105deg,#6942d5,#b23dba)',fontSize:13,fontWeight:700}}>{uiText(appLanguage,"Ver historia","View story")} <span>›</span></span></div></>:<div style={{padding:20,textAlign:'center',color:'#c9b6df',fontSize:13}}>{uiText(appLanguage,"Historia no disponible o caducada","Story unavailable or expired")}</div>}
            </button>;
          })() : /[?&]live=[a-zA-Z0-9_-]{1,100}/.test(m.body||'') ? (()=>{
            const body=m.body||'';
            const owner=body.match(/👑\s*(.+?)\s+te invita a su LIVE/i)?.[1]?.trim() || 'RIVYZA';
            const sender=m.sender_id===user?.id ? (profile?.display_name||profile?.username||displayName||username||'Tú') : (socialPeer?.display_name||socialPeer?.username||'Un usuario');
            return <div className="rivyza-v337-live-invite" style={{border:'1px solid rgba(218,139,255,.35)',borderRadius:17,background:'linear-gradient(145deg,#25172f,#3a214b 58%,#231a36)',padding:15,color:'#fff',display:'flex',flexDirection:'column',gap:12,boxShadow:'0 8px 24px rgba(0,0,0,.18)',maxWidth:'100%',overflow:'hidden'}}>
              <div style={{display:'flex',alignItems:'center',gap:9}}><span style={{display:'grid',placeItems:'center',width:36,height:36,borderRadius:11,background:'rgba(242,81,170,.17)',fontSize:21}}>📡</span><div style={{flex:1,minWidth:0}}><strong style={{display:'block',fontSize:13,letterSpacing:'.08em',color:'#f5c3ff'}}>RIVYZA LIVE</strong><small style={{color:'#d9c4e8'}}>{uiText(appLanguage,"Invitación especial","Special invitation")}</small></div><span style={{fontSize:10,color:'#ff9abf',background:'rgba(255,65,124,.14)',borderRadius:99,padding:'5px 8px',whiteSpace:'nowrap'}}>{t("● EN VIVO")}</span></div>
              <div style={{borderTop:'1px solid rgba(255,255,255,.12)',paddingTop:12}}><small style={{display:'block',color:'#d9c4e8',marginBottom:4}}>{t("Te invitan a entrar al LIVE de")}</small><strong style={{display:'block',fontSize:21,lineHeight:1.2,overflowWrap:'anywhere'}}>👑 {owner}</strong><small style={{color:'#cbb7dc'}}>{uiText(appLanguage,"Anfitrión de la transmisión","Stream host")}</small></div>
              <div style={{background:'rgba(255,255,255,.07)',borderRadius:11,padding:'10px 12px',lineHeight:1.45,fontSize:13}}><strong style={{display:'block',marginBottom:4,overflowWrap:'anywhere'}}>{sender} {t("te ha enviado una invitación")}</strong><span style={{color:'#dfd3e8'}}>{uiText(appLanguage,"Entra para disfrutar de la transmisión como espectador.","Join to enjoy the stream as a viewer.")}</span></div>
              <button type="button" className="rivyza-shared-post-open" style={{display:'flex',justifyContent:'center',alignItems:'center',gap:8,width:'100%',padding:'13px 14px',borderRadius:11,background:'linear-gradient(100deg,#a23cce,#d341a0)',color:'#fff',fontWeight:700,cursor:'pointer',border:0}} onClick={()=>{const id=body.match(/[?&]live=([a-zA-Z0-9_-]{1,100})/)?.[1];if(id){enterLiveById(id);setSocialPeer(null);}}}><Radio size={17}/> {t("Entrar al LIVE")}</button>
              <small style={{color:'#d3c5dd',textAlign:'center',lineHeight:1.4}}>{uiText(appLanguage,"Entrarás como espectador, sin activar tu cámara.","You will join as a viewer without enabling your camera.")}</small>
            </div>;
          })() : <p translate="no" className="notranslate">{m.body}</p>}{m.shared_post_id&&<button type="button" className="rivyza-shared-post-open" onClick={()=>openSharedPostFromChat(m.shared_post_id)}><Share2 size={16}/> {t("Ver publicación compartida")}</button>}<small>{formatPostDateTime(m.created_at,appLanguage)}</small></div>
        </div>)}
        {thread.length===0&&<p className="social-empty">{uiText(appLanguage,"Inicia una conversación.","Start a conversation.")}</p>}
      </div><div className="rivyza-voice-composer">{voiceStage==="idle"?<form className="social-compose" onSubmit={e=>{e.preventDefault();sendSocialMessage();}}><div className="rivyza-voice-input"><input value={socialDraft} onChange={e=>setSocialDraft(e.target.value)} placeholder={t("Escribe un mensaje…")} maxLength={2000}/><button type="button" className="rivyza-mic-button" onClick={startVoice} aria-label={t("Grabar mensaje de voz")}><Mic size={22}/></button></div><button type="submit" disabled={!socialDraft.trim()||socialBusy}>{t("Enviar")}</button></form>:<div className="rivyza-record-panel"><div className="rivyza-record-wave"><span className={voiceStage==="recording"?"rivyza-record-dot":""}>{voiceStage==="recording"?"●":"🎤"}</span><span className="rivyza-record-levels" aria-label={t("Nivel de voz")}>{voiceLevels.map((height,i)=><span key={i} style={{height:(voiceStage==="recording"?height:6+Math.round(Math.abs(Math.sin(i*1.73))*17))+"px"}}/>)}</span><strong>{String(Math.floor(voiceSeconds/60)).padStart(2,"0")}:{String(voiceSeconds%60).padStart(2,"0")}</strong><small>/ 1:00</small></div>{voiceStage==="preview"&&voiceUrl&&<div className="rivyza-voice-preview-custom"><audio ref={voicePreviewRef} preload="metadata" src={voiceUrl} onLoadedMetadata={e=>setVoicePreviewDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:voiceSeconds)} onDurationChange={e=>{if(Number.isFinite(e.currentTarget.duration))setVoicePreviewDuration(e.currentTarget.duration);}} onTimeUpdate={e=>setVoicePreviewTime(e.currentTarget.currentTime)} onPlay={()=>setVoicePreviewPlaying(true)} onPause={()=>setVoicePreviewPlaying(false)} onEnded={()=>{setVoicePreviewPlaying(false);setVoicePreviewTime(0);}}/><button type="button" className="rivyza-preview-play" aria-label={voicePreviewPlaying?t("Pausar audio"):t("Reproducir audio")} onClick={()=>{const a=voicePreviewRef.current;if(!a)return;if(a.paused){a.play().catch(()=>setVoicePreviewPlaying(false));}else a.pause();}}>{voicePreviewPlaying?<Pause size={19}/>:<Play size={19}/>}</button><span className="rivyza-preview-time">{String(Math.floor(voicePreviewTime/60)).padStart(2,"0")}:{String(Math.floor(voicePreviewTime%60)).padStart(2,"0")}</span><input type="range" min="0" max={Math.max(.1,voicePreviewDuration||voiceSeconds)} step="0.1" value={Math.min(voicePreviewTime,Math.max(.1,voicePreviewDuration||voiceSeconds))} aria-label={t("Adelantar o retroceder audio")} onChange={e=>{const a=voicePreviewRef.current;if(a){a.currentTime=Number(e.target.value);setVoicePreviewTime(a.currentTime);}}}/><span className="rivyza-preview-time">{String(Math.floor((voicePreviewDuration||voiceSeconds)/60)).padStart(2,"0")}:{String(Math.floor((voicePreviewDuration||voiceSeconds)%60)).padStart(2,"0")}</span></div>}<div className="rivyza-record-actions"><button type="button" onClick={resetVoice} disabled={voiceSending}><Trash2 size={17}/> {t("Cancelar")}</button>{voiceStage==="recording"?<><button type="button" onClick={stopVoice}><Square size={16}/> {uiText(appLanguage,"Detener","Stop")}</button></>:<button type="button" onClick={sendVoice} disabled={voiceSending}><Send size={17}/> {voiceSending?t("Enviando…"):t("Enviar")}</button>}</div></div>}</div></section>}
      {view==="socialSettings"&&<section className="social-settings rivyza-settings-page">
        {["17c0e628-7ec1-4d2d-89b5-9c7b83f7f525","0281f14b-3f59-4db1-87a9-da5f4b437b43"].includes(user?.id)&&<div className="rivyza-settings-group"><button type="button" onClick={()=>{setProfileFromControl(false);setView("control");}}><ShieldCheck size={21}/><span>{uiText(appLanguage,"Centro de control RIVYZA","RIVYZA Control Center")}</span><b>›</b></button></div>}
        <div className="rivyza-settings-section-title">{t("Cuenta")}</div>
        <div className="rivyza-settings-group">
          {[["Seguridad y contraseña",ShieldCheck],["Información de cuenta",User]].map(([label,Icon])=><button type="button" key={label} onClick={()=>{setDeleteAccountStep(0);setDeleteAccountError("");setSettingsSheet(label);}}><Icon size={21}/><span>{t(label)}</span><b>›</b></button>)}
        </div>
        <div className="rivyza-settings-section-title">{t("Privacidad")}</div>
        <div className="rivyza-settings-group">
          {[["Cuenta privada",Lock],["Cuentas bloqueadas",Ban],["Publicaciones ocultas",Ban]].map(([label,Icon])=><button type="button" key={label} onClick={()=>setSettingsSheet(label)}><Icon size={21}/><span>{t(label)}</span><b>›</b></button>)}
          <div className="rivyza-settings-toggle rivyza-online-row"><span style={{display:"flex",flexDirection:"column",gap:4,minWidth:0}}><strong>{t("Estado en línea")}</strong><small>{t("Cuando esté desactivado, nadie verá tu punto verde.")}</small></span><input type="checkbox" aria-label={t("Estado en línea")} checked={onlinePreference} onChange={e=>saveOnlinePreference(e.target.checked)}/></div>
          {[["Quién puede enviarme mensajes",MessageCircle],["Quién puede comentar",MessageSquare],["Quién puede mencionarme",AtSign],["Quién puede ver mis Me gusta",Heart],["Quién puede ver mis favoritos",Bookmark],["Quién puede ver quién me sigue",Users],["Quién puede ver a quién sigo",Users]].map(([label,Icon])=><button type="button" key={label} onClick={()=>setSettingsSheet(label)}><Icon size={21}/><span>{t(label)}</span><b>›</b></button>)}
        </div>
        <div className="rivyza-settings-section-title">{t("Preferencias")}</div>
        <div className="rivyza-settings-group">
          <button type="button" onClick={()=>setSettingsSheet("language")}><Languages size={21}/><span>{t("Idioma")}</span><em>{getLanguageDefinition(appLanguage).nativeName}</em><b>›</b></button>
          <button type="button" role="switch" aria-checked={profileCoverEnabled} onClick={toggleProfileCover} style={{display:"flex",alignItems:"center",gap:16,textAlign:"left"}}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{flexShrink:0}}><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/></svg><span style={{flex:1,textAlign:"left"}}>{uiText(appLanguage,"Foto de fondo del perfil","Profile background photo")}</span><span aria-hidden="true" style={{display:"inline-flex",flex:"0 0 42px",width:42,height:24,borderRadius:20,background:profileCoverEnabled?"#30b86a":"#555",padding:3,boxSizing:"border-box",alignItems:"center",justifyContent:profileCoverEnabled?"flex-end":"flex-start"}}><span style={{width:18,height:18,borderRadius:"50%",background:"#fff",flex:"0 0 18px"}}/></span></button>{[["Apariencia",Moon],["Preferencias de notificaciones",Bell]].map(([label,Icon])=><button type="button" key={label} onClick={e=>{e.stopPropagation();setSettingsSheet(label);}}><Icon size={21}/><span>{t(label)}</span><b>›</b></button>)}
        </div>
        {adminOwner&&<div className="rivyza-settings-group"><button type="button" onClick={adminOpenInbox}><ShieldCheck size={21}/><span>{uiText(appLanguage,"Panel de administración","Administration panel")} {adminUnread>0?`(${adminUnread} ${uiText(appLanguage,"pendientes","pending")})`:""}</span><b>›</b></button></div>}
        <div className="rivyza-settings-section-title">{uiText(appLanguage,"Ayuda y comunidad","Help and community")}</div>
        <div className="rivyza-settings-group"><button type="button" onClick={()=>setSettingsSheet("Centro de Ayuda")}><ShieldCheck size={21}/><span>{uiText(appLanguage,"Centro de Ayuda y normas","Help center and guidelines")}</span><b>›</b></button><button type="button" onClick={()=>setSettingsSheet("Estado de cuenta")}><ShieldCheck size={21}/><span>{uiText(appLanguage,"Estado de cuenta y sanciones","Account status and penalties")}</span><b>›</b></button></div>
        <div className="rivyza-settings-section-title">{t("Sesión")}</div>
        <div className="rivyza-settings-group">
          <button type="button" onClick={()=>setSettingsSheet("Cambiar de cuenta")}><RefreshCw size={21}/><span>{t("Cambiar de cuenta")}</span><b>›</b></button>
          <button type="button" onClick={()=>{if(window.confirm(t("¿Quieres cerrar sesión?")))signOut();}}><LogOut size={21}/><span>{t("Cerrar sesión")}</span></button>
          <button type="button" onClick={()=>{setDeleteAccountStep(0);setDeleteAccountError("");setSettingsSheet("Eliminar cuenta");}} style={{color:"#ff4568"}}><Trash2 size={21} style={{color:"#ff4568"}}/><span style={{color:"#ff4568"}}>{uiText(appLanguage,"Eliminar mi cuenta","Delete my account")}</span><b style={{color:"#ff4568"}}>›</b></button>
        </div>
        <p className="rivyza-settings-version">RIVYZA v13.19.37 (base)</p>

      {adminPanel&&<div className="rivyza-admin-overlay" role="presentation" onClick={()=>setAdminPanel(false)}><div className="rivyza-admin-card" role="dialog" aria-modal="true" aria-label={t("Panel de administración")} onClick={e=>e.stopPropagation()}>
        <div className="rivyza-admin-head"><strong>{adminInbox?t("Bandeja administrativa"):uiTemplate(appLanguage,"Administrar {name}","Manage {name}",{name:isolateUserText(adminTarget?.display_name||adminTarget?.username||t("Usuario"))})}</strong><button type="button" onClick={()=>setAdminPanel(false)}>✕</button></div>
        {adminError&&<p role="alert" className="rivyza-admin-error">{t(adminError)}</p>}
        {!adminInbox&&<><h3>{t("Infracciones X (")}{adminStrikes.filter(x=>x.status==="active").length}/3)</h3>
          <p>{t("Las sanciones se registran con motivo y fecha. Tres X activas restringen LIVE.")}</p>
          <textarea placeholder={t("Motivo obligatorio para poner una X (mínimo 10 caracteres)")} value={adminReason} onChange={e=>setAdminReason(e.target.value)} />
          <button disabled={adminBusy||adminReason.trim().length<10||adminStrikes.filter(x=>x.status==="active").length>=3} onClick={()=>{if(window.confirm(t("¿Asignar una X y notificar oficialmente al usuario?")))adminDo("rivyza_admin_add_strike",{p_target:adminTarget.id,p_reason:adminReason.trim()});}}>{t("Poner X y enviar aviso RIVYZA")}</button>
          <div className="rivyza-admin-actions"><button type="button" disabled={adminBusy||!adminStrikes.some(x=>x.status==="active")} onClick={()=>{const active=adminStrikes.filter(x=>x.status==="active");if(active.length===1){const reason=window.prompt("Motivo para quitar la X (mínimo 5 caracteres):");if(reason?.trim().length>=5&&window.confirm(t("¿Retirar esta X y avisar al usuario?")))adminDo("rivyza_admin_remove_strike",{p_strike:active[0].id,p_reason:reason.trim()});}else if(active.length>1){document.getElementById("rivyza-active-strikes")?.scrollIntoView({behavior:"smooth",block:"center"});}}}>{t("Quitar X")}{adminStrikes.filter(x=>x.status==="active").length>1?t(" (elige cuál abajo)"):""}</button></div>
          {adminStrikes.every(x=>x.status!=="active")&&<p>{t("No hay X activas para retirar en esta cuenta.")}</p>}
          <div id="rivyza-active-strikes"><strong>{t("Historial de infracciones")}</strong></div>
          {adminStrikes.map(x=><div className="rivyza-admin-item" key={x.id}><strong>{x.status==="active"?t("❌ X activa"):t("X retirada")} · {x.appeal_status==="in_review"?t("En revisión"):x.appeal_status||t("Sin apelación")}</strong><p>{x.reason}</p><small>{new Date(x.created_at).toLocaleString()}</small>{x.status==="active"&&<button disabled={adminBusy} onClick={()=>{const reason=window.prompt("Motivo para retirar esta X:");if(reason?.trim().length>=5)adminDo("rivyza_admin_remove_strike",{p_strike:x.id,p_reason:reason.trim()});}}>{t("Quitar X")}</button>}</div>)}
          <div className="rivyza-admin-item"><h3>{t("Control de LIVE")}</h3>
            {adminLiveStatus?<><p><strong>{t("Estado:")} {adminLiveStatus.allowed?t("Permitido"):t("Suspendido")}</strong></p>
            <p>{adminLiveStatus.manual_suspended?t("Suspensión manual activa"):adminLiveStatus.active_strikes>=3?t("Suspensión por 3 X activas"):t("Sin suspensión")}</p>
            {adminLiveStatus.manual_suspended?<button type="button" disabled={adminBusy} onClick={()=>{const reason=window.prompt("Motivo para restaurar LIVE (mínimo 10 caracteres):");if(reason?.trim().length>=10&&window.confirm(t("¿Restaurar permiso manual de LIVE? Las 3 X activas siguen aplicando.")))adminDo("rivyza_admin_set_live_suspension",{p_target:adminTarget.id,p_suspend:false,p_reason:reason.trim()});}}>{t("Restaurar LIVE")}</button>
            :<button type="button" disabled={adminBusy} onClick={()=>{const reason=window.prompt("Motivo de suspensión LIVE (mínimo 10 caracteres):");if(reason?.trim().length>=10&&window.confirm(t("¿Suspender LIVE y notificar oficialmente a esta cuenta?")))adminDo("rivyza_admin_set_live_suspension",{p_target:adminTarget.id,p_suspend:true,p_reason:reason.trim()});}}>{t("Suspender LIVE")}</button>}</>
            :<p>{uiText(appLanguage,"Consulta de estado no disponible. Ejecuta el SQL de esta versión antes de utilizar estos controles.","Status unavailable. Run this version's SQL before using these controls.")}</p>}
            <small>{uiText(appLanguage,"Esta suspensión debe verificarse también en el servidor que autoriza la entrada a LIVE y a invitados.","This suspension must also be checked by the server authorizing LIVE access and guests.")}</small></div>
          <h3>{t("Enviar mensaje oficial")}</h3><textarea value={adminReply} onChange={e=>setAdminReply(e.target.value)} placeholder={t("Mensaje de RIVYZA para este usuario")}/><button disabled={adminBusy||adminReply.trim().length<2} onClick={()=>adminDo("rivyza_admin_send_notice",{p_target:adminTarget.id,p_body:adminReply.trim()})}>{t("Enviar como RIVYZA")}</button>
        </>}
        {adminInbox&&<div className="rivyza-admin-item"><h3>{t("Usuarios suspendidos de LIVE")}</h3>{adminSuspended.length===0?<p>{t("No hay suspensiones registradas o no se pudo cargar la lista.")}</p>:adminSuspended.map(u=><div key={u.user_id}><strong>{u.username||u.user_id}</strong> · {u.reason||t("3 X activas")} · {u.manual_suspended?"Manual":t("Por infracciones")}</div>)}</div>}<h3>{adminInbox?t("Reportes y apelaciones"):t("Apelaciones de esta cuenta")}</h3>
        {adminCases.length===0&&<p>{t("No hay casos pendientes.")}</p>}
        {adminCases.map(c=><div className="rivyza-admin-item" key={c.id}><strong>{c.kind==="appeal"?t("Apelación"):t("Reporte")} · {c.status==="in_review"?t("En revisión"):c.status}</strong><p>{c.body}</p><small>{new Date(c.created_at).toLocaleString()}</small>{adminInbox&&<p>{t("Usuario:")} {c.user_id}</p>}{c.status==="in_review"&&<div className="rivyza-admin-actions"><button disabled={adminBusy} onClick={()=>{const note=window.prompt("Respuesta oficial (motivo):");if(note?.trim().length>=5)adminDo("rivyza_admin_resolve_case",{p_case:c.id,p_approve:true,p_reply:note.trim()});}}>{uiText(appLanguage,"Aceptar apelación / quitar X","Accept appeal / remove strike")}</button><button disabled={adminBusy} onClick={()=>{const note=window.prompt("Motivo de la decisión:");if(note?.trim().length>=5)adminDo("rivyza_admin_resolve_case",{p_case:c.id,p_approve:false,p_reply:note.trim()});}}>{t("Mantener X")}</button></div>}</div>)}
      </div></div>}

        {settingsSheet&&<div className="rivyza-sheet-overlay" onClick={()=>setSettingsSheet("")} role="presentation"><div className="rivyza-sheet-panel" role="dialog" aria-modal="true" aria-label={settingsSheet==="language"?t("Idioma"):t(settingsSheet)} onClick={e=>e.stopPropagation()}>
          <div className="rivyza-sheet-handle"/>
          <div className="rivyza-sheet-heading"><strong>{settingsSheet==="language"?t("Idioma"):t(settingsSheet)}</strong><button type="button" onClick={()=>setSettingsSheet("")} aria-label={t("Cerrar")}>×</button></div>
          {settingsSheet==="language"?<div className="rivyza-sheet-options">{LANGUAGE_OPTIONS.filter(option=>option.enabled).map(({code,nativeName:label})=><button type="button" key={code} onClick={()=>{changeAppLanguage(code);setSettingsSheet("");}}>{label}<span>{appLanguage===code?"✓":""}</span></button>)}</div>  :settingsSheet==="Quién puede enviarme mensajes"?<div className="rivyza-feature-settings rivyza-message-privacy"><p>{uiText(appLanguage,"Elige quién puede enviarte mensajes privados.","Choose who can send you private messages.")}</p>{[["everyone","Todos","Cualquier usuario puede enviarte mensajes."],["friends","Amigos","Solo personas que se siguen mutuamente."],["nobody","Nadie","Nadie puede enviarte mensajes nuevos."]].map(([value,label,description])=><button type="button" key={value} className={"rivyza-privacy-choice"+(messagePrivacy===value?" selected":"")} disabled={messagePrivacyBusy} onClick={()=>saveMessagePrivacy(value)}><span><strong>{t(label)}</strong><small>{t(description)}</small></span><span aria-hidden="true">{messagePrivacy===value?"✓":""}</span></button>)}{messagePrivacyError&&<p role="alert" className="rivyza-privacy-error">{t(messagePrivacyError)}</p>}</div>
          :settingsSheet==="Publicaciones ocultas"?<HiddenPostsSettings controller={hiddenPostsController} db={supabase} owner={user?.id} lang={appLanguage} onRestore={restoreHiddenPost}/>:settingsSheet==="Preferencias de notificaciones"?<PushSetup key={user?.id} db={supabase} userId={user?.id} lang={appLanguage}/>:settingsSheet==="Quién puede comentar"?<div className="rivyza-feature-settings rivyza-message-privacy"><p>{uiText(appLanguage,"Elige quién puede comentar tus fotos y videos.","Choose who can comment on your photos and videos.")}</p>{[["everyone","Todos","Cualquiera puede comentar tus publicaciones."],["friends","Amigos","Solo tus amigos pueden comentar."],["nobody","Nadie","Nadie puede comentar tus publicaciones."]].map(([value,label,description])=><button type="button" key={value} className={"rivyza-privacy-choice"+(commentPrivacy===value?" selected":"")} disabled={commentPrivacyBusy} onClick={()=>saveCommentPrivacy(value)}><span><strong>{t(label)}</strong><small>{t(description)}</small></span><span aria-hidden="true">{commentPrivacy===value?"✓":""}</span></button>)}{commentPrivacyError&&<p role="alert" className="rivyza-privacy-error">{t(commentPrivacyError)}</p>}</div>
          :settingsSheet==="Quién puede ver mis favoritos"?<div className="rivyza-feature-settings rivyza-message-privacy"><p>{uiText(appLanguage,"Elige quién puede ver tus publicaciones guardadas. Los autores pueden recibir una notificación si tu privacidad lo permite.","Choose who can see your favorites. Authors may receive a notification when your visibility allows it.")}</p>{[["only_me","Solo yo","Only me"],["friends","Mis amigos","My friends"],["everyone","Todos","Everyone"]].map(([value,es,en])=><button type="button" key={value} className={"rivyza-privacy-choice"+(favoritesPrivacy.value===value?" selected":"")} disabled={favoritesPrivacyBusy||!favoritesPrivacy.ready||favoritesPrivacy.owner!==user?.id} onClick={()=>saveFavoritesPrivacy(value)}><span><strong>{uiText(appLanguage,es,en)}</strong></span><span aria-hidden="true">{favoritesPrivacy.value===value?"✓":""}</span></button>)}{favoritesPrivacyError&&<p role="alert" className="rivyza-privacy-error">{t(favoritesPrivacyError)}</p>}</div>
          :settingsSheet==="Quién puede ver mis Me gusta"?<div className="rivyza-feature-settings rivyza-message-privacy"><p>{uiText(appLanguage,"Elige quién puede ver la pestaña del corazón de tu perfil.","Choose who can see the likes tab on your profile.")}</p>{[["only_me","Solo yo","Nadie más puede ver las publicaciones que me gustan."],["everyone","Todos","Cualquier usuario puede ver las publicaciones que me gustan."],["friends","Amigos","Solo mis amigos pueden ver las publicaciones que me gustan."]].map(([value,label,description])=><button type="button" key={value} className={"rivyza-privacy-choice"+(likesPrivacy===value?" selected":"")} disabled={likesPrivacyBusy} onClick={()=>saveLikesPrivacy(value)}><span><strong>{t(label)}</strong><small>{t(description)}</small></span><span aria-hidden="true">{likesPrivacy===value?"✓":""}</span></button>)}{likesPrivacyError&&<p role="alert" className="rivyza-privacy-error">{t(likesPrivacyError)}</p>}</div>
          :["Quién puede ver quién me sigue","Quién puede ver a quién sigo","Quién puede mencionarme"].includes(settingsSheet)?<div className="rivyza-feature-settings rivyza-message-privacy"><p>{uiText(appLanguage,"Configura quién puede acceder a esta información.","Choose who can access this information.")}</p>{[...(["Quién puede mencionarme"].includes(settingsSheet)?[["everyone","Todos"],["friends","Amigos"],["nobody","Nadie"]]:[["everyone","Todos"],["friends","Amigos"],["only_me","Solo yo"]])].map(([value,label])=>{const key=settingsSheet==="Quién puede mencionarme"?"mentions":settingsSheet==="Quién puede ver quién me sigue"?"followers":"following";return <button type="button" className={"rivyza-privacy-choice"+(communityPrivacy[key]===value?" selected":"")} key={value} onClick={()=>saveCommunityPrivacy(key,value)}><span><strong>{t(label)}</strong></span><span>{communityPrivacy[key]===value?"✓":""}</span></button>})}{communityPrivacyError&&<p role="alert">{t(communityPrivacyError)}</p>}</div>
          :settingsSheet==="Centro de Ayuda"?<div className="rivyza-feature-settings rivyza-help"><input aria-label={t("Buscar ayuda")} placeholder={t("Buscar en Ayuda...")} value={helpQuery} onChange={e=>setHelpQuery(e.target.value)}/>{[
            ["¿Qué es RIVYZA?","RIVYZA es una comunidad para compartir fotos, videos, mensajes y conectar con otras personas."],
            ["Privacidad","En Configuración puedes gestionar quién te envía mensajes, comenta, ve tus Me gusta y consulta tus listas de seguidores y seguidos."],
            ["Reportes","Puedes reportar contenido inapropiado desde las opciones de una publicación. Un reporte no supone automáticamente una sanción."],
            ["Normas de la comunidad","No se permiten amenazas, acoso, explotación sexual infantil, captación de menores ni contenido que ponga en peligro a otras personas. Las expresiones artísticas se evalúan según su contexto."],
            ["Advertencias: 3 X","Las advertencias se revisan por la administración. La política propuesta restringe iniciar LIVE o participar como invitado al alcanzar tres X; la duración y la automatización están pendientes de implementación."],
            ["Protección de menores","Cero tolerancia a la explotación y abuso sexual de menores. Los casos graves pueden conllevar restricciones preventivas y revisión urgente."],
            ["Apelaciones","Consulta Configuración > Estado de cuenta para ver las infracciones registradas, sus motivos y enviar una apelación. El reporte de otro usuario no asigna X automáticamente."],
            ["LIVE y creadores","El anfitrión puede activar modo lento y filtros literales de comentarios para su LIVE. Un comentario filtrado no genera una infracción. La revisión de sanciones debe considerar el contexto de música, DJ, baile, efectos y actuaciones artísticas."],
            ["Moderación por IA","La moderación automática es una función planificada, no activa en esta versión. La IA no debe sancionar únicamente por palabras aisladas."],
            ["Privacidad y términos","Los textos legales completos y el canal de soporte oficial se publicarán antes del lanzamiento público."]
          ].filter(([a,b])=>(t(a)+" "+t(b)).toLowerCase().includes(helpQuery.toLowerCase())).map(([a,b])=><div key={a} className="rivyza-help-article"><strong>{t(a)}</strong><p>{t(b)}</p></div>)}<details className="rivyza-help-article"><summary style={{cursor:"pointer"}}>{uiText(appLanguage,"Licencia del motor de ajedrez","Chess engine license")}</summary><pre dir="ltr" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:11,lineHeight:1.5,color:"#c8c8d3"}}>{"Copyright (c) 2025, Jeff Hlywa (jhlywa@gmail.com)\nAll rights reserved.\n\nRedistribution and use in source and binary forms, with or without\nmodification, are permitted provided that the following conditions are met:\n\n1. Redistributions of source code must retain the above copyright notice,\n   this list of conditions and the following disclaimer.\n2. Redistributions in binary form must reproduce the above copyright notice,\n   this list of conditions and the following disclaimer in the documentation\n   and/or other materials provided with the distribution.\n\nTHIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS \"AS IS\"\nAND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE\nIMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE\nARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE\nLIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR\nCONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF\nSUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS\nINTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN\nCONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)\nARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE\nPOSSIBILITY OF SUCH DAMAGE.\n"}</pre></details></div>
          :settingsSheet==="Estado de cuenta"?<div className="rivyza-feature-settings"><h3>{t("Estado de cuenta")}</h3>{moderationLoadError&&<p role="alert" className="social-error">{t("No se pudo consultar el estado de cuenta:")} {t(moderationLoadError)}</p>}<p>{uiText(appLanguage,"Infracciones activas registradas: ","Recorded active strikes: ")}{myInfractions.filter(x=>x.status==="active").length}{uiText(appLanguage,". Las sanciones están sujetas a revisión. Un comentario filtrado o un reporte por sí solo no añade una X.",". Each sanction is subject to review. A rejected chat comment or report alone does not add a strike.")}</p>{myInfractions.map(x=><div className="rivyza-admin-item" key={x.id}><strong>{x.status==="active"?t("X activa"):t("X retirada")} · {x.appeal_status==="in_review"?t("En revisión"):x.appeal_status||t("Sin apelación")}</strong><p>{x.reason}</p>{x.status==="active"&&!x.appeal_status&&<><textarea maxLength={1000} aria-label={uiText(appLanguage,"Explica tu apelación","Explain your appeal")} placeholder={uiText(appLanguage,"Explica por qué deseas apelar","Explain why you want to appeal")} value={appealDrafts[x.id]||""} onChange={e=>setAppealDrafts(v=>({...v,[x.id]:e.target.value}))}/><button onClick={()=>submitAppeal(x.id)}>{uiText(appLanguage,"Apelar infracción","Appeal strike")}</button></>}</div>)}<h3>{t("Mensajes oficiales de RIVYZA")}</h3>{adminNotice.map(n=><div className="rivyza-admin-item" key={n.id}><p>{n.body}</p><small>{new Date(n.created_at).toLocaleString()}</small>{n.strike_id&&<button onClick={()=>{setSettingsSheet("Estado de cuenta");}}>{uiText(appLanguage,"Ver infracción y apelar","View and appeal strike")}</button>}</div>)}<p>{uiText(appLanguage,"Para sanciones graves contra menores se prevé suspensión total con revisión urgente y un proceso de apelación limitado.","Serious violations involving minors may result in full suspension with urgent review and a limited appeal process.")}</p></div>
          :settingsSheet==="Cuenta privada"?<div className="rivyza-feature-settings"><label className="rivyza-feature-toggle">{t("Cuenta privada")} <input type="checkbox" checked={privateAccount} onChange={e=>togglePrivateAccount(e.target.checked)}/></label><p>{uiText(appLanguage,"Oculta tu estado en línea. En los LIVE, solo el anfitrión debe poder identificarte; esta regla también requiere integración en el servicio LIVE.","Hide your online status. In LIVE, only the host should be able to identify you; this rule also requires LIVE service integration.")}</p></div>
          :settingsSheet==="Cuentas bloqueadas"?<div className="rivyza-feature-settings rivyza-blocked-list">{blockedProfilesLoading?<p>{t("Cargando cuentas bloqueadas…")}</p>:blockedUsers.length?blockedUsers.map(id=>{const person=blockedProfiles[id];const name=person?.display_name||person?.username||"Cuenta bloqueada";return <div className="rivyza-blocked-person" key={id}><span className="rivyza-blocked-avatar">{person?.avatar_url?<img src={person.avatar_url} alt="" decoding="async"/>:<User size={21}/>}</span><span className="rivyza-blocked-details"><strong>{name}</strong><small>{person?.username?"@"+person.username:t("Perfil no disponible")}</small></span><button type="button" className="rivyza-blocked-unblock" onClick={()=>{if(window.confirm(`¿Desbloquear a ${name}?`))setBlocked(id,false);}}>{t("Desbloquear")}</button></div>}):<p>{t("No tienes cuentas bloqueadas.")}</p>}</div>
           :settingsSheet==="Eliminar cuenta"?<div className="rivyza-feature-settings" style={{display:"grid",gap:16,textAlign:"center",padding:"24px 18px"}}>
            <Trash2 size={40} color="#ff4568" style={{margin:"0 auto"}}/>
            <h3 style={{margin:0}}>{deleteAccountStep===0?t("¿Quieres eliminar tu cuenta?"):t("¿Estás completamente seguro?")}</h3>
            <p style={{lineHeight:1.5,color:"#bbb"}}>{deleteAccountStep===0?t("Al eliminar tu cuenta, perderás acceso a tu perfil y a tu contenido."):t("Esta acción eliminará tu cuenta de RIVYZA y no podrás recuperarla una vez completada la eliminación definitiva.")}</p>
            {deleteAccountError&&<p role="alert" style={{color:"#ff6b83"}}>{t(deleteAccountError)}</p>}
            <button type="button" disabled={deleteAccountBusy} onClick={()=>deleteAccountStep===0?setDeleteAccountStep(1):permanentlyDeleteAccount()} style={{background:"#d92f50",color:"white",padding:14,border:0,borderRadius:12,fontWeight:800}}>{deleteAccountBusy?t("Eliminando cuenta…"):deleteAccountStep===0?t("Eliminar cuenta"):t("Sí, eliminar definitivamente")}</button>
            <button type="button" disabled={deleteAccountBusy} onClick={()=>{setDeleteAccountStep(0);setDeleteAccountError("");setSettingsSheet("");}} style={{background:"#25252b",color:"white",padding:14,border:0,borderRadius:12,fontWeight:700}}>{deleteAccountStep===0?t("Cancelar"):t("No, conservar mi cuenta")}</button>
          </div>
          :settingsSheet==="Información de cuenta"?<div className="rivyza-feature-settings"><div className="rivyza-account-logo">R</div><h3>RIVYZA</h3><div className="rivyza-feature-row"><span>{t("Usuario")}</span><strong>@{profile?.username||t("usuario")}</strong></div><div className="rivyza-feature-row"><span>{t("Registro")}</span><strong>{formatPostDateTime(user?.created_at||profile?.created_at,appLanguage)||t("Sin fecha")}</strong></div><div className="rivyza-feature-row"><span>{t("Estado")}</span><strong>{t("Activa")}</strong></div><div className="rivyza-feature-row"><span>{t("Infracciones")}</span><div className="rivyza-strikes">{[0,1,2].map(i=><span key={i} style={{color:i<myInfractions.filter(x=>x.status==="active").length?"#ff405c":"#777"}}>×</span>)}</div></div><p>{uiText(appLanguage,"Las infracciones requieren revisión administrativa. Las X rojas reflejan infracciones activas registradas en RIVYZA.","Strikes require administrative review. Red X marks indicate active strikes recorded in RIVYZA.")}</p></div>
          :settingsSheet==="Apariencia"?<div className="rivyza-feature-settings rivyza-appearance-panel"><p className="rivyza-appearance-intro">{uiText(appLanguage,"Personaliza los colores de RIVYZA. Los videos y la cámara conservarán su fondo oscuro para que el contenido se vea correctamente.","Customize RIVYZA colors. Videos and the camera retain their dark background for proper viewing.")}</p>{[["dark","Oscuro","Fondo oscuro"],["light","Claro","Fondo claro"],["auto","Automático","Según el teléfono"]].map(([value,label,description])=><button type="button" className={"rivyza-appearance-choice"+(appearance===value?" selected":"")} key={value} aria-pressed={appearance===value} onClick={()=>changeAppearance(value)}><span className={"rivyza-appearance-icon "+value}>{value==="dark"?<Moon size={19}/>:value==="light"?<span aria-hidden="true">☀</span>:<span aria-hidden="true">◐</span>}</span><span className="rivyza-appearance-description"><strong>{label}</strong><small>{description}</small></span><span className="rivyza-appearance-check">{appearance===value?"✓":""}</span></button>)}<p className="rivyza-appearance-saved">{uiText(appLanguage,"La selección se guarda automáticamente en este dispositivo.","Your selection is automatically saved on this device.")}</p></div>
          :settingsSheet==="Seguridad y contraseña"?<div className="rivyza-feature-settings"><h3>{uiText(appLanguage,"Recuperar o cambiar contraseña","Recover or change password")}</h3><p>{uiText(appLanguage,"Te enviaremos un enlace de recuperación. Si usas Google, cambia la contraseña desde Google.","We will send you a recovery link. If you use Google, change your password through Google.")}</p><input type="email" value={passwordEmail} onChange={e=>setPasswordEmail(e.target.value)} placeholder={user?.email||t("Correo electrónico")}/><button onClick={sendPasswordReset}>{t("Enviar enlace")}</button><p>{uiText(appLanguage,"La verificación en dos pasos y la gestión de dispositivos requieren configuración adicional en Supabase Auth.","Two-step verification and device management require additional Supabase Auth configuration.")}</p></div>
           :settingsSheet==="Cambiar de cuenta"?<div className="rivyza-feature-settings rivyza-account-switcher">
            <p className="rivyza-account-hint">{t("Toca la foto para cambiar de cuenta.")}</p>
            <div className="rivyza-account-gallery">
              {savedAccounts.map(a=><div key={a.id} className="rivyza-account-tile">
                <button type="button" disabled={accountBusy} onClick={()=>a.id===user?.id?setSettingsSheet(""):switchSavedAccount(a)} className={"rivyza-account-avatar-button"+(a.id===user?.id?" active":"")} aria-label={t("Cambiar a ")+a.name}>
                  {(a.id===user?.id?profile?.avatar_url||a.avatar:a.avatar)?<img src={a.id===user?.id?profile?.avatar_url||a.avatar:a.avatar} alt=""/>:<User size={31}/>}
                </button>
                <span className="rivyza-account-name">{a.id===user?.id?(profile?.display_name||profile?.username||a.name):a.name}</span>
                {a.id===user?.id?<small className="rivyza-account-active">{t("✓ Activa")}</small>:<button className="rivyza-account-remove" type="button" onClick={()=>{if(window.confirm(t("¿Quitar esta cuenta guardada del dispositivo?")))removeSavedAccount(a);}}>{t("Quitar")}</button>}
              </div>)}
              <div className="rivyza-account-tile"><button type="button" className="rivyza-account-avatar-button rivyza-account-add" onClick={addSavedAccount} disabled={accountBusy||savedAccounts.length>=5} aria-label={t("Agregar otra cuenta")}><Plus size={32}/></button><span className="rivyza-account-name">{t("Agregar cuenta")}</span></div>
            </div>
            <p className="rivyza-account-hint">{uiText(appLanguage,"Hasta 5 cuentas en este dispositivo. Si una sesión caduca, tendrás que iniciar sesión de nuevo.","Up to 5 accounts on this device. If a session expires, sign in again.")}</p>
            {accountError&&<p role="alert" className="rivyza-privacy-error">{t(accountError)}</p>}
          </div>
          :<p className="rivyza-sheet-soon">{t("Próximamente")}</p>}
        </div></div>}
      </section>}
      {socialNav()}
    </main>;
  }
  const renderExistingProfile = () => <main className="public-profile-shell other-profile-shell">
      <header className={"profile-topbar compact rv-visitor-topbar"+(!coverPencilVisible?" rv-profile-scrolled":"")}>
        <button className={profileReturnToActivity?"rv-activity-profile-back":"profile-back"} aria-label={uiText(appLanguage,"Volver","Back")} style={profileReturnToActivity?{display:"inline-flex",visibility:"visible",opacity:1,pointerEvents:"auto",position:"relative",zIndex:10,background:"transparent",border:0,padding:0,alignItems:"center",justifyContent:"center"}:undefined} onClick={()=>{if(profileReturnToActivity){setProfileReturnToActivity(false);setSelectedPost(null);setPostMenuOpen(false);setView("activity");return;}if(profileFromControl){setProfileFromControl(false);setSelectedPost(null);setView("control");return;}if(profileFromLive){returnToLive();return;}setSelectedPost(null);if(profileReturnToChat){setProfileReturnToChat(false);setView("messages");}else setView("home");}}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>
        <span/>
        {adminOwner&&coverPencilVisible&&<button type="button" className="rivyza-admin-dots" style={{marginLeft:"auto"}} aria-label={t("Administrar este perfil")} onClick={()=>adminOpen(viewedProfile)}><MoreHorizontal size={25}/></button>}
      </header>


      {adminPanel&&<div className="rivyza-admin-overlay" role="presentation" onClick={()=>setAdminPanel(false)}><div className="rivyza-admin-card" role="dialog" aria-modal="true" aria-label={t("Panel de administración")} onClick={e=>e.stopPropagation()}>
        <div className="rivyza-admin-head"><strong>{adminInbox?t("Bandeja administrativa"):uiTemplate(appLanguage,"Administrar {name}","Manage {name}",{name:isolateUserText(adminTarget?.display_name||adminTarget?.username||t("Usuario"))})}</strong><button type="button" onClick={()=>setAdminPanel(false)}>✕</button></div>
        {adminError&&<p role="alert" className="rivyza-admin-error">{t(adminError)}</p>}
        {!adminInbox&&<><h3>{t("Infracciones X (")}{adminStrikes.filter(x=>x.status==="active").length}/3)</h3>
          <p>{t("Las sanciones se registran con motivo y fecha. Tres X activas restringen LIVE.")}</p>
          <textarea placeholder={t("Motivo obligatorio para poner una X (mínimo 10 caracteres)")} value={adminReason} onChange={e=>setAdminReason(e.target.value)} />
          <button disabled={adminBusy||adminReason.trim().length<10||adminStrikes.filter(x=>x.status==="active").length>=3} onClick={()=>{if(window.confirm(t("¿Asignar una X y notificar oficialmente al usuario?")))adminDo("rivyza_admin_add_strike",{p_target:adminTarget.id,p_reason:adminReason.trim()});}}>{t("Poner X y enviar aviso RIVYZA")}</button>
          <div className="rivyza-admin-actions"><button type="button" disabled={adminBusy||!adminStrikes.some(x=>x.status==="active")} onClick={()=>{const active=adminStrikes.filter(x=>x.status==="active");if(active.length===1){const reason=window.prompt("Motivo para quitar la X (mínimo 5 caracteres):");if(reason?.trim().length>=5&&window.confirm(t("¿Retirar esta X y avisar al usuario?")))adminDo("rivyza_admin_remove_strike",{p_strike:active[0].id,p_reason:reason.trim()});}else if(active.length>1){document.getElementById("rivyza-active-strikes")?.scrollIntoView({behavior:"smooth",block:"center"});}}}>{t("Quitar X")}{adminStrikes.filter(x=>x.status==="active").length>1?t(" (elige cuál abajo)"):""}</button></div>
          {adminStrikes.every(x=>x.status!=="active")&&<p>{t("No hay X activas para retirar en esta cuenta.")}</p>}
          <div id="rivyza-active-strikes"><strong>{t("Historial de infracciones")}</strong></div>
          {adminStrikes.map(x=><div className="rivyza-admin-item" key={x.id}><strong>{x.status==="active"?t("❌ X activa"):t("X retirada")} · {x.appeal_status==="in_review"?t("En revisión"):x.appeal_status||t("Sin apelación")}</strong><p>{x.reason}</p><small>{new Date(x.created_at).toLocaleString()}</small>{x.status==="active"&&<button disabled={adminBusy} onClick={()=>{const reason=window.prompt("Motivo para retirar esta X:");if(reason?.trim().length>=5)adminDo("rivyza_admin_remove_strike",{p_strike:x.id,p_reason:reason.trim()});}}>{t("Quitar X")}</button>}</div>)}
          <div className="rivyza-admin-item"><h3>{t("Control de LIVE")}</h3>
            {adminLiveStatus?<><p><strong>{t("Estado:")} {adminLiveStatus.allowed?t("Permitido"):t("Suspendido")}</strong></p>
            <p>{adminLiveStatus.manual_suspended?t("Suspensión manual activa"):adminLiveStatus.active_strikes>=3?t("Suspensión por 3 X activas"):t("Sin suspensión")}</p>
            {adminLiveStatus.manual_suspended?<button type="button" disabled={adminBusy} onClick={()=>{const reason=window.prompt("Motivo para restaurar LIVE (mínimo 10 caracteres):");if(reason?.trim().length>=10&&window.confirm(t("¿Restaurar permiso manual de LIVE? Las 3 X activas siguen aplicando.")))adminDo("rivyza_admin_set_live_suspension",{p_target:adminTarget.id,p_suspend:false,p_reason:reason.trim()});}}>{t("Restaurar LIVE")}</button>
            :<button type="button" disabled={adminBusy} onClick={()=>{const reason=window.prompt("Motivo de suspensión LIVE (mínimo 10 caracteres):");if(reason?.trim().length>=10&&window.confirm(t("¿Suspender LIVE y notificar oficialmente a esta cuenta?")))adminDo("rivyza_admin_set_live_suspension",{p_target:adminTarget.id,p_suspend:true,p_reason:reason.trim()});}}>{t("Suspender LIVE")}</button>}</>
            :<p>{uiText(appLanguage,"Consulta de estado no disponible. Ejecuta el SQL de esta versión antes de utilizar estos controles.","Status unavailable. Run this version's SQL before using these controls.")}</p>}
            <small>{uiText(appLanguage,"Esta suspensión debe verificarse también en el servidor que autoriza la entrada a LIVE y a invitados.","This suspension must also be checked by the server authorizing LIVE access and guests.")}</small></div>
          <h3>{t("Enviar mensaje oficial")}</h3><textarea value={adminReply} onChange={e=>setAdminReply(e.target.value)} placeholder={t("Mensaje de RIVYZA para este usuario")}/><button disabled={adminBusy||adminReply.trim().length<2} onClick={()=>adminDo("rivyza_admin_send_notice",{p_target:adminTarget.id,p_body:adminReply.trim()})}>{t("Enviar como RIVYZA")}</button>
        </>}
        {adminInbox&&<div className="rivyza-admin-item"><h3>{t("Usuarios suspendidos de LIVE")}</h3>{adminSuspended.length===0?<p>{t("No hay suspensiones registradas o no se pudo cargar la lista.")}</p>:adminSuspended.map(u=><div key={u.user_id}><strong>{u.username||u.user_id}</strong> · {u.reason||t("3 X activas")} · {u.manual_suspended?"Manual":t("Por infracciones")}</div>)}</div>}<h3>{adminInbox?t("Reportes y apelaciones"):t("Apelaciones de esta cuenta")}</h3>
        {adminCases.length===0&&<p>{t("No hay casos pendientes.")}</p>}
        {adminCases.map(c=><div className="rivyza-admin-item" key={c.id}><strong>{c.kind==="appeal"?t("Apelación"):t("Reporte")} · {c.status==="in_review"?t("En revisión"):c.status}</strong><p>{c.body}</p><small>{new Date(c.created_at).toLocaleString()}</small>{adminInbox&&<p>{t("Usuario:")} {c.user_id}</p>}{c.status==="in_review"&&<div className="rivyza-admin-actions"><button disabled={adminBusy} onClick={()=>{const note=window.prompt("Respuesta oficial (motivo):");if(note?.trim().length>=5)adminDo("rivyza_admin_resolve_case",{p_case:c.id,p_approve:true,p_reply:note.trim()});}}>{uiText(appLanguage,"Aceptar apelación / quitar X","Accept appeal / remove strike")}</button><button disabled={adminBusy} onClick={()=>{const note=window.prompt("Motivo de la decisión:");if(note?.trim().length>=5)adminDo("rivyza_admin_resolve_case",{p_case:c.id,p_approve:false,p_reply:note.trim()});}}>{t("Mantener X")}</button></div>}</div>)}
      </div></div>}

      
      <section className="profile-hero compact-profile">
<RivyzaProfileCover supabase={supabase} userId={viewedProfile.id} own={false} lang={appLanguage}/>
        <div className="profile-heading-row">
          <div className="profile-heading-copy">
            <h1 style={{textAlign:"left",alignSelf:"flex-start",marginLeft:0,marginRight:0,width:"100%",position:"static",transform:"none",inset:"auto",padding:0,boxSizing:"border-box"}}>{viewedProfile.display_name||viewedProfile.username||t("Usuario")}</h1>
            <div className="public-handle">@{viewedProfile.username||t("usuario")}</div>{adminOwner&&publicStrikeCount>0&&<div className="rivyza-public-strikes" title={t("Infracciones activas de las normas de RIVYZA")}>{Array.from({length:Math.min(3,publicStrikeCount)},(_,i)=><span key={i}>✖</span>)} <small>{publicStrikeCount} {t("infracción")}{publicStrikeCount===1?"":"es"} {t("activa")}{publicStrikeCount===1?"":"s"} {t("de RIVYZA")}</small></div>}
            {viewedProfile.show_country && viewedProfile.country_code && (
              <div className="profile-country">
                <img
                  className="profile-country-flag-img"
                  src={`https://flagcdn.com/28x21/${viewedProfile.country_code.toLowerCase()}.png`}
                  srcSet={`https://flagcdn.com/56x42/${viewedProfile.country_code.toLowerCase()}.png 2x`}
                  width="28" height="21" alt="" loading="lazy"
                />
                <span className="profile-country-name">
                  {regionNames.of(viewedProfile.country_code) || viewedProfile.country_name || viewedProfile.country_code}
                </span>
              </div>
            )}
          </div>
          <div className="profile-photo-edit-wrap visitor-avatar-wrap rivyza-presence-anchor">
            {liveHostIds.includes(viewedProfile.id)?
              <button type="button" className="rivyza-profile-live-avatar" onClick={()=>enterProfileLive(viewedProfile.id)} aria-label={uiTemplate(appLanguage,"Entrar como espectador al LIVE de {name}","Join {name}’s LIVE as a viewer",{name:isolateUserText(viewedProfile.display_name||viewedProfile.username||t("Usuario"))})} title={t("Entrar al LIVE como espectador")}>
                {viewedProfile.avatar_url?<img className="public-profile-photo" src={viewedProfile.avatar_url} alt="" decoding="async"/>:<div className="public-profile-photo fallback">{(viewedProfile.display_name?.[0]||viewedProfile.username?.[0]||"R").toUpperCase()}</div>}
              </button>
              :viewedProfile.avatar_url?<img className="public-profile-photo" src={viewedProfile.avatar_url} alt={viewedProfile.display_name||viewedProfile.username} decoding="async"/>:<div className="public-profile-photo fallback">{(viewedProfile.display_name?.[0]||viewedProfile.username?.[0]||"R").toUpperCase()}</div>
            }
            {onlineDot(viewedProfile.id)}
          </div>
        </div>

        <div className="profile-stats compact-stats">
          <button onClick={()=>openSocialList(viewedProfile.id,"following")}><strong>{viewedFollowingCount}</strong><span>{t("Siguiendo")}</span></button>
          <button onClick={()=>openSocialList(viewedProfile.id,"followers")}><strong>{viewedFollowersCount}</strong><span>{t("Seguidores")}</span></button>
          <button><strong>{viewedLikesCount}</strong><span>{uiText(appLanguage,"Me gusta","Likes")}</span></button>
        </div>
        <div className="visitor-follow-row rivyza-visitor-actions"><div className="social-profile-message"><button onClick={()=>openSocialPeer(viewedProfile)}><MessageCircle size={18}/> {t("Enviar mensaje")}</button></div>
          <button type="button" className={`visitor-follow-btn ${isFollowingViewed?"following":""}`}
            disabled={followBusy||blockedUsers.includes(viewedProfile.id)} onClick={toggleFollowViewed}>
            <UserRoundPlus size={17}/>{followBusy?"...":isFollowingViewed?t("Siguiendo"):t("Seguir")}
          </button>
          <button type="button" className={`rivyza-mini-action ${liveBellIds.includes(viewedProfile.id)?"active":""}`} title={t("Avisarme cuando inicie LIVE")} aria-label={t("Avisos de LIVE")} onClick={()=>toggleLiveBell(viewedProfile.id)}><Bell size={19}/></button>
          <button type="button" className="rivyza-mini-action block" title={t("Bloquear cuenta")} aria-label={t("Bloquear cuenta")} onClick={()=>{if(window.confirm(t("¿Bloquear a esta persona?")))setBlocked(viewedProfile.id,true);}}><Ban size={19}/></button>
        </div>

        {viewedProfile.bio && <p className="public-bio">{viewedProfile.bio}</p>}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}><div style={{flex:1,minWidth:0}}><div className="profile-links-stack" style={{display:"flex",flexDirection:"column",gap:9,alignItems:"flex-start",width:"100%",maxWidth:140}}>
          {viewedProfile.website_url && <a href={viewedProfile.website_url} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:6,width:"100%",minWidth:0,maxWidth:"100%",boxSizing:"border-box",height:32,minHeight:32,padding:"4px 7px",borderRadius:8,border:"1px solid #61caff55",background:"linear-gradient(115deg,#61caff18,#11101d 72%)",color:"#61caff",boxShadow:"inset 0 1px 0 #ffffff0c,0 2px 9px #61caff0d",textDecoration:"none",fontSize:12,fontWeight:600}}><LinkIcon size={16}/><span>{t("Sitio web")}</span><span aria-hidden="true" style={{marginLeft:"auto",fontSize:15,opacity:.75}}>↗</span></a>}
          {viewedProfile.youtube_url && <a href={viewedProfile.youtube_url} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:6,width:"100%",minWidth:0,maxWidth:"100%",boxSizing:"border-box",height:32,minHeight:32,padding:"4px 7px",borderRadius:8,border:"1px solid #ff597a55",background:"linear-gradient(115deg,#ff597a18,#11101d 72%)",color:"#ff597a",boxShadow:"inset 0 1px 0 #ffffff0c,0 2px 9px #ff597a0d",textDecoration:"none",fontSize:12,fontWeight:600}}><Youtube size={16}/><span>YouTube</span><span aria-hidden="true" style={{marginLeft:"auto",fontSize:15,opacity:.75}}>↗</span></a>}
          {viewedProfile.instagram_url && <a href={viewedProfile.instagram_url} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:6,width:"100%",minWidth:0,maxWidth:"100%",boxSizing:"border-box",height:32,minHeight:32,padding:"4px 7px",borderRadius:8,border:"1px solid #e88bff55",background:"linear-gradient(115deg,#e88bff18,#11101d 72%)",color:"#e88bff",boxShadow:"inset 0 1px 0 #ffffff0c,0 2px 9px #e88bff0d",textDecoration:"none",fontSize:12,fontWeight:600}}><Instagram size={16}/><span>Instagram</span><span aria-hidden="true" style={{marginLeft:"auto",fontSize:15,opacity:.75}}>↗</span></a>}
          {viewedProfile.facebook_url && <a href={viewedProfile.facebook_url} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:6,width:"100%",minWidth:0,maxWidth:"100%",boxSizing:"border-box",height:32,minHeight:32,padding:"4px 7px",borderRadius:8,border:"1px solid #80aaff55",background:"linear-gradient(115deg,#80aaff18,#11101d 72%)",color:"#80aaff",boxShadow:"inset 0 1px 0 #ffffff0c,0 2px 9px #80aaff0d",textDecoration:"none",fontSize:12,fontWeight:600}}><Facebook size={16}/><span>Facebook</span><span aria-hidden="true" style={{marginLeft:"auto",fontSize:15,opacity:.75}}>↗</span></a>}
        </div></div><RivyzaChristmas lang={appLanguage} own={false} userId={viewedProfile.id} supabase={supabase}/><RivyzaProfileAchievements lang={appLanguage} own={false} userId={viewedProfile.id} supabase={supabase}/></div>
        <FanClub supabase={supabase} userId={user?.id} creatorId={viewedProfile?.id} lang={appLanguage} blocked={blockedUsers.includes(viewedProfile?.id)}/>
      </section>

      <section className="profile-content-section">
        <div className="profile-content-tabs visitor-tabs">
          {adminOwner&&!coverPencilVisible&&<button type="button" className="rivyza-admin-dots" style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",width:40,height:40,padding:7,margin:0,color:"inherit",display:"flex",alignItems:"center",justifyContent:"center"}} aria-label={t("Administrar este perfil")} onClick={()=>adminOpen(viewedProfile)}><MoreHorizontal size={25}/></button>}
          <button className={viewedProfileTab==="posts"?"active":""} onClick={()=>setViewedProfileTab("posts")}><Grid3X3 size={20}/></button>
          {viewedLikesAllowed&&<button className={viewedProfileTab==="likes"?"active":""} onClick={()=>setViewedProfileTab("likes")} aria-label={t("Me gusta")}><Heart size={20}/></button>}
          {visitorFavoritesAllowed&&<button type="button" className={viewedProfileTab==="favorites"?"active":""} onClick={()=>setViewedProfileTab("favorites")} aria-label={t("Favoritos")}><Bookmark size={20}/></button>}
        </div>
        {viewedProfileTab==="favorites"&&visitorFavoritesAllowed?<div className="posts-grid">{visitorFavorites.posts.length?visitorFavorites.posts.map(post=><button type="button" className="profile-post-card" key={post.id} onClick={()=>openPost(post)}>{post.media_type==="photo"?<img src={post.media_path} alt={post.caption||t("Publicación")}/>:<video src={post.media_path+"#t=0.1"} muted playsInline preload="metadata"/>}</button>):<p>{uiText(appLanguage,"No hay favoritos para mostrar.","No saved posts to show.")}</p>}</div>:viewedProfileTab==="likes"&&viewedLikesAllowed?<div className="posts-grid">{viewedLikesLoading?<p>{t("Cargando Me gusta…")}</p>:viewedLikedPosts.length?viewedLikedPosts.map(post=><button type="button" className="profile-post-card" key={post.id} onClick={()=>openPost(post)}>{post.media_type==="photo"?<img src={post.media_path} alt={post.caption||t("Publicación")}/>:<video src={`${post.media_path}#t=0.1`} muted playsInline preload="metadata"/>}</button>):<p>{t("No hay publicaciones que mostrar.")}</p>}</div>:<div className="posts-grid">
          {viewedProfilePosts.length > 0 ? viewedProfilePosts.map(post=>(
            <div className="profile-post-card" style={{position:"relative"}} key={post.id} onClick={()=>openPost(post)}>
              {post.media_type==="photo"
                ? <img src={post.media_path} alt={post.caption||t("Publicación")}/>
                : <ProfileBoomerang src={post.media_path}/>
              }
              {profileLikeBadge(post)}
              {post.pinned_position && <span className="post-pin">📌</span>}
            </div>
          )) : <div className="empty-grid-card first">{uiText(appLanguage,"Este usuario todavía no tiene publicaciones públicas.","This user has no public posts yet.")}</div>}
        </div>}
      </section>

      {socialListOpen && (
        <div className="social-list-overlay">
          <div className="social-list-panel">
            <header className="social-list-header">
              <button type="button" onClick={()=>setSocialListOpen(false)}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>
              <strong>{socialListTitle}</strong><span></span>
            </header>
            <div className="social-list-body">
              {socialListLoading && <p className="social-list-empty">{t("Cargando...")}</p>}
              {!socialListLoading && !socialListRows.length && <p className="social-list-empty">{uiText(appLanguage,"Todavía no hay usuarios aquí.","No users here yet.")}</p>}
              {socialListRows.map(person=>(
                <div className="social-person-row" key={person.id}>
                  <button className="people-result social-person-open" onClick={()=>{setSocialListOpen(false);openUserProfile(person);}}>
                    <span className="rivyza-list-avatar rivyza-presence-anchor">{person.avatar_url?<img src={person.avatar_url} alt={person.display_name||person.username} decoding="async"/>:<span className="people-result-fallback">{(person.display_name?.[0]||person.username?.[0]||"R").toUpperCase()}</span>}{onlineDot(person.id)}</span>
                    <span className="people-result-copy">
                      <strong>{person.display_name||person.username||t("Usuario")}</strong>
                      <small>@{person.username||t("usuario")}</small>
                      {person.id!==user?.id && <em className={`follow-back-label ${person.follows_me?"follows-me":""}`}>{person.follows_me?t("Te sigue"):t("No te sigue")}</em>}
                    </span>
                  </button>
                  {person.id!==user?.id && person.i_follow && (
                    <button type="button" className="list-following-btn" onClick={()=>unfollowFromList(person)}>{t("Siguiendo")}</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedPost && (
        <div className="post-detail-overlay">
          <header className="post-detail-topbar">
            <button type="button" onClick={()=>{if(postOpenedFromAlert)closeNotificationPost();else{setSelectedPost(null);setPostMenuOpen(false);}}} aria-label={t("Volver")}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>
            <strong>{t("Publicación")}</strong>
            <button type="button" onClick={()=>setPostMenuOpen(v=>!v)} aria-label={t("Opciones")}><MoreHorizontal size={25}/></button>
          </header>
          <div className="post-detail-media post-swipe-viewer" onTouchStart={handlePostTouchStart} onTouchEnd={handlePostTouchEnd} onWheel={handlePostWheel}>

      <style>{` 
        .post-swipe-viewer {position:relative;overflow:hidden;touch-action:pan-y;}
        .rz-profile-swipe-current,.rz-profile-swipe-new,.rz-profile-swipe-old {position:absolute;inset:0;width:100%;height:100%;}
        .rz-profile-swipe-current>div,.rz-profile-swipe-new>div {width:100%;height:100%;}
        .rz-profile-swipe-old {z-index:2;pointer-events:none;animation:rzSwipeOut .28s ease-out both;}
        .rz-profile-swipe-new {z-index:1;animation:rzSwipeIn .28s ease-out both;}
        .rz-profile-swipe-old img,.rz-profile-swipe-old video {width:100%;height:100%;object-fit:contain;}
        .rz-profile-swipe-old.rz-swipe-down {--rz-dir:1;}
        .rz-profile-swipe-new.rz-swipe-down {--rz-dir:1;}
        .rz-profile-swipe-old.rz-swipe-up,.rz-profile-swipe-new.rz-swipe-up {--rz-dir:-1;}
        @keyframes rzSwipeOut {from {transform:translateY(0)} to {transform:translateY(calc(var(--rz-dir) * 100%))}}
        @keyframes rzSwipeIn {from {transform:translateY(calc(var(--rz-dir) * -100%))} to {transform:translateY(0)}}
        @media(prefers-reduced-motion:reduce){.rz-profile-swipe-old,.rz-profile-swipe-new{animation:none}}
      `}</style>
            {postSwipeTransition && <div className={`rz-profile-swipe-old ${postSwipeTransition.direction>0?'rz-swipe-up':'rz-swipe-down'}`} aria-hidden="true">
              {postSwipeTransition.outgoing.media_type==="video"?<video src={postSwipeTransition.outgoing.media_path} poster={postSwipeTransition.outgoing.thumbnail_url||postSwipeTransition.outgoing.poster_url} muted playsInline preload="none"/>:<img src={postSwipeTransition.outgoing.media_path} alt=""/>}
            </div>}
            <div key={selectedPost.id} className={postSwipeTransition?`rz-profile-swipe-new ${postSwipeTransition.direction>0?'rz-swipe-up':'rz-swipe-down'}`:'rz-profile-swipe-current'}>
              <PostMusicMedia lang={appLanguage} post={selectedPost} detail videoRef={postViewerVideoRef} onDoubleLike={()=>{if(!postLiked&&!feedLikeBusyRef.current)togglePostLike();}}/>
            </div>
            <RIVYZAWatermark post={selectedPost}/>
          </div>
          <div className="post-detail-info">
            {selectedPost.caption && <p className="post-detail-caption">{renderMentionText(selectedPost.caption)}</p>}
            <ReactionSourceLink supabase={supabase} userId={user?.id} post={selectedPost} lang={appLanguage} onOpen={source=>window.location.assign("/?post="+encodeURIComponent(source.id))}/>
            <div className="post-public-stamp">{t("Publicado ·")} {formatPostDate(selectedPost.created_at)}</div>
            <div className="post-detail-actions">
              <button type="button" className={postLiked?"liked":""} onClick={togglePostLike}><Heart size={23} fill={postLiked?"currentColor":"none"}/><span>{Number(postLikeCount||0).toLocaleString("en-US")}</span></button>
              {selectedPost.user_id===user?.id && postLikeCount>0 && <button type="button" className="who-liked-btn" onClick={openPostLikers}>{uiText(appLanguage,"Ver quién dio like","See who liked")}</button>}
              <button type="button" onClick={()=>openComments(selectedPost)}><MessageCircle size={23}/><span>{postCommentCount}</span></button>
              {favoriteButton(selectedPost,true)}
              <button type="button" onClick={()=>openShare(selectedPost)}><Share2 size={23}/><span>{t("Compartir")}</span></button>
            </div>
            {postActionMessage && <div className="post-action-message">{t(postActionMessage)}</div>}
          </div>
          {postMenuOpen && (
            <div className="post-menu-backdrop" onClick={()=>setPostMenuOpen(false)}>
              <div className="post-menu-sheet" onClick={e=>e.stopPropagation()}>
                <button type="button" onClick={()=>openShare(selectedPost)}><Share2 size={20}/>{t("Compartir en RIVYZA")}</button>
                <button type="button" onClick={copyPostLink}><LinkIcon size={20}/>{t("Copiar enlace")}</button>
                {selectedPost?.user_id!==user?.id&&<button type="button" onClick={()=>startReport("post",selectedPost.id)}><ShieldCheck size={20}/>{uiText(appLanguage,"Reportar publicación","Report post")}</button>}
                <button type="button" onClick={()=>setPostMenuOpen(false)}>{t("Cancelar")}</button>
              </div>
            </div>
          )}
      {reportTarget&&<div className="post-menu-backdrop" style={{zIndex:10000}} onClick={()=>setReportTarget(null)}><div className="post-menu-sheet rivyza-report-sheet" onClick={e=>e.stopPropagation()}><h3>{t("Reportar contenido")}</h3><p>{uiText(appLanguage,"Elige el motivo. Tu identidad no se mostrará al usuario reportado.","Choose a reason. Your identity will not be shown to the reported user.")}</p><select aria-label={t("Motivo del reporte")} value={reportReason} onChange={e=>setReportReason(e.target.value)}>{[["harassment","Acoso o insultos"],["threats","Amenazas"],["child_safety","Explotación o riesgo sexual de menores"],["sexual","Contenido sexual inapropiado"],["violence","Violencia"],["hate","Discriminación u odio"],["spam","Spam o estafa"],["privacy","Violación de privacidad"],["other","Otro"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><textarea aria-label={t("Detalles opcionales")} placeholder={t("Detalles (opcional)")} maxLength={1000} value={reportDetails} onChange={e=>setReportDetails(e.target.value)}/>{reportFeedback&&<p role="alert">{reportFeedback}</p>}<button type="button" disabled={reportBusy} onClick={submitReport}>{reportBusy?t("Enviando..."):t("Enviar reporte")}</button><button type="button" onClick={()=>setReportTarget(null)}>{t("Cancelar")}</button></div></div>}
          {commentsOpen && renderCommentsSheet()}
        </div>
      )}

      <nav className="bottom-nav">
        <button onClick={goHomeTop}><Home/><span>{t("Inicio")}</span></button>
        <button onClick={()=>{setUploadOpen(false);setView("friends");changeFeedTab("friends");}}><AmigosIcon/><span>{t("Amigos")}</span></button>
        <button className="plus-btn" onClick={()=>{setUploadOpen(true);setUploadType("photo");setCameraMode("photo");resetUpload();}}><Plus/></button>
        <button onClick={openSocialAlerts}><Bell/><span>{t("Alertas")}</span>{totalAlertUnread>0&&<b className="social-badge">{totalAlertUnread>99?"99+":totalAlertUnread}</b>}</button>
        <button onClick={()=>{setViewedProfile(null);setView("publicProfile");}}><User/><span>{t("Perfil")}</span></button>
      </nav>
      {renderUploadModal()}
      {renderShareSheet()}
    </main>;

  const renderOwnOriginalProfile = () => <main className="public-profile-shell">
      {settingsSheet==="Cambiar de cuenta"&&<div className="rivyza-sheet-overlay" style={{position:"fixed",inset:0,zIndex:2147483002}} onClick={()=>setSettingsSheet("")}><div className="rivyza-sheet-panel" role="dialog" aria-modal="true" aria-label={t("Cambiar de cuenta")} onClick={e=>e.stopPropagation()}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:12}}><strong>{t("Cambiar de cuenta")}</strong><button type="button" onClick={()=>setSettingsSheet("")} aria-label={uiText(appLanguage,"Cerrar","Close")} style={{background:"transparent",border:0,color:"inherit",fontSize:24}}>×</button></div><div className="rivyza-feature-settings rivyza-account-switcher">
            <p className="rivyza-account-hint">{t("Toca la foto para cambiar de cuenta.")}</p>
            <div className="rivyza-account-gallery">
              {savedAccounts.map(a=><div key={a.id} className="rivyza-account-tile">
                <button type="button" disabled={accountBusy} onClick={()=>a.id===user?.id?setSettingsSheet(""):switchSavedAccount(a)} className={"rivyza-account-avatar-button"+(a.id===user?.id?" active":"")} aria-label={t("Cambiar a ")+a.name}>
                  {(a.id===user?.id?profile?.avatar_url||a.avatar:a.avatar)?<img src={a.id===user?.id?profile?.avatar_url||a.avatar:a.avatar} alt=""/>:<User size={31}/>}
                </button>
                <span className="rivyza-account-name">{a.id===user?.id?(profile?.display_name||profile?.username||a.name):a.name}</span>
                {a.id===user?.id?<small className="rivyza-account-active">{t("✓ Activa")}</small>:<button className="rivyza-account-remove" type="button" onClick={()=>{if(window.confirm(t("¿Quitar esta cuenta guardada del dispositivo?")))removeSavedAccount(a);}}>{t("Quitar")}</button>}
              </div>)}
              <div className="rivyza-account-tile"><button type="button" className="rivyza-account-avatar-button rivyza-account-add" onClick={addSavedAccount} disabled={accountBusy||savedAccounts.length>=5} aria-label={t("Agregar otra cuenta")}><Plus size={32}/></button><span className="rivyza-account-name">{t("Agregar cuenta")}</span></div>
            </div>
            <p className="rivyza-account-hint">{uiText(appLanguage,"Hasta 5 cuentas en este dispositivo. Si una sesión caduca, tendrás que iniciar sesión de nuevo.","Up to 5 accounts on this device. If a session expires, sign in again.")}</p>
            {accountError&&<p role="alert" className="rivyza-privacy-error">{t(accountError)}</p>}
          </div></div></div>}

      <header className={"profile-topbar compact rv-own-topbar"+(profileCoverEnabled?" rv-cover-topbar":"")+(!coverPencilVisible?" rv-profile-scrolled":"")}>
        {profileCoverEnabled&&coverPencilVisible?<button className="profile-back" data-rv-cover-toolbar-edit aria-label={uiText(appLanguage,"Editar fondo","Edit background")} onClick={()=>window.dispatchEvent(new Event("rivyza-edit-profile-cover"))}><svg viewBox="0 0 48 48" width="32" height="32" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#13132388" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M14 34 L17 25 L30 12 L36 18 L23 31 Z" fill="none" stroke="#bc83ff" strokeWidth="2.5" strokeLinejoin="round"/><path d="M26 16 L32 22" stroke="#20d9ff" strokeWidth="2"/></svg></button>:<span/>}
        <span/>
        <button className="profile-menu" onClick={()=>setView("socialSettings")} aria-label={t("Configuración")}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="url(#rivyza-profile-gear-gradient)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><defs><linearGradient id="rivyza-profile-gear-gradient" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stopColor="#00cfff"/><stop offset="50%" stopColor="#8265ff"/><stop offset="100%" stopColor="#ff269d"/></linearGradient></defs><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.09a2 2 0 0 1-1-1.74v-.51a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg></button>
      </header>

      <section className="profile-hero compact-profile">
<RivyzaProfileCover supabase={supabase} userId={user.id} own={true} lang={appLanguage} enabled={profileCoverEnabled}/>
        <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto",columnGap:12,rowGap:10,alignItems:"center"}}>
        <div className="profile-heading-row" style={{display:"contents"}}> 
          <div className="profile-heading-copy">
            <h1 style={{textAlign:"left",alignSelf:"flex-start",marginLeft:0,marginRight:0,width:"100%",position:"static",transform:"none",inset:"auto",padding:0,boxSizing:"border-box"}}>{profile?.display_name||"DJ Plus"} <button type="button" aria-label={uiText(appLanguage,"Cambiar de cuenta","Switch account")} onClick={()=>{setSettingsSheet("Cambiar de cuenta");}} style={{display:"inline-flex",alignItems:"center",verticalAlign:"middle",background:"transparent",border:0,color:"inherit",fontSize:18,padding:"2px 6px",cursor:"pointer"}}>⌄</button></h1>
            <div className="public-handle">@{profile?.username||"DJPLUS"}</div>
            {profile?.show_country && profile?.country_code && (
              <div className="profile-country">
                <img
                  className="profile-country-flag-img"
                  src={`https://flagcdn.com/28x21/${profile.country_code.toLowerCase()}.png`}
                  srcSet={`https://flagcdn.com/56x42/${profile.country_code.toLowerCase()}.png 2x`}
                  width="28"
                  height="21"
                  alt=""
                  loading="lazy"
                />
                <span className="profile-country-name">
                  {regionNames.of(profile.country_code) || profile.country_name || profile.country_code}
                </span>
              </div>
            )}
          </div>

          <div className="profile-photo-edit-wrap">
            {profile?.avatar_url
              ? <img className="public-profile-photo" src={profile.avatar_url} alt={profile.display_name} decoding="async"/>
              : <div className="public-profile-photo fallback">{(profile?.display_name?.[0]||"R").toUpperCase()}</div>
            }
            <label className="avatar-plus">
              <Plus size={19}/>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPickPhoto} hidden/>
            </label>
          </div>
        </div>

        <div className="profile-stats compact-stats" style={{gridColumn:1,margin:0,alignSelf:"end",minWidth:0}}> 
          <button onClick={()=>openSocialList(user.id,"following")}><strong>{ownFollowingCount}</strong><span>{t("Siguiendo")}</span></button>
          <button onClick={()=>openSocialList(user.id,"followers")}><strong>{ownFollowersCount}</strong><span>{t("Seguidores")}</span></button>
          <button><strong>{ownLikesCount}</strong><span>{uiText(appLanguage,"Me gusta","Likes")}</span></button>
        </div>
          {!profileFromLive&&<button type="button" onClick={()=>openLiveCreator(false,true)} aria-label={uiText(appLanguage,"Crear LIVE","Go LIVE")} style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,gridColumn:2,justifySelf:"center",alignSelf:"end",minWidth:0,padding:0,background:"transparent",border:0,color:"#ff397c"}}><span style={{display:"grid",placeItems:"center",width:30,height:26,borderRadius:9,background:"linear-gradient(135deg,#ff397c,#ed174c)",color:"white"}}><Radio size={19}/></span><span style={{fontSize:"inherit",fontWeight:600,whiteSpace:"nowrap",color:"#ff397c"}}>{uiText(appLanguage,"Crear LIVE","Go LIVE")}</span></button>}
        </div>

        {profile?.bio && <p className="public-bio">{profile.bio}</p>}

        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}><div style={{flex:1,minWidth:0}}><div className="profile-links-stack" style={{display:"flex",flexDirection:"column",gap:9,alignItems:"flex-start",width:"100%",maxWidth:140}}>
          {profile?.website_url && <a href={profile.website_url} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:6,width:"100%",minWidth:0,maxWidth:"100%",boxSizing:"border-box",height:32,minHeight:32,padding:"4px 7px",borderRadius:8,border:"1px solid #61caff55",background:"linear-gradient(115deg,#61caff18,#11101d 72%)",color:"#61caff",boxShadow:"inset 0 1px 0 #ffffff0c,0 2px 9px #61caff0d",textDecoration:"none",fontSize:12,fontWeight:600}}><LinkIcon size={16}/><span>{t("Sitio web")}</span><span aria-hidden="true" style={{marginLeft:"auto",fontSize:15,opacity:.75}}>↗</span></a>}
          {profile?.youtube_url && <a href={profile.youtube_url} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:6,width:"100%",minWidth:0,maxWidth:"100%",boxSizing:"border-box",height:32,minHeight:32,padding:"4px 7px",borderRadius:8,border:"1px solid #ff597a55",background:"linear-gradient(115deg,#ff597a18,#11101d 72%)",color:"#ff597a",boxShadow:"inset 0 1px 0 #ffffff0c,0 2px 9px #ff597a0d",textDecoration:"none",fontSize:12,fontWeight:600}}><Youtube size={16}/><span>YouTube</span><span aria-hidden="true" style={{marginLeft:"auto",fontSize:15,opacity:.75}}>↗</span></a>}
          {profile?.instagram_url && <a href={profile.instagram_url} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:6,width:"100%",minWidth:0,maxWidth:"100%",boxSizing:"border-box",height:32,minHeight:32,padding:"4px 7px",borderRadius:8,border:"1px solid #e88bff55",background:"linear-gradient(115deg,#e88bff18,#11101d 72%)",color:"#e88bff",boxShadow:"inset 0 1px 0 #ffffff0c,0 2px 9px #e88bff0d",textDecoration:"none",fontSize:12,fontWeight:600}}><Instagram size={16}/><span>Instagram</span><span aria-hidden="true" style={{marginLeft:"auto",fontSize:15,opacity:.75}}>↗</span></a>}
          {profile?.facebook_url && <a href={profile.facebook_url} target="_blank" rel="noreferrer" style={{display:"flex",alignItems:"center",gap:6,width:"100%",minWidth:0,maxWidth:"100%",boxSizing:"border-box",height:32,minHeight:32,padding:"4px 7px",borderRadius:8,border:"1px solid #80aaff55",background:"linear-gradient(115deg,#80aaff18,#11101d 72%)",color:"#80aaff",boxShadow:"inset 0 1px 0 #ffffff0c,0 2px 9px #80aaff0d",textDecoration:"none",fontSize:12,fontWeight:600}}><Facebook size={16}/><span>Facebook</span><span aria-hidden="true" style={{marginLeft:"auto",fontSize:15,opacity:.75}}>↗</span></a>}
        </div></div><RivyzaChristmas lang={appLanguage} own={true} userId={user.id} supabase={supabase}/><RivyzaProfileAchievements lang={appLanguage} own={true} userId={user.id} supabase={supabase}/></div>

        <button className="edit-profile-main-btn" data-rv-christmas-end onClick={()=>setView("profile")}>{t("Editar perfil")}</button>
        <FanClub supabase={supabase} userId={user?.id} creatorId={user?.id} lang={appLanguage} privateAccount={privateAccount}/>
        {!profileFromLive&&user?.id&&<button className="edit-profile-main-btn" style={{marginTop:8,border:"1px solid #9670f8",color:"#bba5ff"}} onClick={()=>setView("creatorStudio")}>RIVYZA Studio</button>}
      </section>

      <section className="profile-content-section">
        <div className="profile-content-tabs two-tabs" style={{gridTemplateColumns:"repeat(3,minmax(0,1fr))"}}>
          <button className={profileTab==="posts"?"active":""} onClick={()=>setProfileTab("posts")}>
            <Grid3X3 size={20}/>
          </button>
          <button className={profileTab==="likes"?"active":""} onClick={()=>setProfileTab("likes")}>
            <Heart size={20}/>
          </button>
          <button type="button" aria-label={uiText(appLanguage,"Favoritos","Favorites")} className={profileTab==="favorites"?"active":""} onClick={()=>setProfileTab("favorites")}><Bookmark size={20}/></button>
        </div>

        {profileTab==="posts" ? (
          <div className="posts-grid">
            {profilePosts.length > 0 ? (
              profilePosts.map((post)=>(
                <div
                  className="profile-post-card"
                  style={{position:"relative"}}
                  key={post.id}
                  onClick={()=>openPost(post)}
                >
                  {post.media_type==="photo" ? (
                    <img src={post.media_path} alt={post.caption||t("Publicación")}/>
                  ) : (
                    <ProfileBoomerang src={post.media_path}/>
                  )}

                  {profileLikeBadge(post)}
                  {post.pinned_position && (
                    <span className="post-pin">📌</span>
                  )}
                </div>
              ))
            ) : (
              <div className="empty-grid-card first">
                {t("Tus fotos y videos aparecerán aquí")}
              </div>
            )}
          </div>
        ) : (
          profileTab==="favorites" ? <section className="rivyza-liked-private"><div className="rivyza-liked-heading"><Bookmark size={19}/><strong>{uiText(appLanguage,"Mis favoritos","My favorites")}</strong><span>{favoritesPrivacy.value==="everyone"?t("Todos"):favoritesPrivacy.value==="friends"?(uiText(appLanguage,"Mis amigos","My friends")):"🔒 "+t("Solo yo")}</span></div>{favoriteError?<p className="rivyza-liked-note">{favoriteError}</p>:favoriteLoading||!favoriteState.ready?<p className="rivyza-liked-note">{uiText(appLanguage,"Cargando…","Loading…")}</p>:favoritePosts.length===0?<p className="rivyza-liked-note">{uiText(appLanguage,"Todavía no tienes publicaciones guardadas.","No saved posts yet.")}</p>:<div className="posts-grid">{favoritePosts.filter(post=>favoriteIds.includes(post.id)).map(post=><button type="button" className="profile-post-card rivyza-liked-post" key={post.id} onClick={()=>openPost(post)}>{post.media_type==="photo"?<img src={post.media_path} alt={post.caption||t("Publicación")}/>:<video src={`${post.media_path}#t=0.1`} muted playsInline preload="metadata"/>}</button>)}</div>}</section> : <section className="rivyza-liked-private">
            <div className="rivyza-liked-heading"><Heart size={19}/><strong>{t("Mis me gusta")}</strong><span>{likesPrivacy==="only_me"?"🔒 "+t("Solo yo"):likesPrivacy==="friends"?t("Amigos"):t("Todos")}</span></div>
            <p className="rivyza-liked-note">{likesPrivacy==="only_me"?t("Solo tú puedes ver las publicaciones a las que les has dado like."):likesPrivacy==="friends"?t("Solo mis amigos pueden ver las publicaciones que me gustan."):t("Cualquier usuario puede ver las publicaciones que me gustan.")}</p>
            {likedPostsLoading?<p className="rivyza-liked-note">{t("Cargando tus me gusta…")}</p>:likedPostsError?<p className="rivyza-liked-note">{t(likedPostsError)}</p>:likedPosts.length===0?<p className="rivyza-liked-note">{t("Aún no has dado me gusta a ninguna publicación.")}</p>:<div className="posts-grid">{likedPosts.map(post=><button type="button" className="profile-post-card rivyza-liked-post" key={post.id} onClick={()=>openPost(post)}>{post.media_type==="photo"?<img src={post.media_path} alt={post.caption||t("Publicación")}/>:<video src={`${post.media_path}#t=0.1`} muted playsInline preload="metadata"/>}</button>)}</div>}
          </section>
        )}
      </section>

      {selectedPost && (
        <div className="post-detail-overlay">
          <header className="post-detail-topbar">
            <button type="button" onClick={()=>{if(postOpenedFromAlert)closeNotificationPost();else{setSelectedPost(null);setPostMenuOpen(false);}}} aria-label={t("Volver")}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>
            <strong>{t("Publicación")}</strong>
            <button type="button" onClick={()=>setPostMenuOpen(v=>!v)} aria-label={t("Opciones")}><MoreHorizontal size={25}/></button>
          </header>

          <div
            className="post-detail-media post-swipe-viewer"
            onTouchStart={handlePostTouchStart}
            onTouchEnd={handlePostTouchEnd}
            onWheel={handlePostWheel}
          >

      <style>{` 
        .post-swipe-viewer {position:relative;overflow:hidden;touch-action:pan-y;}
        .rz-profile-swipe-current,.rz-profile-swipe-new,.rz-profile-swipe-old {position:absolute;inset:0;width:100%;height:100%;}
        .rz-profile-swipe-current>div,.rz-profile-swipe-new>div {width:100%;height:100%;}
        .rz-profile-swipe-old {z-index:2;pointer-events:none;animation:rzSwipeOut .28s ease-out both;}
        .rz-profile-swipe-new {z-index:1;animation:rzSwipeIn .28s ease-out both;}
        .rz-profile-swipe-old img,.rz-profile-swipe-old video {width:100%;height:100%;object-fit:contain;}
        .rz-profile-swipe-old.rz-swipe-down {--rz-dir:1;}
        .rz-profile-swipe-new.rz-swipe-down {--rz-dir:1;}
        .rz-profile-swipe-old.rz-swipe-up,.rz-profile-swipe-new.rz-swipe-up {--rz-dir:-1;}
        @keyframes rzSwipeOut {from {transform:translateY(0)} to {transform:translateY(calc(var(--rz-dir) * 100%))}}
        @keyframes rzSwipeIn {from {transform:translateY(calc(var(--rz-dir) * -100%))} to {transform:translateY(0)}}
        @media(prefers-reduced-motion:reduce){.rz-profile-swipe-old,.rz-profile-swipe-new{animation:none}}
      `}</style>
            {postSwipeTransition && <div className={`rz-profile-swipe-old ${postSwipeTransition.direction>0?'rz-swipe-up':'rz-swipe-down'}`} aria-hidden="true">
              {postSwipeTransition.outgoing.media_type==="video"?<video src={postSwipeTransition.outgoing.media_path} poster={postSwipeTransition.outgoing.thumbnail_url||postSwipeTransition.outgoing.poster_url} muted playsInline preload="none"/>:<img src={postSwipeTransition.outgoing.media_path} alt=""/>}
            </div>}
            <div key={selectedPost.id} className={postSwipeTransition?`rz-profile-swipe-new ${postSwipeTransition.direction>0?'rz-swipe-up':'rz-swipe-down'}`:'rz-profile-swipe-current'}>
              <PostMusicMedia lang={appLanguage} post={selectedPost} detail videoRef={postViewerVideoRef} onDoubleLike={()=>{if(!postLiked&&!feedLikeBusyRef.current)togglePostLike();}}/>
            </div>
            <RIVYZAWatermark post={selectedPost}/>
          </div>

          <div className="post-detail-info">
            {selectedPost.caption && <p className="post-detail-caption">{renderMentionText(selectedPost.caption)}</p>}
            <ReactionSourceLink supabase={supabase} userId={user?.id} post={selectedPost} lang={appLanguage} onOpen={source=>window.location.assign("/?post="+encodeURIComponent(source.id))}/>
            <div className="post-public-stamp" data-rivyza-stamp="v13.6">
              {t("Publicado ·")} {formatPostDate(selectedPost.created_at)}
            </div>
            <div className="post-detail-actions">
              <button type="button" className={postLiked?"liked":""} onClick={togglePostLike}><Heart size={23} fill={postLiked?"currentColor":"none"}/><span>{Number(postLikeCount||0).toLocaleString("en-US")}</span></button>
              {selectedPost.user_id===user?.id && postLikeCount>0 && <button type="button" className="who-liked-btn" onClick={openPostLikers}>{uiText(appLanguage,"Ver quién dio like","See who liked")}</button>}
              <button type="button" onClick={()=>openComments(selectedPost)}><MessageCircle size={23}/><span>{postCommentCount}</span></button>
              {favoriteButton(selectedPost,true)}
              <button type="button" onClick={()=>openShare(selectedPost)}><Share2 size={23}/><span>{t("Compartir")}</span></button>
            </div>
            {postActionMessage && <div className="post-action-message">{t(postActionMessage)}</div>}
          </div>

          {postMenuOpen && (
            <div className="post-menu-backdrop" onClick={()=>setPostMenuOpen(false)}>
              <div className="post-menu-sheet" onClick={e=>e.stopPropagation()}>
                <button type="button" onClick={()=>openShare(selectedPost)}><Share2 size={20}/>{uiText(appLanguage,"Compartir en RIVYZA","Share on RIVYZA")}</button>
                <button type="button" onClick={copyPostLink}><LinkIcon size={20}/>{uiText(appLanguage,"Copiar enlace","Copy link")}</button>
                {selectedPost?.user_id!==user?.id&&<button type="button" onClick={()=>startReport("post",selectedPost.id)}><ShieldCheck size={20}/>{uiText(appLanguage,"Reportar publicación","Report post")}</button>}
                {selectedPost.user_id===user?.id && <>
                  <button type="button" onClick={()=>setPostPin(1)}>{uiText(appLanguage,"📌 Fijar en posición 1","📌 Pin to position 1")}</button>
                  <button type="button" onClick={()=>setPostPin(2)}>{uiText(appLanguage,"📌 Fijar en posición 2","📌 Pin to position 2")}</button>
                  {selectedPost.pinned_position && <button type="button" onClick={()=>setPostPin(null)}>{uiText(appLanguage,"Quitar de fijadas","Unpin post")}</button>}
                  <button type="button" className="danger" onClick={()=>{setPostMenuOpen(false);setDeleteConfirmOpen(true);}}>{uiText(appLanguage,"🗑️ Eliminar publicación","🗑️ Delete post")}</button>
                </>}
                <button type="button" onClick={()=>setPostMenuOpen(false)}>{t("Cancelar")}</button>
              </div>
            </div>
          )}

      {reportTarget&&<div className="post-menu-backdrop" style={{zIndex:10000}} onClick={()=>setReportTarget(null)}><div className="post-menu-sheet rivyza-report-sheet" onClick={e=>e.stopPropagation()}><h3>{t("Reportar contenido")}</h3><p>{uiText(appLanguage,"Elige el motivo. Tu identidad no se mostrará al usuario reportado.","Choose a reason. Your identity will not be shown to the reported user.")}</p><select aria-label={t("Motivo del reporte")} value={reportReason} onChange={e=>setReportReason(e.target.value)}>{[["harassment","Acoso o insultos"],["threats","Amenazas"],["child_safety","Explotación o riesgo sexual de menores"],["sexual","Contenido sexual inapropiado"],["violence","Violencia"],["hate","Discriminación u odio"],["spam","Spam o estafa"],["privacy","Violación de privacidad"],["other","Otro"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><textarea aria-label={t("Detalles opcionales")} placeholder={t("Detalles (opcional)")} maxLength={1000} value={reportDetails} onChange={e=>setReportDetails(e.target.value)}/>{reportFeedback&&<p role="alert">{reportFeedback}</p>}<button type="button" disabled={reportBusy} onClick={submitReport}>{reportBusy?t("Enviando..."):t("Enviar reporte")}</button><button type="button" onClick={()=>setReportTarget(null)}>{t("Cancelar")}</button></div></div>}
          {deleteConfirmOpen && (
            <div className="post-menu-backdrop delete-confirm-backdrop" onClick={()=>setDeleteConfirmOpen(false)}>
              <div className="delete-confirm-card" onClick={e=>e.stopPropagation()}>
                <strong>{uiText(appLanguage,"¿Eliminar esta publicación?","Delete this post?")}</strong>
                <p>{uiText(appLanguage,"Esta acción no se puede deshacer.","This action cannot be undone.")}</p>
                <div className="delete-confirm-actions">
                  <button type="button" onClick={()=>setDeleteConfirmOpen(false)}>{t("Cancelar")}</button>
                  <button type="button" className="danger" onClick={async()=>{setDeleteConfirmOpen(false);await deleteSelectedPost();}}>{t("Eliminar")}</button>
                </div>
              </div>
            </div>
          )}

          {commentsOpen && renderCommentsSheet()}
        </div>
      )}

      {socialListOpen && (
        <div className="social-list-overlay">
          <div className="social-list-panel">
            <header className="social-list-header">
              <button type="button" onClick={()=>setSocialListOpen(false)}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>
              <strong>{socialListTitle}</strong><span></span>
            </header>
            <div className="social-list-body">
              {socialListLoading && <p className="social-list-empty">{t("Cargando...")}</p>}
              {!socialListLoading && !socialListRows.length && <p className="social-list-empty">{uiText(appLanguage,"Todavía no hay usuarios aquí.","No users here yet.")}</p>}
              {socialListRows.map(person=>(
                <div className="social-person-row" key={person.id}>
                  <button className="people-result social-person-open" onClick={()=>{setSocialListOpen(false);openUserProfile(person);}}>
                    <span className="rivyza-list-avatar rivyza-presence-anchor">{person.avatar_url?<img src={person.avatar_url} alt={person.display_name||person.username} decoding="async"/>:<span className="people-result-fallback">{(person.display_name?.[0]||person.username?.[0]||"R").toUpperCase()}</span>}{onlineDot(person.id)}</span>
                    <span className="people-result-copy">
                      <strong>{person.display_name||person.username||t("Usuario")}</strong>
                      <small>@{person.username||t("usuario")}</small>
                      {person.id!==user?.id && <em className={`follow-back-label ${person.follows_me?"follows-me":""}`}>{person.follows_me?t("Te sigue"):t("No te sigue")}</em>}
                    </span>
                  </button>
                  {person.id!==user?.id && person.i_follow && (
                    <button type="button" className="list-following-btn" onClick={()=>unfollowFromList(person)}>{t("Siguiendo")}</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {likersOpen && (
        <div className="social-list-overlay likers-overlay">
          <div className="social-list-panel">
            <header className="social-list-header">
              <button type="button" onClick={()=>setLikersOpen(false)}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>
              <strong>{uiText(appLanguage,"Likes de esta publicación","Post likes")}</strong><span></span>
            </header>
            <div className="social-list-body">
              {likersLoading && <p className="social-list-empty">{t("Cargando...")}</p>}
              {!likersLoading && !likersRows.length && <p className="social-list-empty">{uiText(appLanguage,"Todavía nadie ha dado like.","No likes yet.")}</p>}
              {likersRows.map(person=>(
                <button className="people-result liker-person" key={person.id} onClick={()=>{setLikersOpen(false);openUserProfile(person);}}>
                  <span className="rivyza-list-avatar rivyza-presence-anchor">{person.avatar_url?<img src={person.avatar_url} alt={person.display_name||person.username} decoding="async"/>:<span className="people-result-fallback">{(person.display_name?.[0]||person.username?.[0]||"R").toUpperCase()}</span>}{onlineDot(person.id)}</span>
                  <span className="people-result-copy"><strong>{person.display_name||person.username||t("Usuario")}</strong><small>@{person.username||t("usuario")}</small></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="bottom-nav">
        <button onClick={goHomeTop}><Home/><span>{t("Inicio")}</span></button>
        <button onClick={()=>{setUploadOpen(false);setView("friends");changeFeedTab("friends");}}><AmigosIcon/><span>{t("Amigos")}</span></button>
        <button className="plus-btn" onClick={()=>{setUploadOpen(true);setUploadType("photo");setCameraMode("photo");resetUpload();}}><Plus/></button>
        <button onClick={openSocialAlerts}><Bell/><span>{t("Alertas")}</span>{totalAlertUnread>0&&<b className="social-badge">{totalAlertUnread>99?"99+":totalAlertUnread}</b>}</button>
        <button className="active"><User/><span>{t("Perfil")}</span></button>
      </nav>

      
      {renderUploadModal()}

      {cropOpen&&<div className="crop-modal">
        <div className="crop-card">
          <div className="crop-header">
            <strong>{t("Ajusta tu foto")}</strong>
            <button onClick={()=>setCropOpen(false)}><X/></button>
          </div>
          <div className="crop-area">
            <Cropper
              image={cropSrc}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          </div>
          <div className="crop-controls">
            <span>{uiText(appLanguage,"Zoom","Zoom")}</span>
            <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e)=>setZoom(Number(e.target.value))}/>
          </div>
          <button className="save-profile-btn" onClick={uploadAvatar} disabled={uploadingAvatar}>
            <Check size={18}/>
            {uploadingAvatar?t("Guardando foto…"):t("Usar esta foto")}
          </button>
        </div>
      </div>}
      {/* El perfil propio también debe montar el mismo menú Compartir de Para ti. */}
      {renderShareSheet()}
    </main>;;

  if(view==="obsPilot") return <ObsPilot language={appLanguage} supabase={supabase} onExit={()=>setView("livePreview")}/>;
  if((view==="obsViewer" || view==="liveStudio" || profileFromLive) && selectedLiveRoom?.startsWith('obs-'))return <ObsViewer lang={appLanguage} hostId={selectedLiveRoom.slice(4)} supabase={supabase} onExit={()=>{setProfileFromLive(false);setSelectedLiveRoom(null);setView('home');}}/>;
  if(!selectedLiveRoom?.startsWith("obs-") && (view==="liveStudio" || (profileFromLive && (view==="otherProfile" || view==="publicProfile")))){
    const showingProfile=profileFromLive && (view==="publicProfile" || (view==="otherProfile" && viewedProfile));
    return <>
      <div style={showingProfile?{position:'fixed',inset:0,visibility:'hidden',pointerEvents:'none'}:undefined}>
        <LiveRoom language={appLanguage} launchCategory={liveLaunchCategory} key={selectedLiveRoom || (liveLaunchCategory==='dj'?'dj-lobby':'lobby')} initialRoomId={selectedLiveRoom} supabase={supabase} user={user}
          onViewProfile={openProfileFromLive}
          onExit={()=>{if(liveExitHandledRef.current)return;liveExitHandledRef.current=true;const backToProfile=liveReturnToProfileRef.current,backToDj=liveReturnToDjRef.current;liveReturnToDjRef.current=false;setLiveLaunchCategory(null);setProfileFromLive(false);setSelectedLiveRoom(null);if(backToDj){setConnectionsTab('dj');setConnectionsSearch('');setView('connections');}else if(backToProfile){setView('publicProfile');}else{setView('home');changeFeedTab('forYou');}}} />
      </div>
      {showingProfile && <div style={{position:'fixed',inset:0,zIndex:2147483001,overflowY:'auto',background:'#000'}}>{view==="publicProfile" ? renderOwnOriginalProfile() : renderExistingProfile()}</div>}
    </>;
  }
  if(view==="control")return <Control language={appLanguage} onExit={()=>{setProfileFromControl(false);setView("publicProfile");}} onOpenProfile={async id=>{const {data,error}=await supabase.from("profiles").select("*").eq("id",id).maybeSingle();if(!error&&data){setProfileFromControl(true);await openUserProfile(data);}}}/>;
  if(view==="otherProfile" && viewedProfile){return renderExistingProfile();}
  if(view==="livePreview"){
    return <main className="live-preview-shell">
      <header className="live-preview-header" style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) auto minmax(0,1fr)",alignItems:"center",gap:6,boxSizing:"border-box"}}>
        <button className="live-preview-back" style={{position:"static",justifySelf:"start"}} onClick={()=>{setView("home");changeFeedTab("forYou");}} aria-label={t("Volver")}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>
        <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:6,minWidth:0}}><strong style={{position:"static",transform:"none"}}>LIVE</strong><LiveEvents db={supabase} userId={user?.id} lang={appLanguage}/></div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:6,minWidth:0}}>
          <button type="button" aria-label="OBS" onClick={()=>setView("obsPilot")} style={{position:"static",flexShrink:0,background:"#111827",color:"#8edcff",border:"1px solid #38bdf8",borderRadius:8,padding:"7px 8px",fontSize:12,fontWeight:700,lineHeight:1,whiteSpace:"nowrap"}}>OBS</button>
          <button type="button" className="rivyza-start-live" aria-label={uiText(appLanguage,"Iniciar LIVE","Go LIVE")} title={uiText(appLanguage,"Iniciar LIVE","Go LIVE")} style={{position:"static",flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",width:36,height:32,minWidth:0,padding:0,borderRadius:9}} onClick={()=>openLiveCreator()}><Radio size={19}/></button>
        </div>
      </header>

      <div className="live-following-strip" aria-label={t("Amigos en vivo")}>
        {discoverLiveRooms.filter(room=>liveFriendIds.includes(room.host_id)).map(room=><button type="button" key={room.id} className="rivyza-live-friend" onClick={()=>{enterLiveById(room.id);}} aria-label={uiTemplate(appLanguage,"Entrar al LIVE de {name}","Join {name}’s LIVE",{name:isolateUserText(room.host_name)})}>
          <span className="rivyza-live-friend-ring">{room.host_avatar?<img src={room.host_avatar} alt=""/>:<span>{(room.host_name||'U').slice(0,1).toUpperCase()}</span>}</span>
          <span className="rivyza-live-friend-name">{room.host_name||t("Usuario")}</span>
        </button>)}
        {!discoverLiveRooms.some(room=>liveFriendIds.includes(room.host_id))&&<span className="live-following-empty">{uiText(appLanguage,"Tus amigos no están en vivo ahora","Your friends are not live right now")}</span>}
      </div>
      <section className="live-discovery-feed" aria-label={t("Vistas previas de LIVE")} onScroll={e=>{
        const h=e.currentTarget.clientHeight||1;
        const next=Math.round(e.currentTarget.scrollTop/h);
        if(next!==activeLivePreview)setActiveLivePreview(next);
      }}>
        {discoverLiveError&&<div className="live-preview-card live-preview-empty-card"><p role="alert">{discoverLiveError}</p></div>}
        {!discoverLiveError&&discoverLiveRooms.length===0&&<div className="live-preview-card live-preview-empty-card"><div className="live-preview-empty-copy"><button type="button" className="live-preview-create-cta" onClick={()=>openLiveCreator()}><Radio size={21} strokeWidth={2.5} aria-hidden="true"/><span>{uiText(appLanguage,"Crea tu LIVE ahora","Go LIVE")}</span></button><h2>{t("No hay transmisiones ahora")}</h2><p>{uiText(appLanguage,"Cuando alguien comience un LIVE, podrás verlo aquí.","When someone starts a LIVE, you can watch it here.")}</p></div></div>}
        {discoverLiveRooms.map((room,index)=><div key={room.id} className="live-preview-card">
          {index===activeLivePreview&&(room.obs?<ObsViewer lang={appLanguage} key={room.id} hostId={room.host_id} supabase={supabase} inline audible/>:<LivePreviewPlayer lang={appLanguage} key={room.id} roomId={room.id} supabase={supabase} hostId={room.host_id} hostAvatar={room.host_avatar} hostName={room.host_name}/>)}
          <button type="button" className="rivyza-live-preview-enter" onClick={()=>{enterLiveById(room.id);}} aria-label={uiTemplate(appLanguage,"Entrar al LIVE de {name}","Join {name}’s LIVE",{name:isolateUserText(room.host_name)})}>
            <span className="rivyza-live-preview-host">{room.host_avatar&&<img src={room.host_avatar} alt=""/>}<strong>{room.host_name||t("Usuario RIVYZA")}</strong><em>● LIVE</em></span>
            <span className="rivyza-live-preview-entry">{t("Toca para entrar al LIVE")}</span>
          </button>
          {index===activeLivePreview&&livePreviewInvite&&<button type="button" className="rivyza-live-preview-invite" onClick={()=>{enterLiveById(room.id);}}>{t("¿Quieres entrar al LIVE de")} {room.host_name||t("este usuario")}{t("? Entrar")}</button>}
        </div>)}
      </section>
      <nav className="bottom-nav live-preview-bottom-nav">
        <button onClick={goHomeTop}><Home/><span>{t("Inicio")}</span></button>
        <button onClick={()=>{setView("friends");changeFeedTab("friends");}}><AmigosIcon/><span>{t("Amigos")}</span></button>
        <button className="plus-btn" onClick={()=>{setUploadOpen(true);setUploadType("photo");setCameraMode("photo");resetUpload();}}><Plus/></button>
        <button onClick={openSocialAlerts}><Bell/><span>{t("Alertas")}</span>{totalAlertUnread>0&&<b className="social-badge">{totalAlertUnread>99?"99+":totalAlertUnread}</b>}</button>
        <button onClick={()=>{setViewedProfile(null);setView("publicProfile");}}><User/><span>{t("Perfil")}</span></button>
      </nav>
      {renderUploadModal()}
      {renderShareSheet()}
    </main>;
  }

  if(view==="connections"){
    const activeConnectionsTab=connectionsTab==="all"&&!canCommunity?"mine":connectionsTab;
    const matches=(activeConnectionsTab==="mine"?connectionsRows:activeConnectionsTab==="all"&&canCommunity?communityRows:[]).filter(p=>(`${p.display_name||""} ${p.username||""}`).toLowerCase().includes(connectionsSearch.toLowerCase()));
    return <main className="feed-shell connections-screen" style={{display:"flex",flexDirection:"column",height:"100dvh",minHeight:"100dvh",overflow:"hidden",paddingBottom:0}}>
      <header className="connections-header"><button type="button" onClick={()=>{setView("home");changeFeedTab("forYou");}} aria-label={t("Volver")}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button><h1>{activeConnectionsTab==="dj"?"DJ LIVE":activeConnectionsTab==="all"&&canCommunity?t("Comunidad"):t("Conexiones")}</h1><span></span></header>
      <div className="rivyza-community-tabs"><button type="button" className={activeConnectionsTab==="mine"?"active":""} onClick={()=>{setConnectionsTab("mine");setConnectionsSearch("");}}>{t("Conexiones")}</button><button type="button" className={activeConnectionsTab==="dj"?"active":""} onClick={()=>{setConnectionsTab("dj");setConnectionsSearch("");}}>🎧 DJ LIVE</button>{canCommunity&&<button type="button" className={activeConnectionsTab==="all"?"active":""} onClick={()=>{setConnectionsTab("all");setConnectionsSearch("");loadCommunity();}}>{t("Comunidad")} 🔒</button>}</div>
      <div className="connections-search"><Search size={18}/><input value={connectionsSearch} onChange={e=>setConnectionsSearch(e.target.value)} placeholder={activeConnectionsTab==="dj"?(uiText(appLanguage,"Buscar DJs","Search DJs")):activeConnectionsTab==="mine"?(uiText(appLanguage,"Buscar conexiones","Search connections")):(uiText(appLanguage,"Buscar usuarios registrados","Search registered users"))} aria-label={t("Buscar usuarios")}/></div>
      {activeConnectionsTab!=="dj"&&<p className="connections-hint">{activeConnectionsTab==="mine"?(uiText(appLanguage,"Amigos, personas que sigues y personas que te siguen.","Friends, accounts you follow and followers.")):(uiText(appLanguage,"Directorio privado del administrador.","Private administrator directory."))}</p>}
      {activeConnectionsTab==="dj"?<DjLiveDirectory rooms={discoverLiveRooms} query={connectionsSearch} lang={appLanguage} viewer={user?.id} onEnter={enterLiveById} onStartDj={()=>openLiveCreator(false,false,'dj')}/>:<section className="connections-list" style={{flex:"1 1 auto",minHeight:0,overflowY:"auto",overscrollBehavior:"contain",WebkitOverflowScrolling:"touch",paddingBottom:"110px"}}>
        {(activeConnectionsTab==="mine"?connectionsLoading:communityLoading)&&<p className="connections-empty">{uiText(appLanguage,"Cargando usuarios…","Loading users…")}</p>}
        {!(activeConnectionsTab==="mine"?connectionsLoading:communityLoading)&&!matches.length&&<p className="connections-empty">{uiText(appLanguage,"No hay usuarios para mostrar.","No users to show.")}</p>}
        {matches.map(person=><div className="connections-person" key={person.id}>
          <button type="button" className="connections-identity" onClick={()=>openUserProfile(person)}>
            <span className="rivyza-presence-avatar">{person.avatar_url?<img src={person.avatar_url} alt="" decoding="async"/>:<span className="connections-fallback">{(person.display_name||person.username||"R").slice(0,1).toUpperCase()}</span>}{onlineDot(person.id)}</span>
            <span className="connections-names"><strong>{person.display_name||person.username||t("Usuario")}</strong><small>@{person.username||t("usuario")}</small></span>
          </button>
          {person.i_follow&&person.follows_me?<span className="connections-friends">{t("Amigos")}</span>:person.i_follow?<span className="connections-following">{t("Siguiendo")}</span>:<div className="connections-follow-back">{person.follows_me&&<small>{t("Te sigue")}</small>}<button type="button" onClick={()=>followFromConnections(person)}>{t("Seguir")}</button></div>}
        </div>)}
      </section>}
      <nav className="bottom-nav"><button onClick={goHomeTop}><Home/><span>{t("Inicio")}</span></button><button onClick={()=>{setView("friends");changeFeedTab("friends");}}><AmigosIcon/><span>{t("Amigos")}</span></button><button className="plus-btn" onClick={()=>{setView("home");setUploadOpen(true);setUploadType("photo");setCameraMode("photo");resetUpload();}}><Plus/></button><button onClick={openSocialAlerts}><Bell/><span>{t("Alertas")}</span>{totalAlertUnread>0&&<b className="social-badge">{totalAlertUnread>99?"99+":totalAlertUnread}</b>}</button><button onClick={()=>{setViewedProfile(null);setView("publicProfile");}}><User/><span>{t("Perfil")}</span></button></nav>
    </main>;
  }

  if(view==="friends"){
    return <main className={"feed-shell friends-feed-shell"+(friendsStoriesCompact?" stories-compact":"")}>
      {renderFanLiveAlert()}
      <style>{`.feed-shell .rivyza-music-feed .rivyza-music-credit { display: none !important; }
      .friends-feed-shell{display:flex!important;flex-direction:column!important;position:relative!important;overflow:hidden!important;}
      /* Las historias son una capa visual: nunca reducen la altura del feed. */
      .friends-feed-shell .friends-floating-layer{position:absolute!important;top:0;left:0;right:0;z-index:20;pointer-events:none;}
      .friends-feed-shell .friends-floating-layer .friends-feed-topbar{position:relative!important;top:auto!important;left:auto!important;right:auto!important;transform:none!important;margin:0!important;box-sizing:border-box!important;padding-top:calc(env(safe-area-inset-top,0px) + 12px)!important;padding-bottom:12px!important;background:#050507!important;pointer-events:auto;}
      .friends-feed-shell .friends-feed-topbar p{position:relative!important;top:-5px!important;margin-bottom:0!important;}
      .friends-feed-shell .friends-floating-layer .rz-stories-strip{position:relative!important;z-index:2!important;display:flex!important;flex-shrink:0!important;background:transparent!important;pointer-events:auto;padding:12px 13px!important;gap:12px!important;transition:padding .2s ease,gap .2s ease!important;}
      .friends-feed-shell.stories-compact .rz-stories-strip{padding:5px 10px!important;gap:8px!important;max-height:49px!important;overflow-y:hidden!important;}
      .friends-feed-shell.stories-compact .rz-story-own-wrap,.friends-feed-shell.stories-compact .rz-story-avatar{min-width:36px!important;max-width:36px!important;width:36px!important;flex-basis:36px!important;}
      .friends-feed-shell.stories-compact .rz-story-ring{width:34px!important;height:34px!important;padding:2px!important;border-width:2px!important;box-sizing:border-box!important;}
      .friends-feed-shell.stories-compact .rz-story-avatar{font-size:0!important;gap:0!important;}
      .friends-feed-shell.stories-compact .rz-story-avatar>span:not(.rz-story-ring),.friends-feed-shell.stories-compact .rz-story-count{font-size:0!important;line-height:0!important;max-height:0!important;overflow:hidden!important;}
      .friends-feed-shell.stories-compact .rz-story-plus-action{top:22px!important;right:-3px!important;width:16px!important;height:16px!important;}
      .friends-feed-shell.stories-compact .rz-story-plus-action svg{width:11px;height:11px;}
      /* RIVYZA Flow V12: profundidad y reorganización suave de historias.
         Animar solo la capa de historias: jamás transformar el post ni su contenedor. */
      .friends-feed-shell .rz-stories-strip{transform-origin:top center!important;will-change:transform,padding,gap;transition:transform 650ms cubic-bezier(.22,1,.36,1),padding 650ms cubic-bezier(.22,1,.36,1),gap 650ms cubic-bezier(.22,1,.36,1),filter 650ms ease!important;}
      .friends-feed-shell .rz-story-own-wrap,.friends-feed-shell .rz-story-avatar{transition:width 650ms cubic-bezier(.22,1,.36,1),min-width 650ms cubic-bezier(.22,1,.36,1),max-width 650ms cubic-bezier(.22,1,.36,1),flex-basis 650ms cubic-bezier(.22,1,.36,1),transform 650ms cubic-bezier(.22,1,.36,1)!important;transform-origin:center top!important;}
      .friends-feed-shell .rz-story-ring{transition:width 650ms cubic-bezier(.22,1,.36,1),height 650ms cubic-bezier(.22,1,.36,1),padding 650ms ease,border-width 650ms ease,box-shadow 650ms ease!important;}
      .friends-feed-shell .rz-story-avatar>span:not(.rz-story-ring),.friends-feed-shell .rz-story-count{transition:opacity 180ms ease,transform 650ms ease!important;}
      .friends-feed-shell.stories-compact .rz-stories-strip{transform:perspective(700px) translateY(-3px) rotateX(5deg)!important;filter:drop-shadow(0 2px 3px rgba(0,0,0,.18))!important;}
      .friends-feed-shell.stories-compact .rz-story-avatar>span:not(.rz-story-ring),.friends-feed-shell.stories-compact .rz-story-count{opacity:0!important;transform:translateY(-5px) scale(.8)!important;pointer-events:none!important;}
      @media (prefers-reduced-motion:reduce){.friends-feed-shell .rz-stories-strip,.friends-feed-shell .rz-story-own-wrap,.friends-feed-shell .rz-story-avatar,.friends-feed-shell .rz-story-ring,.friends-feed-shell .rz-story-avatar>span:not(.rz-story-ring),.friends-feed-shell .rz-story-count{transition:none!important;}}
      /* V18: Amigos utiliza exactamente la misma geometría de tarjetas y medios
         que Para ti. Sin reglas de tamaño particulares ni ajustes por dispositivo. */
      .friends-feed-shell{position:relative!important;}
      .friends-feed-shell .feed-post-card .post-date-time{display:block;visibility:visible;opacity:1;}

      `}</style>
      <div className="friends-floating-layer">
        <header className="friends-topbar friends-feed-topbar">
          <h1>{t("Amigos")}</h1>
          <p>{uiText(appLanguage,"Solo personas que tú sigues y que también te siguen.","Only people you follow who also follow you.")}</p>
        </header>
        <RivyzaStories supabase={supabase} user={user} profile={profile} language={appLanguage}/>
      </div>

      <section className="video-feed home-real-feed" onScroll={e=>{const y=e.currentTarget.scrollTop;setFriendsStoriesCompact(previous=>previous?(y>8):(y>24));}}>
        {feedLoading && !feedPosts.length && (
          <div className="feed-empty-state">{t("Cargando amigos…")}</div>
        )}

        {!feedLoading && !feedPosts.length && (
          <div className="friends-empty-state">
            <AmigosIcon/>
            <strong>{feedMessage||t("Todavía no hay publicaciones de amigos.")}</strong><button type="button" onClick={()=>{setFriendHiddenList(true);hiddenPostsController.refresh();}}>{copyPostMore(appLanguage).title}</button>
          </div>
        )}

        {(feedTab==="friends"?filterHidden(feedPosts,hiddenPostsController.ids):[]).map(post=>(
          <article className="video-card feed-post-card" key={post.id}>
            <div className="feed-media-wrap" data-rv-frame={post.media_type==="photo"&&String(post.media_path).includes("-frame916.")?"916":undefined}>
              <style>{`[data-rv-frame="916"] img{object-fit:contain!important;object-position:center!important;} [data-rv-frame="916"]{background:#000!important;}`}</style>
              <PostMusicMedia lang={appLanguage} post={post} onDoubleLike={()=>{if(!post.liked_by_me)toggleFeedLike(post);}}/>
            </div>

            <div className="creator-copy">
              <div className="rivyza-feed-brand-wrap"><RIVYZAWatermark post={post}/></div>
              {post.caption&&<div className="caption">{renderMentionText(post.caption)}</div>}
              <ReactionSourceLink supabase={supabase} userId={user?.id} post={post} lang={appLanguage} onOpen={source=>window.location.assign("/?post="+encodeURIComponent(source.id))}/>
              <div className="post-date-time">{formatPostDateTime(post.created_at,appLanguage)}</div>
            </div>

            <div className="side-actions">
              <div className="rivyza-quick-follow-wrap" style={{position:"relative",display:"grid",placeItems:"center",overflow:"visible",flexShrink:0,zIndex:2,marginBottom:6}}><button className="avatar-action" style={{position:"relative",width:48,height:48,minWidth:48,minHeight:48,boxSizing:"border-box",padding:0,borderRadius:"50%",border:"2px solid white",background:"linear-gradient(135deg,#168cff,#913aff 50%,#ff329b)",display:"grid",placeItems:"center",overflow:"visible"}} onClick={()=>openFeedCreator(post)}>
                <span aria-hidden="true" style={{position:"absolute",inset:0,borderRadius:"50%",display:"grid",placeItems:"center",color:"white",fontSize:23,fontWeight:700,lineHeight:1}}>{(post.creator?.display_name?.[0]||post.creator?.username?.[0]||"R").toUpperCase()}</span>
                {post.creator?.avatar_url && <img key={post.creator.avatar_url} src={post.creator.avatar_url} alt={post.creator.display_name||post.creator.username||t("Usuario")} onError={event=>{event.currentTarget.style.visibility="hidden";}} style={{position:"absolute",inset:0,width:"100%",height:"100%",borderRadius:"50%",objectFit:"cover",border:0,margin:0}}/>}
                            {onlineDot(post.creator?.id||post.user_id)}
              </button>{renderQuickFollow(post)}</div>
              <button className={post.liked_by_me?"feed-liked":""} disabled={feedLikeBusy===post.id} onClick={()=>toggleFeedLike(post)}>
                <Heart fill={post.liked_by_me?"currentColor":"none"}/>
                <span>{Number(post.like_count||0).toLocaleString("en-US")}</span>
              </button>
              <button onClick={()=>openComments(post)}><MessageCircle/><span>{Number(post.comment_count||0)}</span></button>
              {favoriteButton(post)}
              <button onClick={()=>openShare(post)}><Share2/><span>{t("Compartir")}</span></button>

              <button onClick={()=>setFriendMorePost(post)} aria-label={t("Más")}><MoreHorizontal/><span>{t("Más")}</span></button>
            </div>
          </article>
        ))}
      </section>

      <nav className="bottom-nav">
        <button onClick={goHomeTop}><Home/><span>{t("Inicio")}</span></button>
        <button className="active"><AmigosIcon/><span>{t("Amigos")}</span></button>
        <button className="plus-btn" onClick={()=>{setUploadOpen(true);setUploadType("photo");setCameraMode("photo");resetUpload();}}><Plus/></button>
        <button onClick={openSocialAlerts}><Bell/><span>{t("Alertas")}</span>{totalAlertUnread>0&&<b className="social-badge">{totalAlertUnread>99?"99+":totalAlertUnread}</b>}</button>
        <button onClick={()=>{setViewedProfile(null);setView("publicProfile");}}><User/><span>{t("Perfil")}</span></button>
      </nav>
      {renderUploadModal()}
      {commentsOpen && renderCommentsSheet()}
      {renderShareSheet()}
      <PostMoreSheet post={friendMorePost} lang={appLanguage} onClose={()=>setFriendMorePost(null)}
        onProfile={()=>{const post=friendMorePost;setFriendMorePost(null);openFeedCreator(post);}}
        onReport={()=>{const post=friendMorePost;setFriendMorePost(null);startReport("post",post.id);}}
        onHiddenList={()=>{setFriendMorePost(null);setFriendHiddenList(true);hiddenPostsController.refresh();}}
        onHide={()=>hideFriendPost(friendMorePost)} busy={!!hiddenPostsController.pending||!hiddenPostsController.ready}/>
      {friendHiddenList&&<div className="rivyza-sheet-overlay" onClick={()=>setFriendHiddenList(false)}><div className="rivyza-sheet-panel" role="dialog" aria-modal="true" aria-label={copyPostMore(appLanguage).title} onClick={e=>e.stopPropagation()}><div className="rivyza-sheet-heading"><strong>{copyPostMore(appLanguage).title}</strong><button type="button" onClick={()=>setFriendHiddenList(false)} aria-label={t("Cerrar")}>×</button></div><HiddenPostsSettings controller={hiddenPostsController} db={supabase} owner={user?.id} lang={appLanguage} onRestore={restoreHiddenPost}/></div></div>}
      {reportTarget&&<div className="post-menu-backdrop" style={{zIndex:10000}} onClick={()=>setReportTarget(null)}><div className="post-menu-sheet rivyza-report-sheet" onClick={e=>e.stopPropagation()}><h3>{t("Reportar contenido")}</h3><p>{uiText(appLanguage,"Elige el motivo. Tu identidad no se mostrará al usuario reportado.","Choose a reason. Your identity will not be shown to the reported user.")}</p><select aria-label={t("Motivo del reporte")} value={reportReason} onChange={e=>setReportReason(e.target.value)}>{[["harassment","Acoso o insultos"],["threats","Amenazas"],["child_safety","Explotación o riesgo sexual de menores"],["sexual","Contenido sexual inapropiado"],["violence","Violencia"],["hate","Discriminación u odio"],["spam","Spam o estafa"],["privacy","Violación de privacidad"],["other","Otro"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><textarea aria-label={t("Detalles opcionales")} placeholder={t("Detalles (opcional)")} maxLength={1000} value={reportDetails} onChange={e=>setReportDetails(e.target.value)}/>{reportFeedback&&<p role="alert">{reportFeedback}</p>}<button type="button" disabled={reportBusy} onClick={submitReport}>{reportBusy?t("Enviando..."):t("Enviar reporte")}</button><button type="button" onClick={()=>setReportTarget(null)}>{t("Cancelar")}</button></div></div>}
    </main>;
  }

  if(view==="creatorStudio"&&user?.id&&supabase) return <RivyzaCreatorStudio key={user.id} supabase={supabase} userId={user.id} lang={appLanguage} onBack={()=>setView("publicProfile")}/>;
  if(view==="publicProfile") return renderOwnOriginalProfile();

  if(view==="profile"){
    return <main className="profile-setup-shell">
      <section className="profile-card">
        {profile&&<button className="back-home" onClick={()=>{setUploadOpen(false);setView("publicProfile");}}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg> {t("Volver")}</button>}
        <div className="edit-profile-mobile-banner">
          <div className="profile-brand">RIVYZA</div>
          <p className="step-label">{profile?t("EDITAR PERFIL"):t("PRIMER PASO")}</p>
          <div className="profile-avatar-wrap">
            {avatarUrl
              ? <img className="profile-photo" src={avatarUrl} alt={t("Foto de perfil")}/>
              : <div className="profile-photo-fallback">{(displayName?.[0]||user.email?.[0]||"R").toUpperCase()}</div>
            }

            <label className="change-photo-btn">
              <Camera size={17}/>{t("Cambiar foto")}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPickPhoto} hidden/>
            </label>
          </div>
        </div>

        <form onSubmit={saveProfile} className="profile-form">
          <label>
            <span>{t("@Usuario")}</span>
            <div className="input-icon-wrap">
              <AtSign size={18}/>
              <input
                value={username}
                onChange={(e)=>!profile&&setUsername(norm(e.target.value))}
                disabled={!!profile}
                placeholder={t("ejemplo: djplus")}
              />
            </div>
            {profile&&<small className="locked-note">{uiText(appLanguage,"Tu @usuario es permanente. Se mostrará respetando mayúsculas y minúsculas.","Your @username is permanent and preserves capitalization.")}</small>}
          </label>

          <label>
            <span>{t("Nombre para mostrar")}</span>
            <input value={displayName} onChange={(e)=>setDisplayName(e.target.value)} placeholder={t("Tu nombre")}/>
          </label>

          <label>
            <span>{uiText(appLanguage,"Biografía","Bio")}</span>
            <textarea value={bio} onChange={(e)=>setBio(e.target.value)} maxLength={160} rows={4}/>
            <small>{bio.length}/160</small>
          </label>

          
        <div className="country-editor">
          <div className="links-editor-title">{uiText(appLanguage,"País que representas","Country you represent")}</div>

          <select
            value={countryCode}
            onChange={(e)=>{
              const code=e.target.value;
              setCountryCode(code);
              setCountryName(code ? (new Intl.DisplayNames(["es"],{type:"region"}).of(code)||code) : "");
            }}
          >
            <option value="">{uiText(appLanguage,"Selecciona un país","Select a country")}</option>
            {countryOptions.map(({code,name,flag})=>(
              <option key={code} value={code}>{flag} {name}</option>
            ))}
          </select>

          <label className="country-toggle">
            <input
              type="checkbox"
              checked={showCountry}
              onChange={(e)=>setShowCountry(e.target.checked)}
            />
            <span>{uiText(appLanguage,"Mostrar mi país en mi perfil","Show my country on my profile")}</span>
          </label>

          <small className="country-note">{uiText(appLanguage,"La bandera solo aparecerá cuando alguien visite tu perfil.","The flag only appears when someone visits your profile.")}</small>
        </div>

        <div className="links-editor">
          <div className="links-editor-title">{t("Enlaces")}</div>

          <label>
            <span>{t("Sitio web")}</span>
            <input
              value={websiteUrl}
              onChange={(e)=>setWebsiteUrl(e.target.value)}
              placeholder={t("ejemplo.com")}
              inputMode="url"
            />
          </label>

          <label>
            <span>YouTube</span>
            <input
              value={youtubeUrl}
              onChange={(e)=>setYoutubeUrl(e.target.value)}
              placeholder={t("youtube.com/@tuusuario")}
              inputMode="url"
            />
          </label>

          <label>
            <span>Instagram</span>
            <input
              value={instagramUrl}
              onChange={(e)=>setInstagramUrl(e.target.value)}
              placeholder={t("instagram.com/tuusuario")}
              inputMode="url"
            />
          </label>

          <label>
            <span>Facebook</span>
            <input
              value={facebookUrl}
              onChange={(e)=>setFacebookUrl(e.target.value)}
              placeholder={t("facebook.com/tuusuario")}
              inputMode="url"
            />
          </label>
        </div>

        {message&&<div className="form-message">{message}</div>}

          <button className="save-profile-btn" disabled={saving}>
            <Save size={18}/>
            {saving?t("Guardando…"):profile?t("Guardar cambios"):t("Crear mi perfil")}
          </button>
        </form>

        
      </section>

      {cropOpen&&<div className="crop-modal">
        <div className="crop-card">
          <div className="crop-header">
            <strong>{t("Ajusta tu foto")}</strong>
            <button onClick={()=>setCropOpen(false)}><X/></button>
          </div>

          <div className="crop-area">
            <Cropper
              image={cropSrc}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          </div>

          <div className="crop-controls">
            <span>{uiText(appLanguage,"Zoom","Zoom")}</span>
            <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e)=>setZoom(Number(e.target.value))}/>
          </div>

          <button className="save-profile-btn" onClick={uploadAvatar} disabled={uploadingAvatar}>
            <Check size={18}/>
            {uploadingAvatar?t("Guardando foto…"):t("Usar esta foto")}
          </button>
        </div>
      </div>}
    </main>;
  }

  return <main className="feed-shell">
    {renderFanLiveAlert()}
      <style>{`.feed-shell .rivyza-music-feed .rivyza-music-credit { display: none !important; }
      .feed-shell .feed-tabs button.rivyza-home-live-active {
        border: 2px solid #ff263c !important;
        border-radius: 7px !important;
        box-shadow: 0 0 7px rgba(255,38,60,.32) !important;
        padding: 5px 9px !important;
        box-sizing: border-box !important;
      }`}</style>
    <header className="feed-topbar">
      <div className="top-brand">RIVYZA</div>
      <div className="feed-tabs">
        <button onClick={openConnections}>{t("Conexiones")}</button>
        <button className={feedTab==="forYou"?"active-tab":""} onClick={()=>changeFeedTab("forYou")}>{t("Para ti")}</button>
        <button type="button" className={(liveHostRooms.length > 0 || discoverLiveRooms.length > 0) ? "rivyza-home-live-active" : ""} style={(liveHostRooms.length > 0 || discoverLiveRooms.length > 0) ? {border:"2px solid #ff263c",borderRadius:7,boxShadow:"0 0 7px rgba(255,38,60,.42)",padding:"5px 9px",boxSizing:"border-box",background:"rgba(255,38,60,.10)"} : undefined} onClick={()=>setView("livePreview")}>LIVE</button>
      </div>
      <button className="icon-btn" onClick={()=>setPeopleSearchOpen(true)} aria-label={uiText(appLanguage,"Descubrir personas, videos y hashtags","Discover people, videos and hashtags")}><Search size={23}/></button>
    </header>

    {feedTab==="forYou"&&<LiveRankingStrip rooms={discoverLiveRooms} viewer={user?.id} lang={appLanguage} onEnter={enterLiveById}/>}
    <section className="video-feed home-real-feed" onScroll={async e=>{const el=e.currentTarget;if(feedTab!=="forYou"||!feedHasMore||feedLoading||feedMoreBusy.current||el.scrollHeight-el.scrollTop-el.clientHeight>el.clientHeight*2)return;feedMoreBusy.current=true;try{await loadHomeFeed("forYou",true);}finally{feedMoreBusy.current=false;}}}>
      {newFeedPostsAvailable && <button type="button" className="feed-new-posts-banner" onClick={()=>{loadHomeFeed(feedTab);document.querySelector(".feed-shell > .home-real-feed")?.scrollTo({top:0,behavior:"smooth"});}}>{t("↑ Nuevas publicaciones")}</button>}
      {feedLoading && !feedPosts.length && (
        <div className="feed-empty-state">{t("Cargando publicaciones…")}</div>
      )}

      {!feedLoading && !feedPosts.length && (
        <div className="feed-empty-state">{feedMessage||t("Todavía no hay publicaciones.")}</div>
      )}

      {(()=>{const lives=feedTab==='forYou'?discoverLiveRooms.filter(room=>room.host_id!==user?.id):[];const items=[];filterHidden(feedPosts,hiddenPostsController.ids).forEach((post,i)=>{items.push({post});if(feedTab==='forYou'&&(i+1)%5===0){const story=feedStories.filter(s=>Date.parse(s.expires_at)>Date.now())[Math.floor(i/5)];if(story)items.push({story});}if((i+1)%3===0&&lives.length) {const room=lives[Math.floor(i/3)];if(room)items.push({room});}});items.push(...lives.slice(Math.floor(feedPosts.length/3)).map(room=>({room})));return items;})().map(({post,room,story})=>story?<FeedStoryPreview key={"story-"+story.id} story={story} language={appLanguage} onOpen={()=>{const url=new URL(window.location.href);url.searchParams.set("story",story.id);window.history.replaceState(null,"",url);openSocialInbox("home");}}/>:room?<FeedLiveCard lang={appLanguage} key={room.id} room={room} supabase={supabase} onEnter={()=>{enterLiveById(room.id);}}/>:(
        <article className="video-card feed-post-card" key={post.id}>
          <div className="feed-media-wrap" data-rv-frame={post.media_type==="photo"&&String(post.media_path).includes("-frame916.")?"916":undefined}>
              <style>{`[data-rv-frame="916"] img{object-fit:contain!important;object-position:center!important;} [data-rv-frame="916"]{background:#000!important;}`}</style>
            <PostMusicMedia lang={appLanguage} post={post} onDoubleLike={()=>{if(!post.liked_by_me)toggleFeedLike(post);}}/>
          </div>

          <div className="creator-copy">
            <div className="rivyza-feed-brand-wrap"><RIVYZAWatermark post={post}/></div>
            {post.caption&&<div className="caption">{renderMentionText(post.caption)}</div>}
              <ReactionSourceLink supabase={supabase} userId={user?.id} post={post} lang={appLanguage} onOpen={source=>window.location.assign("/?post="+encodeURIComponent(source.id))}/>
              <div className="post-date-time">{formatPostDateTime(post.created_at,appLanguage)}</div>
          </div>

          <div className="side-actions">
            <div className="rivyza-quick-follow-wrap" style={{position:"relative",display:"grid",placeItems:"center",overflow:"visible",flexShrink:0,zIndex:2,marginBottom:6}}><button className="avatar-action" style={{position:"relative",width:48,height:48,minWidth:48,minHeight:48,boxSizing:"border-box",padding:0,borderRadius:"50%",border:"2px solid white",background:"linear-gradient(135deg,#168cff,#913aff 50%,#ff329b)",display:"grid",placeItems:"center",overflow:"visible"}} onClick={()=>openFeedCreator(post)}>
              <span aria-hidden="true" style={{position:"absolute",inset:0,borderRadius:"50%",display:"grid",placeItems:"center",color:"white",fontSize:23,fontWeight:700,lineHeight:1}}>{(post.creator?.display_name?.[0]||post.creator?.username?.[0]||"R").toUpperCase()}</span>
                {post.creator?.avatar_url && <img key={post.creator.avatar_url} src={post.creator.avatar_url} alt={post.creator.display_name||post.creator.username||t("Usuario")} onError={event=>{event.currentTarget.style.visibility="hidden";}} style={{position:"absolute",inset:0,width:"100%",height:"100%",borderRadius:"50%",objectFit:"cover",border:0,margin:0}}/>}
              {onlineDot(post.creator?.id||post.user_id)}
            </button>{renderQuickFollow(post)}</div>

            <button className={post.liked_by_me?"feed-liked":""} disabled={feedLikeBusy===post.id} onClick={()=>toggleFeedLike(post)}>
              <Heart fill={post.liked_by_me?"currentColor":"none"}/>
              <span>{Number(post.like_count||0).toLocaleString("en-US")}</span>
            </button>
            <button onClick={()=>openComments(post)}><MessageCircle/><span>{Number(post.comment_count||0)}</span></button>
            {favoriteButton(post)}
              <button onClick={()=>openShare(post)}><Share2/><span>{t("Compartir")}</span></button>

            <button type="button" onClick={()=>openLiveCreator()} aria-label={uiText(appLanguage,"Crear LIVE","Go LIVE")}><span style={{display:"grid",placeItems:"center",width:34,height:34,borderRadius:10,background:"linear-gradient(135deg,#ff397c,#ed174c)",color:"white",boxShadow:"0 2px 8px #0005"}}><Radio size={23}/></span><span>LIVE</span></button>
          </div>
        </article>
      ))}
    </section>

    {peopleSearchOpen && <DiscoverySearch key={user?.id} db={supabase} owner={user?.id} language={appLanguage} blocked={blockedUsers}
      onClose={()=>setPeopleSearchOpen(false)}
      onPerson={openUserProfile} onPeopleSearch={searchPeople}
      onPost={async post=>{await openUserProfile(post.creator);await openPost(post);}}
      onPreferences={()=>{if(feedTab==="forYou"){loadHomeFeed("forYou");document.querySelector(".feed-shell > .home-real-feed")?.scrollTo({top:0,behavior:"auto"});}}}
    />}

    <nav className="bottom-nav">
      <button className="active" onClick={goHomeTop}><Home/><span>{t("Inicio")}</span></button>
      <button onClick={()=>{setUploadOpen(false);setView("friends");changeFeedTab("friends");}}><AmigosIcon/><span>{t("Amigos")}</span></button>
      <button className="plus-btn" onClick={()=>{setUploadOpen(true);setUploadType("photo");setCameraMode("photo");resetUpload();}}><Plus/></button>
      <button onClick={openSocialAlerts}><Bell/><span>{t("Alertas")}</span>{totalAlertUnread>0&&<b className="social-badge">{totalAlertUnread>99?"99+":totalAlertUnread}</b>}</button>
      <button onClick={()=>{setUploadOpen(false);setView("publicProfile");}}><User/><span>{t("Perfil")}</span></button>
    </nav>

    {renderUploadModal()}
    {commentsOpen && renderCommentsSheet()}
    {renderShareSheet()}
  </main>;
}


// Muted, viewport-limited ping-pong preview for published profile videos.
function ProfileBoomerang({src}) {
  const ref=useRef(null);
  useEffect(()=>{
    const v=ref.current;if(!v)return;
    let visible=false,timer=0,direction=1,disposed=false;
    const stop=()=>{clearTimeout(timer);timer=0;v.pause();};
    const tick=()=>{
      if(disposed||!visible||document.hidden)return;
      const end=Math.min(2,Number.isFinite(v.duration)?v.duration:2);
      if(v.readyState>=2&&end>0&&!v.seeking){
        let next=v.currentTime+direction*0.1;
        if(next>=end){next=end;direction=-1;}
        else if(next<=0){next=0;direction=1;}
        try{v.currentTime=next;}catch{}
      }
      timer=setTimeout(tick,100);
    };
    const sync=()=>{stop();if(visible&&!document.hidden){v.preload="auto";tick();}};
    const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:0.25});
    observer.observe(v);document.addEventListener("visibilitychange",sync);
    return()=>{disposed=true;stop();observer.disconnect();document.removeEventListener("visibilitychange",sync);};
  },[src]);
  return <video ref={ref} src={src} muted playsInline preload="metadata" />;
}

function FeedStoryPreview({story,language,onOpen}){
  const ref=useRef(null),video=useRef(null);
  const [visible,setVisible]=useState(false),[muted,setMuted]=useState(false),[expired,setExpired]=useState(false);
  const en=language==="en";
  useEffect(()=>{
    const el=ref.current;if(!el)return;
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting&&entry.intersectionRatio>=0.75),{threshold:[0,0.75]});
    observer.observe(el);return()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const timer=setTimeout(()=>setExpired(true),Math.max(0,Date.parse(story.expires_at)-Date.now()));
    return()=>clearTimeout(timer);
  },[story.expires_at]);
  useEffect(()=>{
    const v=video.current;if(!v)return;
    let active=true;
    const sync=()=>{if(!visible||expired||document.hidden){v.pause();return;}v.muted=muted;v.play().catch(()=>{if(active&&!muted&&visible&&!document.hidden){v.muted=true;setMuted(true);v.play().catch(()=>{});}});};
    sync();document.addEventListener("visibilitychange",sync);
    return()=>{active=false;v.pause();document.removeEventListener("visibilitychange",sync);};
  },[visible,muted,expired]);
  if(expired)return null;
  const name=story.person?.display_name||story.person?.username||"RIVYZA";
  return <article ref={ref} className="video-card feed-post-card" style={{position:"relative",background:"#000",overflow:"hidden"}}>
    <div style={{position:"absolute",inset:0}}>
      {story.media_type==="video"?<video ref={video} src={story.url} playsInline loop preload="none" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<img src={story.url} loading="lazy" alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>}
      <div style={{position:"absolute",inset:0,background:"linear-gradient(transparent 15%,rgba(0,0,0,.38) 50%,transparent 90%)",pointerEvents:"none"}}/>
    </div>
    <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:12,color:"#fff",textAlign:"center",pointerEvents:"none",padding:24}}>
      <div style={{width:88,height:88,borderRadius:"50%",padding:4,background:"linear-gradient(135deg,#22d3ee,#a855f7,#ec4899)",display:"grid",placeItems:"center"}}>
        {story.person?.avatar_url?<img src={story.person.avatar_url} alt="" style={{width:"100%",height:"100%",borderRadius:"50%",objectFit:"cover"}}/>:<span style={{fontSize:32}}>{name[0]}</span>}
      </div>
      <strong style={{fontSize:24,textShadow:"0 2px 8px #000"}}>{name}</strong>
      <span>{uiText(language,"Tiene nuevas historias","New stories")}</span>
      <button type="button" onClick={onOpen} style={{pointerEvents:"auto",border:0,borderRadius:28,padding:"12px 24px",background:"linear-gradient(135deg,#2563eb,#a855f7,#db2777)",color:"#fff",fontWeight:800,fontSize:16}}>{uiText(language,"▶ Ver historias","▶ View stories")}</button>
    </div>
    {story.media_type==="video"&&<button type="button" aria-label={muted?(uiText(language,"Activar sonido","Unmute")):(uiText(language,"Silenciar","Mute"))} onClick={()=>setMuted(v=>!v)} style={{position:"absolute",bottom:24,right:16,border:0,borderRadius:24,padding:12,background:"#0009",color:"#fff"}}>{muted?"🔇":"🔊"}</button>}
  </article>;
}
