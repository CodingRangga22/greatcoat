// The 24 landmarks as data: where each stands, how high its label floats, and what it says when you arrive.
// `stop` is the patch of open ground, beside the thing itself, that every road and errand leads to.
export const LANDMARKS = [
  { id: 'chin', name: "The Sleeper's Chin", x: 0, z: -1420, tall: 24, stop: [0, -1398], says: 'You could post a letter in his moustache. Somebody has.' },
  { id: 'tower', name: 'Top Button Tower', x: -190, z: -1090, tall: 62, stop: [-158, -1068], says: 'A spare button on its edge, and forty people living in the holes.' },
  { id: 'label', name: "The Maker's Label", x: 250, z: -1240, tall: 58, stop: [236, -1200], says: 'DO NOT BOIL. DO NOT WRING. KEEP WARM.' },
  { id: 'pines', name: 'Fur Collar Pines', x: -430, z: -1290, tall: 40, stop: [-392, -1262], says: 'The fur of the collar. It moults in spring.' },
  { id: 'beacon', name: 'Collar Stud Beacon', x: 480, z: -1250, tall: 46, stop: [462, -1222], says: 'A brass stud, polished daily by nobody anyone has met.' },
  { id: 'watch', name: 'The Pocket Watch', x: -330, z: -905, tall: 74, stop: [-292, -868], says: 'Half buried, wholly correct.' },
  { id: 'town', name: 'Breast Pocket Town', x: -330, z: -440, tall: 34, stop: [-318, -412], says: 'Warmest beds on the coat. It is directly over his heart.' },
  { id: 'ticket', name: 'The Ticket', x: -560, z: -330, tall: 44, stop: [-528, -318], says: 'One way. Punched twice.' },
  { id: 'mill', name: 'Cotton Reel Mill', x: 190, z: -960, tall: 58, stop: [186, -918], says: 'It turns all night. So does everybody trying to sleep near it.' },
  { id: 'pincushion', name: 'Pincushion Hill', x: 470, z: -250, tall: 62, stop: [452, -196], says: 'Mind the pins. The pins do not mind you.' },
  { id: 'toll', name: 'Tape Measure Toll', x: 180, z: -180, tall: 26, stop: [176, -158], says: 'Hob Selvedge charges by the inch and rounds up.' },
  { id: 'buckle', name: 'The Great Buckle', x: 0, z: 60, tall: 96, stop: [84, 84], says: 'Ninety metres of brass, and it still pinches after supper.' },
  { id: 'safety-pin', name: 'Safety Pin Span', x: -420, z: 90, tall: 46, stop: [-392, 112], says: 'Half open. The name is an ambition.' },
  { id: 'market', name: 'Hip Pocket Market', x: 440, z: 480, tall: 26, stop: [428, 508], says: 'Mrs Placket sells everything twice.' },
  { id: 'sweet', name: 'The Boiled Sweet', x: 600, z: 700, tall: 34, stop: [570, 684], says: 'He was saving it.' },
  { id: 'moth-lake', name: "Moth's Bite Lake", x: -420, z: 520, tall: 14, stop: [-292, 482], says: 'Perfectly round. Nobody likes to say why.' },
  { id: 'sunflowers', name: 'The Sunflower Patch', x: -560, z: 830, tall: 22, stop: [-512, 792], says: 'A square of some other cloth, sewn on with great love and no skill.' },
  { id: 'falls', name: 'Loose Thread Falls', x: 330, z: 1010, tall: 38, stop: [262, 1010], says: 'Do not pull it.' },
  { id: 'thimble', name: 'The Thimble Light', x: -260, z: 1330, tall: 52, stop: [-236, 1300], says: 'Old Tuck keeps the lamp. The lamp keeps Old Tuck.' },
  { id: 'scissors', name: 'Scissor Bridge', x: 560, z: 1280, tall: 56, stop: [540, 1246], says: 'Opens for boats. Does not discuss it.' },
  { id: 'elbow', name: 'Leather Elbow', x: 1470, z: -430, tall: 16, stop: [1430, -408], says: 'Worn smooth by a hundred years of leaning.' },
  { id: 'key', name: 'The Lost Key', x: 1420, z: 60, tall: 40, stop: [1398, 88], says: 'It opens something. The something has been very quiet.' },
  { id: 'harbour', name: 'Right Cuff Harbour', x: 1420, z: 600, tall: 34, stop: [1398, 566], says: 'Boats go out past the buttons and come back smelling of wool.' },
  { id: 'orchard', name: 'Left Cuff Orchard', x: -1500, z: 360, tall: 22, stop: [-1462, 372], says: 'He pushes up his sleeve in summer. The apples like it.' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);
