// Each pair of bytes gives a run length and a palette index.
export function decodeGrid(data, size) {
  const grid = new Uint8Array(size);
  const bytes = atob(data);
  let offset = 0;
  for (let i = 0; i < bytes.length; i += 2) {
    const end = offset + bytes.charCodeAt(i);
    grid.fill(bytes.charCodeAt(i + 1), offset, end);
    offset = end;
  }
  return grid;
}
