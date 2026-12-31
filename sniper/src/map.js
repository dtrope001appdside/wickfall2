// Which place is played, and what the game rules need to know about it. The choice is made on the menu and takes effect with a reload.
import { Vector3 } from 'three';
let pick = null; try { pick = localStorage.getItem('duskline.map'); } catch {}
export const NIGHT = (new URLSearchParams(location.search).get('map') || pick) === 'night';
// Light that reaches people and guns from the lamps around them (night only): a soft part, and a strongest lamp with its direction.
export const POWER = { value: 1 }; // the harbour's electricity
export const LAMP = { uAmb: { value: new Vector3() }, uKey: { value: new Vector3() }, uDir: { value: new Vector3(0, 1, 0) } };
export const LAMP_GLSL = { pars: 'uniform vec3 uAmb, uKey, uDir;', add: 'vec3 lN=(vec4(normal,0.)*viewMatrix).xyz; reflectedLight.directDiffuse+=diffuseColor.rgb*(uAmb*(.75+.25*lN.y)+uKey*pow(max(0.,dot(lN,uDir)*.62+.38),1.5));' };
export const MAP = NIGHT ? {
  id: 'night', start: ['Hold the harbour', 'Your squad is with you. Here they come'], lost: 'Harbour lost', lead: 'A cargo harbour at night, in the rain. Hold it with your squad.', launcher: 'rocket launcher in the upstairs office',
  points: [[-6, 3.3, 3.6], [0, -5], [31, 18], [-18, -30], [24, -4], [-26, 26]], first: [[-4.5, 24], [5, 23], [-12, 16], [8, 19]], boom: [13, 14],
  perch: [[-39, 5.3, 22], [-39.2, 7.9, 9], [-31, 5.3, 17], [-22.6, 5.3, -19], [31, 3.75, 15]], fires: [[-17.6, 12.4, 0.9], [15.6, -14.5, 0.8], [36, 33, 0.7]],
  ways: [[8.75, -1.6, 2.7], [-6.6, -10.7, 2.7], [-17, 4, 3]],
  columns: [[-120, -150, 6], [74, 60, 6], [20, -190, 9], [-84, 38, 5]], heli: 27,
  drums: [[-3.6, 24], [6.4, 20.4], [-11, 27], [15, 22], [4.9, 11.4], [-8, 11.6], [-18, 20], [20, 9], [-16.5, -1], [13.6, -3.4], [-16, -20], [4, -20], [-26, 2], [22, -16]]
} : {
  id: 'compound', start: ['Hold the compound', 'Your squad is with you. Here they come'], lost: 'Compound lost', lead: null, launcher: 'rocket launcher on the upper floor',
  points: [[-3, -5.6, 3.6], [0, 12], [0, -5], [-25, 9], [24, 9], [-4, -20]], first: [[-3.5, 25], [4.5, 23], [-9, 11], [9, 16]], boom: [14, 17],
  perch: [[-16.8, 6.3, 3.4], [-33.2, 5.3, 17.2], [-20.6, 5.3, 17.1], [-15.2, 5.3, -20.4], [-37.6, 5.3, -9.4]], fires: [[-30.4, -5.2, 0.9], [19.8, -12.6, 0.8], [-22.4, 24.8, 0.7]],
  columns: [[-74, -58, 4], [66, -70, 7], [-20, -96, 5.5], [84, 18, 5]], heli: 30,
  drums: [[-3.6, 24], [6.4, 20.4], [-11, 27], [13.4, 24.5], [4.9, 9.4], [-6, 11.6], [-20, 16], [18.4, 13], [-12.5, 2], [13.6, -3.4], [-15.4, -15], [11, -19], [-27, 8], [26, 7.4]]
};
