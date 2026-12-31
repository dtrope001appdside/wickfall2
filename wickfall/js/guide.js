// The optional spoken introduction on the "Tonight you are" screen: what the game is, and what this role has to do.
// Every line has a recording in voice/<id>.mp3 (Kokoro voice bm_george). If a line changes here, record it again.
import { audio } from './audio.js';
export const LINES = {
  night: 'Welcome to Wickfall. Ten lantern guests are shut in for the night. One of them is secretly the Snuffer, who can put out your light with one close strike.',
  ends: 'The night is over when the Snuffer is caught, when every other light is out, or when dawn comes.',
  wick: 'You are a Wick. Your goal is to stay lit until dawn, or to help catch the Snuffer.',
  wick2: 'Walk over five embers to make a spark, and throw it at the Snuffer. Stand beside a fallen guest to learn a clue about who it is.',
  keeper: 'You are the Keeper, and you hold the only match. Your goal is to work out who the Snuffer is, and hit them with it twice.',
  keeper2: 'Watch everyone, and read the clues beside fallen guests. If you hit an innocent guest, you drop the match.',
  host: 'Welcome to Wickfall. Ten lantern guests are shut in for the night, and you are secretly the Snuffer.',
  snuffer: 'Your goal is to put out every other light before dawn, without being caught.',
  snuffer2: 'Get close to someone who is alone, and press Snuff. Your darts work from further away. If the others see you strike, the Keeper will come for you.',
  wild: 'Welcome to Wildfire. There are no secrets tonight. It is every lantern for itself.',
  wild2: 'Your goal is to be the first to fifteen knockouts, or to have the most when time runs out.',
  wild3: 'Hold the throw button to keep firing, and drag it to aim. Dash to dodge. Pick up fireworks and powers to get stronger.',
  move: 'Move with your left thumb, or with the arrow keys. You can take ten shots, and green healing pods give you back some health. Good luck.',
};
export const SCRIPT = { wick: ['night', 'ends', 'wick', 'wick2', 'move'], keeper: ['night', 'ends', 'keeper', 'keeper2', 'move'], snuffer: ['host', 'snuffer', 'snuffer2', 'move'], fighter: ['wild', 'wild2', 'wild3', 'move'] };
let run = 0;
export const guide = {
  on: false,
  // Plays the lines for a role. line(text) shows each one as it is spoken; done() runs only if it was not stopped.
  async play(role, line, done) {
    const me = ++run, ids = SCRIPT[role]; this.on = true; const clips = ids.map(id => audio.clip(`voice/${id}.mp3`));
    for (let i = 0; i < ids.length; i++) {
      const buf = await clips[i]; if (me !== run) return; line(LINES[ids[i]]);
      if (buf) await audio.say(buf); else await new Promise(r => setTimeout(r, 1200 + LINES[ids[i]].length * 60)); // no sound available: leave time to read
      if (me !== run) return; await new Promise(r => setTimeout(r, 250)); if (me !== run) return;
    }
    this.on = false; done();
  },
  stop() { run++; this.on = false; audio.hush(); },
};
