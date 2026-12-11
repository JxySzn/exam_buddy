import { computerScienceQuestions } from "./ctti-computer-science-questions";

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

/** 50 second-year Mathematics questions (positions 1–50). */
export const mathQuestions: SeedQuestion[] = [
  q("Find the determinant of the matrix [[2, 3], [1, 4]].", "B", "5", [
    "−5",
    "11",
    "10",
  ]),
  q("If A = [[1, 2], [3, 4]], find A².", "D", "[[7, 10], [15, 22]]", [
    "[[1, 4], [9, 16]]",
    "[[7, 10], [15, 16]]",
    "[[3, 6], [9, 12]]",
  ]),
  q("Find the inverse of the matrix [[1, 2], [3, 4]].", "A", "[[−2, 1], [3/2, −1/2]]", [
    "[[2, −1], [−3/2, 1/2]]",
    "[[4, −2], [−3, 1]]",
    "[[−2, 1/2], [3/2, −1]]",
  ]),
  q("Evaluate lim(x→2) (x² − 4)/(x − 2).", "C", "4", ["0", "2", "∞"]),
  q("Differentiate y = x² sin x with respect to x.", "B", "2x sin x + x² cos x", [
    "x² cos x − 2x sin x",
    "2x cos x + x² sin x",
    "2x sin x − x² cos x",
  ]),
  q("Evaluate ∫ x eˣ dx.", "A", "eˣ(x − 1) + C", [
    "eˣ(x + 1) + C",
    "x eˣ + C",
    "eˣ + C",
  ]),
  q(
    "Solve the differential equation dy/dx = 2xy, given that y = 1 when x = 0.",
    "D",
    "y = e^(x²)",
    ["y = e^(2x)", "y = 2e^(x²)", "y = e^(x²/2)"],
  ),
  q("Find the modulus of the complex number z = 3 + 4i.", "A", "5", [
    "7",
    "√7",
    "25",
  ]),
  q("Express (1 + i)/(1 − i) in the form a + bi.", "C", "i", [
    "−i",
    "1 − i",
    "1 + i",
  ]),
  q("Find the sum to infinity of the series 1/2 + 1/4 + 1/8 + ...", "B", "1", [
    "2",
    "1/2",
    "3/2",
  ]),
  q("Find the eigenvalues of the matrix [[2, 0], [0, 3]].", "D", "2 and 3", [
    "0 and 5",
    "−2 and −3",
    "2 and −3",
  ]),
  q("Find the Laplace transform of e^(2t).", "C", "1/(s − 2)", [
    "1/(s + 2)",
    "2/s",
    "1/s²",
  ]),
  q("If u = x²y + y³, find ∂u/∂x.", "A", "2xy", [
    "x² + 3y²",
    "2x + 3y²",
    "x²y",
  ]),
  q("Evaluate ∫₀¹ 3x² dx.", "B", "1", ["3", "1/3", "0"]),
  q("Find the gradient of f(x, y) = x² + y² at the point (1, 2).", "C", "(2, 4)", [
    "(1, 2)",
    "(4, 2)",
    "(2, 1)",
  ]),
  q("Find the rank of the matrix [[1, 2], [2, 4]].", "A", "1", ["2", "0", "3"]),
  q(
    "How many solutions does the system x + y = 3, 2x + 2y = 6 have?",
    "D",
    "Infinitely many",
    ["Exactly one", "None", "Exactly two"],
  ),
  q("Evaluate ∫₀¹ dx/(1 + x²).", "B", "π/4", ["π/2", "1", "π"]),
  q("Find the general solution of dy/dx = 3y.", "A", "y = Ce^(3x)", [
    "y = Ce^(x/3)",
    "y = 3x + C",
    "y = C ln 3x",
  ]),
  q(
    "If z = 2(cos 60° + i sin 60°), find z³.",
    "C",
    "−8",
    ["8", "8i", "−8i"],
  ),
  q(
    "What is the first three terms of the Maclaurin expansion of eˣ?",
    "D",
    "1 + x + x²/2",
    ["1 − x + x²/2", "x + x²/2 + x³/6", "1 + x + x²"],
  ),
  q(
    "Find the determinant of the upper triangular matrix [[1, 2, 3], [0, 1, 4], [0, 0, 1]].",
    "B",
    "1",
    ["0", "6", "−1"],
  ),
  q("Solve x² + 4 = 0 over the complex numbers.", "A", "x = ±2i", [
    "x = ±2",
    "x = ±4i",
    "x = ±i",
  ]),
  q(
    "Find the dot product of a = (2, −1, 3) and b = (1, 4, 2).",
    "C",
    "4",
    ["12", "−4", "6"],
  ),
  q("Find the cross product of the unit vectors i × j.", "D", "k", [
    "−k",
    "i",
    "−i",
  ]),
  q(
    "Find the angle between the vectors a = (1, 0) and b = (0, 1).",
    "B",
    "90°",
    ["0°", "45°", "180°"],
  ),
  q("Find the stationary points of f(x) = x³ − 3x.", "A", "x = 1 and x = −1", [
    "x = 0 and x = 3",
    "x = 3 only",
    "x = −3 and x = 3",
  ]),
  q("Evaluate ∫₀^(π/2) sin x dx.", "C", "1", ["0", "2", "π/2"]),
  q("Find the second derivative of y = x⁴ at x = 1.", "D", "12", [
    "4",
    "6",
    "24",
  ]),
  q("Solve the differential equation y″ − y = 0.", "B", "y = Aeˣ + Be^(−x)", [
    "y = A cos x + B sin x",
    "y = (A + Bx)eˣ",
    "y = Ae^(2x) + Be^(−2x)",
  ]),
  q("Convert 150° to radians.", "A", "5π/6", ["2π/3", "3π/4", "7π/6"]),
  q("Evaluate cos 120°.", "C", "−1/2", ["1/2", "−√3/2", "√3/2"]),
  q(
    "Find the sum to infinity of the geometric series 3 + 1 + 1/3 + ...",
    "D",
    "9/2",
    ["3", "6", "9"],
  ),
  q("Find the transpose of the matrix [[1, 2], [3, 4]].", "B", "[[1, 3], [2, 4]]", [
    "[[1, 2], [3, 4]]",
    "[[4, 3], [2, 1]]",
    "[[4, 2], [3, 1]]",
  ]),
  q(
    "If A is a 2 × 3 matrix and B is a 3 × 4 matrix, what is the order of AB?",
    "A",
    "2 × 4",
    ["3 × 3", "4 × 2", "2 × 3"],
  ),
  q(
    "Find the mean of the binomial distribution B(10, 0.3).",
    "C",
    "3",
    ["0.3", "0.7", "2.1"],
  ),
  q(
    "Find the variance of the binomial distribution B(10, 0.3).",
    "B",
    "2.1",
    ["3", "0.7", "7"],
  ),
  q(
    "For a Poisson distribution with mean 4, what is the variance?",
    "D",
    "4",
    ["2", "16", "0.4"],
  ),
  q("If the variance of a distribution is 25, find its standard deviation.", "A", "5", [
    "12.5",
    "625",
    "√5",
  ]),
  q(
    "If P(A) = 0.4 and P(B) = 0.5, and A and B are independent, find P(A ∩ B).",
    "C",
    "0.2",
    ["0.9", "0.45", "0.1"],
  ),
  q("Evaluate the determinant of [[2, 1], [4, 2]].", "B", "0", [
    "8",
    "4",
    "−8",
  ]),
  q(
    "Find the characteristic equation of the matrix [[1, 0], [0, 2]].",
    "D",
    "λ² − 3λ + 2 = 0",
    ["λ² + 3λ + 2 = 0", "λ² − 2λ + 1 = 0", "λ² − 3λ − 2 = 0"],
  ),
  q("Evaluate ∫ x cos x dx.", "A", "x sin x + cos x + C", [
    "x sin x − cos x + C",
    "x cos x + sin x + C",
    "sin x + C",
  ]),
  q(
    "Solve dy/dx + y = 0, given that y = 2 when x = 0.",
    "C",
    "y = 2e^(−x)",
    ["y = 2eˣ", "y = e^(−2x)", "y = 2 − x"],
  ),
  q("If f = x³y², find ∂²f/∂x∂y.", "B", "6x²y", [
    "3x²y²",
    "6x³y",
    "2x³y",
  ]),
  q("Evaluate lim(x→∞) (3x² + 2)/(x² − 1).", "D", "3", ["0", "1", "∞"]),
  q(
    "Describe the locus of the complex number z satisfying |z − 1| = 2.",
    "A",
    "A circle with centre (1, 0) and radius 2",
    [
      "A circle with centre (0, 1) and radius 2",
      "A straight line through (1, 0)",
      "A circle with centre (2, 0) and radius 1",
    ],
  ),
  q(
    "Find the area under the curve y = x² between x = 0 and x = 3.",
    "C",
    "9",
    ["3", "27", "6"],
  ),
  q(
    "If A = [[1, 2], [3, 4]], find det(A).",
    "B",
    "−2",
    ["2", "10", "−10"],
  ),
  q("Simplify i¹⁰⁰, where i² = −1.", "D", "1", ["−1", "i", "−i"]),
];

/** 50 second-year English questions (positions 51–100). */
export const englishQuestions: SeedQuestion[] = [
  q("The number of students who failed ___ surprising.", "A", "is", [
    "are",
    "were",
    "have",
  ]),
  q("It is high time we ___ the meeting.", "C", "left", [
    "leave",
    "will leave",
    "had left",
  ]),
  q("I would rather you ___ now.", "D", "left", [
    "leave",
    "will leave",
    "leaving",
  ]),
  q("He suggested that the meeting ___ postponed.", "B", "be", [
    "is",
    "was",
    "will be",
  ]),
  q("If she ___ harder, she would have passed.", "A", "had studied", [
    "studied",
    "has studied",
    "would study",
  ]),
  q("Had I known the truth, I ___ differently.", "C", "would have acted", [
    "would act",
    "had acted",
    "will act",
  ]),
  q("Under no circumstances ___ leave the hall.", "B", "should you", [
    "you should",
    "you must",
    "must you",
  ]),
  q("No sooner ___ the news than she burst into tears.", "D", "had she heard", [
    "she had heard",
    "did she heard",
    "she heard",
  ]),
  q("Not only ___ late, but he also forgot his notes.", "A", "was he", [
    "he was",
    "he is",
    "is he",
  ]),
  q("Scarcely had we started ___ the lights went out.", "C", "when", [
    "than",
    "then",
    "that",
  ]),
  q(
    "Choose the correct passive form of: 'The committee has approved the budget.'",
    "D",
    "The budget has been approved by the committee.",
    [
      "The budget was approved by the committee.",
      "The budget is approved by the committee.",
      "The budget had approved by the committee.",
    ],
  ),
  q(
    "Choose the correct reported form of: He said, 'I am busy.'",
    "B",
    "He said that he was busy.",
    [
      "He said that he is busy.",
      "He says that he was busy.",
      "He said that I was busy.",
    ],
  ),
  q("Choose the formal equivalent of 'get in touch with'.", "A", "contact", [
    "meet",
    "greet",
    "visit",
  ]),
  q("Choose the formal equivalent of 'find out'.", "C", "ascertain", [
    "discover",
    "invent",
    "observe",
  ]),
  q("The meeting was called off. This means the meeting was ___.", "B", "cancelled", [
    "postponed",
    "attended",
    "extended",
  ]),
  q("'To bury the hatchet' means to ___.", "D", "make peace", [
    "hide evidence",
    "abandon a plan",
    "tell a lie",
  ]),
  q("'To be on the fence' means to be ___.", "A", "undecided", [
    "angry",
    "dishonest",
    "confident",
  ]),
  q("'A stitch in time saves nine' means ___.", "C", "prompt action prevents bigger problems", [
    "sewing is a useful skill",
    "time is money",
    "patience solves every problem",
  ]),
  q("Identify the figure of speech: 'The wind whispered through the trees.'", "B", "Personification", [
    "Simile",
    "Hyperbole",
    "Alliteration",
  ]),
  q("Identify the figure of speech: 'He is as brave as a lion.'", "D", "Simile", [
    "Metaphor",
    "Personification",
    "Oxymoron",
  ]),
  q("Identify the figure of speech: 'Life is a journey.'", "C", "Metaphor", [
    "Simile",
    "Hyperbole",
    "Metonymy",
  ]),
  q("Identify the figure of speech: 'I have told you a million times.'", "A", "Hyperbole", [
    "Litotes",
    "Irony",
    "Oxymoron",
  ]),
  q(
    "Identify the figure of speech: 'Peter Piper picked a peck of pickled pepper.'",
    "D",
    "Alliteration",
    ["Assonance", "Onomatopoeia", "Rhyme"],
  ),
  q("Identify the figure of speech: 'deafening silence'.", "B", "Oxymoron", [
    "Paradox",
    "Euphemism",
    "Pun",
  ]),
  q("Identify the figure of speech: 'The kettle is boiling.'", "A", "Metonymy", [
    "Simile",
    "Personification",
    "Hyperbole",
  ]),
  q("Neither of the candidates ___ qualified.", "C", "was", [
    "were",
    "have",
    "are",
  ]),
  q("A number of students ___ absent yesterday.", "B", "were", [
    "was",
    "is",
    "has",
  ]),
  q("The police ___ arrested the suspect.", "D", "have", [
    "has",
    "is",
    "was",
  ]),
  q("Ten kilometres ___ a long distance to walk.", "A", "is", [
    "are",
    "were",
    "have",
  ]),
  q("Bread and butter ___ my favourite breakfast.", "C", "is", [
    "are",
    "were",
    "have",
  ]),
  q(
    "Choose the correctly punctuated sentence.",
    "D",
    "The professor, who had taught for twenty years, retired last week.",
    [
      "The professor who had taught for twenty years, retired last week.",
      "The professor, who had taught for twenty years retired last week.",
      "The professor who had taught, for twenty years, retired last week.",
    ],
  ),
  q(
    "Which sentence implies that the speaker has only one brother?",
    "B",
    "My brother, who lives in Lagos, is a doctor.",
    [
      "My brother who lives in Lagos is a doctor.",
      "My brother who lives in Lagos, is a doctor.",
      "My brother, who lives in Lagos is a doctor.",
    ],
  ),
  q("Choose the sentence that uses the semicolon correctly.", "A", "The rain stopped; we continued the journey.", [
    "The rain stopped; and we continued the journey.",
    "The rain stopped, we continued; the journey.",
    "The rain stopped; we continued the journey;",
  ]),
  q("Choose the sentence that uses the colon correctly.", "C", "She brought three items: books, pens and paper.", [
    "She brought: three items, books, pens and paper.",
    "She brought three items; books, pens and paper.",
    "She brought three items, books: pens and paper.",
  ]),
  q("Choose the word nearest in meaning to 'meticulous'.", "B", "thorough", [
    "careless",
    "hurried",
    "generous",
  ]),
  q("Choose the word most nearly opposite in meaning to 'benevolent'.", "D", "malevolent", [
    "kind",
    "generous",
    "charitable",
  ]),
  q("Choose the word nearest in meaning to 'pragmatic'.", "A", "practical", [
    "idealistic",
    "theoretical",
    "romantic",
  ]),
  q("Choose the word most nearly opposite in meaning to 'ambiguous'.", "C", "clear", [
    "vague",
    "uncertain",
    "obscure",
  ]),
  q("Choose the word nearest in meaning to 'coherent'.", "B", "logical", [
    "confused",
    "broken",
    "random",
  ]),
  q("He was ___ to admit his mistake.", "D", "reluctant", [
    "reluctance",
    "reluctantly",
    "relucted",
  ]),
  q("The new policy will ___ the burden on students.", "A", "alleviate", [
    "aggravate",
    "accelerate",
    "allocate",
  ]),
  q("Her argument was so ___ that no one could refute it.", "C", "cogent", [
    "cogently",
    "coagent",
    "cognate",
  ]),
  q("'To take a statement with a grain of salt' means to ___.", "B", "be sceptical about it", [
    "accept it completely",
    "repeat it publicly",
    "add flavour to it",
  ]),
  q("'To beat about the bush' means to ___.", "D", "avoid the main point", [
    "search for something",
    "speak very loudly",
    "act aggressively",
  ]),
  q("The meeting was ___ until next week because the chairman was ill.", "A", "put off", [
    "put out",
    "put up",
    "put in",
  ]),
  q("He ___ the offer without a second thought.", "C", "turned down", [
    "turned up",
    "turned over",
    "turned into",
  ]),
  q(
    "Read the passage and answer the question. 'Despite repeated warnings from scientists, coastal cities continue to expand. Rising sea levels now threaten infrastructure that took decades to build. Governments face a difficult choice between costly sea defences and managed retreat from the shoreline.' What dilemma do governments face?",
    "B",
    "Choosing between expensive defences and relocating communities",
    [
      "Persuading scientists to stop warning coastal cities",
      "Building infrastructure without any government funding",
      "Preventing coastal cities from expanding inland",
    ],
  ),
  q(
    "Read the passage and answer the question. 'The committee's report was praised for its candour, yet critics noted that it offered few concrete solutions. Its recommendations, while well intentioned, lacked the specificity needed for implementation.' What is the main criticism of the report?",
    "D",
    "Its recommendations were too vague to implement.",
    [
      "It was written in a dishonest manner.",
      "It ignored the committee's earlier findings.",
      "It recommended too many concrete solutions.",
    ],
  ),
  q(
    "Read the passage and answer the question. 'Each year, thousands of hectares of forest are cleared for timber and farmland. The loss reduces biodiversity, disrupts rainfall patterns and releases carbon into the atmosphere. Replanting programmes help, but they rarely restore the original ecosystem.' Which sentence best summarises the passage?",
    "A",
    "Deforestation causes serious environmental harm that replanting cannot fully reverse.",
    [
      "Replanting programmes fully restore lost ecosystems.",
      "Farmland is more valuable than forest.",
      "Timber production has no environmental cost.",
    ],
  ),
  q("The evidence was ___; it left no room for doubt.", "C", "conclusive", [
    "inconclusive",
    "conditional",
    "controversial",
  ]),
];

// Seeded-random reuse selection for the new 30/40/30 exam (seed 20261211,
// mulberry32 + Fisher-Yates, see scripts/swap-ctti-questions.ts). Indices are
// 0-based into the full mathQuestions / englishQuestions banks above, which
// are kept intact as the source banks.
const SELECTED_MATH_INDICES = [
  1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14, 16, 19, 20, 22, 25, 27, 28, 31, 33,
  34, 35, 37, 40, 43, 45, 46, 47, 49,
];
const SELECTED_ENGLISH_INDICES = [
  0, 2, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 17, 18, 19, 20, 22, 23, 24, 25, 26,
  27, 28, 30, 31, 32, 33, 34, 36, 37, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49,
];

export const selectedMathQuestions: SeedQuestion[] = SELECTED_MATH_INDICES.map(
  (i) => mathQuestions[i],
);
export const selectedEnglishQuestions: SeedQuestion[] =
  SELECTED_ENGLISH_INDICES.map((i) => englishQuestions[i]);

/** New exam composition: 30 Mathematics, 40 English, 30 Computer Science. */
export const cttiExamQuestions: SeedQuestion[] = [
  ...selectedMathQuestions,
  ...selectedEnglishQuestions,
  ...computerScienceQuestions,
];
