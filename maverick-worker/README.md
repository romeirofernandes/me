# Maverick rooms

Each six-character invite code maps to one Cloudflare Durable Object behind a Hono Worker. A room holds up to eight callsigns. Solo exploration runs entirely in the browser.

## Local play

From this directory, run `npm ci` and `npm run dev`. In `../frontend`, run `npm ci` and `npm run dev`. Open `/maverick/`, press **J**, choose a callsign, and leave the code blank to create a room. **Room → Copy invite** gives a friend the join link. To play across a local network, run Vite with `npm run dev -- --host` and open it on the host's LAN address. Vite proxies the room socket to the Worker on port 8791.

## Hosting

Run `npm run deploy` here to deploy the Worker and its `ROOMS` binding. `frontend/.env.production` sets `VITE_MAVERICK_SERVER` to the deployed Worker's HTTPS origin, so production builds connect to it. A same-origin installation can instead route `/ws/maverick/*` to the Worker and omit the variable. The legacy `/slipstream/` link redirects to `/maverick/`.

## Session rules

The Worker simulates a repeating arena and sends snapshots at 20 Hz. Clients predict their own flight, interpolate remote jets, and send steering and fire requests. The Worker awards a takedown after three locked hits. A roll breaks a lock. Ejection, parachute descent and a brief spawn shield lead back into flight.

Disconnects reserve a pilot's slot and score for 25 seconds. A refreshed tab can reclaim them with its private session token. Rooms are ephemeral. Leaving releases the slot and offers a PNG of the flight and its score. Restarting the Worker ends its active sessions.

Run `npm test` here to exercise the flight rules and a real two-client WebSocket session against an isolated local Worker.

## Jumanji

Opening `/jumanji/` joins the public island on `/ws/globe` through this Worker. The separate `ISLAND` Durable Object shares explorer profiles, positions and the vehicle fleet. It arbitrates seats and accepts vehicle motion only from the driver. Leaving releases a seat immediately. After a disconnect, a rider with a resume token can reclaim their seat for 20 seconds. The fleet persists when the island empties. The same local Vite proxy and production Worker origin serve both games.

When vehicle IDs or seat counts change, deploy this Worker before publishing the frontend. Run `npm run check:fleet` to check the production fleet against the client without occupying a seat. Override `VITE_MAVERICK_SERVER` to check another server.
