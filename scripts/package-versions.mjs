// The release channel is part of the version. Numeric identifiers compare by
// value, while non-numeric identifiers use case-sensitive ASCII ordering.
const format = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)-([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*)$/;

function parse(name, version) {
  const match = typeof version === 'string' && format.exec(version);
  if (!match || match[4].split('.').some(part => /^0[0-9]+$/.test(part))) {
    throw new Error(name + ' must use X.Y.Z-<prerelease>, got ' + JSON.stringify(version));
  }
  const [, major, minor, patch, suffix] = match;
  return [major, minor, patch, ...suffix.split('.')];
}

function compare(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] === b[i]) continue;
    const leftNumeric = /^[0-9]+$/.test(a[i]);
    const rightNumeric = /^[0-9]+$/.test(b[i]);
    if (leftNumeric !== rightNumeric) return leftNumeric ? -1 : 1;
    if (leftNumeric && a[i].length !== b[i].length) return a[i].length - b[i].length;
    return a[i] < b[i] ? -1 : 1;
  }
  return a.length - b.length;
}

export function checkCoreVersion(version) {
  const parts = parse('maomi-ui', version);
  if (parts[2] !== '0') throw new Error('maomi-ui must use X.Y.0-<prerelease>, got ' + version);
  return parts;
}

export function checkExtensionVersion(name, version, coreVersion) {
  const core = checkCoreVersion(coreVersion);
  if (compare(parse(name, version), core) < 0) {
    throw new Error(name + ' ' + version + ' must be >= maomi-ui ' + coreVersion);
  }
}
