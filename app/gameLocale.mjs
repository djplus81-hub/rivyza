import {uiText} from './rivyzaLocale.mjs';

// The existing game transport continues to carry its original messages and
// IDs. Localize only known UI feedback at the presentation boundary.
const GAME_FEEDBACK = Object.freeze([
 ['Connection error / Error de conexión','Error de conexión','Connection error'],
 ['Invalid move. Choose a highlighted piece / Movimiento inválido. Elige una ficha marcada','Movimiento inválido. Elige una ficha marcada','Invalid move. Choose a highlighted piece'],
 ['Joining seat / Ocupando puesto…','Ocupando puesto…','Joining seat…'],
 ['Waiting for host / Esperando al anfitrión','Esperando al anfitrión','Waiting for host'],
 ['Game already started / Partida iniciada','Partida iniciada','Game already started'],
 ['Invalid seat / Puesto inválido','Puesto inválido','Invalid seat'],
 ['Seat unavailable / Puesto ocupado','Puesto ocupado','Seat unavailable'],
 ['Wait for two or more connected players / Espera a dos o más jugadores','Espera a dos o más jugadores','Wait for two or more connected players'],
 ['Outdated move / Jugada desactualizada','Jugada desactualizada','Outdated move'],
 ['Not your turn / No es tu turno','No es tu turno','Not your turn'],
 ['Invalid tile / Ficha inválida','Ficha inválida','Invalid tile'],
 ['Tile does not fit / La ficha no encaja','La ficha no encaja','Tile does not fit'],
 ['Draw not allowed / No puedes robar','No puedes robar','Draw not allowed'],
 ['You must play or draw / Debes jugar o robar','Debes jugar o robar','You must play or draw'],
 ['Unknown action / Acción desconocida','Acción desconocida','Unknown action']
]);
const byMessage=new Map(GAME_FEEDBACK.map(([exact,es,en])=>[exact,{es,en}]));
export function gameMessage(lang,value){
 const known=byMessage.get(value);
 return known?uiText(lang,known.es,known.en):value;
}
