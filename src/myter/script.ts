// All text in the film. Edit here, then `npm run render`.
// Every verdict restates a claim on orgutveckling.se/forskning, worded no stronger than it is there. `npm run check:claims` compares with the live page.

export type Who = "liv" | "nadja" | "goran" | "mira";

export const names: Record<Who, string> = { liv: "LIV", nadja: "NADJA", goran: "GÖRAN", mira: "MIRA" };

/** The claim's id on /forskning/ and the level it had when the verdict was written: 2 strong support but not for what is sold, 3 tested and does not hold, 4 not known. */
export interface Claim {
  id: string;
  level: 1 | 2 | 3 | 4;
}

export interface Beat {
  /** The page's #link to this myth. Never rename: it is in links people have shared. */
  id: string;
  claim: Claim;
  attack: string;
  line: string;
  reply: [who: Exclude<Who, "nadja">, line: string];
  verdict: string;
}

export const intro = "Nadja har varit på ledarskapskonferens.";

export const beats: Beat[] = [
  {
    id: "mbti",
    claim: { id: "mbti", level: 3 },
    attack: "MBTI",
    line: "Hej hej! Konsulten har testat hela ledningsgruppen. Jag är en ENFP!",
    reply: ["liv", "I våras var du INTJ."],
    verdict: "Typen byts ofta när samma person gör om testet.",
  },
  {
    id: "larstilar",
    claim: { id: "larstilar", level: 4 },
    attack: "LÄRSTILAR",
    line: "Göran, du är visuell inlärare. Jag har ritat ditt lönesamtal.",
    reply: ["goran", "Rita en högre siffra då."],
    verdict: "Det är inte visat att anpassning efter lärstil hjälper.",
  },
  {
    id: "sju-procent",
    claim: { id: "mehrabian", level: 2 },
    attack: "SJU PROCENT",
    line: "Orden är bara 7 procent av budskapet. Resten är kroppsspråk!",
    reply: ["mira", "Då läser jag 7 procent av ditt nyhetsbrev."],
    verdict: "Forskaren bakom siffrorna säger själv att de inte gäller så.",
  },
  {
    id: "power-pose",
    claim: { id: "power-posing", level: 3 },
    attack: "POWER POSE",
    line: "Power pose före mötet! Det höjer testosteronet.",
    reply: ["liv", "Mötet är på Teams."],
    verdict: "Höjer inte testosteronet. Fyndet gick inte att upprepa.",
  },
  {
    id: "brainstorm",
    claim: { id: "brainstorming", level: 3 },
    attack: "BRAINSTORM",
    line: "Alla in i glasburen. Det finns inga dåliga idéer!",
    reply: ["goran", "Jag har en bra. Vi tänker var för sig."],
    verdict: "Ger färre och sämre idéer än att tänka var för sig.",
  },
];

export const outro = {
  claim: { id: "maslow", level: 3 } as Claim,
  line: "Okej. Men Maslows behovstrappa då?",
  reply: "Nej.",
  card: ["230 påståenden om arbetsliv, ledarskap och organisation.", "Sorterade efter vad forskningen bär."],
  url: "orgutveckling.se/forskning",
  sender: "Centrum för Organisationsutveckling",
};
