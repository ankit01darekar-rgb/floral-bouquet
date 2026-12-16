/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SITE CONTENT — the single place to edit text, colours, prices, images
 *  and animation timings. No React or Three.js component hardcodes any of this.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Which procedural 3D bouquet to build while no photo / model is supplied. */
export type BouquetStyle =
  | "ranunculus"
  | "dahlia"
  | "poppy"
  | "hydrangea"
  | "anemone"
  | "sweetpea";

export type BackgroundEffect = "none" | "rays" | "mist";

export interface Slide {
  id: number;
  /** Shown as "N° 01" — edit freely ("I", "A", "001" …). */
  number: string;
  /** Small uppercase label next to the number. */
  label: string;
  /** Headline. Use "\n" for a line break. */
  title: string;
  /** Italic accent line under the headline. */
  accent: string;
  description: string;
  cta: string;
  /** The complete message revealed from the stationery card. */
  full_letter_message: string;
  price: string;
  /** Huge faded italic word behind the bouquet. */
  ghostWord: string;

  /** Right-hand editorial column. */
  details: { heading: string; text: string; italic?: boolean }[];

  /* Colours */
  background: string;
  /** Lighter centre of the radial background light. */
  backgroundGlow: string;
  backgroundEffect: BackgroundEffect;
  textColor: string;
  accentColor: string;
  ribbonColor: string;
  wrapColor: string;
  /** Colours of the floating petals. */
  petalColors: string[];

  /* Bouquet */
  /** Transparent PNG/WebP. Used automatically as soon as the file exists. */
  bouquetImage: string;
  /** Optional .glb — takes priority over the image when set and found. */
  bouquetModel?: string;
  /** Procedural 3D stand-in used while the two files above are missing. */
  bouquetStyle: BouquetStyle;
  /** Flower colours for the procedural stand-in. */
  flowerColors: string[];
  flowerCenterColor: string;

  /** Optional soft petal sprite for the out-of-focus foreground layer. */
  petalTexture?: string;
}

export const siteContent = {
  brand: {
    name: "Ankit",
    tagline: "Letters, written in flowers",
    /** Tiny counter next to the tagline on the intro screen. */
    introCounter: "100",
  },

  seo: {
    title: "Your Brand — Letters, written in flowers",
    description:
      "Six hand-tied bouquets, each one a letter. Choose the feeling, add your words, and we deliver it the same day.",
  },

  navigation: [
    { label: "Letters", href: "#letters" },
    { label: "Atelier", href: "#atelier" },
    { label: "Write a Bouquet", href: "#write" },
    { label: "Delivery", href: "#delivery" },
    { label: "Bag", href: "#bag", count: 0 },
  ],

  /** Small interface words. */
  ui: {
    numberPrefix: "N°",
    previous: "Previous letter",
    next: "Next letter",
    pause: "Pause",
    play: "Play",
    menu: "Menu",
    close: "Close",
    cursorHint: "Shake",
    stampText: "Letters in bloom · Scroll to open · ",
    skipIntro: "Skip intro",
    /** Where every scene's "send this letter" link points. */
    slideCtaHref: "#write",
  },

  /** All durations in seconds. */
  timings: {
    /** Opening petals → rose. The reference runs 3.4s. */
    introDuration: 3.4,
    /** How long each bouquet stays before auto-advancing (reference film: 2.3). */
    sceneDuration: 5,
    /** Petal storm + bouquet swap between scenes. */
    transitionDuration: 1.5,
    /** Stagger between text lines when a scene enters. */
    textStagger: 0.07,
    /** How long the first closing headline stays before the second replaces it. */
    finalHeadlineHold: 2.6,
    /** Start auto-playing after the intro. */
    autoplay: true,
    /** After the final section, loop back to scene 01. */
    loop: false,
  },

  slides: [
    {
      id: 1,
      number: "01",
      label: "The Confession",
      title: "SAY IT\nBEFORE",
      accent: "petals fall.",
      description: "Some words are easier to send in red.",
      cta: "SEND THIS LETTER",
      full_letter_message: "I have carried these words quietly for longer than I meant to.\n\nSomewhere between all the ordinary moments, you became the person I wanted to tell everything to.\n\nIt was always you.",
      price: "₹250",
      ghostWord: "Ranunculus",
      details: [
        { heading: "In the letter", text: "Red ranunculus · anemone · trailing vine" },
        { heading: "Sent for", text: "Confessions, anniversaries, second tries" },
        { heading: "The card reads", text: "“It was always you.”", italic: true },
      ],
      background: "#102B29",
      backgroundGlow: "#1E4A44",
      backgroundEffect: "none",
      textColor: "#F5F0E8",
      accentColor: "#D58A91",
      ribbonColor: "#A61F32",
      wrapColor: "#EFE3CC",
      petalColors: ["#B3121F", "#D0202B", "#8E0E1A", "#E23A3A"],
      bouquetImage: "/images/bouquets/red-roses.webp",
      bouquetStyle: "ranunculus",
      flowerColors: ["#B5161F", "#C9202A", "#9E1019", "#D8342F"],
      flowerCenterColor: "#1C1416",
    },
    {
      id: 2,
      number: "02",
      label: "The Apology",
      title: "A SOFTER\nKIND OF",
      accent: "sorry.",
      description: "For the words that arrive a little late.",
      cta: "SEND THIS LETTER",
      full_letter_message: "I am sorry for the space my words left between us.\n\nYou deserved more care, more listening, and a gentler version of me. If you can, I would like to begin again—slowly, honestly, together.",
      price: "₹220",
      ghostWord: "Dahlias",
      details: [
        { heading: "In the letter", text: "Blush dahlia · lisianthus · dusty miller" },
        { heading: "Sent for", text: "Missed dinners, mended hearts" },
        { heading: "The card reads", text: "“Can we start again?”", italic: true },
      ],
      background: "#EBD8D0",
      backgroundGlow: "#F8EEE7",
      backgroundEffect: "mist",
      textColor: "#5A1F2B",
      accentColor: "#C4606C",
      ribbonColor: "#D9A0AC",
      wrapColor: "#EFC9CF",
      petalColors: ["#F2C4CC", "#E9A9B6", "#FBEDEA", "#D98A9A", "#FFFFFF"],
      bouquetImage: "/images/bouquets/pink-bouquet.webp",
      bouquetStyle: "dahlia",
      flowerColors: ["#EDB5BD", "#E6A2AE", "#F5D2D2", "#D98C9C", "#F8E3DC"],
      flowerCenterColor: "#C98A6E",
    },
    {
      id: 3,
      number: "03",
      label: "The Thank-You",
      title: "THANKS,\nOUT",
      accent: "loud.",
      description: "For the people who show up without being asked.",
      cta: "SEND THIS LETTER",
      full_letter_message: "Thank you for being there in all the ways that mattered.\n\nFor the check-ins, the small kindnesses, and for making the hard days feel a little less heavy. You made it easier.",
      price: "₹190",
      ghostWord: "Poppies",
      details: [
        { heading: "In the letter", text: "Iceland poppy · craspedia · asparagus fern" },
        { heading: "Sent for", text: "Favours, teachers, ordinary Tuesdays" },
        { heading: "The card reads", text: "“You made it easier.”", italic: true },
      ],
      background: "#CFE0EE",
      backgroundGlow: "#EAF3FA",
      backgroundEffect: "mist",
      textColor: "#1F3355",
      accentColor: "#C4822A",
      ribbonColor: "#E2B93B",
      wrapColor: "#E9D3A6",
      petalColors: ["#F6C330", "#F08A2C", "#F26B4E", "#FBE17A", "#E9552E"],
      bouquetImage: "/images/bouquets/yellow-bouquet.webp",
      bouquetStyle: "poppy",
      flowerColors: ["#F7C52D", "#F28C28", "#EE6A45", "#FADB5F", "#F4A23A"],
      flowerCenterColor: "#3D4A1E",
    },
    {
      id: 4,
      number: "04",
      label: "The Goodnight",
      title: "FAR AWAY,\nSTILL",
      accent: "near.",
      description: "A quiet blue for long distances.",
      cta: "SEND THIS LETTER",
      full_letter_message: "The distance is real, but so is the thought of you.\n\nTonight, look up when you can. We are still under the same sky, carrying each other into tomorrow. Sleep well.",
      price: "₹280",
      ghostWord: "Hydrangea",
      details: [
        { heading: "In the letter", text: "Blue hydrangea · delphinium · eucalyptus" },
        { heading: "Sent for", text: "Late calls, night shifts, time zones" },
        { heading: "The card reads", text: "“Same sky. Sleep well.”", italic: true },
      ],
      background: "#1A1D57",
      backgroundGlow: "#3B3F9E",
      backgroundEffect: "rays",
      textColor: "#F3F1FA",
      accentColor: "#B9B2EA",
      ribbonColor: "#C9D6F2",
      wrapColor: "#EEF0F8",
      petalColors: ["#6F86E8", "#8D7BE0", "#B9C4F5", "#F4C542", "#4E5FD0"],
      bouquetImage: "/images/bouquets/blue-bouquet.webp",
      bouquetStyle: "hydrangea",
      flowerColors: ["#7C93EA", "#93A8F2", "#8A7DE0", "#6276D8", "#A9B8F6"],
      flowerCenterColor: "#E9E4F8",
    },
    {
      id: 5,
      number: "05",
      label: "The Congratulations",
      title: "LOOK HOW\nFAR YOU",
      accent: "came.",
      description: "Clean whites for brand-new beginnings.",
      cta: "SEND THIS LETTER",
      full_letter_message: "Look at all the ground you covered to arrive here.\n\nI hope you pause long enough to feel proud of the brave, beautiful work it took. This beginning suits you. You did it.",
      price: "₹240",
      ghostWord: "Anemones",
      details: [
        { heading: "In the letter", text: "White anemone · lisianthus · olive branch" },
        { heading: "Sent for", text: "Graduations, new keys, new names" },
        { heading: "The card reads", text: "“You did it.”", italic: true },
      ],
      background: "#DCE6D7",
      backgroundGlow: "#F2F5EC",
      backgroundEffect: "mist",
      textColor: "#2F4034",
      accentColor: "#6F8474",
      ribbonColor: "#F3EEE2",
      wrapColor: "#E6DFCF",
      petalColors: ["#FFFFFF", "#F1EFE8", "#C9BEEA", "#E4E9DC", "#A79BD8"],
      bouquetImage: "/images/bouquets/white-bouquet.webp",
      bouquetStyle: "anemone",
      flowerColors: ["#FFFFFF", "#F6F4EE", "#FBFAF5", "#EEF0E6"],
      flowerCenterColor: "#23222B",
    },
    {
      id: 6,
      number: "06",
      label: "The Birthday",
      title: "ONE MORE\nYEAR OF",
      accent: "you.",
      description: "Ruffled, bright and a little extra.",
      cta: "SEND THIS LETTER",
      full_letter_message: "Here is to another year of your particular kind of magic.\n\nMay it bring soft mornings, loud laughter, and every small thing that makes you feel most yourself. Make a wish.",
      price: "₹210",
      ghostWord: "Sweet peas",
      details: [
        { heading: "In the letter", text: "Sweet pea · scabiosa · jasmine vine" },
        { heading: "Sent for", text: "Birthdays, half-birthdays, just because" },
        { heading: "The card reads", text: "“Make a wish.”", italic: true },
      ],
      background: "#EDB8D1",
      backgroundGlow: "#F8D9E6",
      backgroundEffect: "mist",
      textColor: "#6B1535",
      accentColor: "#B32D6B",
      ribbonColor: "#A8215A",
      wrapColor: "#E7A9CB",
      petalColors: ["#E0457F", "#F4A7C3", "#FFFFFF", "#C81E3E", "#A892E6"],
      bouquetImage: "/images/bouquets/romantic-pink.webp",
      bouquetStyle: "sweetpea",
      flowerColors: ["#E24C86", "#F3A3C0", "#C9264F", "#B49AE8", "#F9D5E2", "#EE7AA6"],
      flowerCenterColor: "#F6E7B8",
    },
  ] satisfies Slide[] as Slide[],

  /** Closing composition — all six bouquets in a row. */
  final: {
    background: "#F3EEE6",
    backgroundGlow: "#FCFAF6",
    textColor: "#2A2320",
    accentColor: "#A98B5D",
    ribbonColor: "#E8D9BC",
    /** Two headlines shown one after the other. */
    headlines: [
      { title: "SIX BOUQUETS.", accent: "One for every word." },
      { title: "WHAT WOULD", accent: "you write?" },
    ],
    description:
      "Tied by hand, delivered the same day, with your own words tucked inside.",
    cta: "WRITE YOUR LETTER",
    ctaHref: "#write",
    /** Left-to-right order of the bouquets, by slide id. */
    order: [3, 2, 4, 1, 5, 6],
    /** Petals use every scene's colours here; add extra ones if you like. */
    extraPetalColors: [] as string[],
  },

  /** Opening animation. */
  intro: {
    background: "#F4F0E8",
    backgroundGlow: "#FBF9F4",
    textColor: "#2A2320",
    /** Petal colours for the rose that assembles on screen. */
    petalColors: ["#A9121C", "#C21E27", "#8C0D17", "#D23A32", "#B51A22"],
    /** How many petals build the rose (reduced automatically on phones). */
    petalCount: 240,
  },
};

export type SiteContent = typeof siteContent;

/** Index used for the closing section (one past the last slide). */
export const FINAL_INDEX = siteContent.slides.length;
/** Slides + closing section. */
export const SCENE_COUNT = siteContent.slides.length + 1;
