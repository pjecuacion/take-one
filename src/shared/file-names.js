// File names for takes: "YYYY-MM-DD HH-mm-ss.mp4", never overwriting, plus raw-file names.
const pad = (n) => String(n).padStart(2, '0');

export function takeName(date) {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
  return `${day} ${time}`;
}

/** "base.ext", or "base (2).ext", "base (3).ext"… for the first name that doesn't exist yet. */
export function uniqueName(base, ext, exists) {
  let name = `${base}.${ext}`;
  for (let n = 2; exists(name); n += 1) name = `${base} (${n}).${ext}`;
  return name;
}

export const rawName = (base, ext) => `${base}.raw.${ext}`;

export function baseFromRaw(fileName) {
  return fileName.replace(/\.raw\.(mp4|webm)$/i, '');
}
