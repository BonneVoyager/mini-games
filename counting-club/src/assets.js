'use strict';

const art = {
  cover: 'assets/scenes/home-landscape.webp',
  field: 'assets/scenes/meadow.webp',
  logo: 'assets/logo.webp',
  logoPl: 'assets/logo-pl.webp',
  mobile: 'assets/scenes/home-portrait.webp',
  tall0: 'assets/scenes/kitchen-portrait.webp',
  wide0: 'assets/scenes/kitchen-landscape.webp'
};

const voices = {
  surprise0: 'assets/audio/surprise0.mp3',
  surprise1: 'assets/audio/surprise1.mp3',
  surprise2: 'assets/audio/surprise2.mp3',
  n0: 'assets/audio/n0.mp3',
  n1: 'assets/audio/n1.mp3',
  n2: 'assets/audio/n2.mp3',
  n3: 'assets/audio/n3.mp3',
  n4: 'assets/audio/n4.mp3',
  n5: 'assets/audio/n5.mp3',
  n6: 'assets/audio/n6.mp3',
  n7: 'assets/audio/n7.mp3',
  n8: 'assets/audio/n8.mp3',
  n9: 'assets/audio/n9.mp3',
  n10: 'assets/audio/n10.mp3',
  plus: 'assets/audio/plus.mp3',
  minus: 'assets/audio/minus.mp3',
  equals: 'assets/audio/equals.mp3',
  play: 'assets/audio/play.mp3',
  choose: 'assets/audio/choose.mp3',
  pickfood: 'assets/audio/pickfood.mp3',
  pickanimal: 'assets/audio/pickanimal.mp3',
  pickjump: 'assets/audio/pickjump.mp3',
  kitchen: 'assets/audio/kitchen.mp3',
  animals: 'assets/audio/animals.mp3',
  jumps: 'assets/audio/jumps.mp3',
  add: 'assets/audio/add.mp3',
  take: 'assets/audio/take.mp3',
  join: 'assets/audio/join.mp3',
  leave: 'assets/audio/leave.mp3',
  forward: 'assets/audio/forward.mp3',
  back: 'assets/audio/back.mp3',
  howmany: 'assets/audio/howmany.mp3',
  left: 'assets/audio/left.mp3',
  landed: 'assets/audio/landed.mp3',
  count: 'assets/audio/count.mp3',
  try: 'assets/audio/try.mp3',
  right0: 'assets/audio/right0.mp3',
  right1: 'assets/audio/right1.mp3',
  right2: 'assets/audio/right2.mp3',
  right3: 'assets/audio/right3.mp3',
  right4: 'assets/audio/right4.mp3',
  right5: 'assets/audio/right5.mp3',
  done: 'assets/audio/done.mp3',
  again: 'assets/audio/again.mp3',
  next: 'assets/audio/next.mp3',
  add1: 'assets/audio/add1.mp3',
  take1: 'assets/audio/take1.mp3',
  add2: 'assets/audio/add2.mp3',
  take2: 'assets/audio/take2.mp3',
  add3: 'assets/audio/add3.mp3',
  take3: 'assets/audio/take3.mp3',
  add4: 'assets/audio/add4.mp3',
  take4: 'assets/audio/take4.mp3',
  add5: 'assets/audio/add5.mp3',
  take5: 'assets/audio/take5.mp3',
  pick: 'assets/audio/pick.mp3',
  first: 'assets/audio/first.mp3',
  count0: 'assets/audio/count0.mp3',
  look: 'assets/audio/look.mp3',
  more: 'assets/audio/more.mp3',
  fewer: 'assets/audio/fewer.mp3',
  jump1: 'assets/audio/jump1.mp3',
  jump2: 'assets/audio/jump2.mp3',
  jump3: 'assets/audio/jump3.mp3',
  jump4: 'assets/audio/jump4.mp3',
  jump5: 'assets/audio/jump5.mp3',
  back1: 'assets/audio/back1.mp3',
  back2: 'assets/audio/back2.mp3',
  back3: 'assets/audio/back3.mp3',
  back4: 'assets/audio/back4.mp3',
  back5: 'assets/audio/back5.mp3',
  join1: 'assets/audio/join1.mp3',
  join2: 'assets/audio/join2.mp3',
  join3: 'assets/audio/join3.mp3',
  join4: 'assets/audio/join4.mp3',
  join5: 'assets/audio/join5.mp3',
  leave1: 'assets/audio/leave1.mp3',
  leave2: 'assets/audio/leave2.mp3',
  leave3: 'assets/audio/leave3.mp3',
  leave4: 'assets/audio/leave4.mp3',
  leave5: 'assets/audio/leave5.mp3'
};

// Keep the displayed name, picture and pronunciation together. Saved picks use array indexes.
function registerItems(kind, items) {
  return items.map(([en, pl, picture, voice], i) => {
    art[kind + i] = picture;
    voices[kind + i] = voice;
    return { en, pl };
  });
}

const foods = registerItems('food', [
  ['Apple', 'Jabłko', 'assets/food/apple.webp', 'assets/audio/apple.mp3'],
  ['Banana', 'Banan', 'assets/food/banana.webp', 'assets/audio/banana.mp3'],
  ['Pear', 'Gruszka', 'assets/food/pear.webp', 'assets/audio/pear.mp3'],
  ['Grapes', 'Winogrona', 'assets/food/grapes.webp', 'assets/audio/grapes.mp3'],
  ['Strawberry', 'Truskawka', 'assets/food/strawberry.webp', 'assets/audio/strawberry.mp3'],
  ['Watermelon', 'Arbuz', 'assets/food/watermelon.webp', 'assets/audio/watermelon.mp3'],
  ['Orange', 'Pomarańcza', 'assets/food/orange.webp', 'assets/audio/orange.mp3'],
  ['Pineapple', 'Ananas', 'assets/food/pineapple.webp', 'assets/audio/pineapple.mp3'],
  ['Kiwi', 'Kiwi', 'assets/food/kiwi.webp', 'assets/audio/kiwi.mp3'],
  ['Cherries', 'Wiśnie', 'assets/food/cherries.webp', 'assets/audio/cherries.mp3'],
  ['Carrot', 'Marchewka', 'assets/food/carrot.webp', 'assets/audio/carrot.mp3'],
  ['Broccoli', 'Brokuł', 'assets/food/broccoli.webp', 'assets/audio/broccoli.mp3'],
  ['Corn', 'Kukurydza', 'assets/food/corn.webp', 'assets/audio/corn.mp3'],
  ['Pepper', 'Papryka', 'assets/food/pepper.webp', 'assets/audio/pepper.mp3'],
  ['Eggplant', 'Bakłażan', 'assets/food/eggplant.webp', 'assets/audio/eggplant.mp3'],
  ['Pumpkin', 'Dynia', 'assets/food/pumpkin.webp', 'assets/audio/pumpkin.mp3'],
  ['Cucumber', 'Ogórek', 'assets/food/cucumber.webp', 'assets/audio/cucumber.mp3'],
  ['Radish', 'Rzodkiewka', 'assets/food/radish.webp', 'assets/audio/radish.mp3'],
  ['Tomato', 'Pomidor', 'assets/food/tomato.webp', 'assets/audio/tomato.mp3'],
  ['Potato', 'Ziemniak', 'assets/food/potato.webp', 'assets/audio/potato.mp3']
]);

const animals = registerItems('animal', [
  ['Duck', 'Kaczka', 'assets/animals/duck.webp', 'assets/audio/duck.mp3'],
  ['Fox', 'Lis', 'assets/animals/fox.webp', 'assets/audio/fox.mp3'],
  ['Panda', 'Panda', 'assets/animals/panda.webp', 'assets/audio/panda.mp3'],
  ['Elephant', 'Słoń', 'assets/animals/elephant.webp', 'assets/audio/elephant.mp3'],
  ['Kitten', 'Kotek', 'assets/animals/kitten.webp', 'assets/audio/kitten.mp3'],
  ['Hedgehog', 'Jeż', 'assets/animals/hedgehog.webp', 'assets/audio/hedgehog.mp3'],
  ['Penguin', 'Pingwin', 'assets/animals/penguin.webp', 'assets/audio/penguin.mp3'],
  ['Deer', 'Jelonek', 'assets/animals/deer.webp', 'assets/audio/deer.mp3'],
  ['Puppy', 'Szczeniak', 'assets/animals/puppy.webp', 'assets/audio/puppy.mp3'],
  ['Squirrel', 'Wiewiórka', 'assets/animals/squirrel.webp', 'assets/audio/squirrel.mp3']
]);

const places = [
  [
    'Clouds',
    'Chmury',
    'assets/scenes/clouds.webp',
    'assets/jumps/unicorn.webp',
    'assets/jumps/cloud.webp',
    'assets/audio/clouds.mp3'
  ],
  [
    'Pond',
    'Staw',
    'assets/scenes/pond.webp',
    'assets/jumps/frog.webp',
    'assets/jumps/lily-pad.webp',
    'assets/audio/pond.mp3'
  ],
  [
    'Ocean',
    'Ocean',
    'assets/scenes/ocean.webp',
    'assets/jumps/dolphin.webp',
    'assets/jumps/shell.webp',
    'assets/audio/ocean.mp3'
  ]
].map(([en, pl, scene, hero, pad, voice], i) => {
  art['bg' + i] = scene;
  art['hero' + i] = hero;
  art['pad' + i] = pad;
  voices['place' + i] = voice;
  return { en, pl };
});

const labelSets = [foods, animals, places];
const prefix = ['food', 'animal', 'place'];

function asset(name) {
  return new URL(art[name], document.baseURI).href;
}

// Both voice packs use the same filenames. The original English files stay in place.
function voicePath(cue, lang) {
  const path = voices[cue];
  return lang === 'pl' ? path.replace('assets/audio/', 'assets/audio/pl/') : path;
}
