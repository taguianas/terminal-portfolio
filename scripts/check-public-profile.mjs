import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { INITIAL_FS, HOME, getNode } from '../src/data/fs.js';
import { PROFILE, UI } from '../src/data/profile.js';
import { OPPORTUNITY } from '../src/data/opportunity.js';

const staleSearch = /alternance|work.study|apprenticeship|fourth.year|4e année|4th year/i;
const privateContact = /mailto:|tel:|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
const oldDocument = /(?:^|\/)\w*(?:resume|curriculum|cv)\w*\.pdf$/i;
const root = getNode(INITIAL_FS, HOME);
assert(root);

function inspect(node, path = '') {
  assert(!oldDocument.test(path), 'A private document remains in the virtual filesystem');
  if (node.type === 'dir') {
    for (const [name, child] of Object.entries(node.children)) inspect(child, `${path}/${name}`);
  } else {
    assert(!privateContact.test(node.content || ''), 'Private contact data remains in exported content');
    assert(!staleSearch.test(node.content || ''), 'An outdated profile remains in exported content');
  }
}
inspect(root);
for (const lang of ['fr', 'en']) {
  assert.equal(PROFILE[lang].availability, OPPORTUNITY[lang]);
  assert(PROFILE[lang].about.includes(OPPORTUNITY[lang]));
  assert.equal(UI[lang].ctaText, OPPORTUNITY[lang]);
  assert(!staleSearch.test(JSON.stringify(PROFILE[lang])));
}
assert(root.children['about.txt'].content.includes(OPPORTUNITY.en));
assert(root.children['contact.info'].content.includes(OPPORTUNITY.en));

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}
for (const path of files('public')) {
  assert(!oldDocument.test(path.replaceAll('\\', '/')), 'A private document remains in public assets');
  assert(!readFileSync(path).subarray(0, 5).equals(Buffer.from('%PDF-')), 'A PDF remains in public assets');
}
for (const path of files('src').concat(['README.md', 'index.html'])) {
  const text = readFileSync(path, 'utf8');
  assert(!privateContact.test(text), `Private contact reference in ${path}`);
  assert(!staleSearch.test(text), `Outdated profile reference in ${path}`);
  assert(!/window\.print\(|resume\.pdf/.test(text), `Removed document action in ${path}`);
}

execFileSync(process.execPath, ['kali-vm/export-home.mjs']);
for (const path of files('kali-vm/home')) {
  assert(!oldDocument.test(path.replaceAll('\\', '/')));
  assert(!privateContact.test(readFileSync(path, 'utf8')));
  assert(!staleSearch.test(readFileSync(path, 'utf8')));
}
console.log('Public assets, FR/EN profiles, virtual files and Kali export checks passed.');
