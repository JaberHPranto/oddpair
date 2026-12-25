/** Original "How Well Do You Know Me" questions with four options. */
export interface KnowMeQuestion {
  options: readonly [string, string, string, string];
  q: string;
}

export const KNOW_ME_PACKS = {
  classic: {
    name: "Classic",
    couple: false,
    questions: [
      {
        q: "My perfect weekend is…",
        options: [
          "Sleeping in",
          "Out with friends",
          "A trip",
          "Getting things done",
        ],
      },
      {
        q: "My comfort food is…",
        options: [
          "Something spicy",
          "Something sweet",
          "Rice and curry",
          "Fast food",
        ],
      },
      {
        q: "When I'm stressed I…",
        options: ["Go quiet", "Talk it out", "Keep busy", "Sleep"],
      },
      {
        q: "My favourite season is…",
        options: ["Summer", "Monsoon", "Autumn", "Winter"],
      },
      {
        q: "I'd rather spend money on…",
        options: ["Food", "Clothes", "Gadgets", "Travel"],
      },
      {
        q: "In a group I'm usually the…",
        options: ["Planner", "Joker", "Listener", "Late one"],
      },
      {
        q: "My ideal holiday is…",
        options: ["Beach", "Mountains", "Big city", "Stay home"],
      },
      {
        q: "The app I open first in the morning is…",
        options: ["Messages", "Social media", "News", "Alarm, then sleep"],
      },
      { q: "My dream pet is a…", options: ["Cat", "Dog", "Bird", "Fish"] },
      {
        q: "I'm most scared of…",
        options: ["Heights", "Spiders", "The dark", "Public speaking"],
      },
      { q: "My go-to drink is…", options: ["Tea", "Coffee", "Juice", "Water"] },
      {
        q: "I'd choose a superpower to…",
        options: ["Fly", "Be invisible", "Read minds", "Teleport"],
      },
    ],
  },
  couple: {
    name: "Couple",
    couple: true,
    questions: [
      {
        q: "My favourite thing we do together is…",
        options: [
          "Eating out",
          "Long talks",
          "Watching shows",
          "Going on trips",
        ],
      },
      {
        q: "I feel most loved when you…",
        options: ["Say it", "Spend time with me", "Help me out", "Hug me"],
      },
      {
        q: "Our best date idea is…",
        options: ["Dinner", "A walk", "Movie night", "Something new"],
      },
      {
        q: "I'd most like you to surprise me with…",
        options: ["A gift", "A letter", "A trip", "My favourite food"],
      },
      {
        q: "After a fight I want to…",
        options: [
          "Talk right away",
          "Cool off first",
          "Get a hug",
          "Forget it happened",
        ],
      },
      {
        q: "The thing I'd change about our plans is…",
        options: ["More trips", "More time", "More food dates", "Nothing"],
      },
      {
        q: "Our song should be…",
        options: [
          "Slow and sweet",
          "Upbeat",
          "An old classic",
          "Something silly",
        ],
      },
      {
        q: "On a lazy day I want us to…",
        options: ["Cuddle", "Cook together", "Go out", "Play games"],
      },
    ],
  },
} as const satisfies Record<
  string,
  { name: string; couple: boolean; questions: readonly KnowMeQuestion[] }
>;

export type KnowMePackId = keyof typeof KNOW_ME_PACKS;
