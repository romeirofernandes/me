// Capture the world canvas before returning to exploration. Menus, controls,
// other pilots' names and browser chrome never enter the exported image.
export function photograph(world) {
  const image = document.createElement("canvas");
  image.width = world.width;
  image.height = world.height;
  image.getContext("2d").drawImage(world, 0, 0);
  return image;
}
export function postcard(photo, name, score, accent = "#ff9c5b") {
  const card = document.createElement("canvas");
  const portrait = photo.height > photo.width;
  const w = card.width = portrait ? 800 : 1200;
  const border = 12, header = 68, footer = 144;
  const imageWidth = w - border * 2;
  const imageHeight = Math.round(Math.min(portrait ? 860 : 900, imageWidth * photo.height / photo.width));
  const h = card.height = header + imageHeight + footer;
  const ctx = card.getContext("2d");
  ctx.fillStyle = "#121e29";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent;
  ctx.fillRect(32, 25, 6, 21);
  ctx.font = "bold 25px monospace";
  ctx.fillStyle = "#f1f4f5";
  ctx.fillText("MAVERICK", 52, 44);
  ctx.textAlign = "right";
  ctx.font = "18px monospace";
  ctx.fillStyle = "#b6c7d2";
  ctx.fillText("FLIGHT RECORD  /  ROMEIRO.DEV", w - 32, 43);

  // In chase view the horizon and jet sit below centre. On a tall phone,
  // trim more sky than terrain while keeping the full wingspan.
  const sourceHeight = Math.min(photo.height, imageHeight * photo.width / imageWidth);
  const top = (photo.height - sourceHeight) * 0.58;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(photo, 0, top, photo.width, sourceHeight, border, header, imageWidth, imageHeight);

  ctx.textAlign = "left";
  ctx.font = "20px monospace";
  ctx.fillStyle = "#b6c7d2";
  ctx.fillText("CALLSIGN", 32, h - 89);
  const column = w - 207;
  ctx.fillText("TAKEDOWNS", column, h - 89);
  ctx.fillStyle = "#42505a";
  ctx.fillRect(column - 24, h - 104, 2, 74);
  ctx.fillStyle = "#f1f4f5";
  let size = 54;
  ctx.font = `bold ${size}px sans-serif`;
  while (size > 20 && ctx.measureText(name).width > column - 88)
    ctx.font = `bold ${--size}px sans-serif`;
  ctx.fillText(name, 32, h - 28);
  ctx.fillStyle = accent;
  ctx.font = "bold 54px monospace";
  ctx.fillText(String(score).padStart(2, "0"), column, h - 28);
  return new Promise((resolve, reject) =>
    card.toBlob(blob => blob ? resolve(blob) : reject(Error("Image export failed.")), "image/png"),
  );
}
