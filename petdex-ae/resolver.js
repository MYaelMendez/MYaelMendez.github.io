/* æ:///petdex resolver — a browser implementation of the namespace.
 *
 * The URI is the address. The HTTP path is the transport. A browser has no
 * native æ:// handler, so this module maps the namespace to this static host:
 *
 *   æ:///petdex                     -> manifest / list
 *   æ:///petdex/<slug>              -> { entry, pet, bytes, sha256, verified }
 *   æ:///petdex/<slug>/pet.json     -> pet document
 *   æ:///petdex/<slug>/spritesheet.webp -> { bytes, sha256, verified }
 *
 * Every spritesheet fetch is hashed and compared to the manifest before it is
 * returned. A mismatch is REFUSED, not a warning.
 */
(() => {
  'use strict';

  const NS = 'æ:///petdex';
  const manifestUrl = new URL('./manifest.json', document.baseURI).href;

  async function sha256(bytes) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async function getBytes(url) {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
    return new Uint8Array(await r.arrayBuffer());
  }

  async function getJSON(url) {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
    return r.json();
  }

  async function list() {
    const manifest = await getJSON(manifestUrl);
    if (manifest.schema !== 'ae/petdex/1') {
      throw new Error(`REFUSED: manifest schema ${manifest.schema} != ae/petdex/1`);
    }
    if (manifest.namespace !== NS) {
      throw new Error(`REFUSED: manifest namespace ${manifest.namespace} != ${NS}`);
    }
    return { namespace: NS, manifest, pets: manifest.pets };
  }

  async function resolve(uri) {
    if (typeof uri !== 'string') throw new Error('REFUSED: URI must be a string');

    if (uri === NS) return list();

    if (!uri.startsWith(NS + '/')) {
      throw new Error(`REFUSED: not a petdex URI: ${uri}`);
    }

    const parts = uri.slice(NS.length + 1).split('/').filter(Boolean);
    const slug = parts[0];
    if (!slug) throw new Error('REFUSED: empty slug');

    const { manifest } = await list();
    const entry = manifest.pets.find((p) => p.slug === slug);
    if (!entry) throw new Error(`REFUSED: unknown pet ${slug}`);

    const petUrl = new URL(entry.pet, document.baseURI).href;
    const sheetUrl = new URL(entry.spritesheet, document.baseURI).href;

    const pet = await getJSON(petUrl);
    if (pet.id !== entry.slug) {
      throw new Error(`REFUSED: pet id ${pet.id} != slug ${slug}`);
    }
    if (pet.receipt?.spritesheet_sha256 !== entry.sha256) {
      throw new Error(`REFUSED: pet receipt hash != manifest for ${slug}`);
    }

    if (parts[1] === 'pet.json') return pet;

    const bytes = await getBytes(sheetUrl);
    const actual = await sha256(bytes);
    if (actual !== entry.sha256) {
      throw new Error(`REFUSED: spritesheet hash ${actual} != ${entry.sha256}`);
    }

    if (parts[1] === 'spritesheet.webp') {
      return { uri, entry, pet, bytes, bytesLength: bytes.byteLength, sha256: actual, verified: true };
    }

    return { uri, entry, pet, bytes, bytesLength: bytes.byteLength, sha256: actual, verified: true };
  }

  window.aePetdex = { NS, list, resolve };
  window.aePetdexReady = true;
})();