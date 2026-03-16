import { useState, useEffect, useRef } from "react";

// ─── THEME ────────────────────────────────────────────────────────────────────
const T = {
  bg:      "#fff9f0",
  surface: "#ffffff",
  green:   "#22c55e",
  yellow:  "#eab308",
  orange:  "#f97316",
  blue:    "#3b82f6",
  purple:  "#a855f7",
  pink:    "#ec4899",
  teal:    "#14b8a6",
  text:    "#1a1a2e",
  muted:   "#94a3b8",
  border:  "#e2e8f0",
  absent:  "#94a3b8",
};

const TAB_COLORS = [T.orange, T.purple, T.teal, "#e11d48"];

// ─── WORDLE ───────────────────────────────────────────────────────────────────
const WORDLE_WORDS = ["BRAIN","THINK","SMART","LOGIC","SCORE","GUESS","LEARN","FOCUS","SHARP","SOLVE"];
const todayWord = WORDLE_WORDS[new Date().getDate() % WORDLE_WORDS.length];
const MAX_GUESSES = 6;
const WORD_LEN = 5;
const wordCache = {};

// ─── CROSSWORD ────────────────────────────────────────────────────────────────
const CROSSWORD_SIZE = 5;
const CELL_NUMBERS = { "0,0":1,"0,2":2,"0,4":3,"2,0":4,"4,0":5 };

// Grid pattern: black squares at (1,1),(1,3),(3,1),(3,3)
// across1=row0, across4=row2, across5=row4
// down1=col0, down2=col2, down3=col4
function makeGrid(a1, a4, a5, d1, d2, d3) {
  return [
    [a1[0],a1[1],a1[2],a1[3],a1[4]],
    [d1[1],null, d2[1],null, d3[1]],
    [a4[0],a4[1],a4[2],a4[3],a4[4]],
    [d1[3],null, d2[3],null, d3[3]],
    [a5[0],a5[1],a5[2],a5[3],a5[4]],
  ];
}

const PUZZLE_BANK = [
  { // Day 0: OVERT/KNAVE/NOTED | OAKEN/EXALT/TREND
    grid: makeGrid("OVERT","KNAVE","NOTED","OAKEN","EXALT","TREND"),
    clues: {
      across: [{number:1,clue:"Open and not hidden"},{number:4,clue:"A rogue or dishonest person"},{number:5,clue:"Written down or recorded"}],
      down:   [{number:1,clue:"Made of a sturdy hardwood"},{number:2,clue:"Raise up or glorify"},{number:3,clue:"Fashion or direction"}],
    },
  },
  { // Day 1: TASTE/AROMA/TITLE | TRAIT/SHORT/ERASE
    grid: makeGrid("TASTE","AROMA","TITLE","TRAIT","SHORT","ERASE"),
    clues: {
      across: [{number:1,clue:"Try a flavor"},{number:4,clue:"Pleasant scent from cooking"},{number:5,clue:"Name of a book or film"}],
      down:   [{number:1,clue:"A distinguishing quality"},{number:2,clue:"Not long enough"},{number:3,clue:"Rub out a mistake"}],
    },
  },
  { // Day 2: LIEGE/NOISE/REEDY | LUNAR/ELITE/EVERY
    grid: makeGrid("LIEGE","NOISE","REEDY","LUNAR","ELITE","EVERY"),
    clues: {
      across: [{number:1,clue:"Feudal lord or sovereign"},{number:4,clue:"Loud unwanted sound"},{number:5,clue:"Thin and hollow-sounding"}],
      down:   [{number:1,clue:"Relating to the moon"},{number:2,clue:"Top-tier or best group"},{number:3,clue:"Each and all without exception"}],
    },
  },
  { // Day 3: DEFER/NOISY/EXTOL | DENSE/FAINT/ROYAL
    grid: makeGrid("DEFER","NOISY","EXTOL","DENSE","FAINT","ROYAL"),
    clues: {
      across: [{number:1,clue:"Postpone or yield to another"},{number:4,clue:"Loud and disruptive"},{number:5,clue:"Praise highly"}],
      down:   [{number:1,clue:"Thick and tightly packed"},{number:2,clue:"Very light or barely visible"},{number:3,clue:"Belonging to a king or queen"}],
    },
  },
  { // Day 4: SLUMP/EXTRA/TRACE | SCENT/ULTRA/PLACE
    grid: makeGrid("SLUMP","EXTRA","TRACE","SCENT","ULTRA","PLACE"),
    clues: {
      across: [{number:1,clue:"Sudden downturn or slump in form"},{number:4,clue:"More than needed"},{number:5,clue:"Follow a faint trail"}],
      down:   [{number:1,clue:"Fragrance or smell"},{number:2,clue:"Beyond extreme"},{number:3,clue:"A specific spot or location"}],
    },
  },
  { // Day 5: ANGEL/AWARD/LODGE | AVAIL/GRAND/LEDGE
    grid: makeGrid("ANGEL","AWARD","LODGE","AVAIL","GRAND","LEDGE"),
    clues: {
      across: [{number:1,clue:"Heavenly winged figure"},{number:4,clue:"Prize or recognition"},{number:5,clue:"Small cabin in the woods"}],
      down:   [{number:1,clue:"Be of use or benefit"},{number:2,clue:"Magnificent or impressive"},{number:3,clue:"Narrow shelf on a cliff face"}],
    },
  },
  { // Day 6: TREES/OZONE/THEFT | TROUT/EMOTE/SWEET
    grid: makeGrid("TREES","OZONE","THEFT","TROUT","EMOTE","SWEET"),
    clues: {
      across: [{number:1,clue:"Tall plants in a forest"},{number:4,clue:"Layer of the atmosphere"},{number:5,clue:"Act of stealing"}],
      down:   [{number:1,clue:"Freshwater sport fish"},{number:2,clue:"Express feelings dramatically"},{number:3,clue:"Like honey or candy"}],
    },
  },
  { // Day 7: BASIL/KNOWN/RADAR | BAKER/STOOD/LINER
    grid: makeGrid("BASIL","KNOWN","RADAR","BAKER","STOOD","LINER"),
    clues: {
      across: [{number:1,clue:"Herb used in Italian cooking"},{number:4,clue:"Widely recognized or famous"},{number:5,clue:"Device that detects objects with waves"}],
      down:   [{number:1,clue:"Someone who makes bread"},{number:2,clue:"Was upright on two feet"},{number:3,clue:"Large ocean cruise ship"}],
    },
  },
  { // Day 8: MOTOR/DAILY/ARGON | MEDIA/THING/RAYON
    grid: makeGrid("MOTOR","DAILY","ARGON","MEDIA","THING","RAYON"),
    clues: {
      across: [{number:1,clue:"Engine that drives a machine"},{number:4,clue:"Happening every day"},{number:5,clue:"Noble gas used in light bulbs"}],
      down:   [{number:1,clue:"News and communication channels"},{number:2,clue:"An object or matter"},{number:3,clue:"Silky synthetic fabric"}],
    },
  },
  { // Day 9: TIGER/REACT/ENEMY | TERSE/GRAZE/RATTY
    grid: makeGrid("TIGER","REACT","ENEMY","TERSE","GRAZE","RATTY"),
    clues: {
      across: [{number:1,clue:"Striped big cat"},{number:4,clue:"Respond to a situation"},{number:5,clue:"Opposing force or foe"}],
      down:   [{number:1,clue:"Brief and to the point"},{number:2,clue:"Nibble grass or brush lightly"},{number:3,clue:"Worn-out and shabby"}],
    },
  },
  { // Day 10: EXPEL/RAINY/REPEL | ERROR/PRIMP/LOYAL
    grid: makeGrid("EXPEL","RAINY","REPEL","ERROR","PRIMP","LOYAL"),
    clues: {
      across: [{number:1,clue:"Force out or eject"},{number:4,clue:"Wet weather forecast"},{number:5,clue:"Drive away or resist"}],
      down:   [{number:1,clue:"Mistake or fault"},{number:2,clue:"Groom oneself carefully"},{number:3,clue:"Faithful and devoted"}],
    },
  },
  { // Day 11: CLERK/EXILE/TOTAL | CREST/EXIST/KNEEL
    grid: makeGrid("CLERK","EXILE","TOTAL","CREST","EXIST","KNEEL"),
    clues: {
      across: [{number:1,clue:"Office worker or shop assistant"},{number:4,clue:"Banishment from one's homeland"},{number:5,clue:"Complete sum or full amount"}],
      down:   [{number:1,clue:"Top of a wave or hill"},{number:2,clue:"Be real or have being"},{number:3,clue:"Get down on one knee"}],
    },
  },
  { // Day 12: SUPER/AMEND/LUSTY | SMALL/PRESS/RUDDY
    grid: makeGrid("SUPER","AMEND","LUSTY","SMALL","PRESS","RUDDY"),
    clues: {
      across: [{number:1,clue:"Excellent or above all others"},{number:4,clue:"Change or improve a law"},{number:5,clue:"Strong and full of energy"}],
      down:   [{number:1,clue:"Tiny in size"},{number:2,clue:"Push firmly or print media"},{number:3,clue:"Healthy red complexion"}],
    },
  },
  { // Day 13: POACH/OCEAN/ENTER | PRONE/ADEPT/HONOR
    grid: makeGrid("POACH","OCEAN","ENTER","PRONE","ADEPT","HONOR"),
    clues: {
      across: [{number:1,clue:"Cook eggs in simmering water"},{number:4,clue:"Vast body of salt water"},{number:5,clue:"Go in or come through a door"}],
      down:   [{number:1,clue:"Lying face down"},{number:2,clue:"Highly skilled or expert"},{number:3,clue:"Respect or high regard"}],
    },
  },
  { // Day 14: SIGMA/LOOSE/YIELD | SULKY/GLOVE/AHEAD
    grid: makeGrid("SIGMA","LOOSE","YIELD","SULKY","GLOVE","AHEAD"),
    clues: {
      across: [{number:1,clue:"Greek letter used in math"},{number:4,clue:"Not tight or free-moving"},{number:5,clue:"Produce a crop or give way"}],
      down:   [{number:1,clue:"Silently resentful"},{number:2,clue:"Hand covering worn in winter"},{number:3,clue:"In front or further forward"}],
    },
  },
  { // Day 15: BLAST/INGOT/DIRTY | BLIND/ANGER/TATTY
    grid: makeGrid("BLAST","INGOT","DIRTY","BLIND","ANGER","TATTY"),
    clues: {
      across: [{number:1,clue:"Explosive burst of air"},{number:4,clue:"Block of cast metal"},{number:5,clue:"Covered in grime"}],
      down:   [{number:1,clue:"Unable to see"},{number:2,clue:"Strong feeling of fury"},{number:3,clue:"Shabby and worn out"}],
    },
  },
  { // Day 16: COMET/ORDER/SOLID | CROSS/MODEL/TIRED
    grid: makeGrid("COMET","ORDER","SOLID","CROSS","MODEL","TIRED"),
    clues: {
      across: [{number:1,clue:"Icy body with a glowing tail"},{number:4,clue:"Give a command or arrangement"},{number:5,clue:"Firm and not hollow"}],
      down:   [{number:1,clue:"Angry or go over a bridge"},{number:2,clue:"Example to copy or a fashion model"},{number:3,clue:"Exhausted and needing rest"}],
    },
  },
  { // Day 17: BONUS/NOVEL/HURRY | BUNCH/NEVER/SILKY
    grid: makeGrid("BONUS","NOVEL","HURRY","BUNCH","NEVER","SILKY"),
    clues: {
      across: [{number:1,clue:"Extra reward beyond the usual"},{number:4,clue:"New and original book"},{number:5,clue:"Rush or move quickly"}],
      down:   [{number:1,clue:"A cluster or group together"},{number:2,clue:"Not at any time"},{number:3,clue:"Smooth and glossy to touch"}],
    },
  },
  { // Day 18: ATLAS/ENVOY/ARRAY | ARENA/LOVER/SLYLY
    grid: makeGrid("ATLAS","ENVOY","ARRAY","ARENA","LOVER","SLYLY"),
    clues: {
      across: [{number:1,clue:"Book of maps"},{number:4,clue:"Diplomatic messenger or representative"},{number:5,clue:"An impressive arrangement or display"}],
      down:   [{number:1,clue:"Stadium or combat space"},{number:2,clue:"Someone deeply fond of another"},{number:3,clue:"In a cunning and sneaky manner"}],
    },
  },
  { // Day 19: STREW/URBAN/KITTY | STUCK/ROBOT/WINDY
    grid: makeGrid("STREW","URBAN","KITTY","STUCK","ROBOT","WINDY"),
    clues: {
      across: [{number:1,clue:"Scatter things untidily"},{number:4,clue:"Relating to a city"},{number:5,clue:"Pet cat or pooled bet money"}],
      down:   [{number:1,clue:"Jammed and unable to move"},{number:2,clue:"Automated machine that acts like a person"},{number:3,clue:"Breezy or full of wind"}],
    },
  },
  { // Day 20: BUMPY/ATTIC/SPLIT | BRASS/METAL/YACHT
    grid: makeGrid("BUMPY","ATTIC","SPLIT","BRASS","METAL","YACHT"),
    clues: {
      across: [{number:1,clue:"Rough and uneven surface"},{number:4,clue:"Storage room under the roof"},{number:5,clue:"Divide into two parts"}],
      down:   [{number:1,clue:"Gold-colored alloy of copper and zinc"},{number:2,clue:"Hard shiny material like iron or gold"},{number:3,clue:"Sleek sailing or motor vessel"}],
    },
  },
  { // Day 21: SOLVE/UNTIE/EVENT | SAUCE/LITHE/ELECT
    grid: makeGrid("SOLVE","UNTIE","EVENT","SAUCE","LITHE","ELECT"),
    clues: {
      across: [{number:1,clue:"Find the answer to a problem"},{number:4,clue:"Undo a knot"},{number:5,clue:"A noteworthy happening or occasion"}],
      down:   [{number:1,clue:"Liquid topping for food"},{number:2,clue:"Graceful and flexible"},{number:3,clue:"Choose by voting"}],
    },
  },
  { // Day 22: LOCAL/EVOKE/HANDY | LEECH/CROWN/LEERY
    grid: makeGrid("LOCAL","EVOKE","HANDY","LEECH","CROWN","LEERY"),
    clues: {
      across: [{number:1,clue:"Nearby or of the neighborhood"},{number:4,clue:"Bring a memory or feeling to mind"},{number:5,clue:"Convenient and easy to use"}],
      down:   [{number:1,clue:"Blood-sucking worm"},{number:2,clue:"Headpiece worn by royalty"},{number:3,clue:"Cautious and suspicious"}],
    },
  },
  { // Day 23: SIGHT/UNION/TAFFY | SQUAT/GRIEF/TANGY
    grid: makeGrid("SIGHT","UNION","TAFFY","SQUAT","GRIEF","TANGY"),
    clues: {
      across: [{number:1,clue:"The ability to see"},{number:4,clue:"A group joined together"},{number:5,clue:"Chewy pulled candy"}],
      down:   [{number:1,clue:"Short and stocky or a gym exercise"},{number:2,clue:"Deep sorrow or sadness"},{number:3,clue:"Sharp and zesty flavor"}],
    },
  },
  { // Day 24: DRAGS/INTRO/EARLY | DRIVE/AFTER/STONY
    grid: makeGrid("DRAGS","INTRO","EARLY","DRIVE","AFTER","STONY"),
    clues: {
      across: [{number:1,clue:"Pulls along slowly with effort"},{number:4,clue:"Opening section or introduction"},{number:5,clue:"Before the expected time"}],
      down:   [{number:1,clue:"Motivation or a road for cars"},{number:2,clue:"Later than or following"},{number:3,clue:"Covered with rocks or cold and hard"}],
    },
  },
  { // Day 25: EIGHT/BOARD/DWELL | EMBED/GRACE/TIDAL
    grid: makeGrid("EIGHT","BOARD","DWELL","EMBED","GRACE","TIDAL"),
    clues: {
      across: [{number:1,clue:"Number between seven and nine"},{number:4,clue:"Flat piece of wood or get on a vehicle"},{number:5,clue:"Live or reside somewhere"}],
      down:   [{number:1,clue:"Fix firmly inside something"},{number:2,clue:"Elegance of movement"},{number:3,clue:"Relating to ocean tides"}],
    },
  },
  { // Day 26: TRIBE/MINUS/RURAL | TIMER/INNER/EASEL
    grid: makeGrid("TRIBE","MINUS","RURAL","TIMER","INNER","EASEL"),
    clues: {
      across: [{number:1,clue:"A group with shared culture or ancestry"},{number:4,clue:"Subtract or take away"},{number:5,clue:"In the countryside, not the city"}],
      down:   [{number:1,clue:"Device that counts down seconds"},{number:2,clue:"Located inside or internal"},{number:3,clue:"Upright frame for an artist's canvas"}],
    },
  },
  { // Day 27: SHALL/AVERT/DETER | STAND/ALERT/LATER
    grid: makeGrid("SHALL","AVERT","DETER","STAND","ALERT","LATER"),
    clues: {
      across: [{number:1,clue:"Will or must — a firm intention"},{number:4,clue:"Prevent or turn away from"},{number:5,clue:"Discourage or put someone off"}],
      down:   [{number:1,clue:"Be upright or a market stall"},{number:2,clue:"Watchful and ready for danger"},{number:3,clue:"After the expected time"}],
    },
  },
  { // Day 28: BRICK/EVADE/DREAD | BLEND/IRATE/KNEAD
    grid: makeGrid("BRICK","EVADE","DREAD","BLEND","IRATE","KNEAD"),
    clues: {
      across: [{number:1,clue:"Red block used in building walls"},{number:4,clue:"Dodge or escape cleverly"},{number:5,clue:"Great fear or terror"}],
      down:   [{number:1,clue:"Mix together smoothly"},{number:2,clue:"Very angry or furious"},{number:3,clue:"Work dough with your hands"}],
    },
  },
  { // Day 29: STAIN/INEPT/LATCH | SWIRL/AGENT/NOTCH
    grid: makeGrid("STAIN","INEPT","LATCH","SWIRL","AGENT","NOTCH"),
    clues: {
      across: [{number:1,clue:"A mark that is hard to remove"},{number:4,clue:"Clumsy and incompetent"},{number:5,clue:"A fastening mechanism on a door"}],
      down:   [{number:1,clue:"Spin in a spiral pattern"},{number:2,clue:"A spy or representative"},{number:3,clue:"A small cut or indentation"}],
    },
  },
];

// Pick today's puzzle based on days since a fixed epoch
function getTodayPuzzle() {
  const epoch = new Date("2026-01-01").getTime();
  const today = new Date();
  today.setHours(0,0,0,0);
  const dayIndex = Math.floor((today.getTime() - epoch) / 86400000);
  return PUZZLE_BANK[((dayIndex % PUZZLE_BANK.length) + PUZZLE_BANK.length) % PUZZLE_BANK.length];
}

const todayPuzzle = getTodayPuzzle();
const ANSWER_GRID = todayPuzzle.grid;
const CLUES = todayPuzzle.clues;

// ─── MEMORY ───────────────────────────────────────────────────────────────────
const EMOJIS = ["🧠","⚡","🔥","🌊","🎯","🧩","🦋","🌟","🎲","🔮","🦁","🌈"];
function buildMemoryDeck() {
  const pairs = [...EMOJIS, ...EMOJIS];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.map((emoji, i) => ({ id: i, emoji, flipped: false, matched: false, color: TILE_BG_COLORS[Math.floor(Math.random() * TILE_BG_COLORS.length)] }));
}

const KB_ROWS = [
  ["Q","W","E","R","T","Y","U","I","O","P"],
  ["A","S","D","F","G","H","J","K","L"],
  ["ENTER","Z","X","C","V","B","N","M","⌫"],
];

const TILE_BG_COLORS = [
  "linear-gradient(135deg,#f97316,#fb923c)",
  "linear-gradient(135deg,#a855f7,#c084fc)",
  "linear-gradient(135deg,#14b8a6,#2dd4bf)",
  "linear-gradient(135deg,#ec4899,#f472b6)",
  "linear-gradient(135deg,#3b82f6,#60a5fa)",
  "linear-gradient(135deg,#22c55e,#4ade80)",
];

// ─── GLOBAL CSS ───────────────────────────────────────────────────────────────
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@700;800;900&family=Fredoka+One&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { height: 100%; }
  body {
    background: #fff9f0;
    font-family: 'Nunito', sans-serif;
    -webkit-tap-highlight-color: transparent;
    -webkit-text-size-adjust: 100%;
    overscroll-behavior: none;
    touch-action: manipulation;
    height: 100%;
  }
  #root { height: 100%; }
  button, input { font-family: 'Nunito', sans-serif; -webkit-appearance: none; border-radius: 0; touch-action: manipulation; cursor: pointer; }
  button { -webkit-tap-highlight-color: transparent; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 4px; }

  @keyframes pop {
    0%   { transform: scale(1); }
    50%  { transform: scale(1.2); }
    100% { transform: scale(1); }
  }
  @keyframes shake {
    0%,100% { transform: translateX(0); }
    20%     { transform: translateX(-7px); }
    40%     { transform: translateX(7px); }
    60%     { transform: translateX(-4px); }
    80%     { transform: translateX(4px); }
  }
  @keyframes slideUp {
    from { transform: translateY(100%); opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
  }
  .slide-up-modal { animation: slideUp 0.32s cubic-bezier(0.34,1.2,0.64,1) forwards; }

  @keyframes slideDown {
    from { transform: translateY(-16px) translateX(-50%); opacity: 0; }
    to   { transform: translateY(0)     translateX(-50%); opacity: 1; }
  }
  @keyframes matchPop {
    0%   { transform: scale(1); }
    40%  { transform: scale(1.3); }
    100% { transform: scale(0.95); }
  }

  .shake-anim  { animation: shake 0.4s ease; }
  .pop-anim    { animation: pop 0.18s ease; }
  .match-anim  { animation: matchPop 0.4s ease forwards; }
  .slide-down  { animation: slideDown 0.28s ease forwards; }

  .kb-btn {
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: transform 0.1s, opacity 0.1s;
  }
  .kb-btn:active { transform: scale(0.88) !important; }

  .tab-btn {
    touch-action: manipulation;
    transition: all 0.18s;
  }
  .tab-btn:active { opacity: 0.75; }

  .mem-tile {
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    cursor: pointer;
  }
  .mem-tile:active { transform: scale(0.88) !important; }
`;

// ════════════════════════════════════════════════════════════════════════════
// WORDLE GAME
// ════════════════════════════════════════════════════════════════════════════
// ─── Persistence helpers ──────────────────────────────────────────────────────
const TODAY_KEY = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"

function loadWordleState() {
  try {
    const raw = localStorage.getItem(`braingain_wordle_${TODAY_KEY}`);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}
function saveWordleState(state) {
  try { localStorage.setItem(`braingain_wordle_${TODAY_KEY}`, JSON.stringify(state)); } catch {}
}

function WordleGame() {
  const saved = loadWordleState();
  const [guesses, setGuesses] = useState(saved?.guesses ?? []);
  const [current, setCurrent] = useState("");
  const [done, setDone] = useState(saved?.done ?? false);
  const [message, setMessage] = useState("");
  const [validating, setValidating] = useState(false);
  const [shakeRow, setShakeRow] = useState(-1);

  const letterStates = {};
  guesses.forEach(g => g.forEach(({ letter, state }) => {
    const prev = letterStates[letter];
    if (state === "correct") letterStates[letter] = "correct";
    else if (state === "present" && prev !== "correct") letterStates[letter] = "present";
    else if (!prev) letterStates[letter] = "absent";
  }));

  function evalGuess(word) {
    const target = todayWord.split("");
    const res = Array(WORD_LEN).fill(null).map((_, i) => ({ letter: word[i], state: "absent" }));
    const remaining = [...target];
    res.forEach((r, i) => { if (r.letter === target[i]) { r.state = "correct"; remaining[i] = null; } });
    res.forEach(r => {
      if (r.state !== "correct") {
        const idx = remaining.indexOf(r.letter);
        if (idx !== -1) { r.state = "present"; remaining[idx] = null; }
      }
    });
    return res;
  }

  async function submit() {
    if (current.length !== WORD_LEN) { flash("Not enough letters ✋", guesses.length); return; }
    if (!WORDLE_WORDS.includes(current)) {
      if (wordCache[current] === false) { flash("Not a valid word 🙅", guesses.length); setCurrent(""); return; }
      if (wordCache[current] !== true) {
        setValidating(true);
        try {
          const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${current.toLowerCase()}`);
          wordCache[current] = res.ok;
          if (!res.ok) { setValidating(false); flash("Not a valid word 🙅", guesses.length); setCurrent(""); return; }
        } catch { /* allow on network error */ }
        setValidating(false);
      }
    }
    const result = evalGuess(current);
    const ng = [...guesses, result];
    const isWin = current === todayWord;
    const isLoss = !isWin && ng.length >= MAX_GUESSES;
    const newDone = isWin || isLoss;
    setGuesses(ng);
    setCurrent("");
    if (newDone) setDone(true);
    saveWordleState({ guesses: ng, done: newDone });
    if (isWin) { setTimeout(() => flash("🎉 Brilliant!", -1), 300); }
    else if (isLoss) { flash(`The word was ${todayWord} 😅`, -1); }
  }

  function flash(msg, row) {
    if (row >= 0) { setShakeRow(row); setTimeout(() => setShakeRow(-1), 500); }
    setMessage(msg);
    setTimeout(() => setMessage(""), 2500);
  }

  function onKey(k) {
    if (done || validating) return;
    if (k === "ENTER") { submit(); return; }
    if (k === "⌫" || k === "BACKSPACE") { setCurrent(c => c.slice(0, -1)); return; }
    if (/^[A-Z]$/.test(k) && current.length < WORD_LEN) setCurrent(c => c + k);
  }

  useEffect(() => {
    const h = e => onKey(e.key.toUpperCase());
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const tileBg = state => ({ correct: T.green, present: T.yellow, absent: T.absent }[state] || "white");
  const tileShadow = state => ({ correct: `0 4px 14px ${T.green}55`, present: `0 4px 14px ${T.yellow}55`, absent: "none" }[state] || "0 2px 6px rgba(0,0,0,0.07)");
  const kbColors = st => ({ correct: { bg: T.green, fg: "white" }, present: { bg: T.yellow, fg: "white" }, absent: { bg: "#d1d5db", fg: "#9ca3af" } }[st] || { bg: "white", fg: T.text });

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10 }}>
      {message && (
        <div className="slide-down" style={{
          position:"absolute", top:12, left:"50%",
          background: T.text, color:"white",
          padding:"9px 20px", borderRadius:50,
          fontWeight:800, fontSize:14, zIndex:99,
          whiteSpace:"nowrap", boxShadow:"0 4px 20px rgba(0,0,0,0.25)",
        }}>{message}</div>
      )}

      {/* Tile grid */}
      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        {Array.from({ length: MAX_GUESSES }).map((_, ri) => {
          const guess = guesses[ri];
          const isCurrent = ri === guesses.length && !done;
          return (
            <div key={ri}
              className={shakeRow === ri ? "shake-anim" : ""}
              style={{ display:"flex", gap:6, opacity: isCurrent && validating ? 0.5 : 1 }}>
              {Array.from({ length: WORD_LEN }).map((_, ci) => {
                const cell = guess?.[ci];
                const letter = cell?.letter ?? (isCurrent ? current[ci] : "");
                const state = cell?.state;
                const hasFill = !!letter && !state;
                return (
                  <div key={ci}
                    className={hasFill ? "pop-anim" : ""}
                    style={{
                      width: 54, height: 54,
                      background: tileBg(state),
                      border: state ? "none" : hasFill ? `2.5px solid ${T.blue}` : `2.5px solid #94a3b8`,
                      borderRadius: 14,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 24, fontWeight: 900,
                      color: state ? "white" : hasFill ? T.text : T.muted,
                      fontFamily: "'Fredoka One', cursive",
                      boxShadow: tileShadow(state),
                      transition: "background 0.3s, border-color 0.2s, box-shadow 0.3s",
                    }}>
                    {letter}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Keyboard */}
      <div style={{ display:"flex", flexDirection:"column", gap:5, width:"100%", maxWidth:340, paddingTop:4 }}>
        {KB_ROWS.map((row, ri) => (
          <div key={ri} style={{ display:"flex", gap:4, justifyContent:"center" }}>
            {row.map(k => {
              const { bg, fg } = kbColors(letterStates[k]);
              const isWide = k.length > 1;
              return (
                <button key={k}
                  className="kb-btn"
                  onTouchEnd={e => { e.preventDefault(); onKey(k); }}
                  onClick={() => onKey(k)}
                  style={{
                    background: bg, color: fg,
                    border: "none", borderRadius: 10,
                    height: 46,
                    width: isWide ? 56 : 31,
                    fontWeight: 900,
                    fontSize: k === "ENTER" ? 9 : 15,
                    cursor: "pointer",
                    boxShadow: `0 3px 0 ${bg === "white" ? "#e2e8f0" : "rgba(0,0,0,0.2)"}`,
                    fontFamily: "'Nunito', sans-serif",
                  }}>
                  {k}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// CROSSWORD GAME
// ════════════════════════════════════════════════════════════════════════════
const CW_KB_ROWS = [
  ["Q","W","E","R","T","Y","U","I","O","P"],
  ["A","S","D","F","G","H","J","K","L"],
  ["⌫","Z","X","C","V","B","N","M","✓"],
];

function loadCrosswordState() {
  try {
    const raw = localStorage.getItem(`braingain_crossword_${TODAY_KEY}`);
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}
function saveCrosswordState(grid, solved) {
  try { localStorage.setItem(`braingain_crossword_${TODAY_KEY}`, JSON.stringify({ grid, solved })); } catch {}
}

function CrosswordGame() {
  const savedCW = loadCrosswordState();
  const [userGrid, setUserGrid] = useState(() =>
    savedCW?.grid ?? Array.from({ length: CROSSWORD_SIZE }, () => Array(CROSSWORD_SIZE).fill(""))
  );
  const [selected, setSelected] = useState(null);
  const [solved, setSolved] = useState(savedCW?.solved ?? false);

  // Refs to avoid stale closures in event handlers
  const selRef      = useRef(null);
  const gridRef     = useRef(userGrid);
  const setSolvedRef = useRef(setSolved);

  function doSetSelected(val) { selRef.current = val; setSelected(val); }
  function doSetGrid(ng)      { gridRef.current = ng; setUserGrid(ng); }

  function isActive(r, c) {
    return r >= 0 && r < CROSSWORD_SIZE && c >= 0 && c < CROSSWORD_SIZE && ANSWER_GRID[r][c] !== null;
  }

  function getWordRun(r, c, dir) {
    if (!isActive(r, c)) return [];
    const cells = [];
    if (dir === "across") {
      let s = c; while (s > 0 && isActive(r, s-1)) s--;
      let col = s; while (col < CROSSWORD_SIZE && isActive(r, col)) { cells.push([r, col]); col++; }
    } else {
      let s = r; while (s > 0 && isActive(s-1, c)) s--;
      let row = s; while (row < CROSSWORD_SIZE && isActive(row, c)) { cells.push([row, c]); row++; }
    }
    return cells;
  }

  const isInRun = (r, c) => selected
    ? getWordRun(selected.r, selected.c, selected.dir).some(([rr,cc]) => rr===r && cc===c)
    : false;

  const canGoAcross = (r,c) => getWordRun(r,c,"across").length > 1;
  const canGoDown   = (r,c) => getWordRun(r,c,"down").length > 1;

  function handleTap(r, c) {
    if (!isActive(r,c)) return;
    const sel = selRef.current;
    if (sel?.r===r && sel?.c===c) {
      const other = sel.dir==="across" ? "down" : "across";
      if (other==="across" ? canGoAcross(r,c) : canGoDown(r,c)) doSetSelected({r,c,dir:other});
    } else {
      const prev    = sel?.dir || "across";
      const canPrev = prev==="across" ? canGoAcross(r,c) : canGoDown(r,c);
      const fall    = prev==="across" ? "down" : "across";
      const canFall = fall==="across" ? canGoAcross(r,c) : canGoDown(r,c);
      doSetSelected({ r, c, dir: canPrev ? prev : canFall ? fall : prev });
    }
  }

  function advance(r, c, dir, ng) {
    const run = getWordRun(r, c, dir);
    const idx = run.findIndex(([rr,cc]) => rr===r && cc===c);
    for (let i = idx+1; i < run.length; i++) {
      if (!ng[run[i][0]][run[i][1]]) { doSetSelected({r:run[i][0], c:run[i][1], dir}); return; }
    }
    if (idx < run.length-1) doSetSelected({r:run[idx+1][0], c:run[idx+1][1], dir});
  }

  function retreat(r, c, dir) {
    const run = getWordRun(r, c, dir);
    const idx = run.findIndex(([rr,cc]) => rr===r && cc===c);
    if (idx > 0) doSetSelected({r:run[idx-1][0], c:run[idx-1][1], dir});
  }

  function handleKey(k) {
    const sel = selRef.current;
    if (!sel) return;
    const { r, c, dir } = sel;
    const ng = gridRef.current.map(row => [...row]);

    if (k === "⌫") {
      if (ng[r][c]) { ng[r][c] = ""; doSetGrid(ng); saveCrosswordState(ng, false); }
      else retreat(r, c, dir);
      return;
    }
    if (k === "✓") { doSetSelected(null); return; }
    if (/^[A-Z]$/.test(k)) {
      ng[r][c] = k;
      doSetGrid(ng);
      advance(r, c, dir, ng);
      const isSolved = ANSWER_GRID.every((row,ri) => row.every((cell,ci) => cell===null || ng[ri][ci]===cell));
      if (isSolved) setSolved(true);
      saveCrosswordState(ng, isSolved);
    }
  }

  // Physical keyboard — mount once, uses refs so never stale
  useEffect(() => {
    const h = e => {
      if (!selRef.current) return;
      if (e.key === "Backspace") { e.preventDefault(); handleKey("⌫"); }
      else if (/^[A-Za-z]$/.test(e.key)) { e.preventDefault(); handleKey(e.key.toUpperCase()); }
      else if (e.key === "Escape") doSetSelected(null);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  function getCellStyle(r, c) {
    if (!isActive(r,c)) return { bg:"transparent", border:"none", color:T.text, shadow:"none" };
    const isSel   = selected?.r===r && selected?.c===c;
    const inRun   = isInRun(r,c);
    const correct = userGrid[r][c] && userGrid[r][c]===ANSWER_GRID[r][c];
    if (correct) return { bg:`${T.green}22`, border:`2.5px solid ${T.green}`,   color:T.green, shadow:`0 2px 10px ${T.green}44` };
    if (isSel)   return { bg:`${T.purple}22`, border:`2.5px solid ${T.purple}`, color:T.text,  shadow:`0 2px 10px ${T.purple}44` };
    if (inRun)   return { bg:`${T.purple}0d`, border:`2.5px solid ${T.purple}88`, color:T.text, shadow:"none" };
    return { bg:"white", border:`2.5px solid #94a3b8`, color:T.text, shadow:"0 1px 4px rgba(0,0,0,0.08)" };
  }

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:14 }}>
      {solved && (
        <div className="slide-down" style={{
          background:`linear-gradient(135deg,${T.green},${T.teal})`,
          color:"white", padding:"10px 24px", borderRadius:50,
          fontWeight:900, fontSize:15, boxShadow:`0 4px 18px ${T.green}55`,
        }}>✅ Puzzle Complete! 🧠</div>
      )}

      <div style={{ display:"flex", gap:16, flexWrap:"wrap", justifyContent:"center", alignItems:"flex-start" }}>
        {/* Grid — tap to select, no native inputs */}
        <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
          {ANSWER_GRID.map((row,ri) => (
            <div key={ri} style={{ display:"flex", gap:5 }}>
              {row.map((cell,ci) => {
                const num = CELL_NUMBERS[`${ri},${ci}`];
                const s   = getCellStyle(ri,ci);
                return (
                  <div key={ci}
                    onTouchEnd={e => { e.preventDefault(); handleTap(ri,ci); }}
                    onClick={() => handleTap(ri,ci)}
                    style={{
                      width:54, height:54, borderRadius:13, position:"relative",
                      background:s.bg, border:s.border, boxShadow:s.shadow,
                      display:"flex", alignItems:"center", justifyContent:"center",
                      cursor: isActive(ri,ci) ? "pointer" : "default",
                      transition:"all 0.15s",
                      WebkitUserSelect:"none", userSelect:"none",
                    }}>
                    {isActive(ri,ci) && (
                      <>
                        {num && (
                          <span style={{
                            position:"absolute", top:3, left:4,
                            fontSize:9, fontWeight:900, color:T.purple,
                            lineHeight:1, pointerEvents:"none",
                          }}>{num}</span>
                        )}
                        <span style={{
                          fontSize:22, fontWeight:900,
                          fontFamily:"'Fredoka One', cursive",
                          color:s.color, lineHeight:1,
                          marginTop: num ? 8 : 0,
                        }}>{userGrid[ri][ci]}</span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
          {/* Direction hint */}
          {selected && (
            <div style={{ textAlign:"center", fontSize:11, color:T.purple, fontWeight:800, marginTop:4 }}>
              {selected.dir === "across" ? "→ Across" : "↓ Down"} · tap cell again to switch
            </div>
          )}
          {!selected && (
            <div style={{ textAlign:"center", fontSize:11, color:T.muted, fontWeight:700, marginTop:4 }}>
              Tap a square to start
            </div>
          )}
        </div>

        {/* Clues */}
        <div style={{ display:"flex", gap:14 }}>
          {["across","down"].map(dir => (
            <div key={dir} style={{ minWidth:108 }}>
              <div style={{ fontWeight:900, fontSize:11, textTransform:"uppercase", letterSpacing:1.5, color:T.purple, marginBottom:8 }}>{dir}</div>
              {CLUES[dir].map(c => {
                const isActiveClue = selected?.dir===dir && (() => {
                  const run = getWordRun(selected.r, selected.c, dir);
                  if (!run.length) return false;
                  const [sr,sc] = run[0];
                  return CELL_NUMBERS[`${sr},${sc}`]===c.number;
                })();
                return (
                  <div key={c.number} style={{
                    fontSize:12, lineHeight:1.5, marginBottom:6,
                    padding:"3px 7px", borderRadius:8, marginLeft:-7,
                    background: isActiveClue ? `${T.purple}15` : "transparent",
                    color: isActiveClue ? T.text : T.muted,
                    fontWeight: isActiveClue ? 800 : 700,
                    transition:"all 0.15s",
                  }}>
                    <span style={{ fontWeight:900, color: isActiveClue ? T.purple : T.muted }}>{c.number}. </span>
                    {c.clue}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* On-screen keyboard — shown when a cell is selected, no system keyboard triggered */}
      {selected && (
        <div style={{ display:"flex", flexDirection:"column", gap:5, width:"100%", maxWidth:340, marginTop:2 }}>
          {CW_KB_ROWS.map((row, ri) => (
            <div key={ri} style={{ display:"flex", gap:4, justifyContent:"center" }}>
              {row.map(k => (
                <button key={k}
                  className="kb-btn"
                  onTouchEnd={e => { e.preventDefault(); handleKey(k); }}
                  onClick={() => handleKey(k)}
                  style={{
                    background: k==="⌫" ? "#fee2e2" : k==="✓" ? T.teal : "white",
                    color:       k==="⌫" ? "#ef4444"  : k==="✓" ? "white" : T.text,
                    border: "none", borderRadius:10,
                    height:44, width: (k==="⌫"||k==="✓") ? 44 : 30,
                    fontWeight:900, fontSize: (k==="⌫"||k==="✓") ? 17 : 14,
                    cursor:"pointer",
                    boxShadow:`0 3px 0 ${k==="⌫" ? "#fca5a5" : k==="✓" ? "#0d9488" : "#e2e8f0"}`,
                    fontFamily:"'Nunito', sans-serif",
                    WebkitUserSelect:"none", userSelect:"none",
                  }}>
                  {k}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// MEMORY GAME
// ════════════════════════════════════════════════════════════════════════════
function MemoryGame() {
  const [tiles, setTiles] = useState(buildMemoryDeck);
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  // Refs to avoid stale closures in async setTimeout callbacks
  const tilesRef   = useRef(tiles);
  const flippedRef = useRef([]);
  const lockedRef  = useRef(false);

  function doSetTiles(t)   { tilesRef.current = t;   setTiles(t); }
  function doSetFlipped(f) { flippedRef.current = f; setFlipped(f); }
  function doSetLocked(l)  { lockedRef.current = l;  setLocked(l); }

  function flip(id) {
    if (lockedRef.current) return;
    const tile = tilesRef.current.find(t => t.id === id);
    if (!tile || tile.flipped || tile.matched) return;

    const nt = tilesRef.current.map(t => t.id === id ? {...t, flipped:true} : t);
    const nf = [...flippedRef.current, id];
    doSetTiles(nt);
    doSetFlipped(nf);

    if (nf.length === 2) {
      setMoves(m => m + 1);
      doSetLocked(true);
      const [a, b] = nf.map(fid => nt.find(t => t.id === fid));
      if (a.emoji === b.emoji) {
        const matched = nt.map(t => nf.includes(t.id) ? {...t, matched:true} : t);
        setTimeout(() => {
          doSetTiles(matched);
          doSetFlipped([]);
          doSetLocked(false);
          if (matched.every(t => t.matched)) setWon(true);
        }, 450);
      } else {
        setTimeout(() => {
          doSetTiles(nt.map(t => nf.includes(t.id) ? {...t, flipped:false} : t));
          doSetFlipped([]);
          doSetLocked(false);
        }, 850);
      }
    }
  }

  function reset() {
    const fresh = buildMemoryDeck();
    doSetTiles(fresh);
    doSetFlipped([]);
    doSetLocked(false);
    setMoves(0);
    setWon(false);
  }

  const matched = tiles.filter(t=>t.matched).length / 2;

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
      {/* Stats */}
      <div style={{ display:"flex", gap:10, alignItems:"center" }}>
        <div style={{ background:"white", borderRadius:50, padding:"6px 16px", fontWeight:800, fontSize:13, boxShadow:"0 2px 10px rgba(0,0,0,0.08)", color:T.text }}>
          🎯 <span style={{ color:T.orange }}>{moves}</span> moves
        </div>
        <div style={{ background:"white", borderRadius:50, padding:"6px 16px", fontWeight:800, fontSize:13, boxShadow:"0 2px 10px rgba(0,0,0,0.08)", color:T.text }}>
          ✅ {matched}/{EMOJIS.length}
        </div>
        <button onTouchEnd={e=>{ e.preventDefault(); reset(); }}
          onClick={() => reset()} style={{
          background:`linear-gradient(135deg,${T.blue},${T.purple})`,
          color:"white", border:"none", borderRadius:50,
          padding:"6px 16px", fontWeight:800, fontSize:13, cursor:"pointer",
          boxShadow:`0 3px 10px ${T.blue}44`,
          fontFamily:"'Nunito', sans-serif",
        }}>New 🔄</button>
      </div>

      {won && (
        <div className="slide-down" style={{
          background:`linear-gradient(135deg,${T.yellow},${T.orange})`,
          color:"white", padding:"10px 24px", borderRadius:50,
          fontWeight:900, fontSize:15, boxShadow:`0 4px 18px ${T.orange}55`,
        }}>🌟 Amazing! {moves} moves!</div>
      )}

      {/* Tiles */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:7 }}>
        {tiles.map(tile => {
          
          const revealed = tile.flipped || tile.matched;
          return (
            <div key={tile.id}
              className="mem-tile"
onTouchEnd={e=>{ e.preventDefault(); flip(tile.id); }}
              onClick={()=> flip(tile.id)}
              style={{
                width:48, height:48, borderRadius:14,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:22,
                background: revealed
                  ? (tile.matched ? `${T.green}20` : "white")
                  : tile.color,
                border: tile.matched
                  ? `2px solid ${T.green}`
                  : revealed
                  ? `2px solid ${T.border}`
                  : "none",
                boxShadow: tile.matched
                  ? `0 2px 10px ${T.green}44`
                  : revealed
                  ? "0 4px 12px rgba(0,0,0,0.09)"
                  : "0 4px 12px rgba(0,0,0,0.18)",
                transform: tile.matched ? "scale(0.94)" : revealed ? "scale(1.06)" : "scale(1)",
                WebkitUserSelect:"none",
                userSelect:"none",
              }}>
              {revealed ? tile.emoji : "❓"}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// HELP MODAL
// ════════════════════════════════════════════════════════════════════════════

// ─── TRIVIA ───────────────────────────────────────────────────────────────────
const TRIVIA_CATEGORIES = {
  geography: { label:"🌍 Geography", color:"#0ea5e9", questions:[
    {q:"What is the capital of Australia?",  a:"Canberra",   o:["Sydney","Melbourne","Perth"]},
    {q:"What is the capital of Canada?",     a:"Ottawa",     o:["Toronto","Vancouver","Montreal"]},
    {q:"What is the capital of Brazil?",     a:"Brasília",   o:["São Paulo","Rio de Janeiro","Salvador"]},
    {q:"What is the capital of Japan?",      a:"Tokyo",      o:["Kyoto","Osaka","Hiroshima"]},
    {q:"What is the capital of Germany?",    a:"Berlin",     o:["Munich","Hamburg","Frankfurt"]},
    {q:"What is the capital of India?",      a:"New Delhi",  o:["Mumbai","Kolkata","Chennai"]},
    {q:"What is the capital of South Africa?", a:"Pretoria", o:["Cape Town","Johannesburg","Durban"]},
    {q:"What is the capital of Egypt?",      a:"Cairo",      o:["Alexandria","Luxor","Giza"]},
    {q:"What is the capital of Argentina?",  a:"Buenos Aires",o:["Córdoba","Rosario","Mendoza"]},
    {q:"What is the capital of Mexico?",     a:"Mexico City",o:["Guadalajara","Monterrey","Cancún"]},
    {q:"What is the capital of Texas?",      a:"Austin",     o:["Houston","Dallas","San Antonio"]},
    {q:"What is the capital of California?", a:"Sacramento", o:["Los Angeles","San Francisco","San Diego"]},
    {q:"What is the capital of Florida?",    a:"Tallahassee",o:["Miami","Orlando","Tampa"]},
    {q:"What is the capital of New York?",   a:"Albany",     o:["New York City","Buffalo","Syracuse"]},
    {q:"What is the capital of Ohio?",       a:"Columbus",   o:["Cleveland","Cincinnati","Toledo"]},
    {q:"What is the capital of Illinois?",   a:"Springfield",o:["Chicago","Rockford","Peoria"]},
    {q:"What is the capital of Washington state?", a:"Olympia", o:["Seattle","Spokane","Tacoma"]},
    {q:"What is the capital of Nevada?",     a:"Carson City",o:["Las Vegas","Reno","Henderson"]},
    {q:"What is the capital of China?",      a:"Beijing",    o:["Shanghai","Guangzhou","Shenzhen"]},
    {q:"What is the capital of Russia?",     a:"Moscow",     o:["Saint Petersburg","Novosibirsk","Kazan"]},
    {q:"What is the capital of Indonesia?",  a:"Jakarta",    o:["Bali","Surabaya","Bandung"]},
    {q:"What is the capital of Nigeria?",    a:"Abuja",      o:["Lagos","Kano","Ibadan"]},
    {q:"What is the capital of Saudi Arabia?",a:"Riyadh",    o:["Jeddah","Mecca","Medina"]},
    {q:"What is the capital of Turkey?",     a:"Ankara",     o:["Istanbul","Izmir","Bursa"]},
    {q:"What is the capital of Spain?",      a:"Madrid",     o:["Barcelona","Seville","Valencia"]},
    {q:"What is the capital of Italy?",      a:"Rome",       o:["Milan","Naples","Florence"]},
    {q:"What is the capital of France?",     a:"Paris",      o:["Lyon","Marseille","Bordeaux"]},
    {q:"What is the capital of Colorado?",   a:"Denver",     o:["Boulder","Colorado Springs","Fort Collins"]},
    {q:"What is the capital of Arizona?",    a:"Phoenix",    o:["Tucson","Tempe","Scottsdale"]},
    {q:"What is the capital of Alaska?",     a:"Juneau",     o:["Anchorage","Fairbanks","Nome"]},
  ]},
  history: { label:"📜 History", color:"#d97706", questions:[
    {q:"Who was the first President of the United States?",  a:"George Washington",   o:["John Adams","Thomas Jefferson","Benjamin Franklin"]},
    {q:"Which President issued the Emancipation Proclamation?", a:"Abraham Lincoln",  o:["Ulysses Grant","Andrew Johnson","James Buchanan"]},
    {q:"In what year did World War II end?",                 a:"1945",               o:["1943","1944","1946"]},
    {q:"Which future President authored the Declaration of Independence?", a:"Thomas Jefferson", o:["John Adams","James Madison","Benjamin Franklin"]},
    {q:"In what year did the Berlin Wall fall?",             a:"1989",               o:["1987","1991","1985"]},
    {q:"Which U.S. President led the country through most of World War II?", a:"Franklin D. Roosevelt", o:["Harry Truman","Dwight Eisenhower","Woodrow Wilson"]},
    {q:"The French Revolution began in what year?",          a:"1789",               o:["1776","1799","1804"]},
    {q:"Who was the first man to walk on the Moon?",         a:"Neil Armstrong",     o:["Buzz Aldrin","Yuri Gagarin","John Glenn"]},
    {q:"Which President was in office during the Cuban Missile Crisis?", a:"John F. Kennedy", o:["Dwight Eisenhower","Lyndon B. Johnson","Richard Nixon"]},
    {q:"In what year did the Western Roman Empire fall?",    a:"476 AD",             o:["395 AD","410 AD","500 AD"]},
    {q:"Which President signed the Civil Rights Act of 1964?", a:"Lyndon B. Johnson",o:["John F. Kennedy","Barry Goldwater","Richard Nixon"]},
    {q:"In what year did Christopher Columbus first reach the Americas?", a:"1492",  o:["1488","1498","1502"]},
    {q:"Which event directly triggered World War I?",        a:"Assassination of Archduke Franz Ferdinand", o:["Sinking of the Lusitania","German invasion of Poland","Treaty of Versailles"]},
    {q:"Who was the 16th President of the United States?",   a:"Abraham Lincoln",    o:["James Buchanan","Andrew Johnson","Ulysses Grant"]},
    {q:"The Great Wall of China was mainly built during which dynasty?", a:"Ming Dynasty", o:["Han Dynasty","Qin Dynasty","Tang Dynasty"]},
    {q:"In what year did the United States declare independence?", a:"1776",          o:["1774","1778","1781"]},
    {q:"Which President served two non-consecutive terms?",  a:"Grover Cleveland",   o:["Andrew Jackson","Martin Van Buren","Benjamin Harrison"]},
    {q:"The Battle of Waterloo took place in what year?",    a:"1815",               o:["1812","1813","1818"]},
    {q:"Which U.S. President was the first to be impeached?",a:"Andrew Johnson",     o:["Bill Clinton","Richard Nixon","John Tyler"]},
    {q:"In what year did the Soviet Union collapse?",        a:"1991",               o:["1989","1993","1987"]},
    {q:"Who was the first female Prime Minister of the UK?", a:"Margaret Thatcher",  o:["Theresa May","Tony Blair","Harold Wilson"]},
    {q:"The Magna Carta was signed in what year?",           a:"1215",               o:["1066","1314","1492"]},
    {q:"Which President authorized the Louisiana Purchase?", a:"Thomas Jefferson",   o:["James Madison","Andrew Jackson","James Monroe"]},
    {q:"In what year did India gain independence from Britain?", a:"1947",           o:["1945","1950","1948"]},
    {q:"Who delivered the famous 'I Have a Dream' speech?",  a:"Martin Luther King Jr.", o:["Malcolm X","Barack Obama","Frederick Douglass"]},
    {q:"Which U.S. President resigned from office?",         a:"Richard Nixon",      o:["Gerald Ford","Lyndon Johnson","Jimmy Carter"]},
    {q:"The ancient Olympics first began in which country?", a:"Greece",             o:["Rome","Egypt","Persia"]},
    {q:"Which President ordered the atomic bomb dropped on Japan?", a:"Harry Truman",o:["Franklin D. Roosevelt","Dwight Eisenhower","James Byrnes"]},
    {q:"The Renaissance began in which country?",            a:"Italy",              o:["France","Germany","England"]},
    {q:"In what year was the United Nations founded?",       a:"1945",               o:["1918","1942","1950"]},
  ]},
  mythology: { label:"⚡ Mythology", color:"#7c3aed", questions:[
    {q:"In Greek mythology, who is the god of the sea?",     a:"Poseidon",      o:["Zeus","Hades","Apollo"]},
    {q:"In Norse mythology, what is the name of the world tree?", a:"Yggdrasil", o:["Valhalla","Mjolnir","Asgard"]},
    {q:"In Hindu mythology, who is the god of destruction?", a:"Shiva",         o:["Vishnu","Brahma","Indra"]},
    {q:"In Chinese mythology, who is the Monkey King?",      a:"Sun Wukong",    o:["Jade Emperor","Dragon King","Guan Yu"]},
    {q:"In Egyptian mythology, who is the god of the dead?", a:"Osiris",        o:["Ra","Anubis","Horus"]},
    {q:"In Greek mythology, who flew too close to the sun?", a:"Icarus",        o:["Daedalus","Orpheus","Perseus"]},
    {q:"In Norse mythology, who wields the hammer Mjolnir?", a:"Thor",          o:["Odin","Loki","Freyr"]},
    {q:"In Roman mythology, who is the goddess of love?",    a:"Venus",         o:["Juno","Minerva","Diana"]},
    {q:"In Hindu mythology, what animal is Ganesha depicted with?", a:"Elephant",o:["Tiger","Cobra","Peacock"]},
    {q:"In Greek mythology, who killed the Minotaur?",       a:"Theseus",       o:["Hercules","Perseus","Achilles"]},
    {q:"In Japanese mythology, Amaterasu is the goddess of?",a:"The Sun",       o:["The Moon","The Sea","The Wind"]},
    {q:"In Aztec mythology, who is the feathered serpent god?",a:"Quetzalcoatl",o:["Tlaloc","Huitzilopochtli","Tezcatlipoca"]},
    {q:"In Greek mythology, which underworld river causes forgetfulness?", a:"Lethe", o:["Styx","Acheron","Phlegethon"]},
    {q:"In Norse mythology, what is the name of Odin's spear?", a:"Gungnir",    o:["Mjolnir","Excalibur","Durandal"]},
    {q:"In Egyptian mythology, who is the sun god?",         a:"Ra",            o:["Osiris","Horus","Thoth"]},
    {q:"In Greek mythology, what did Prometheus steal from the gods?", a:"Fire", o:["Ambrosia","Lightning","Wisdom"]},
    {q:"In Hindu mythology, the Ramayana tells the story of which god?", a:"Rama",o:["Krishna","Vishnu","Hanuman"]},
    {q:"In Greek mythology, who is the king of the gods?",   a:"Zeus",          o:["Poseidon","Hades","Ares"]},
    {q:"In Roman mythology, Janus is the god of?",           a:"Beginnings and doorways", o:["War","Love","Harvest"]},
    {q:"In Mesopotamian mythology, who is the goddess of love and war?", a:"Ishtar", o:["Ninhursag","Ninsun","Ereshkigal"]},
    {q:"In Norse mythology, what is the home of the gods?",  a:"Asgard",        o:["Midgard","Jotunheim","Valhalla"]},
    {q:"In Egyptian mythology, Anubis has the head of what animal?", a:"Jackal", o:["Dog","Fox","Wolf"]},
    {q:"In Greek mythology, who is the goddess of wisdom?",  a:"Athena",        o:["Hera","Aphrodite","Artemis"]},
    {q:"In Norse mythology, what is the apocalypse called?", a:"Ragnarök",      o:["Valhalla","Bifrost","Fimbulwinter"]},
    {q:"In Greek mythology, the three Fates are collectively called?", a:"The Moirai", o:["The Muses","The Graces","The Furies"]},
    {q:"In Hindu mythology, Garuda is the mount of which god?", a:"Vishnu",     o:["Shiva","Brahma","Indra"]},
    {q:"In Celtic mythology, the Tuatha Dé Danann lived in which realm?", a:"Tír na nÓg", o:["Avalon","Annwn","Camelot"]},
    {q:"In Chinese mythology, the Eight Immortals are associated with which religion?", a:"Taoism", o:["Buddhism","Confucianism","Shinto"]},
    {q:"In Greek mythology, who turned everything he touched to gold?", a:"King Midas", o:["King Croesus","King Tantalus","King Sisyphus"]},
    {q:"In Norse mythology, Fenrir is a giant what?",        a:"Wolf",          o:["Serpent","Eagle","Dragon"]},
  ]},
  math: { label:"🔢 Math", color:"#16a34a", questions:[
    {q:"What is 17 × 8?",                                    a:"136",       o:["128","144","132"]},
    {q:"What is the square root of 144?",                    a:"12",        o:["11","13","14"]},
    {q:"What is 25% of 200?",                                a:"50",        o:["40","60","25"]},
    {q:"What is 15 squared?",                                a:"225",       o:["200","215","230"]},
    {q:"A triangle has angles 90° and 45°. What is the third?", a:"45°",   o:["30°","60°","55°"]},
    {q:"What is 1000 ÷ 25?",                                 a:"40",        o:["35","45","50"]},
    {q:"What is π (pi) to two decimal places?",              a:"3.14",      o:["3.12","3.16","3.18"]},
    {q:"What is 7 cubed (7³)?",                              a:"343",       o:["294","441","512"]},
    {q:"What is 40% of 150?",                                a:"60",        o:["50","70","45"]},
    {q:"How many sides does a hexagon have?",                 a:"6",         o:["5","7","8"]},
    {q:"What is 256 ÷ 16?",                                  a:"16",        o:["12","14","18"]},
    {q:"What is the next prime number after 13?",            a:"17",        o:["15","16","19"]},
    {q:"Area of a 12 cm × 9 cm rectangle?",                  a:"108 cm²",   o:["84 cm²","96 cm²","120 cm²"]},
    {q:"What is 3/4 as a percentage?",                       a:"75%",       o:["60%","70%","80%"]},
    {q:"What is 18 × 15?",                                   a:"270",       o:["260","280","255"]},
    {q:"Sum of interior angles of a triangle?",              a:"180°",      o:["270°","360°","90°"]},
    {q:"If x + 15 = 42, what is x?",                         a:"27",        o:["25","29","57"]},
    {q:"What is the square root of 225?",                    a:"15",        o:["13","14","16"]},
    {q:"What is 2 to the power of 8 (2⁸)?",                 a:"256",       o:["128","512","64"]},
    {q:"What is 12.5% of 400?",                              a:"50",        o:["40","60","45"]},
    {q:"Circle radius 7, approximate area (π≈3.14)?",        a:"153.86",    o:["43.96","21.98","314.0"]},
    {q:"What is 99 × 11?",                                   a:"1089",      o:["1099","1009","990"]},
    {q:"What is the LCM of 4 and 6?",                        a:"12",        o:["8","18","24"]},
    {q:"What is 5! (5 factorial)?",                          a:"120",       o:["60","24","240"]},
    {q:"Train at 60 mph for 2.5 hours — distance travelled?",a:"150 miles", o:["120 miles","125 miles","175 miles"]},
    {q:"What is the GCD of 48 and 36?",                      a:"12",        o:["6","9","18"]},
    {q:"What is 0.125 as a fraction?",                       a:"1/8",       o:["1/4","1/6","1/10"]},
    {q:"What is 33% of 300?",                                a:"99",        o:["90","100","110"]},
    {q:"Perimeter of a square with side length 13?",         a:"52",        o:["39","48","56"]},
    {q:"What is 1001 − 357?",                                a:"644",       o:["654","634","664"]},
  ]},
};

function shuffleOpts(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getTodayTriviaSet(filterCats) {
  const epoch = new Date("2026-01-01").getTime();
  const today = new Date(); today.setHours(0,0,0,0);
  const dayIdx = Math.floor((today.getTime() - epoch) / 86400000);
  const cats = filterCats && filterCats.length > 0 ? filterCats : Object.keys(TRIVIA_CATEGORIES);
  const qsPerCat = Math.ceil(20 / cats.length);
  const result = [];
  cats.forEach(catKey => {
    const pool = TRIVIA_CATEGORIES[catKey].questions;
    const offset = (dayIdx * qsPerCat) % pool.length;
    for (let i = 0; i < qsPerCat && result.length < 20; i++) {
      const q = pool[(offset + i) % pool.length];
      result.push({ ...q, opts: shuffleOpts([q.a, ...q.o]), cat: catKey });
    }
  });
  // Deterministic daily shuffle
  const seed = dayIdx * 1103515245 + 12345;
  for (let i = result.length - 1; i > 0; i--) {
    const j = ((seed * (i + 7)) >>> 0) % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.slice(0, 20);
}

function TriviaGame() {
  const ROSE = "#e11d48";
  const catColors = { geography:"#0ea5e9", history:"#d97706", mythology:"#7c3aed", math:"#16a34a" };

  const [phase, setPhase]         = useState("setup");
  const [selCats, setSelCats]     = useState([]);
  const [timerMode, setTimerMode] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [qIdx, setQIdx]           = useState(0);
  const [answers, setAnswers]     = useState([]);
  const [chosen, setChosen]       = useState(null);
  const [timeLeft, setTimeLeft]   = useState(null);
  const [elapsed, setElapsed]     = useState(0);
  const timerRef                  = useRef(null);
  const elapsedRef                = useRef(0);
  const totalQ = 20;

  useEffect(() => {
    if (phase !== "playing") return;
    timerRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
      if (timerMode) {
        setTimeLeft(prev => {
          if (prev <= 1) { clearInterval(timerRef.current); setPhase("done"); return 0; }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase, timerMode]);

  function startGame() {
    clearInterval(timerRef.current);
    const qs = getTodayTriviaSet(selCats.length > 0 ? selCats : []);
    setQuestions(qs); setQIdx(0); setAnswers([]); setChosen(null);
    elapsedRef.current = 0; setElapsed(0);
    setTimeLeft(timerMode || null);
    setPhase("playing");
  }

  function handleAnswer(opt) {
    if (chosen !== null) return;
    setChosen(opt);
    const isCorrect = opt === questions[qIdx].a;
    const newAnswers = [...answers, { chosen: opt, correct: questions[qIdx].a, isCorrect }];
    setAnswers(newAnswers);
    setTimeout(() => {
      if (qIdx + 1 >= totalQ) { clearInterval(timerRef.current); setPhase("done"); }
      else { setQIdx(i => i + 1); setChosen(null); }
    }, 1500);
  }

  function reset() {
    clearInterval(timerRef.current);
    setPhase("setup"); setSelCats([]); setTimerMode(null);
    setChosen(null); setAnswers([]); setQIdx(0);
  }

  function fmtTime(s) {
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, "0")}`;
  }

  // ── SETUP ──────────────────────────────────────────────────────────────────
  if (phase === "setup") {
    const catKeys = Object.keys(TRIVIA_CATEGORIES);
    return (
      <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
        <div>
          <div style={{ fontSize:12, fontWeight:900, color:T.muted, marginBottom:8, textTransform:"uppercase", letterSpacing:1 }}>📂 Pick Categories</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
            <button
              onTouchEnd={e=>{ e.preventDefault(); setSelCats([]); }}
              onClick={()=>setSelCats([])}
              style={{ gridColumn:"1/-1", padding:"11px 14px", background:selCats.length===0?ROSE:"#f8fafc", color:selCats.length===0?"white":T.text, border:`2px solid ${selCats.length===0?ROSE:T.border}`, borderRadius:13, cursor:"pointer", fontWeight:900, fontSize:13, fontFamily:"'Nunito',sans-serif" }}>
              🎲 Mix All Categories
            </button>
            {catKeys.map(k => {
              const cat = TRIVIA_CATEGORIES[k];
              const on = selCats.includes(k);
              return (
                <button key={k}
                  onTouchEnd={e=>{ e.preventDefault(); setSelCats(prev=>prev.includes(k)?prev.filter(c=>c!==k):[...prev,k]); }}
                  onClick={()=>setSelCats(prev=>prev.includes(k)?prev.filter(c=>c!==k):[...prev,k])}
                  style={{ padding:"10px 8px", background:on?cat.color:"#f8fafc", color:on?"white":T.text, border:`2px solid ${on?cat.color:T.border}`, borderRadius:13, cursor:"pointer", fontWeight:900, fontSize:12, fontFamily:"'Nunito',sans-serif", textAlign:"center" }}>
                  {cat.label}
                </button>
              );
            })}
          </div>
          {selCats.length>0 && <div style={{ fontSize:11, color:T.muted, marginTop:5, fontWeight:700 }}>{selCats.length===1?"All 20 questions from this category":`~${Math.ceil(20/selCats.length)} questions per category`}</div>}
        </div>

        <div>
          <div style={{ fontSize:12, fontWeight:900, color:T.muted, marginBottom:8, textTransform:"uppercase", letterSpacing:1 }}>⏱️ Timer (optional)</div>
          <div style={{ display:"flex", gap:8 }}>
            {[null,60,300,600].map(t => {
              const label = t===null?"No limit":t===60?"1 min":t===300?"5 min":"10 min";
              const on = timerMode===t;
              return (
                <button key={String(t)}
                  onTouchEnd={e=>{ e.preventDefault(); setTimerMode(t); }}
                  onClick={()=>setTimerMode(t)}
                  style={{ flex:1, padding:"9px 4px", background:on?ROSE:"#f8fafc", color:on?"white":T.text, border:`2px solid ${on?ROSE:T.border}`, borderRadius:12, cursor:"pointer", fontWeight:900, fontSize:11, fontFamily:"'Nunito',sans-serif" }}>
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          onTouchEnd={e=>{ e.preventDefault(); startGame(); }}
          onClick={startGame}
          style={{ marginTop:4, padding:"16px", background:`linear-gradient(135deg,${ROSE},#f43f5e)`, color:"white", border:"none", borderRadius:16, fontSize:17, fontWeight:900, cursor:"pointer", fontFamily:"'Nunito',sans-serif", boxShadow:`0 4px 20px ${ROSE}55` }}>
          🎓 Start Trivia!
        </button>
      </div>
    );
  }

  // ── DONE ──────────────────────────────────────────────────────────────────
  if (phase === "done") {
    const pct = Math.round((answers.filter(a=>a.isCorrect).length / totalQ) * 100);
    const medal = pct>=90?"🏆":pct>=70?"🥈":pct>=50?"🥉":"📚";
    const msg = pct>=90?"Outstanding!":pct>=70?"Great job!":pct>=50?"Good effort!":"Keep practicing!";
    const finalScore = answers.filter(a=>a.isCorrect).length;
    return (
      <div style={{ display:"flex", flexDirection:"column", gap:16, textAlign:"center" }}>
        <div style={{ fontSize:52 }}>{medal}</div>
        <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:26, color:T.text }}>{msg}</div>

        <div style={{ width:120, height:120, borderRadius:"50%", background:`conic-gradient(${ROSE} ${pct}%, #f1f5f9 0%)`, display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto", boxShadow:`0 0 0 6px white,0 0 0 9px ${ROSE}40` }}>
          <div style={{ width:96, height:96, borderRadius:"50%", background:"white", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:26, color:ROSE, lineHeight:1 }}>{finalScore}/{totalQ}</div>
            <div style={{ fontSize:12, color:T.muted, fontWeight:800 }}>{pct}%</div>
          </div>
        </div>

        <div style={{ display:"flex", gap:10, justifyContent:"center" }}>
          {[["✅",finalScore,"Correct","#16a34a","#f0fdf4","#bbf7d0"],["❌",totalQ-finalScore,"Wrong",ROSE,"#fff1f2","#fecdd3"],["⏱️",fmtTime(elapsedRef.current),"Time","#0ea5e9","#f0f9ff","#bae6fd"]].map(([icon,val,label,col,bg,bdr])=>(
            <div key={label} style={{ background:bg, borderRadius:12, padding:"8px 14px", border:`1px solid ${bdr}`, flex:1 }}>
              <div style={{ fontSize:18 }}>{icon}</div>
              <div style={{ fontWeight:900, color:col, fontSize:15 }}>{val}</div>
              <div style={{ fontSize:10, color:T.muted, fontWeight:700 }}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{ textAlign:"left", display:"flex", flexDirection:"column", gap:8 }}>
          <div style={{ fontSize:12, fontWeight:900, color:T.muted, textTransform:"uppercase", letterSpacing:1 }}>📋 Review</div>
          {answers.map((a,i)=>(
            <div key={i} style={{ padding:"8px 12px", borderRadius:12, background:a.isCorrect?"#f0fdf4":"#fff1f2", border:`1px solid ${a.isCorrect?"#bbf7d0":"#fecdd3"}`, fontSize:12 }}>
              <div style={{ fontWeight:900, color:T.text, marginBottom:2 }}>{i+1}. {questions[i]?.q}</div>
              {!a.isCorrect && <div style={{ color:ROSE, fontWeight:800 }}>Your answer: {a.chosen}</div>}
              <div style={{ color:"#16a34a", fontWeight:800 }}>✓ {a.correct}</div>
            </div>
          ))}
        </div>

        <button
          onTouchEnd={e=>{ e.preventDefault(); reset(); }}
          onClick={reset}
          style={{ padding:"14px", background:`linear-gradient(135deg,${ROSE},#f43f5e)`, color:"white", border:"none", borderRadius:16, fontSize:16, fontWeight:900, cursor:"pointer", fontFamily:"'Nunito',sans-serif", boxShadow:`0 4px 16px ${ROSE}55` }}>
          🔄 Play Again
        </button>
      </div>
    );
  }

  // ── PLAYING ────────────────────────────────────────────────────────────────
  const q = questions[qIdx];
  if (!q) return null;
  const catColor = catColors[q.cat];
  const progress = ((qIdx + (chosen!==null?1:0)) / totalQ) * 100;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      {/* Progress bar + counters */}
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        <div style={{ flex:1, height:7, background:"#f1f5f9", borderRadius:99, overflow:"hidden" }}>
          <div style={{ height:"100%", width:`${progress}%`, background:ROSE, borderRadius:99, transition:"width 0.3s" }} />
        </div>
        <div style={{ fontSize:12, fontWeight:900, color:T.muted, whiteSpace:"nowrap" }}>{qIdx+1}/{totalQ}</div>
        <div style={{ fontSize:12, fontWeight:900, color:"#16a34a", whiteSpace:"nowrap" }}>✓{answers.filter(a=>a.isCorrect).length}</div>
        {timerMode
          ? <div style={{ background:timeLeft<30?"#fff1f2":"#f0f9ff", color:timeLeft<30?ROSE:"#0ea5e9", borderRadius:10, padding:"3px 9px", fontWeight:900, fontSize:12, border:`2px solid ${timeLeft<30?"#fecdd3":"#bae6fd"}`, whiteSpace:"nowrap", animation:timeLeft<10?"pulse 0.8s infinite":"none" }}>⏱️ {fmtTime(timeLeft)}</div>
          : <div style={{ fontSize:12, fontWeight:900, color:T.muted, whiteSpace:"nowrap" }}>⏱️ {fmtTime(elapsed)}</div>
        }
      </div>

      {/* Category badge */}
      <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:`${catColor}18`, borderRadius:10, padding:"3px 10px", alignSelf:"flex-start" }}>
        <div style={{ width:7, height:7, borderRadius:"50%", background:catColor }} />
        <span style={{ fontSize:11, fontWeight:900, color:catColor, textTransform:"uppercase", letterSpacing:0.8 }}>{TRIVIA_CATEGORIES[q.cat]?.label}</span>
      </div>

      {/* Question */}
      <div style={{ fontSize:15, fontWeight:900, color:T.text, lineHeight:1.5, padding:"12px 14px", background:"#f8fafc", borderRadius:14, border:`1.5px solid ${T.border}`, minHeight:70, display:"flex", alignItems:"center" }}>
        {q.q}
      </div>

      {/* Options */}
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {q.opts.map((opt,i)=>{
          let bg="#f8fafc", bdr=T.border, col=T.text, shadow="none", labelBg=`${catColor}22`, labelCol=catColor;
          if (chosen!==null) {
            if (opt===q.a) { bg="#dcfce7"; bdr="#16a34a"; col="#15803d"; shadow="0 0 0 2px #16a34a44"; labelBg="#16a34a"; labelCol="white"; }
            else if (opt===chosen) { bg="#ffe4e6"; bdr=ROSE; col=ROSE; shadow=`0 0 0 2px ${ROSE}33`; labelBg=ROSE; labelCol="white"; }
          }
          return (
            <button key={i}
              onTouchEnd={e=>{ e.preventDefault(); handleAnswer(opt); }}
              onClick={()=>handleAnswer(opt)}
              disabled={chosen!==null}
              style={{ padding:"12px 14px", background:bg, border:`2px solid ${bdr}`, borderRadius:13, cursor:chosen!==null?"default":"pointer", fontWeight:800, fontSize:14, color:col, textAlign:"left", fontFamily:"'Nunito',sans-serif", boxShadow:shadow, transition:"all 0.2s", display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ width:26, height:26, borderRadius:8, flexShrink:0, background:labelBg, color:labelCol, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:900, fontSize:12, transition:"all 0.2s" }}>
                {chosen!==null && opt===q.a?"✓":chosen!==null && opt===chosen?"✗":["A","B","C","D"][i]}
              </span>
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const HELP_CONTENT = {
  wordle: {
    title: "How to play Word Guess",
    emoji: "🔤",
    color: T.orange,
    steps: [
      { icon:"🎯", text: "Guess the secret 5-letter word in 6 tries." },
      { icon:"⌨️", text: "Type letters using the keyboard, then tap ENTER to submit your guess." },
      { icon:"🟩", text: "Green tile = right letter, right spot!" },
      { icon:"🟨", text: "Yellow tile = right letter, wrong spot." },
      { icon:"⬜", text: "Grey tile = letter not in the word at all." },
      { icon:"💡", text: "Only real English words are accepted. New word every day!" },
    ],
  },
  crossword: {
    title: "How to play Mini Cross",
    emoji: "✏️",
    color: T.purple,
    steps: [
      { icon:"🔢", text: "Fill in all the squares using the Across and Down clues." },
      { icon:"👆", text: "Tap a square to select it. Tap the same square again to switch between Across and Down." },
      { icon:"✨", text: "The whole word highlights when you select it — gold for the active word." },
      { icon:"➡️", text: "Cursor moves automatically to the next letter as you type." },
      { icon:"⌫", text: "Backspace clears the current letter, or moves back if the square is empty." },
      { icon:"🟢", text: "Correct letters turn green. Complete all words to win!" },
    ],
  },
  trivia: {
    title: "How to play Trivia",
    emoji: "🎓",
    color: "#e11d48",
    steps: [
      { icon:"🗂️", text: "Pick categories or choose Mix to get all four." },
      { icon:"⏱️", text: "Optionally set a time limit: 1, 5, or 10 minutes." },
      { icon:"👆", text: "Read each question and tap your answer." },
      { icon:"🟢", text: "Correct answers light up green, wrong ones turn red — and the right answer is revealed." },
      { icon:"🏆", text: "After all 20 questions, see your final score and how long it took!" },
    ],
  },
  memory: {
    title: "How to play Memory",
    emoji: "🧩",
    color: T.teal,
    steps: [
      { icon:"👀", text: "All tiles start face-down. Tap any tile to flip it over." },
      { icon:"🔁", text: "Tap a second tile — if both show the same emoji, they stay matched!" },
      { icon:"❌", text: "If they don't match, both flip back over. Try to remember where each emoji was!" },
      { icon:"🏆", text: "Match all 12 pairs to win. Fewer moves = better score!" },
      { icon:"🔄", text: "Tap New 🔄 to shuffle the board and start fresh any time." },
    ],
  },
};

function HelpModal({ gameId, onClose }) {
  const help = HELP_CONTENT[gameId];
  if (!help) return null;
  return (
    <div
      onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position:"fixed", inset:0, zIndex:200,
        background:"rgba(0,0,0,0.45)",
        display:"flex", alignItems:"flex-end", justifyContent:"center",
        backdropFilter:"blur(3px)",
      }}>
      <div className="slide-up-modal" style={{
        background:"white", borderRadius:"24px 24px 0 0",
        padding:"24px 20px 36px",
        width:"100%", maxWidth:480,
        boxShadow:"0 -8px 40px rgba(0,0,0,0.2)",
      }}>
        {/* Handle bar */}
        <div style={{ width:40, height:4, background:T.border, borderRadius:4, margin:"0 auto 20px" }} />

        {/* Title */}
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:20 }}>
          <div style={{ width:44, height:44, borderRadius:14, background:`${help.color}20`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22 }}>
            {help.emoji}
          </div>
          <div style={{ fontFamily:"'Fredoka One', cursive", fontSize:21, color:T.text }}>{help.title}</div>
        </div>

        {/* Steps */}
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {help.steps.map((step, i) => (
            <div key={i} style={{ display:"flex", alignItems:"flex-start", gap:12 }}>
              <div style={{
                width:36, height:36, borderRadius:12, flexShrink:0,
                background:`${help.color}15`,
                display:"flex", alignItems:"center", justifyContent:"center", fontSize:18,
              }}>{step.icon}</div>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, lineHeight:1.5, paddingTop:6 }}>{step.text}</div>
            </div>
          ))}
        </div>

        {/* Close button */}
        <button
          onTouchEnd={e=>{ e.preventDefault(); onClose(); }}
      onClick={() => onClose()}
          style={{
            marginTop:24, width:"100%", padding:"14px",
            background:`linear-gradient(135deg,${help.color},${help.color}cc)`,
            color:"white", border:"none", borderRadius:16,
            fontSize:16, fontWeight:900, cursor:"pointer",
            fontFamily:"'Nunito', sans-serif",
            boxShadow:`0 4px 16px ${help.color}55`,
          }}>
          Got it! Let's play 🎮
        </button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [activeGame, setActiveGame] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  const games = [
    { id:"wordle",    label:"Word Guess", emoji:"🔤", desc:"5 letters · 6 tries",  color:TAB_COLORS[0], bg:"linear-gradient(135deg,#f97316,#fb923c)" },
    { id:"crossword", label:"Mini Cross", emoji:"\u270F\uFE0F", desc:"Quick crossword",    color:TAB_COLORS[1], bg:"linear-gradient(135deg,#a855f7,#c084fc)" },
    { id:"memory",    label:"Memory",     emoji:"🧩", desc:"Match the tiles",        color:TAB_COLORS[2], bg:"linear-gradient(135deg,#14b8a6,#2dd4bf)" },
    { id:"trivia",    label:"Trivia",     emoji:"🎓", desc:"20 Qs · 4 categories",  color:TAB_COLORS[3], bg:"linear-gradient(135deg,#e11d48,#fb7185)" },
  ];

  const today = new Date().toLocaleDateString("en-US", { weekday:"short", month:"short", day:"numeric" });
  const activeColor = games.find(g=>g.id===activeGame)?.color || TAB_COLORS[0];
  const activeBg    = games.find(g=>g.id===activeGame)?.bg || "linear-gradient(135deg,#667eea,#f093fb)";

  function getWordleBadge() {
    try {
      const raw = localStorage.getItem("braingain_wordle_" + TODAY_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s.done) return null;
      return s.guesses?.some(g => g.every(c => c.state === "correct")) ? "✅" : "😅";
    } catch { return null; }
  }
  function getCrossBadge() {
    try {
      const raw = localStorage.getItem("braingain_crossword_" + TODAY_KEY);
      if (!raw) return null;
      return JSON.parse(raw).solved ? "✅" : null;
    } catch { return null; }
  }
  const badges = { wordle: getWordleBadge(), crossword: getCrossBadge() };

  return (
    <>
      <style>{GLOBAL_CSS}</style>
      <div style={{
        minHeight:"100dvh", background:T.bg,
        display:"flex", flexDirection:"column",
        maxWidth:480, margin:"0 auto",
        boxShadow:"0 0 40px rgba(0,0,0,0.08)",
      }}>
        {/* Header */}
        <header style={{
          background: activeGame ? activeBg : "linear-gradient(135deg,#667eea 0%,#f093fb 100%)",
          padding:"14px 18px 12px",
          display:"flex", alignItems:"center", justifyContent:"space-between",
          boxShadow:"0 4px 20px rgba(102,126,234,0.4)",
          flexShrink:0, transition:"background 0.4s ease",
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {activeGame && (
              <button
                onClick={() => { setActiveGame(null); setShowHelp(false); }}
                onTouchEnd={e => { e.preventDefault(); setActiveGame(null); setShowHelp(false); }}
                style={{
                  background:"rgba(255,255,255,0.22)", border:"none", borderRadius:10,
                  color:"white", fontWeight:900, fontSize:20, cursor:"pointer",
                  width:34, height:34, display:"flex", alignItems:"center", justifyContent:"center",
                  backdropFilter:"blur(6px)",
                }}>‹</button>
            )}
            <div>
              <div style={{ fontFamily:"'Fredoka One', cursive", fontSize:28, color:"white", lineHeight:1.1, textShadow:"0 2px 8px rgba(0,0,0,0.18)" }}>
                🧠 Braingain
              </div>
              <div style={{ fontSize:10, color:"rgba(255,255,255,0.82)", fontWeight:800, letterSpacing:1.5, textTransform:"uppercase", marginTop:2 }}>
                {activeGame ? games.find(g=>g.id===activeGame)?.label : "Daily Mind Games"}
              </div>
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            {activeGame && (
              <button className="tab-btn"
                onTouchEnd={e=>{ e.preventDefault(); setShowHelp(true); }}
                onClick={() => setShowHelp(true)}
                style={{
                  width:34, height:34, borderRadius:50,
                  background:"rgba(255,255,255,0.22)", border:"2px solid rgba(255,255,255,0.4)",
                  color:"white", fontSize:16, fontWeight:900, cursor:"pointer", flexShrink:0,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontFamily:"'Fredoka One', cursive", backdropFilter:"blur(6px)",
                }}>?</button>
            )}
            <div style={{ background:"rgba(255,255,255,0.2)", backdropFilter:"blur(8px)", borderRadius:12, padding:"6px 14px", textAlign:"right" }}>
              <div style={{ color:"white", fontWeight:900, fontSize:13 }}>{today}</div>
              <div style={{ color:"rgba(255,255,255,0.75)", fontSize:10, fontWeight:700 }}>Edition #1</div>
            </div>
          </div>
        </header>

        <main style={{ flex:1, overflowY:"auto", padding:"14px 12px 24px", position:"relative", WebkitOverflowScrolling:"touch" }}>

          {/* ── LAUNCHER ── */}
          {!activeGame && (
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{
                background:"white", borderRadius:18, padding:"14px 18px",
                border:`1px solid ${T.border}`, boxShadow:"0 2px 12px rgba(0,0,0,0.05)",
                display:"flex", alignItems:"center", gap:12,
              }}>
                <div style={{ fontSize:32 }}>🎮</div>
                <div>
                  <div style={{ fontFamily:"'Fredoka One', cursive", fontSize:17, color:T.text }}>Pick your game!</div>
                  <div style={{ fontSize:12, color:T.muted, fontWeight:700, marginTop:2 }}>New puzzles every day · Progress is saved</div>
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                {games.map(g => {
                  const badge = badges[g.id];
                  return (
                    <button key={g.id} className="tab-btn"
                      onClick={() => setActiveGame(g.id)}
                      onTouchEnd={e => { e.preventDefault(); setActiveGame(g.id); }}
                      style={{
                        background:"white", border:`2px solid ${T.border}`,
                        borderRadius:20, padding:"20px 14px 18px",
                        cursor:"pointer", textAlign:"center",
                        boxShadow:"0 4px 18px rgba(0,0,0,0.07)",
                        position:"relative", overflow:"hidden",
                        display:"flex", flexDirection:"column", alignItems:"center", gap:8,
                      }}>
                      <div style={{
                        position:"absolute", top:0, left:0, right:0, height:5,
                        background:g.bg, borderRadius:"18px 18px 0 0",
                      }} />
                      {badge && (
                        <div style={{ position:"absolute", top:12, right:12, fontSize:16, lineHeight:1 }}>{badge}</div>
                      )}
                      <div style={{
                        width:60, height:60, borderRadius:18,
                        background:`${g.color}18`,
                        display:"flex", alignItems:"center", justifyContent:"center",
                        fontSize:30, border:`2px solid ${g.color}33`, marginTop:6,
                      }}>{g.emoji}</div>
                      <div style={{ fontFamily:"'Fredoka One', cursive", fontSize:17, color:T.text, lineHeight:1.1 }}>{g.label}</div>
                      <div style={{ fontSize:11, color:T.muted, fontWeight:700, lineHeight:1.3 }}>{g.desc}</div>
                      <div style={{
                        marginTop:4, padding:"7px 20px", borderRadius:50,
                        background:g.bg, color:"white",
                        fontSize:12, fontWeight:900,
                        boxShadow:`0 3px 10px ${g.color}44`,
                      }}>Play →</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── ACTIVE GAME ── */}
          {activeGame && (
            <div style={{
              background:"white", borderRadius:20,
              border:`1px solid ${T.border}`,
              padding:"16px 12px 20px",
              boxShadow:"0 4px 24px rgba(0,0,0,0.07)",
            }}>
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16, paddingBottom:12, borderBottom:`2px dashed ${T.border}` }}>
                <div style={{
                  width:38, height:38, borderRadius:12,
                  background:`${activeColor}20`,
                  display:"flex", alignItems:"center", justifyContent:"center", fontSize:20,
                }}>
                  {games.find(g=>g.id===activeGame)?.emoji}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontFamily:"'Fredoka One', cursive", fontSize:19, color:T.text, lineHeight:1.1 }}>
                    {games.find(g=>g.id===activeGame)?.label}
                  </div>
                  <div style={{ fontSize:11, color:T.muted, fontWeight:700 }}>
                    {games.find(g=>g.id===activeGame)?.desc}
                  </div>
                </div>
              </div>
              {activeGame==="wordle"    && <WordleGame />}
              {activeGame==="crossword" && <CrosswordGame />}
              {activeGame==="memory"    && <MemoryGame />}
              {activeGame==="trivia"    && <TriviaGame />}
            </div>
          )}
        </main>
      </div>

      {showHelp && <HelpModal gameId={activeGame} onClose={()=>setShowHelp(false)} />}
    </>
  );
}
