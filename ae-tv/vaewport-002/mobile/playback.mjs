const video = document.getElementById('film');
const play = document.getElementById('play');
const sound = document.getElementById('sound');
const status = document.getElementById('status');

function update() {
  play.textContent = video.ended ? '↻ Reproducir de nuevo' : video.paused ? '▶ Reproducir' : '⏸ Pausar';
  sound.textContent = video.muted || video.volume === 0 ? '🔇 Activar sonido' : '🔊 Silenciar';
}

play.addEventListener('click', async () => {
  if (!video.paused && !video.ended) {
    video.pause();
    return;
  }
  play.disabled = true;
  status.hidden = true;
  try {
    if (video.ended) video.currentTime = 0;
    await video.play();
  } catch {
    status.textContent = 'No se pudo reproducir. Usa los controles del video o descarga el MP4.';
    status.hidden = false;
  } finally {
    play.disabled = false;
    update();
  }
});

sound.addEventListener('click', () => {
  if (video.muted || video.volume === 0) {
    if (video.volume === 0) video.volume = 1;
    video.muted = false;
  } else {
    video.muted = true;
  }
  update();
});

for (const event of ['play', 'pause', 'ended', 'volumechange']) video.addEventListener(event, update);
video.addEventListener('error', () => {
  status.textContent = 'No se pudo cargar el video. Descarga el MP4 para intentarlo de nuevo.';
  status.hidden = false;
});
update();
document.getElementById('controls').hidden = false;
