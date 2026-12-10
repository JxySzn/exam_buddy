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

/** 50 easy-recall history questions: world history + Nigeria/Africa. */
export const historyQuestions: SeedQuestion[] = [
  // Ancient civilisations (1-8)
  q("Which ancient civilisation built the pyramids at Giza?", "A", "Egypt", [
    "Rome",
    "Greece",
    "Persia",
  ]),
  q(
    "Which conqueror, king of Macedonia, built an empire stretching from Greece to Egypt and Persia?",
    "C",
    "Alexander the Great",
    ["Julius Caesar", "Ramses II", "Cyrus the Great"],
  ),
  q("In which year did the Western Roman Empire fall?", "B", "476 AD", [
    "1453 AD",
    "44 BC",
    "410 AD",
  ]),
  q("The Sumerians of Mesopotamia invented which writing system?", "D", "Cuneiform", [
    "Hieroglyphs",
    "The Greek alphabet",
    "Sanskrit",
  ]),
  q("Democracy originated in which ancient Greek city-state?", "A", "Athens", [
    "Sparta",
    "Corinth",
    "Thebes",
  ]),
  q("The Colosseum was built by the Romans in which modern country?", "D", "Italy", [
    "Greece",
    "Spain",
    "Turkey",
  ]),
  q(
    "Hammurabi, known for his code of laws, was king of which ancient city?",
    "B",
    "Babylon",
    ["Nineveh", "Ur", "Thebes"],
  ),
  q("The Great Wall was built to protect which country from northern invaders?", "C", "China", [
    "India",
    "Japan",
    "Mongolia",
  ]),

  // Medieval history (9-14)
  q("Who led the Norman invasion of England in 1066?", "B", "William the Conqueror", [
    "Harold Godwinson",
    "Richard the Lionheart",
    "Charlemagne",
  ]),
  q("In which city was the Prophet Muhammad born?", "A", "Mecca", [
    "Medina",
    "Jerusalem",
    "Cairo",
  ]),
  q("The Magna Carta was signed in which country in 1215?", "D", "England", [
    "France",
    "Spain",
    "Italy",
  ]),
  q("The Hundred Years' War was fought between England and which country?", "C", "France", [
    "Spain",
    "Scotland",
    "Italy",
  ]),
  q("The Black Death that swept Europe in the 14th century was an outbreak of what?", "B", "Plague", [
    "Smallpox",
    "Cholera",
    "Malaria",
  ]),
  q(
    "In the feudal system, a vassal held land from a lord in exchange for what?",
    "A",
    "Loyalty and service",
    ["Money rent only", "A share of crops", "Nothing"],
  ),

  // Exploration, Renaissance and Enlightenment (15-20)
  q("Christopher Columbus reached the Americas in 1492. He sailed for which country?", "D", "Spain", [
    "Portugal",
    "England",
    "France",
  ]),
  q("Who painted the Mona Lisa?", "A", "Leonardo da Vinci", [
    "Michelangelo",
    "Raphael",
    "Rembrandt",
  ]),
  q(
    "The first expedition to circumnavigate the globe was led by this Portuguese explorer.",
    "B",
    "Ferdinand Magellan",
    ["Vasco da Gama", "James Cook", "Marco Polo"],
  ),
  q("Who developed movable-type printing in Europe?", "C", "Johannes Gutenberg", [
    "Leonardo da Vinci",
    "Isaac Newton",
    "Galileo Galilei",
  ]),
  q("Nicolaus Copernicus proposed that the Earth revolves around which body?", "A", "The Sun", [
    "The Moon",
    "Jupiter",
    "The Earth itself",
  ]),
  q("Who was the principal author of the United States Declaration of Independence in 1776?", "D", "Thomas Jefferson", [
    "George Washington",
    "John Adams",
    "Abraham Lincoln",
  ]),

  // Slavery and colonisation of Africa (21-30)
  q("The transatlantic slave trade transported enslaved Africans mainly to which continent?", "B", "The Americas", [
    "Asia",
    "Europe",
    "Australia",
  ]),
  q("Which European country colonised Nigeria?", "A", "Britain", [
    "France",
    "Portugal",
    "Germany",
  ]),
  q(
    "The Berlin Conference of 1884-85, at which European powers divided up Africa, is known as the what?",
    "C",
    "Scramble for Africa",
    ["Age of Exploration", "Congress of Vienna", "The Great War"],
  ),
  q(
    "Which African country defeated Italy at the Battle of Adwa in 1896 and resisted colonisation?",
    "D",
    "Ethiopia",
    ["Sudan", "Egypt", "Liberia"],
  ),
  q("Apartheid was the system of racial segregation practised in which country?", "B", "South Africa", [
    "Rhodesia",
    "Kenya",
    "Algeria",
  ]),
  q("Who led Ghana to independence and became its first president?", "A", "Kwame Nkrumah", [
    "Nelson Mandela",
    "Julius Nyerere",
    "Haile Selassie",
  ]),
  q(
    "Nelson Mandela became the first democratically elected president of South Africa in which year?",
    "C",
    "1994",
    ["1990", "1985", "2000"],
  ),
  q("Great Zimbabwe, the famous stone city, was built by which people?", "D", "The Shona", [
    "The Yoruba",
    "The Zulu",
    "The Ashanti",
  ]),
  q("The Benin Kingdom, famous for its bronze plaques, was located in present-day which country?", "A", "Nigeria", [
    "Ghana",
    "Benin Republic",
    "Cameroon",
  ]),
  q("Britain abolished the slave trade in its empire in which year?", "B", "1807", [
    "1833",
    "1789",
    "1865",
  ]),

  // Nigeria (31-40)
  q("In which year did Nigeria gain independence from Britain?", "C", "1960", [
    "1957",
    "1963",
    "1966",
  ]),
  q("Who became Nigeria's first president when it became a republic in 1963?", "A", "Nnamdi Azikiwe", [
    "Abubakar Tafawa Balewa",
    "Obafemi Awolowo",
    "Ahmadu Bello",
  ]),
  q("Who was Nigeria's first prime minister after independence?", "B", "Abubakar Tafawa Balewa", [
    "Nnamdi Azikiwe",
    "Shehu Shagari",
    "Johnson Aguiyi-Ironsi",
  ]),
  q(
    "Lord Lugard amalgamated the Northern and Southern Protectorates into Nigeria in which year?",
    "D",
    "1914",
    ["1900", "1922", "1946"],
  ),
  q("Which city is the current capital of Nigeria?", "C", "Abuja", [
    "Lagos",
    "Kano",
    "Enugu",
  ]),
  q("The Nigerian Civil War, also called the Biafran War, began in which year?", "B", "1967", [
    "1960",
    "1970",
    "1966",
  ]),
  q(
    "Who was Nigeria's first military head of state after the January 1966 coup?",
    "C",
    "Johnson Aguiyi-Ironsi",
    ["Yakubu Gowon", "Murtala Muhammed", "Olusegun Obasanjo"],
  ),
  q("General Murtala Muhammed, Nigeria's head of state, was assassinated in which year?", "D", "1976", [
    "1966",
    "1975",
    "1983",
  ]),
  q(
    "Nigeria returned to democratic rule in 1999 with this former military ruler as elected president.",
    "A",
    "Olusegun Obasanjo",
    ["Shehu Shagari", "Ernest Shonekan", "Goodluck Jonathan"],
  ),
  q("The ancient Nok culture of Nigeria is famous for its terracotta what?", "C", "Sculptures", [
    "Bronze heads",
    "Stone walls",
    "Ivory masks",
  ]),

  // World wars, Cold War and decolonisation (41-50)
  q("World War I began in 1914, following the assassination of which archduke?", "B", "Archduke Franz Ferdinand", [
    "Archduke Leopold",
    "Kaiser Wilhelm",
    "Prince Albert",
  ]),
  q("World War II began when Germany invaded which country in 1939?", "C", "Poland", [
    "France",
    "Belgium",
    "Austria",
  ]),
  q("Who was the dictator of Germany during World War II?", "A", "Adolf Hitler", [
    "Benito Mussolini",
    "Joseph Stalin",
    "Winston Churchill",
  ]),
  q("The United Nations was founded in which year, at the end of World War II?", "D", "1945", [
    "1919",
    "1939",
    "1950",
  ]),
  q("The Cold War was mainly a rivalry between the United States and which country?", "B", "The Soviet Union", [
    "China",
    "Germany",
    "Britain",
  ]),
  q("Who was the first person to walk on the Moon in 1969?", "A", "Neil Armstrong", [
    "Buzz Aldrin",
    "Yuri Gagarin",
    "Michael Collins",
  ]),
  q("The fall of the Berlin Wall in 1989 preceded the reunification of which country?", "C", "Germany", [
    "Poland",
    "Hungary",
    "Yugoslavia",
  ]),
  q("Mahatma Gandhi led the non-violent independence movement in which country?", "D", "India", [
    "Pakistan",
    "Bangladesh",
    "Sri Lanka",
  ]),
  q("India gained independence from Britain in which year?", "B", "1947", [
    "1935",
    "1950",
    "1960",
  ]),
  q("In which year did the Soviet Union break up, ending the Cold War?", "D", "1991", [
    "1989",
    "1985",
    "1993",
  ]),
];
