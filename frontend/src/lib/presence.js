// One quiet socket per open page, so the footer can say how many people are here.
// Reconnects with backoff and steps aside for the back/forward cache.
export function joinPresence(onCount = () => {}) {
  if (typeof WebSocket === "undefined") return () => {};
  let ws = null, timer = 0, retry = 0, stopped = false;
  function connect() {
    if (stopped || ws) return;
    const url = new URL("/ws/presence", import.meta.env.VITE_MAVERICK_SERVER || location.origin);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    try { ws = new WebSocket(url); } catch { return; }
    ws.onopen = () => { retry = 0; };
    ws.onmessage = (e) => {
      try {
        const m = JSON.parse(e.data);
        if (m.type === "presence" && Number.isInteger(m.count)) onCount(m.count);
      } catch { /* ignore */ }
    };
    ws.onclose = () => {
      ws = null;
      onCount(null);
      if (!stopped) timer = setTimeout(connect, Math.min(30000, 2000 * 2 ** retry++));
    };
  }
  function pause() {
    clearTimeout(timer);
    stopped = true;
    ws?.close();
  }
  const pagehide = () => pause();
  const pageshow = (e) => { if (e.persisted) { stopped = false; connect(); } };
  window.addEventListener("pagehide", pagehide);
  window.addEventListener("pageshow", pageshow);
  connect();
  return () => {
    pause();
    window.removeEventListener("pagehide", pagehide);
    window.removeEventListener("pageshow", pageshow);
  };
}
