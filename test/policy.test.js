// The security policy of the site, and what the pages must respect for it to hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const pages = ["index.html", "classic.html"];
const policy = read('public/_headers').match(/Content-Security-Policy: (.+)/)[1];
const directive = name => policy.match(new RegExp(`(?:^|; )${name} ([^;]+)`))?.[1] ?? null;

test('the policy only runs scripts of this site and of WarLike Engine', () => {
  assert.equal(directive('default-src'), "'self'");
  // Scripts come from this site and from WarLike Engine, which this game runs on. No other origin, no wildcard.
  const origins = directive('script-src').split(' ').filter(source => !source.startsWith("'"));
  assert.deepEqual(origins, ['https://warlike-engine.pages.dev']);
  assert.doesNotMatch(directive('script-src'), /unsafe|\*/);
  for (const name of ['connect-src', 'img-src', 'media-src', 'frame-src']) {
    for (const source of directive(name).split(' ').filter(source => source.startsWith('http'))) {
      assert.ok(['https://warlike-engine.pages.dev', 'https://warlike-asset-stores.pages.dev'].includes(source), `${name}: ${source}`);
    }
  }
  assert.equal(directive('object-src'), "'none'");
});

test('no page writes a handler in its HTML, and a script written in a page is allowed by its hash only', () => {
  for (const page of pages) {
    const html = read(page);
    assert.doesNotMatch(html, /\son[a-z]+\s*=\s*["']/, page);
    for (const [, body] of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([^]*?)<\/script>/g)) {
      const hash = `'sha256-${createHash('sha256').update(body).digest('base64')}'`;
      assert.ok(directive('script-src').includes(hash), `${page}: a script written in the page is not allowed by the policy. Move it to a file, or add ${hash} to _headers.`);
    }
  }
});

test('no page loads a script or a stylesheet from another site', () => {
  for (const page of pages) assert.doesNotMatch(read(page), /<(script|link)[^>]+(src|href)=["']https?:/, page);
});

test('the version is declared', () => {
  assert.match(JSON.parse(read('package.json')).version, /^\d+\.\d+\.\d+$/);
});
