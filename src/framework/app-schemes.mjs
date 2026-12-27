import { readFileSync } from 'node:fs';

const reserved = JSON.parse(readFileSync(new URL('./reserved-schemes.json', import.meta.url), 'utf8'));

export function appSchemes(values) {
  if (!Array.isArray(values)) throw new Error('Expected an array of URL schemes.');
  const schemes = new Set();
  for (const value of values) {
    if (typeof value !== 'string' || !/^[a-z][a-z0-9+.-]*$/i.test(value) || reserved.includes(value.toLowerCase())) {
      throw new Error('Expected a custom URL scheme without ://, received ' + value);
    }
    schemes.add(value.toLowerCase());
  }
  return [...schemes];
}
