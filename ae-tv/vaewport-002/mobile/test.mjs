import assert from 'node:assert/strict';
import test from 'node:test';

class Element extends EventTarget {
  hidden = false;
  disabled = false;
  textContent = '';
  click() { this.dispatchEvent(new Event('click')); }
}

class Video extends Element {
  paused = true;
  ended = false;
  muted = false;
  volume = 1;
  currentTime = 0;
  async play() {
    if (this.fail) throw new Error('Playback blocked');
    this.paused = false;
    this.ended = false;
    this.dispatchEvent(new Event('play'));
  }
  pause() {
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  }
}

test('mobile controls follow playback and report failures', async () => {
  const elements = {film: new Video(), play: new Element(), sound: new Element(), status: new Element(), controls: new Element()};
  globalThis.document = {getElementById: id => elements[id]};
  await import('./playback.mjs');
  const {film, play, sound, status, controls} = elements;
  const settle = () => new Promise(resolve => setImmediate(resolve));

  assert.equal(controls.hidden, false);
  play.click();
  await settle();
  assert.equal(film.paused, false);
  assert.match(play.textContent, /Pausar/);
  sound.click();
  assert.equal(film.muted, true);
  assert.match(sound.textContent, /Activar sonido/);
  film.muted = false;
  film.dispatchEvent(new Event('volumechange'));
  assert.match(sound.textContent, /Silenciar/);
  film.pause();
  assert.match(play.textContent, /Reproducir/);
  film.ended = true;
  film.currentTime = 32;
  film.dispatchEvent(new Event('ended'));
  assert.match(play.textContent, /de nuevo/);
  play.click();
  await settle();
  assert.equal(film.currentTime, 0);
  film.pause();
  film.fail = true;
  play.click();
  await settle();
  assert.equal(status.hidden, false);
  assert.match(status.textContent, /No se pudo reproducir/);
  assert.equal(play.disabled, false);
});
