// The 8 towns as data: one settlement in each region of the coat, with the green where its stalls go up, and
// the edge where the road to it stops, to which its people come down and wave. Each says one thing when it is joined
// to the rest, and another when it is cut off.
import { landmarkById } from '../landmarks/24-landmarks.js';

const at = (id) => landmarkById(id).stop;

export const TOWNS = [
  { id: 'tower', region: 'collar', name: 'Top Button Tower', stop: at('tower'), green: [-128, -1046], edge: [-92, -1004], facing: 1.5, people: 40, joined: 'Post twice a day. We have started to complain about the post.', cutOff: 'Forty of us in four holes, and nobody new to talk to.' },
  { id: 'town', region: 'chest', name: 'Breast Pocket Town', stop: at('town'), green: [-352, -384], edge: [-104, -478], facing: 1.5, people: 160, joined: 'Carts at both gates! Somebody has bought a second hat.', cutOff: 'We can hear the market when the wind is right. That is all we get of it.' },
  { id: 'safety-pin', region: 'belt', name: 'Safety Pin Span', stop: at('safety-pin'), green: [-352, 150], edge: [-44, 82], facing: 1.5, people: 30, joined: 'We have had to put up a second hook for all the coats.', cutOff: 'The road stops. So do we, mostly.' },
  { id: 'market', region: 'hip', name: 'Hip Pocket Market', stop: at('market'), green: [392, 536], edge: [352, 436], facing: 3.14, people: 90, joined: 'Everything sold twice, dear, and once more for luck.', cutOff: 'Eleven stalls and we are buying from each other.' },
  { id: 'pleat', region: 'skirts', name: 'Pleat Green', stop: [-300, 842], green: [-318, 796], edge: [24, 752], facing: 1.5, people: 60, joined: 'The bell rings for carts now. It used to ring for bees.', cutOff: 'Nobody has been by since the bell was new.' },
  { id: 'thimble', region: 'hem', name: 'The Thimble Light', stop: at('thimble'), green: [-204, 1268], edge: [-34, 1284], facing: 1.5, people: 25, joined: 'Oil on Mondays, news on Tuesdays. We are quite spoilt.', cutOff: 'I light the lamp. I do wonder who for.' },
  { id: 'orchard', region: 'left-sleeve', name: 'Left Cuff Orchard', stop: at('orchard'), green: [-1428, 340], edge: [-1396, 300], facing: 2.5, people: 45, joined: 'They are eating our apples at the far end of the coat.', cutOff: 'A great many apples, and only us.' },
  { id: 'harbour', region: 'right-sleeve', name: 'Right Cuff Harbour', stop: at('harbour'), green: [1366, 540], edge: [1372, 500], facing: 3.14, people: 80, joined: 'Fish out, wool in, and the seal has a hat.', cutOff: 'Boats come in. Nothing goes up the road.' },
];

export const townById = (id) => TOWNS.find((t) => t.id === id);
