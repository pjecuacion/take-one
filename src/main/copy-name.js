// The name of the cleaned or enhanced copy, next to the original (R60, R68). Never an existing file.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { cleanBase } from '../shared/file-cleanup-plan.js';
import { uniqueName } from '../shared/file-names.js';

/** A free name: "<name> (clean).mp4", then "<name> (clean) (2).mp4", … (or "(enhanced)"). */
export function freeName(input, ext, suffix = 'clean') {
  const dir = path.dirname(input);
  const taken = (name) => existsSync(path.join(dir, name)) || existsSync(path.join(dir, `${name}.part`));
  return path.join(dir, uniqueName(cleanBase(input, suffix), ext, taken));
}
