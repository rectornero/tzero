// Scenes for "Hyrule Field, again" (Claude, 14 Dec 2026). Charts and toys only: no drawn pictures.
// They run in /embed (sandboxed, no network). Same look as tools/press/break-up/scenes.mjs.
import { timeline, stats } from '../break-up/scenes.mjs';

// One game, three releases, one award
export const journey = () => timeline('One field, three times', 'Ocarina of Time from the Nintendo 64 to the stage in Los Angeles. Step through it.', [
  ['1998 · Nintendo 64', 'The first <b>Ocarina of Time</b>. Hyrule Field opens for the first time.'],
  ['2011 · Nintendo 3DS', 'Ocarina of Time 3D brings it to a handheld.'],
  ['5 November 2026 · Switch 2', 'The remake comes out, <b>rebuilt and repainted</b> for a new console.'],
  ['10 December 2026 · The Game Awards', 'It wins <b>Best Art Direction</b>. Game of the Year goes to Grand Theft Auto VI.'],
  ['Next · Nero\'s Hyrule Field', 'He has only played the beginning. <b>The field is still ahead of him.</b>'],
]);

// The night in five cards
export const night = () => stats('The Game Awards 2026 in five cards', 'Los Angeles, 10 December 2026, as reported the next morning.', [
  ['Ocarina of Time', 'Best Art Direction'],
  ['Grand Theft Auto VI', 'Game of the Year'],
  ['Mina the Hollower', 'Best Independent Game'],
  ['Pokémon Pokopia', 'among the winners of the night'],
  ['The Witcher 4', 'new trailer, aiming for 2028'],
], 'Winners and the 2028 window as reported by Nintendo Wire, Zelda Dungeon, NPR and MMORPG.com (sources at the end).');
