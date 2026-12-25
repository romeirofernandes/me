import { previousFlight, RoomClient } from "./client.js";
import { angle, delta, LIVERIES, LOCK_BEARING, LOCK_RANGE, REENTRY } from "./flight.js";
import { photograph, postcard } from "./postcard.js";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => alphabet[n % alphabet.length]).join("");
const $ = (id) => document.getElementById(id);
const text = (node, value) => {
  if (node.textContent !== value) node.textContent = value;
};

export function mountRooms({ panel, openPanel, closePanel, element, world, start, stop, trace }) {
  let client,
    photo,
    fileURL,
    pending = false,
    latest = null,
    screen = "",
    lastHud = 0,
    feedbackUntil = 0,
    leavingForHome = false;
  const root = $("panel-body"),
    hud = $("room-hud"),
    target = $("target");
  const resume = previousFlight();
  function inviteLink() {
    const url = new URL(location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("room", client.code);
    return url.href;
  }
  function flash(message) {
    feedbackUntil = performance.now() + 2200;
    $("room-feedback").textContent = message;
  }
  // Copy the invite link, which carries the room code, from the HUD button or C.
  async function copyInvite() {
    if (!client?.code) return false;
    try {
      await navigator.clipboard.writeText(inviteLink());
      flash("Invite link copied · " + client.code);
      return true;
    } catch {
      flash("Room code · " + client.code);
      return false;
    }
  }
  $("room-copy").onclick = (e) => {
    e.currentTarget.blur();
    world.focus({ preventScroll: true });
    copyInvite();
  };
  const invitation = () => new URL(location.href).searchParams.get("room")?.toUpperCase() || "";
  function inviteInAddress(code) {
    const url = new URL(location.href);
    if (code) url.searchParams.set("room", code);
    else url.searchParams.delete("room");
    history.replaceState(history.state, "", url);
  }
  const open = (title, page) => {
    openPanel(title, title === "Multiplayer" ? "" : "Multiplayer");
    screen = page;
  };
  const action = (label, parent, fn) => {
    const b = element("button", label, parent);
    b.type = "button";
    b.onclick = fn;
    return b;
  };
  function field(labelText, value, max, parent) {
    const label = element("label", labelText, parent),
      input = document.createElement("input");
    input.value = value || "";
    input.maxLength = max;
    input.autocomplete = "off";
    input.spellcheck = false;
    label.append(input);
    return input;
  }
  function lobby(message = "", attempt) {
    open("Multiplayer", "lobby");
    panel.classList.add("lobby");
    const form = element("form", "", root);
    form.className = "room-form";
    const name = field("Callsign", attempt?.name ?? resume?.name, 16, form);
    name.required = true;
    name.placeholder = "Your callsign";
    const code = field("Room code", attempt?.create ? "" : attempt?.code ?? invitation(), 6, form);
    code.parentElement.append(Object.assign(document.createElement("small"), { textContent: "Optional" }));
    code.placeholder = "Enter a code to join a room";
    code.autocapitalize = "characters";
    code.className = "room-key";
    const error = element("p", "", form);
    error.className = "room-status";
    error.setAttribute("role", "status");
    const join = element("button", "", form, "primary");
    const sync = () => {
      join.textContent = code.value.trim() ? "Join room" : "Create room";
      error.textContent = "";
    };
    code.oninput = sync;
    sync();
    error.textContent = message;
    form.onsubmit = (e) => {
      e.preventDefault();
      if (pending) return;
      const callsign = name.value.trim(),
        roomCode = code.value.trim().toUpperCase();
      if (!callsign || (roomCode && !/^[A-Z0-9]{6}$/.test(roomCode))) {
        error.textContent = "Enter a callsign and a valid six-character room code.";
        return;
      }
      join.disabled = name.disabled = code.disabled = true;
      error.textContent = "Connecting…";
      connect({ name: callsign, code: roomCode || newCode(), create: !roomCode });
    };
    if (!matchMedia("(pointer: coarse)").matches) name.focus();
  }
  function connect(options) {
    pending = true;
    try {
      client = new RoomClient(options, (type, data) => {
        if (type === "ready") {
          pending = false;
          screen = "";
          if (panel.open) closePanel();
          hud.hidden = false;
          start();
          inviteInAddress(client.code);
          $("room-name").textContent = client.code;
          $("room-feedback").textContent = "";
        } else if (type === "shot") {
          trace(data.from, data.to);
          if (data.to && (data.from === client.id || data.to === client.id)) {
            feedbackUntil = performance.now() + 1500;
            $("room-feedback").textContent = data.from === client.id ? "Hit confirmed" : "Hull hit";
          }
          if (data.down && (data.from === client.id || data.to === client.id)) {
            $("room-feedback").textContent = data.from === client.id ? "Takedown confirmed" : "Ejecting";
          }
        } else if (type === "state") {
          latest = data;
          if (screen === "room" && panel.open) roster();
        } else if (type === "retry") {
          $("room-feedback").textContent = "Reconnecting…";
        } else if (type === "end") {
          const ended = client;
          client = null;
          pending = false;
          target.hidden = hud.hidden = true;
          latest = null;
          if (ended.id) {
            photo ||= photograph(world);
            inviteInAddress(null);
            stop();
            summary(ended, data);
          } else if (!ended.leaving && (panel.open || options.token)) lobby(data || "Room closed.", options);
        }
      });
    } catch {
      pending = false;
      client = null;
      lobby("Could not open the room connection.", options);
    }
  }
  function roster() {
    const list = $("roster");
    if (!list || !latest) return;
    const sorted = [...latest.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    const standings = JSON.stringify(sorted.map((p) => [p.id, p.name, p.score]));
    if (list.dataset.standings === standings) return;
    list.dataset.standings = standings;
    list.replaceChildren();
    for (const p of sorted) {
      element("dt", p.name, list);
      element("dd", p.score + (p.score === 1 ? " takedown" : " takedowns"), list);
    }
  }
  function roomMenu() {
    open("Room " + client.code, "room");
    const list = element("dl", "", root);
    list.id = "roster";
    list.setAttribute("aria-label", "Pilots and takedowns");
    roster();
    const touch = matchMedia("(pointer:coarse), (max-width:640px), (max-width:960px) and (max-height:500px)").matches;
    element(
      "small",
      touch
        ? "Hold Fire for a burst. A lock fires automatically. Tap the stick to roll clear."
        : "Hold F for a burst. A lock fires automatically. Press R to roll clear.",
      root,
    );
    let link;
    const copy = action("Copy invite", root, async () => {
      if (await copyInvite()) copy.textContent = "Invite copied";
      else if (copy.isConnected) (link ??= field("Invite link", inviteLink(), 200, root)).select();
    });
    action("Leave & save flight", root, () => {
      photo = photograph(world);
      client.leave();
    });
  }
  async function summary(ended, reason) {
    open("Flight record", "summary");
    panel.classList.add("record-panel");
    if (leavingForHome) {
      const home = element("a", "Back to portfolio", root);
      home.href = $("portfolio").href;
      leavingForHome = false;
    }
    const capture = photo;
    photo = null;
    const record = element(
      "p",
      ended.name + " · " + (ended.score || 0) + (ended.score === 1 ? " takedown" : " takedowns"),
      root,
    );
    if (reason) element("small", reason, root);
    try {
      const blob = await postcard(capture, ended.name, ended.score || 0, LIVERIES[ended.self?.color]?.dot);
      if (!record.isConnected || !panel.open || screen !== "summary") return;
      if (fileURL) URL.revokeObjectURL(fileURL);
      fileURL = URL.createObjectURL(blob);
      const img = document.createElement("img");
      img.className = "flight-record";
      img.alt = "Maverick session postcard";
      img.src = fileURL;
      root.prepend(img);
      const file = new File([blob], "maverick-flight.png", { type: "image/png" });
      const actions = element("div", "", root);
      actions.className = "record-actions";
      if (navigator.clipboard?.write && window.ClipboardItem && (ClipboardItem.supports?.("image/png") ?? true)) {
        const copy = element("button", "Copy image", actions, "primary");
        copy.onclick = async () => {
          try {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            status.textContent = "Image copied";
          } catch {
            status.textContent = "Clipboard unavailable. Use Save PNG.";
          }
        };
      }
      const status = element("small", "", root);
      status.setAttribute("role", "status");
      const download = element("a", "Save PNG", actions);
      download.href = fileURL;
      download.download = file.name;
      if (navigator.canShare?.({ files: [file] }))
        action("Share snapshot", actions, async () => {
          try {
            await navigator.share({ files: [file], title: "Maverick flight record" });
          } catch (e) {
            if (e.name !== "AbortError") status.textContent = "Use Save PNG to share the image.";
          }
        });
    } catch {
      record.append(" · Snapshot unavailable");
    }
  }
  $("portfolio").addEventListener("click", (e) => {
    if (!client?.id || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    leavingForHome = true;
    photo = photograph(world);
    client.leave();
  });
  function openRoom() {
    if (client?.id) roomMenu();
    else if (!pending) lobby();
  }
  panel.addEventListener("close", () => {
    screen = "";
    if (pending && !client?.id) client?.leave();
    if (fileURL) {
      URL.revokeObjectURL(fileURL);
      fileURL = null;
    }
  });

  const scope = $("scope"),
    pen = scope.getContext("2d");
  // Heading-up radar. The rim is 1.6 times gun range; the wedge is the exact firing envelope the
  // worker uses, so a blip inside it while the jets share an altitude band is about to be hit.
  function radar(p, others) {
    const cx = 44,
      rim = 40,
      scale = rim / (LOCK_RANGE * 1.6),
      gun = LOCK_RANGE * scale;
    // Drawn at twice the pixel density for a crisp scope.
    pen.setTransform(2, 0, 0, 2, 0, 0);
    pen.clearRect(0, 0, 88, 88);
    pen.fillStyle = "#06121c";
    pen.beginPath();
    pen.arc(cx, cx, 43, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = "#d7e8eb26";
    pen.lineWidth = 1;
    for (const r of [gun, rim]) {
      pen.beginPath();
      pen.arc(cx, cx, r, 0, Math.PI * 2);
      pen.stroke();
    }
    const locked = !!p.lock,
      tracking = !!p.tracking;
    pen.beginPath();
    pen.moveTo(cx, cx);
    pen.arc(cx, cx, gun, -Math.PI / 2 - LOCK_BEARING, -Math.PI / 2 + LOCK_BEARING);
    pen.closePath();
    pen.fillStyle = locked ? "#ffc85a55" : tracking ? "#ffc85a2e" : "#9dd9e21c";
    pen.fill();
    pen.strokeStyle = locked ? "#ffc85acc" : "#9dd9e255";
    pen.stroke();
    for (const o of others) {
      const x = delta(o.x - p.x),
        y = delta(o.y - p.y),
        distance = Math.hypot(x, y);
      const bearing = angle(Math.atan2(x, -y) - p.yaw),
        r = Math.min(rim - 3, distance * scale);
      const px = cx + Math.sin(bearing) * r,
        py = cx - Math.cos(bearing) * r;
      const colour = LIVERIES[o.color]?.dot || "#e9eeef";
      pen.globalAlpha = o.downAt ? 0.35 : 1;
      pen.fillStyle = "#06121c";
      pen.fillRect(px - 3.5, py - 3.5, 7, 7);
      pen.fillStyle = colour;
      pen.fillRect(px - 2.5, py - 2.5, 5, 5);
      // Altitude: a tick above or below the blip when the other jet is well clear of yours.
      const dz = o.z - p.z;
      if (Math.abs(dz) > 18) {
        const dir = Math.sign(dz);
        pen.beginPath();
        pen.moveTo(px - 2.5, py - dir * 5);
        pen.lineTo(px + 2.5, py - dir * 5);
        pen.lineTo(px, py - dir * 8);
        pen.fill();
      }
      if (o.id === p.lock || o.id === p.tracking) {
        pen.strokeStyle = o.id === p.lock ? "#ffc85a" : "#ffc85a99";
        pen.setLineDash(o.id === p.lock ? [] : [2, 2]);
        pen.strokeRect(px - 5.5, py - 5.5, 11, 11);
        pen.setLineDash([]);
      }
      pen.globalAlpha = 1;
    }
    pen.fillStyle = LIVERIES[p.color]?.dot || "#9dd9e2";
    pen.beginPath();
    pen.moveTo(44, 38);
    pen.lineTo(48, 48);
    pen.lineTo(44, 45.5);
    pen.lineTo(40, 48);
    pen.fill();
  }
  function draw(frame, scene) {
    const p = frame.self,
      obj = frame.others.find((o) => o.id === (p.lock || p.tracking));
    const pos = obj && scene.screenPoint(obj.id);
    target.hidden = !pos || pos.x < 0.03 || pos.x > 0.97 || pos.y < 0.06 || pos.y > 0.94 || !!p.downAt;
    if (!target.hidden) {
      target.style.left = pos.x * 100 + "%";
      target.style.top = pos.y * 100 + "%";
      target.dataset.locked = String(!!p.lock);
      target.style.color = p.lock ? "" : LIVERIES[obj.color]?.dot || "";
      text(target.firstElementChild, obj.name);
    }
    if (performance.now() - lastHud < 95) return;
    lastHud = performance.now();
    radar(p, frame.others);
    if (client.ready && performance.now() > feedbackUntil) text($("room-feedback"), "");
    const count = frame.others.length + 1;
    text($("room-pilots"), count + " / 8 pilots");
    text($("room-ping"), (client.ping ?? "—") + " ms");
    const quality = client.ping == null ? "" : client.ping < 120 ? "good" : client.ping < 250 ? "fair" : "poor";
    const ping = $("room-ping");
    if (ping.dataset.quality !== quality) ping.dataset.quality = quality;
    text($("score"), p.score + " takedown" + (p.score === 1 ? "" : "s"));
    const hull = $("hull");
    if (hull.dataset.hp !== String(p.hp)) {
      hull.dataset.hp = String(p.hp);
      hull.setAttribute("aria-label", "Hull " + p.hp + " of 3");
    }
    const status = !client.ready
      ? "Reconnecting…"
      : p.downAt
        ? "Re-entry in " + Math.max(1, Math.ceil((REENTRY - frame.at + p.downAt) / 1000)) + "s"
        : p.shield > frame.at
          ? "Spawn shield"
          : count === 1
            ? "Waiting for a wingmate"
            : p.lock
              ? "Locked · firing"
              : p.tracking
                ? "Locking on…"
                : "Get a jet inside the radar wedge";
    text($("room-signal"), status);
  }
  return {
    open: openRoom,
    boot() {
      if (resume?.token && (!invitation() || invitation() === resume.code)) {
        open("Rejoining room", "lobby");
        connect(resume);
      } else if (invitation()) lobby();
    },
    get active() {
      return !!client?.id && !client.closed;
    },
    update: (dt, input) => client?.update(dt, input),
    draw,
    fire() { client?.fire(); },
    roll() {
      client?.roll();
    },
    copy: copyInvite,
  };
}
