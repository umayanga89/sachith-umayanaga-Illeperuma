import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePublicShareUrl } from './shareUrl';

test('resolvePublicShareUrl maps ais-dev preview origin to public ais-pre URL', () => {
  const res = resolvePublicShareUrl(
    'https://ais-dev-be63rtebbgritzu744obny-291279098620.asia-northeast1.run.app',
  );
  assert.equal(
    res.shareUrl,
    'https://ais-pre-be63rtebbgritzu744obny-291279098620.asia-northeast1.run.app/',
  );
  assert.equal(res.isDevPreview, true);
});

test('resolvePublicShareUrl preserves public ais-pre and custom origins', () => {
  const pre = resolvePublicShareUrl(
    'https://ais-pre-be63rtebbgritzu744obny-291279098620.asia-northeast1.run.app',
  );
  assert.equal(
    pre.shareUrl,
    'https://ais-pre-be63rtebbgritzu744obny-291279098620.asia-northeast1.run.app/',
  );
  assert.equal(pre.isDevPreview, false);

  const local = resolvePublicShareUrl('http://localhost:3000');
  assert.equal(local.shareUrl, 'http://localhost:3000/');
  assert.equal(local.isDevPreview, false);
});
