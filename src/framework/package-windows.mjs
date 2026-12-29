import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { appSchemes } from './app-schemes.mjs';

// NSH writes schemes into Windows app.json. Check the staged metadata before
// exporting the ZIP and normalize it if the manifest used mixed case or duplicates.
function packageWindows() {
  const manifest = JSON.parse(readFileSync('nsh.json', 'utf8'));
  const schemes = appSchemes(manifest.schemes ?? []);
  const name = manifest.name;
  if (!name || /[\\/:*?"<>|]/.test(name) || name === '.' || name === '..') {
    throw new Error('Expected a Windows application name in nsh.json.');
  }
  const output = resolve(process.argv[2] ?? '.nsh/out');
  mkdirSync(output, { recursive: true });
  const staging = mkdtempSync(join(output, '.maomi-win-'));
  try {
    execFileSync('nsh', ['package', '--target', 'windows', '.', '-o', staging], { stdio: 'inherit' });
    const infoPath = join(staging, name, 'nsh', 'app.json');
    const info = JSON.parse(readFileSync(infoPath, 'utf8'));
    if (info.id !== manifest.id) throw new Error('Packaged app id differs from nsh.json.');
    const archive = name + '.zip';
    if (schemes.length && JSON.stringify(info.schemes) !== JSON.stringify(schemes)) {
      writeFileSync(infoPath, JSON.stringify({ ...info, schemes }), 'utf8');
      execFileSync('tar.exe', ['-a', '-cf', archive, '--', name], { cwd: staging, stdio: 'inherit' });
    }
    renameSync(join(staging, archive), join(output, archive));
    console.log('Windows ZIP: ' + join(output, archive));
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

try {
  packageWindows();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
