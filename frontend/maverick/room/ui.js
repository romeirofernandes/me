import { previousFlight, RoomClient } from "./client.js";
import { angle, delta, REENTRY } from "./flight.js";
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
    visibleTarget = null,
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
    const form = element("form", "", root);
    form.className = "room-form";
    const name = field("Callsign", attempt?.name ?? resume?.name, 16, form);
    name.required = true;
    name.placeholder = "Your callsign";
    const code = field("Room code", attempt?.create ? "" : attempt?.code ?? invitation(), 6, form);
    code.parentElement.append(Object.assign(document.createElement("small"), { textContent: "Optional" }));
    code.placeholder = "Leave blank to create";
    code.autocapitalize = "characters";
    const error = element("p", message, form);
    error.className = "room-status";
    error.setAttribute("role", "status");
    const join = element("button", "", form, "primary");
    const sync = () => {
      join.textContent = code.value.trim() ? "Join room" : "Create room";
    };
    code.oninput = sync;
    sync();
    form.onsubmit = (e) => {
      e.preventDefault();
      if (pending) return;
      const callsign = name.value.trim(),
        roomCode = code.value.trim().toUpperCase();
      if (!callsign || (roomCode && !/^[A-Z0-9]{6}$/.test(roomCode))) {
        error.textContent = "Enter a callsign and a valid six-character room code.";
        return;
      }
      join.disabled = true;
      error.textContent = "Connecting…";
      connect({ name: callsign, code: roomCode || newCode(), create: !roomCode });
    };
    name.focus();
  }
  function connect(options) {
    pending = true;
    try {
      client = new RoomClient(options, (type, data) => {
        if (type === "ready") {
          pending = false;
          screen = "";
          if (!panel.hidden) closePanel();
          hud.hidden = false;
          start();
          inviteInAddress(client.code);
          $("room-name").textContent = client.code;
          $("room-feedback").textContent = "";
        } else if (type === "shot") {
          if (data.from !== client.id) trace(data.from, data.to);
          if (data.to && (data.from === client.id || data.to === client.id)) {
            feedbackUntil = performance.now() + 1500;
            $("room-feedback").textContent = data.from === client.id ? "Hit confirmed" : "Hull hit";
          }
          if (data.down && (data.from === client.id || data.to === client.id)) {
            $("room-feedback").textContent = data.from === client.id ? "Takedown confirmed" : "Ejecting";
          }
        } else if (type === "state") {
          latest = data;
          if (screen === "room" && !panel.hidden) roster();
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
          } else if (!panel.hidden || options.token) lobby(data || "Room closed.", options);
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
    const touch = matchMedia("(pointer:coarse), (max-width:640px)").matches;
    element(
      "small",
      touch ? "Hold Fire on a lock. Tap the stick to evade." : "Hold F on a lock. Press R to evade.",
      root,
    );
    const copy = action("Copy invite", root, async () => {
      if (await copyInvite()) copy.textContent = "Invite copied";
      else field("Invite link", inviteLink(), 200, root).select();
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
      const blob = await postcard(capture, ended.name, ended.score || 0);
      if (!record.isConnected || panel.hidden || screen !== "summary") return;
      if (fileURL) URL.revokeObjectURL(fileURL);
      fileURL = URL.createObjectURL(blob);
      const img = document.createElement("img");
      img.className = "flight-record";
      img.alt = "Maverick session postcard";
      img.src = fileURL;
      root.prepend(img);
      const file = new File([blob], "maverick-flight.png", { type: "image/png" });
      const download = element("a", "Save PNG", root);
      download.href = fileURL;
      download.download = file.name;
      if (navigator.canShare?.({ files: [file] }))
        action("Share snapshot", root, async () => {
          try {
            await navigator.share({ files: [file], title: "Maverick flight record" });
          } catch (e) {
            if (e.name !== "AbortError") record.textContent = "Use Save PNG to share the image.";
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
  function radar(p, others) {
    const cx = 44,
      radius = 39;
    pen.clearRect(0, 0, 88, 88);
    pen.fillStyle = "#06121c";
    pen.beginPath();
    pen.arc(cx, cx, 43, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = "#d7e8eb33";
    pen.lineWidth = 1;
    for (const r of [19, 39]) {
      pen.beginPath();
      pen.arc(cx, cx, r, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.beginPath();
    pen.moveTo(cx, 6);
    pen.lineTo(cx, cx);
    pen.stroke();
    for (const o of others) {
      const x = delta(o.x - p.x),
        y = delta(o.y - p.y),
        distance = Math.hypot(x, y);
      const bearing = angle(Math.atan2(x, -y) - p.yaw),
        r = Math.min(radius - 2, (distance / 750) * radius);
      const px = cx + Math.sin(bearing) * r,
        py = cx - Math.cos(bearing) * r;
      pen.fillStyle = o.downAt ? "#a1aeb7" : o.id === p.lock ? "#ffd070" : "#e9eeef";
      pen.fillRect(px - 2, py - 2, 4, 4);
    }
    pen.fillStyle = "#9dd9e2";
    pen.beginPath();
    pen.moveTo(44, 39);
    pen.lineTo(47, 47);
    pen.lineTo(41, 47);
    pen.fill();
  }
  function draw(frame, scene) {
    const p = frame.self,
      obj = frame.others.find((o) => o.id === (p.lock || p.tracking));
    const pos = obj && scene.screenPoint(obj.id);
    target.hidden = !pos || pos.x < 0.03 || pos.x > 0.97 || pos.y < 0.06 || pos.y > 0.94 || !!p.downAt;
    visibleTarget = target.hidden ? null : obj.id;
    if (!target.hidden) {
      target.style.left = pos.x * 100 + "%";
      target.style.top = pos.y * 100 + "%";
      target.dataset.locked = String(!!p.lock);
      text(target.firstElementChild, obj.name);
    }
    if (performance.now() - lastHud < 95) return;
    lastHud = performance.now();
    radar(p, frame.others);
    if (client.ready && performance.now() > feedbackUntil) text($("room-feedback"), "");
    const count = frame.others.length + 1;
    text($("room-pilots"), count + " / 8 pilots");
    text($("room-ping"), (client.ping ?? "—") + " ms");
    $("room-ping").dataset.quality = client.ping == null ? "" : client.ping < 120 ? "good" : client.ping < 250 ? "fair" : "poor";
    text($("score"), p.score + " takedown" + (p.score === 1 ? "" : "s"));
    const hull = $("hull");
    hull.dataset.hp = String(p.hp);
    hull.setAttribute("aria-label", "Hull " + p.hp + " of 3");
    const status = !client.ready
      ? "Reconnecting…"
      : p.downAt
        ? "Re-entry in " + Math.max(1, Math.ceil((REENTRY - frame.at + p.downAt) / 1000)) + "s"
        : p.shield > frame.at
          ? "Spawn shield"
          : count === 1
            ? "Waiting for a wingmate"
            : p.lock && visibleTarget
              ? "Lock · Fire"
              : p.tracking && visibleTarget
                ? "Acquiring…"
                : "";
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
    fire() {
      const target = visibleTarget === client?.self?.lock ? visibleTarget : null;
      if (client?.fire(target)) trace(client.id, target);
    },
    roll() {
      client?.roll();
    },
    copy: copyInvite,
  };
}
