import test from 'node:test';
import assert from 'node:assert/strict';
import { detectMobilePlatform, isRunningStandalone } from './pwa';

test('detectMobilePlatform identifies iOS, Android, and desktop user agents', () => {
  assert.equal(
    detectMobilePlatform(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
    ),
    'ios',
  );
  assert.equal(
    detectMobilePlatform(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile',
    ),
    'android',
  );
  assert.equal(
    detectMobilePlatform(
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0',
    ),
    'desktop',
  );
});

test('isRunningStandalone detects Chromium and iOS standalone flags', () => {
  assert.equal(isRunningStandalone(true, false), true);
  assert.equal(isRunningStandalone(false, true), true);
  assert.equal(isRunningStandalone(false, false), false);
});
