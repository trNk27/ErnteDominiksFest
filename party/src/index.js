// Es gibt genau einen Raum ("world"); jede Anfrage geht an dasselbe Durable Object. Das Passwort
// prueft das Objekt erst nach dem Upgrade, weil der Browser nur dann den Grund (4001/4002) erfaehrt.
export { GameServer } from "./game-server.js";
export default { fetch: (request, env) => env.GAME_SERVER.getByName("world").fetch(request) };
