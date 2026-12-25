/** Original trivia packs. `answer` is the index of the right option. */
export interface TriviaQuestion {
  answer: number;
  options: readonly string[];
  q: string;
}

export const TRIVIA_PACKS = {
  general: {
    name: "General",
    questions: [
      {
        q: "How many legs does a spider have?",
        options: ["6", "8", "10", "12"],
        answer: 1,
      },
      {
        q: "Which planet is known as the Red Planet?",
        options: ["Venus", "Jupiter", "Mars", "Mercury"],
        answer: 2,
      },
      {
        q: "What is the largest ocean on Earth?",
        options: ["Atlantic", "Indian", "Arctic", "Pacific"],
        answer: 3,
      },
      {
        q: "How many minutes are in a day?",
        options: ["1,440", "1,240", "1,640", "1,040"],
        answer: 0,
      },
      {
        q: "Which gas do plants take in from the air?",
        options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Helium"],
        answer: 1,
      },
      {
        q: "What is the hardest natural material?",
        options: ["Gold", "Iron", "Diamond", "Quartz"],
        answer: 2,
      },
      {
        q: "How many sides does a hexagon have?",
        options: ["5", "6", "7", "8"],
        answer: 1,
      },
      {
        q: "Which is the longest river in Asia?",
        options: ["Ganges", "Mekong", "Yangtze", "Indus"],
        answer: 2,
      },
      {
        q: "What do bees make?",
        options: ["Wax only", "Honey", "Silk", "Nectar"],
        answer: 1,
      },
      {
        q: "Which instrument has 88 keys?",
        options: ["Piano", "Organ", "Harp", "Accordion"],
        answer: 0,
      },
      {
        q: "What is frozen water called?",
        options: ["Steam", "Ice", "Dew", "Mist"],
        answer: 1,
      },
      {
        q: "Which animal is the tallest?",
        options: ["Elephant", "Camel", "Giraffe", "Horse"],
        answer: 2,
      },
      {
        q: "How many continents are there?",
        options: ["5", "6", "7", "8"],
        answer: 2,
      },
      {
        q: "Which colour do you get by mixing blue and yellow?",
        options: ["Green", "Purple", "Orange", "Brown"],
        answer: 0,
      },
      {
        q: "What is the capital of Japan?",
        options: ["Osaka", "Kyoto", "Tokyo", "Nagoya"],
        answer: 2,
      },
    ],
  },
  food: {
    name: "Food",
    questions: [
      {
        q: "Which fruit is known as the king of fruits in South Asia?",
        options: ["Banana", "Mango", "Jackfruit", "Lychee"],
        answer: 1,
      },
      {
        q: "What is the main ingredient of guacamole?",
        options: ["Avocado", "Pea", "Cucumber", "Lime"],
        answer: 0,
      },
      {
        q: "Which spice gives biryani its golden colour?",
        options: ["Cumin", "Saffron", "Clove", "Cardamom"],
        answer: 1,
      },
      {
        q: "Sushi rice is seasoned with which liquid?",
        options: ["Soy sauce", "Rice vinegar", "Lemon juice", "Fish sauce"],
        answer: 1,
      },
      {
        q: "Which nut is used to make marzipan?",
        options: ["Cashew", "Walnut", "Almond", "Peanut"],
        answer: 2,
      },
      {
        q: "What is tofu made from?",
        options: ["Rice", "Wheat", "Soybeans", "Lentils"],
        answer: 2,
      },
      {
        q: "Which country is famous for pasta?",
        options: ["Spain", "Italy", "Greece", "France"],
        answer: 1,
      },
      {
        q: "What gives chilli its heat?",
        options: ["Capsaicin", "Caffeine", "Tannin", "Menthol"],
        answer: 0,
      },
      {
        q: "Which grain is popcorn made from?",
        options: ["Wheat", "Rice", "Corn", "Oats"],
        answer: 2,
      },
      {
        q: "Which fish is most used for canned tuna?",
        options: ["Salmon", "Skipjack", "Cod", "Hilsa"],
        answer: 1,
      },
      {
        q: "Which vegetable is a pickle usually made from?",
        options: ["Carrot", "Cucumber", "Potato", "Onion"],
        answer: 1,
      },
      {
        q: "What is the main ingredient in hummus?",
        options: ["Chickpeas", "Beans", "Lentils", "Peas"],
        answer: 0,
      },
    ],
  },
  movies: {
    name: "Movies & music",
    questions: [
      {
        q: "How many strings does a standard guitar have?",
        options: ["4", "5", "6", "7"],
        answer: 2,
      },
      {
        q: "What do you call the music in a film?",
        options: ["Score", "Script", "Cue card", "Reel"],
        answer: 0,
      },
      {
        q: "Which award is given for films in Hollywood each year?",
        options: ["Grammy", "Emmy", "Oscar", "Tony"],
        answer: 2,
      },
      {
        q: "A group of four musicians is a…",
        options: ["Trio", "Quartet", "Quintet", "Duet"],
        answer: 1,
      },
      {
        q: "Which instrument is played with a bow?",
        options: ["Flute", "Violin", "Drum", "Trumpet"],
        answer: 1,
      },
      {
        q: "What is a film's first public showing called?",
        options: ["Trailer", "Premiere", "Sequel", "Cameo"],
        answer: 1,
      },
      {
        q: "How many notes are in a musical octave scale (do to ti)?",
        options: ["5", "6", "7", "8"],
        answer: 2,
      },
      {
        q: "Animated films are often made one ___ at a time.",
        options: ["Frame", "Scene", "Take", "Reel"],
        answer: 0,
      },
      {
        q: "Which is a brass instrument?",
        options: ["Clarinet", "Saxophone", "Trombone", "Oboe"],
        answer: 2,
      },
      {
        q: "A short appearance by a famous person in a film is a…",
        options: ["Cameo", "Extra", "Stunt", "Double"],
        answer: 0,
      },
    ],
  },
} as const satisfies Record<
  string,
  { name: string; questions: readonly TriviaQuestion[] }
>;

export type TriviaPackId = keyof typeof TRIVIA_PACKS;
export const TRIVIA_PACK_IDS = Object.keys(TRIVIA_PACKS) as TriviaPackId[];
