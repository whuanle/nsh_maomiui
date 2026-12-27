import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(import.meta.url);
const framework = resolve(dirname(script), '../src/framework');
export const files = JSON.parse(readFileSync(new URL('./framework-files.json', import.meta.url), 'utf8'));

export function copyFramework(destination) {
  for (const file of files) {
    if (typeof file !== 'string' || !file.split('/').every(part => /^[\w-]+(?:\.[\w-]+)*$/.test(part))) {
      throw new Error('Unexpected package file: ' + file);
    }
    const target = join(destination, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(framework, file), target);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  copyFramework(process.argv[2]);
}
