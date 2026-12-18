import { Doom, RenderingMode, EvType, Skill } from '@reinbert/doom-ts';

const canvas = document.querySelector('canvas');
const form = document.querySelector('form');
const status = document.querySelector('output');
const version = document.querySelector('#version');
if (version) version.textContent = 'Build ' + new URL(import.meta.url).searchParams.get('v');
document.querySelector('#full').onclick = async () => {
  await canvas.parentElement.requestFullscreen();
  if (form.hidden) canvas.focus();
};

function fail(error) {
  console.error(error);
  status.textContent = `Fehler: ${error} – Zum Neustart Seite neu laden.`;
}

function installCheats(doom) {
  // The port lacks the automap cheat and uses Doom II music numbers for
  // pre-Ultimate versions. Handle those sequences before the status bar.
  const respond = doom.statusBar.responder.bind(doom.statusBar);
  let keys = '';
  doom.statusBar.responder = event => {
    if (event.type === EvType.KeyDown && event.data2 > 0) {
      event.data2 = String.fromCharCode(event.data2).toLowerCase().charCodeAt(0);
      keys = (keys + String.fromCharCode(event.data2)).slice(-8);
      if (keys.endsWith('iddt') && doom.autoMap.active) {
        doom.autoMap.cheating = (doom.autoMap.cheating + 1) % 3;
      }
      if (keys.endsWith('idmus')) return false;
      const music = keys.match(/idmus([1-3])([1-9])$/);
      if (music && doom.game.gameSkill !== Skill.Nightmare) {
        doom.dSound.changeMusic((Number(music[1]) - 1) * 9 + Number(music[2]), true);
      }
    }
    return respond(event);
  };
}

form.onsubmit = async event => {
  event.preventDefault();
  form.hidden = true;
  status.textContent = 'Lade DOOM.WAD …';
  try {
    const doom = new Doom({ iwad: 'DOOM.WAD', config: 'data:text/plain,', screen2d: canvas, input: canvas,
      renderingMode: RenderingMode.Legacy, episode: Number(form.elements.episode.value),
      skill: form.elements.skill.selectedIndex });
    // Stop the loop before another frame can mask the original loading error.
    doom.onError = error => {
      fail(error);
      doom.quit();
    };
    doom.iSound.audioCtx = new AudioContext();
    // Early WADs lack the separate status bar and intermission minus signs.
    const load = doom.wad.cacheLumpName.bind(doom.wad);
    doom.wad.cacheLumpName = (name, ...args) => {
      if ((name === 'STTMINUS' || name === 'WIMINUS') && doom.wad.checkNumForName(name) < 0) {
        name = 'STCFN045';
      }
      return load(name, ...args);
    };
    installCheats(doom);
    await doom.init();
    if (doom.quitted) return;
    canvas.width = doom.rVideo.width;
    canvas.height = doom.rVideo.height;
    status.textContent = '';
    canvas.blur();
    canvas.focus();
  } catch (error) { fail(error); }
};
