'use strict';

const DressLabels = {
  en: {
    pick: 'Pick a friend!',
    friends: ['Leo', 'Mia', 'Emi', 'Max'],
    parts: ['Hair', 'Tops', 'Trousers', 'Shoes', 'Bags', 'Hats'],
    backpacks: 'Backpacks',
    options: [
      [
        'Wavy fringe', 'Spiky hair', 'Short curls', 'Straight fringe',
        'Blue headband', 'Green cap', 'Puffs with daisies', 'High bun with a bow',
        'Mint headband', 'Braids with bows', 'Curls with stars', 'Pink beret',
        'Bob with a red bow', 'Ponytails with bows', 'Top knot', 'Two plaits',
        'Star clip', 'Yellow sun hat', 'Short tight curls', 'Round curls',
        'High top', 'Twists', 'Red headband', 'Blue cap',
        'Side part', 'Low puffs', 'Side-swept plaits', 'Cornrows'
      ],
      [
        'Daisy raincoat', 'Heart jumper', 'Cloud hoodie', 'Striped jumper',
        'Purple puffer', 'Ladybird coat', 'Red car jumper', 'Explorer jacket',
        'Fox hoodie', 'Tractor jumper', 'Checked jacket', 'Sunflower jumper',
        'Strawberry cardigan', 'Sunshine jumper', 'Bunny hoodie', 'Bow jumper',
        'Kitten hoodie', 'Moon and star jumper', 'Ice cream jumper', 'Lightning hoodie',
        'Rocket jumper', 'Dinosaur hoodie', 'Basketball jacket', 'Music sweatshirt'
      ],
      [
        'Blue jeans', 'Heart leggings', 'Lilac trousers', 'Green cargo trousers',
        'Yellow cords', 'Star jeans', 'Acorn cords', 'Teal cargo trousers',
        'Racing car jeans', 'Fox trousers', 'Patch jeans', 'Daisy trousers',
        'Butterfly trousers', 'Polka dot trousers', 'Bumblebee trousers', 'Kitten jeans',
        'Blue cords with bows', 'Strawberry trousers', 'Moon and cloud trousers', 'Dinosaur jeans',
        'Blue joggers with stripes', 'Planet trousers', 'Red checked trousers', 'Musical note trousers'
      ],
      [
        'Frog boots', 'Lilac trainers', 'Red trainers', 'Yellow wellies',
        'Fluffy heart boots', 'Star trainers', 'Hiking boots', 'Pine tree wellies',
        'Racing trainers', 'Fluffy fox boots', 'Teal trainers', 'Daisy boots',
        'Butterfly trainers', 'Polka dot wellies', 'Bumblebee boots', 'Fluffy kitten boots',
        'Pink shoes with bows', 'Strawberry wellies', 'Cloud trainers', 'Dinosaur boots',
        'Blue strap trainers', 'Planet boots', 'Lightning trainers', 'Musical note trainers'
      ],
      [
        'Heart bag', 'Star bag', 'Teddy bear bag', 'Rainbow bag',
        'Frog bag', 'Pumpkin bag', 'Pine forest backpack', 'Little car backpack',
        'Little fox backpack', 'Sailboat backpack', 'Steam train backpack', 'Mountain hike backpack',
        'Daisy bag', 'Sunshine bag', 'Little fox bag', 'Kitten bag',
        'Strawberry bag', 'Lilac bow bag', 'Rocket backpack', 'Dinosaur backpack',
        'Lightning backpack', 'Planet backpack', 'Football backpack', 'Music backpack'
      ],
      [
        'Pilot cap', 'Explorer hat', 'Golden pom-pom', 'Red flat cap',
        'Bear hat', 'Sailor hat', 'Daisy hat', 'Ladybird hat',
        'Butterfly beret', 'Frog hat', 'Striped beanie', 'Sunshine cap',
        'Kitty ears', 'Strawberry beret', 'Mint bow hat', 'Rainbow hat',
        'Cherry beret', 'Heart cap', 'Star cap', 'Dinosaur hat',
        'Lightning cap', 'Space hat', 'Football beanie', 'Music cap'
      ]
    ],
    places: [
      'Rainy garden', 'Snowy peaks', 'Birthday party', 'Beach', 'Moon', 'Fairy castle',
      'Autumn woods', 'Picnic', 'Music stage', 'Kite park', 'Pirate island', 'Moonlit camp'
    ],
    scenes: 'Choose a place',
    back: 'Back',
    sound: 'Sound',
    playMusic: 'Play music',
    language: 'Switch to Polish',
    closet: 'Dress up',
    done: 'Done',
    shuffle: 'Surprise me!',
    change: 'Change',
    photo: 'Photo',
    album: 'My photos',
    save: 'Save',
    close: 'Close',
    next: 'Next',
    previous: 'Previous',
    pose: 'Strike a pose',
    remove: 'Take off',
    saved: 'In your album!',
    noStorage: 'This album lasts until you close the game.'
  },
  pl: {
    pick: 'Wybierz postać!',
    friends: ['Leo', 'Mia', 'Emi', 'Max'],
    parts: ['Włosy', 'Bluzy', 'Spodnie', 'Buty', 'Torebki', 'Czapki'],
    backpacks: 'Plecaki',
    options: [
      [
        'Falowana grzywka', 'Włosy na jeża', 'Krótkie loczki', 'Prosta grzywka',
        'Niebieska opaska', 'Zielona czapka', 'Koczki ze stokrotkami', 'Kok z kokardą',
        'Miętowa opaska', 'Warkocze z kokardkami', 'Loki z gwiazdkami', 'Różowy beret',
        'Krótkie włosy z kokardą', 'Kitki z kokardkami', 'Kok na czubku głowy', 'Dwa warkoczyki',
        'Spinka z gwiazdką', 'Żółty kapelusz', 'Krótkie loczki', 'Puszyste loki',
        'Wysoka fryzura', 'Skręcone kosmyki', 'Czerwona opaska', 'Niebieska czapka',
        'Przedziałek z boku', 'Niskie koczki', 'Warkoczyki z grzywką na bok', 'Drobne warkoczyki'
      ],
      [
        'Płaszczyk w kwiatki', 'Sweter z sercem', 'Bluza w chmurki', 'Sweter w paski',
        'Fioletowa kurtka', 'Płaszczyk w kropki', 'Sweter z samochodem', 'Kurtka odkrywcy',
        'Bluza z liskiem', 'Sweter z traktorem', 'Kurtka w kratę', 'Sweter ze słonecznikiem',
        'Sweterek z truskawkami', 'Sweter ze słoneczkiem', 'Bluza z króliczkiem', 'Sweter z kokardą',
        'Bluza z kotkiem', 'Sweter z księżycem i gwiazdką', 'Sweter z lodami', 'Bluza z błyskawicą',
        'Sweter z rakietą', 'Bluza dinozaura', 'Kurtka z piłką do koszykówki', 'Bluza z nutkami'
      ],
      [
        'Niebieskie dżinsy', 'Legginsy z sercem', 'Liliowe spodnie', 'Zielone bojówki',
        'Żółte sztruksy', 'Dżinsy w gwiazdki', 'Sztruksy z żołędziami', 'Turkusowe bojówki',
        'Dżinsy z wyścigówką', 'Spodnie z liskami', 'Dżinsy z łatkami', 'Spodnie w stokrotki',
        'Spodnie z motylkami', 'Spodnie w kropki', 'Spodnie z pszczółkami', 'Dżinsy z kotkami',
        'Sztruksy z kokardkami', 'Spodnie w truskawki', 'Spodnie w księżyce i chmurki', 'Dżinsy z dinozaurami',
        'Niebieskie dresy z paskami', 'Spodnie w planety', 'Czerwone spodnie w kratkę', 'Spodnie w nutki'
      ],
      [
        'Kalosze żabki', 'Liliowe trampki', 'Czerwone trampki', 'Żółte kalosze',
        'Śniegowce z sercem', 'Trampki z gwiazdką', 'Buty górskie', 'Kalosze z choinkami',
        'Wyścigowe trampki', 'Śniegowce z liskami', 'Turkusowe trampki', 'Śniegowce w stokrotki',
        'Trampki z motylkami', 'Kalosze w kropki', 'Kalosze pszczółki', 'Śniegowce z kotkami',
        'Pantofelki z kokardkami', 'Truskawkowe kalosze', 'Trampki z chmurkami', 'Kalosze z dinozaurami',
        'Niebieskie trampki na rzepy', 'Kosmiczne kalosze', 'Trampki z błyskawicami', 'Trampki z nutkami'
      ],
      [
        'Torebka z sercem', 'Torebka z gwiazdką', 'Torebka miś', 'Torebka z tęczą',
        'Torebka żabka', 'Torebka dynia', 'Plecak z lasem', 'Plecak z autkiem',
        'Plecak z liskiem', 'Plecak z żaglówką', 'Plecak z ciuchcią', 'Plecak z górami',
        'Torebka ze stokrotką', 'Torebka ze słoneczkiem', 'Torebka z liskiem', 'Torebka z kotkiem',
        'Torebka z truskawką', 'Torebka z kokardką', 'Plecak z rakietą', 'Plecak z dinozaurem',
        'Plecak z błyskawicą', 'Plecak z planetą', 'Plecak z piłką', 'Plecak z nutką'
      ],
      [
        'Czapka z samolotem', 'Kapelusz odkrywcy', 'Złoty pompon', 'Czerwony kaszkiet',
        'Czapka z misiem', 'Czapka marynarza', 'Kapelusz ze stokrotką', 'Kapelusz z biedronką',
        'Beret z motylem', 'Kapelusz z żabką', 'Czapka w paski', 'Czapka ze słonkiem',
        'Kocie uszka', 'Truskawkowy beret', 'Miętowy kapelusz', 'Kapelusz z tęczą',
        'Beret z wisienkami', 'Czapka z serduszkiem', 'Czapka z gwiazdą', 'Czapka dinozaura',
        'Czapka z błyskawicą', 'Kosmiczny kapelusz', 'Czapka kibica', 'Kaszkiet z nutką'
      ]
    ],
    places: [
      'Ogród w deszczu', 'Śnieżne góry', 'Urodziny', 'Plaża', 'Księżyc', 'Bajkowy zamek',
      'Jesienny las', 'Piknik', 'Scena', 'Park z latawcem', 'Wyspa piratów', 'Noc pod namiotem'
    ],
    scenes: 'Wybierz miejsce',
    back: 'Wróć',
    sound: 'Dźwięk',
    playMusic: 'Włącz muzykę',
    language: 'Switch to English',
    closet: 'Przebieranki',
    done: 'Gotowe',
    shuffle: 'Zrób mi niespodziankę!',
    change: 'Przebierz',
    photo: 'Zdjęcie',
    album: 'Moje zdjęcia',
    save: 'Zapisz',
    close: 'Zamknij',
    next: 'Dalej',
    previous: 'Wstecz',
    pose: 'Pozuj do zdjęcia',
    remove: 'Zdejmij',
    saved: 'Zdjęcie jest w albumie!',
    noStorage: 'Ten album zniknie po zamknięciu gry.'
  }
};
