// Capture the world canvas before returning to exploration. Menus, controls,
// other pilots' names and browser chrome never enter the exported image.
export function photograph(world) {
  const image = document.createElement("canvas");
  image.width = world.width;
  image.height = world.height;
  image.getContext("2d").drawImage(world, 0, 0);
  return image;
}
export function postcard(photo, name, score) {
  const card = document.createElement("canvas");
  const portrait = photo.height > photo.width;
  const w = (card.width = portrait ? 800 : 1200);
  const h = (card.height = portrait ? 1200 : 800);
  const ctx = card.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const scale = Math.max(card.width / photo.width, card.height / photo.height);
  ctx.drawImage(
    photo,
    (w - photo.width * scale) / 2,
    (h - photo.height * scale) / 2,
    photo.width * scale,
    photo.height * scale,
  );
  const gradient = ctx.createLinearGradient(0, h - 360, 0, h);
  gradient.addColorStop(0, "transparent");
  gradient.addColorStop(1, "#071221");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, h - 360, w, 360);
  ctx.fillStyle = "#fff";
  ctx.font = "600 20px monospace";
  ctx.fillText("MAVERICK  /  FLIGHT RECORD", 48, h - 150);
  ctx.font = "bold 60px sans-serif";
  ctx.fillText(name, 46, h - 67, w - 285);
  ctx.textAlign = "right";
  ctx.font = "bold 70px monospace";
  ctx.fillText(String(score).padStart(2, "0"), w - 48, h - 90);
  ctx.font = "20px monospace";
  ctx.fillText("TAKEDOWNS", w - 48, h - 51);
  return new Promise((resolve, reject) =>
    card.toBlob((blob) => (blob ? resolve(blob) : reject(Error("Image export failed."))), "image/png"),
  );
}
