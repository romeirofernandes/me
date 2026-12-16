// Compare the deployed island with this checkout without taking any seats.
import { createFleet } from "../../frontend/field/fleet.js";

const url = new URL("/ws/globe", process.env.VITE_MAVERICK_SERVER);
url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
const socket = new WebSocket(url);
const timeout = setTimeout(() => finish("Island did not send its fleet in 10 seconds"), 10000);
function finish(error) {
  clearTimeout(timeout);
  if (error) {
    console.error(error);
    process.exitCode = 1;
  }
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "bye" }));
  socket.close();
}
socket.onopen = () => socket.send(JSON.stringify({ type: "join", name: "Fleet check", look: 0 }));
socket.onerror = () => finish("Could not connect to " + url.host);
socket.onmessage = ({ data }) => {
  const { type, fleet } = JSON.parse(data);
  if (type !== "welcome") return;
  const expected = Object.values(createFleet());
  const missing = expected.filter(({ id, kind, seats }) =>
    fleet[id]?.kind !== kind || fleet[id]?.seats?.length !== seats.length);
  if (missing.length) return finish("Missing or incompatible vehicles: " + missing.map(v => v.id).join(", "));
  console.log(url.host, "supports all", expected.length, "vehicles");
  finish();
};
