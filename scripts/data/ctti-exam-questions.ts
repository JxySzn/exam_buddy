export type SeedQuestion = {
  prompt: string;
  points: number;
  options: { label: string; isCorrect: boolean }[];
};

type Letter = "A" | "B" | "C" | "D";

const LETTERS: Letter[] = ["A", "B", "C", "D"];

/** Builds one four-option question with exactly one correct answer. */
function q(
  prompt: string,
  answer: Letter,
  correct: string,
  wrong: [string, string, string],
): SeedQuestion {
  let wrongIndex = 0;

  return {
    prompt,
    points: 1,
    options: LETTERS.map((letter) => {
      const text = letter === answer ? correct : wrong[wrongIndex++];
      return { label: `${letter}. ${text}`, isCorrect: letter === answer };
    }),
  };
}

/** 50 MTH 101-style questions (positions 1–50). */
export const mathQuestions: SeedQuestion[] = [
  q("Simplify 2³ × 2⁴.", "B", "128", ["64", "256", "512"]),
  q("Evaluate log₂ 32.", "A", "5", ["4", "6", "8"]),
  q("If A = {1, 2, 3, 4} and B = {3, 4, 5}, find A ∩ B.", "C", "{3, 4}", [
    "{1, 2}",
    "{5}",
    "{1, 2, 3, 4, 5}",
  ]),
  q("Solve for x: 3x − 5 = 16.", "D", "7", ["3", "11", "21"]),
  q("Simplify √50.", "A", "5√2", ["2√5", "10√5", "25√2"]),
  q("Factorise x² − 9.", "B", "(x − 3)(x + 3)", [
    "(x − 9)(x + 1)",
    "(x − 3)²",
    "(x + 3)²",
  ]),
  q("Solve x² − 5x + 6 = 0.", "C", "x = 2 or x = 3", [
    "x = −2 or x = −3",
    "x = 1 or x = 6",
    "x = −1 or x = −6",
  ]),
  q(
    "If sin θ = 3/5 and θ is acute, find cos θ.",
    "A",
    "4/5",
    ["3/4", "5/4", "5/3"],
  ),
  q(
    "Find the equation of the straight line with slope 3 and y-intercept 2.",
    "D",
    "y = 3x + 2",
    ["y = 2x + 3", "y = 3x − 2", "y = −3x + 2"],
  ),
  q("What is 15% of 240?", "A", "36", ["24", "32", "40"]),
  q("Convert 1101₂ to base ten.", "B", "13", ["11", "12", "14"]),
  q("Find the sum of the first 10 positive integers.", "C", "55", [
    "45",
    "50",
    "100",
  ]),
  q("Solve for x: 2^(x + 1) = 16.", "D", "3", ["2", "4", "5"]),
  q("Simplify (3/4) ÷ (9/8).", "B", "2/3", ["3/2", "27/32", "8/9"]),
  q("Find the mean of 4, 7, 9, 10 and 15.", "C", "9", ["8", "10", "45"]),
  q(
    "A card is drawn at random from a standard pack of 52 cards. What is the probability that it is a red card?",
    "A",
    "1/2",
    ["1/4", "1/13", "1/26"],
  ),
  q("In how many ways can 4 distinct books be arranged on a shelf?", "D", "24", [
    "12",
    "16",
    "4",
  ]),
  q("Differentiate y = 3x² + 2x with respect to x.", "B", "6x + 2", [
    "3x + 2",
    "6x",
    "6x² + 2",
  ]),
  q("Evaluate ∫ 2x dx.", "A", "x² + C", ["2x² + C", "x²/2 + C", "2 + C"]),
  q("Solve the simultaneous equations: x + y = 7 and x − y = 1.", "C", "x = 4, y = 3", [
    "x = 3, y = 4",
    "x = 5, y = 2",
    "x = 2, y = 5",
  ]),
  q("Simplify (a³)².", "B", "a⁶", ["a⁵", "a⁹", "2a³"]),
  q(
    "A trader buys an item for ₦2,000 and sells it for ₦2,500. What is the percentage profit?",
    "A",
    "25%",
    ["20%", "50%", "12.5%"],
  ),
  q("If 3/5 of a number is 45, what is the number?", "C", "75", [
    "27",
    "60",
    "135",
  ]),
  q("Evaluate tan 45°.", "D", "1", ["0", "√3", "1/√3"]),
  q("Find the distance between the points (0, 0) and (3, 4).", "A", "5", [
    "7",
    "12",
    "25",
  ]),
  q(
    "What is the nth term of the arithmetic sequence 5, 8, 11, ...?",
    "B",
    "3n + 2",
    ["3n − 2", "2n + 3", "5n + 3"],
  ),
  q(
    "If x = 2 is a root of x² + kx − 6 = 0, find k.",
    "C",
    "1",
    ["−1", "2", "−2"],
  ),
  q("Simplify 5√3 + 2√3.", "A", "7√3", ["7√6", "10√3", "7"]),
  q("Find the volume of a cube of side 4 cm.", "D", "64 cm³", [
    "16 cm³",
    "48 cm³",
    "12 cm³",
  ]),
  q("Find the median of 3, 8, 5, 9 and 2.", "B", "5", ["8", "3", "9"]),
  q(
    "P varies directly as Q, and P = 12 when Q = 4. Find P when Q = 7.",
    "A",
    "21",
    ["28", "16", "24"],
  ),
  q("Evaluate 27^(1/3).", "C", "3", ["9", "27", "1/3"]),
  q("Simplify (x² − 4)/(x − 2), where x ≠ 2.", "D", "x + 2", [
    "x − 2",
    "x² − 2",
    "x + 4",
  ]),
  q("Find the area of a triangle with base 10 cm and height 6 cm.", "A", "30 cm²", [
    "60 cm²",
    "16 cm²",
    "80 cm²",
  ]),
  q("Solve for x: 5^(2x) = 125.", "B", "3/2", ["2/3", "3", "5/2"]),
  q(
    "Find the gradient of the line joining (2, 1) and (6, 9).",
    "D",
    "2",
    ["1/2", "4", "8"],
  ),
  q(
    "The angles of a triangle are x, 2x and 3x. Find the largest angle.",
    "A",
    "90°",
    ["60°", "30°", "120°"],
  ),
  q("Simplify 2x + 3y − x + 4y.", "C", "x + 7y", [
    "3x + 7y",
    "x + 7",
    "x − y",
  ]),
  q("If 20% of a number is 12, find the number.", "B", "60", ["24", "32", "2.4"]),
  q(
    "Find the area of a circle of radius 7 cm. (Take π = 22/7)",
    "D",
    "154 cm²",
    ["44 cm²", "49 cm²", "308 cm²"],
  ),
  q("Solve |2x − 1| = 5.", "A", "x = 3 or x = −2", [
    "x = 3 or x = 2",
    "x = −3 or x = 2",
    "x = 5 or x = −5",
  ]),
  q("Differentiate y = x³ − 4x with respect to x.", "C", "3x² − 4", [
    "3x² + 4",
    "x² − 4",
    "3x − 4",
  ]),
  q("Find the sum of the interior angles of a pentagon.", "B", "540°", [
    "360°",
    "720°",
    "180°",
  ]),
  q("If ⁿP₂ = 20, find n.", "D", "5", ["4", "10", "20"]),
  q("Express 0.0045 in standard form.", "A", "4.5 × 10⁻³", [
    "4.5 × 10³",
    "45 × 10⁻³",
    "4.5 × 10⁻⁴",
  ]),
  q("Convert 45° to radians.", "C", "π/4", ["π/2", "π/6", "π/3"]),
  q("Differentiate y = (2x + 1)² with respect to x.", "B", "8x + 4", [
    "4x + 2",
    "2x + 1",
    "8x + 1",
  ]),
  q("Find the mode of 2, 4, 4, 6, 7, 4 and 9.", "D", "4", ["6", "7", "2"]),
  q(
    "A right-angled triangle has a hypotenuse of 13 cm and one side of 5 cm. Find the third side.",
    "A",
    "12 cm",
    ["8 cm", "14 cm", "18 cm"],
  ),
  q("Simplify 2³ × 2⁻⁵.", "C", "1/4", ["4", "1/8", "2"]),
];

/** 50 ENG 101-style questions (positions 51–100). */
export const englishQuestions: SeedQuestion[] = [
  q("Neither the teacher nor the students ___ arrived.", "A", "have", [
    "has",
    "is",
    "was",
  ]),
  q("Choose the word nearest in meaning to 'abundant'.", "C", "plentiful", [
    "scarce",
    "tiny",
    "costly",
  ]),
  q("Choose the word most nearly opposite in meaning to 'scarce'.", "A", "abundant", [
    "rare",
    "limited",
    "few",
  ]),
  q("She has been living here ___ 2010.", "B", "since", ["for", "from", "during"]),
  q("Choose the correctly spelt word meaning a place to live.", "D", "accommodation", [
    "accomodation",
    "acommodation",
    "accommondation",
  ]),
  q(
    "The committee ___ reached a decision. (Treat 'committee' as one body.)",
    "A",
    "has",
    ["have", "are", "were"],
  ),
  q("Choose the correctly punctuated sentence.", "C", "After the lecture, we went home.", [
    "After the lecture we went, home.",
    "After, the lecture we went home.",
    "After the lecture; we went home.",
  ]),
  q("What is the plural of 'criterion'?", "B", "criteria", [
    "criterions",
    "criterias",
    "criterion",
  ]),
  q("Choose the word nearest in meaning to 'candid'.", "A", "frank", [
    "secretive",
    "rude",
    "shy",
  ]),
  q("Choose the word most nearly opposite in meaning to 'generous'.", "D", "miserly", [
    "kind",
    "wealthy",
    "liberal",
  ]),
  q("If I ___ you, I would apologise.", "B", "were", ["was", "am", "be"]),
  q("He is good ___ mathematics.", "A", "at", ["in", "on", "with"]),
  q(
    "Identify the verb in this sentence: 'The children laughed loudly.'",
    "C",
    "laughed",
    ["children", "loudly", "the"],
  ),
  q("Between you and ___, this matter must remain secret.", "D", "me", [
    "I",
    "myself",
    "mine",
  ]),
  q("The news ___ alarming.", "B", "is", ["are", "were", "have"]),
  q(
    "Choose the word most nearly opposite in meaning to 'transparent'.",
    "A",
    "opaque",
    ["clear", "visible", "obvious"],
  ),
  q("She insisted ___ paying the bill.", "C", "on", ["at", "for", "with"]),
  q("He runs faster than ___.", "B", "I", ["me", "myself", "mine"]),
  q("Choose the word nearest in meaning to 'diligent'.", "D", "hardworking", [
    "lazy",
    "careless",
    "slow",
  ]),
  q("The boy, together with his friends, ___ coming.", "A", "is", [
    "are",
    "were",
    "have",
  ]),
  q("Choose the correctly spelt word meaning an incident or event.", "B", "occurrence", [
    "occurence",
    "ocurrence",
    "occurrance",
  ]),
  q("We arrived ___ the airport at noon.", "C", "at", ["in", "on", "to"]),
  q("What is the past tense of 'lie' (to recline)?", "A", "lay", [
    "lied",
    "laid",
    "lain",
  ]),
  q("Hardly had he sat down ___ the bell rang.", "D", "when", ["than", "then", "that"]),
  q("Choose the word nearest in meaning to 'obsolete'.", "B", "outdated", [
    "modern",
    "useful",
    "recent",
  ]),
  q(
    "Choose the word most nearly opposite in meaning to 'hostile'.",
    "C",
    "friendly",
    ["angry", "violent", "bitter"],
  ),
  q("Each of the students ___ a textbook.", "A", "has", ["have", "are", "were"]),
  q("The scissors ___ on the table.", "D", "are", ["is", "was", "has"]),
  q("A person who writes books is called an ___.", "B", "author", [
    "editor",
    "publisher",
    "critic",
  ]),
  q("He was accused ___ stealing.", "C", "of", ["for", "with", "on"]),
  q(
    "The teacher asked ___ we had finished the assignment.",
    "A",
    "whether",
    ["that", "what", "which"],
  ),
  q(
    "Choose the word most nearly opposite in meaning to 'optimistic'.",
    "D",
    "pessimistic",
    ["hopeful", "positive", "cheerful"],
  ),
  q("I look forward to ___ from you.", "B", "hearing", ["hear", "heard", "be hearing"]),
  q("'To let the cat out of the bag' means to ___.", "A", "reveal a secret", [
    "lose a pet",
    "tell a lie",
    "start a fight",
  ]),
  q(
    "'A blessing in disguise' means ___.",
    "C",
    "something good that seemed bad at first",
    [
      "a hidden curse",
      "a religious ceremony",
      "an unexpected gift from a friend",
    ],
  ),
  q("Choose the correctly spelt word meaning without doubt.", "D", "definitely", [
    "definately",
    "definitly",
    "defenitely",
  ]),
  q("By the time we arrived, the film ___.", "B", "had started", [
    "has started",
    "starts",
    "is starting",
  ]),
  q("The luggage ___ heavy.", "A", "is", ["are", "were", "have"]),
  q("She is the ___ of the two sisters.", "C", "taller", [
    "tallest",
    "more tall",
    "most tall",
  ]),
  q("One of the boys ___ absent yesterday.", "D", "was", ["were", "are", "have"]),
  q("Choose the grammatically correct sentence.", "B", "He doesn't have any money.", [
    "He don't have any money.",
    "He doesn't has any money.",
    "He not have any money.",
  ]),
  q("Choose the word nearest in meaning to 'fragile'.", "A", "delicate", [
    "strong",
    "heavy",
    "rough",
  ]),
  q("Choose the word most nearly opposite in meaning to 'expand'.", "C", "contract", [
    "enlarge",
    "stretch",
    "widen",
  ]),
  q("The meeting was postponed ___ the chairman's illness.", "D", "because of", [
    "because",
    "although",
    "so",
  ]),
  q("She speaks English ___ than her brother.", "B", "more fluently", [
    "more fluent",
    "most fluently",
    "fluent",
  ]),
  q("No sooner had we left ___ it started raining.", "A", "than", [
    "when",
    "then",
    "that",
  ]),
  q("What is the plural of 'passer-by'?", "C", "passers-by", [
    "passer-bys",
    "passers-bys",
    "passer-by's",
  ]),
  q("The police ___ investigating the case.", "D", "are", ["is", "was", "has"]),
  q("He denied ___ the money.", "B", "taking", ["to take", "take", "took"]),
  q(
    "Read the passage and answer the question. 'Ada studied every night for three weeks before the examination. On the day of the exam, she arrived early and read every question carefully before answering.' According to the passage, how did Ada prepare for the examination?",
    "A",
    "She studied every night for three weeks.",
    [
      "She read every question carefully.",
      "She arrived early on the exam day.",
      "She answered the questions quickly.",
    ],
  ),
];

export const cttiExamQuestions: SeedQuestion[] = [
  ...mathQuestions,
  ...englishQuestions,
];
