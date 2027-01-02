import type { Company } from "./vocabulary.ts";

export interface Dare {
  readonly id: string;
  readonly text: string;
  readonly company: Company;
}

const dares = (company: Company, texts: Readonly<Record<string, string>>): Dare[] =>
  Object.entries(texts).map(([id, text]) => ({ id, text, company }));

/**
 * For any age and any party. A dare never asks for a drink, a kiss, a stranger, a climb or anything
 * somebody would mind seeing in an album later.
 */
export const DARES: readonly Dare[] = [
  ...dares("one", {
    statue: "Be a statue in a museum",
    "summer-blockbuster": "Star on your own movie poster",
    "silent-opera": "Sing opera without a sound",
    "award-for-nothing": "Accept an award for doing nothing",
    "finish-line": "Cross the finish line in first place",
    "banana-phone": "Take a call on your shoe, or a banana",
    "best-villain": "Show your best villain face",
    "passport-giggle": "Passport photo, trying not to laugh",
    "invisible-dog": "Walk an invisible dog",
    "smell-cheese": "You have just smelled old cheese",
    "royal-wave": "Wave like royalty",
    "weather-report": "Report the weather in a storm",
    "flat-battery": "Be a robot running out of battery",
    "secret-agent": "Go undercover with what you’re wearing",
    "empty-selfie": "Take a selfie with no phone",
    eyebrows: "Say it all with your eyebrows",
    "caught-snack": "Get caught with the last snack",
    "cat-impression": "Do your best impression of a cat",
    "tiny-violin": "Play the world’s tiniest violin",
    "lost-keys": "You have lost your keys, again",
  }),
  ...dares("two", {
    mirror: "One of you is the other’s reflection",
    "swap-something": "Swap hats, glasses or jackets",
    "same-face": "Make the same face at the same time",
    "bad-news-good-news": "One good news, one bad news",
    "album-cover": "Your first album cover",
    "stare-out": "Stare at each other, no laughing",
    "two-headed": "Be one person with two heads",
    "one-pair-of-arms": "One does the face, one the arms",
    "just-met": "Act like you have only just met",
    photographers: "Photograph each other",
    lions: "One is the lion, one is the tamer",
    "dance-freeze": "Freeze in the middle of a dance",
    "whisper-gossip": "One whispers, one can’t believe it",
    "puppet-strings": "One is the puppet, one the strings",
    "buddy-detectives": "Back to back, like buddy detectives",
    "invisible-sofa": "Carry a heavy invisible sofa",
    "news-anchors": "Read the evening news together",
    "high-five-miss": "Miss a high five on purpose",
    "pilot-passenger": "One flies the plane, one is worried",
    "unreadable-menu": "Order from a menu you can’t read",
  }),
  ...dares("crowd", {
    penguins: "Be a row of penguins",
    rollercoaster: "Ride a roller coaster together",
    "worst-joke": "Somebody told the world’s worst joke",
    "family-portrait": "A very serious family portrait",
    "lift-stuck": "You are all stuck in a lift",
    "comeback-photo": "Your band’s comeback photo",
    "missing-cake": "Nobody knows who ate the cake",
    octopus: "Be one big octopus together",
    "silent-disco": "Dance to a song nobody hears",
    "last-slice": "Everyone wants the last slice",
    "missed-goal": "Your team just missed a goal",
    "stadium-wave": "Do a wave, caught halfway",
    "window-shoppers": "The camera is a window. Look in",
    "bus-corner": "The bus turns a sharp corner",
    "surprise-party": "Shout surprise at the camera",
    "head-tower": "Peek round each other, heads in a tower",
    "one-sneezes": "Somebody is about to sneeze",
    "human-letters": "Spell a word with your arms",
    "look-up": "Something huge is flying past",
    borrowed: "Everyone wears something borrowed",
  }),
];
