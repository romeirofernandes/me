// Counts everyone with a romeiro.dev page open. Sockets hibernate between
// joins and leaves, so an idle visitor costs nothing while connected.
export class Presence {
  constructor(ctx) {
    this.ctx = ctx;
  }
  fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    this.announce();
    return new Response(null, { status: 101, webSocket: client });
  }
  // Visitors only listen. Anything they send is ignored.
  webSocketMessage() {}
  webSocketClose(ws) {
    try {
      ws.close();
    } catch {
      /* already closed */
    }
    this.announce(ws);
  }
  webSocketError(ws) {
    this.announce(ws);
  }
  announce(leaving) {
    const sockets = this.ctx.getWebSockets().filter((ws) => ws !== leaving);
    const message = JSON.stringify({ type: "presence", count: sockets.length });
    for (const ws of sockets) {
      try {
        ws.send(message);
      } catch {
        /* closing */
      }
    }
  }
}
