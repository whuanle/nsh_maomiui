import assert from 'node:assert/strict';
import test from 'node:test';
import { checkCoreVersion, checkExtensionVersion } from '../scripts/package-versions.mjs';

const core = '0.1.0-preview.6';
const check = (version, base = core) => checkExtensionVersion('maomi-ui-editor', version, base);

test('only the core fixes the patch at zero', () => {
  checkCoreVersion(core);
  checkCoreVersion('12.34.0-beta-test.1');
  assert.throws(() => checkCoreVersion('0.1.1-preview.6'), /X.Y.0/);
  check(core);
  check('0.1.1-preview.1');
  check('0.1.12-alpha.1');
});

test('compare the numeric version before considering the release channel', () => {
  check('0.10.0-alpha', '0.9.0-rc.1');
  check('1.0.0-alpha', '0.99.0-rc.1');
  assert.throws(() => check('0.9.99-rc.99', '0.10.0-alpha'), /must be >=/);
});

test('prerelease ordering includes every identifier, with numeric sequences compared by value', () => {
  check('0.1.0-preview.10');
  check('0.1.0-preview.6.1');
  check('0.1.0-rc.1');
  check('0.1.0-preview.a');
  for (const version of ['0.1.0-preview.5', '0.1.0-preview', '0.1.0-alpha.99', '0.1.0-1']) {
    assert.throws(() => check(version), /maomi-ui-editor .* must be >= maomi-ui 0.1.0-preview.6/);
  }
  assert.throws(() => check('0.1.0-preview.9', '0.1.0-preview.10'), /must be >=/);
});

test('require canonical prerelease versions in both package roles', () => {
  for (const invalid of [null, 1, '0.1.0', '0.1.0-', '0.01.0-rc', '0.1.00-rc', '0.1.0-rc.01',
    '0.1.0-rc..1', '0.1.0-rc+build', '0.1.0-rc_1', '0.1.0-rc.1 ', 'v0.1.0-rc']) {
    assert.throws(() => checkCoreVersion(invalid), /must use/);
    assert.throws(() => check(invalid), /must use/);
  }
});
