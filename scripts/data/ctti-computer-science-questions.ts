import type { SeedQuestion } from "./ctti-exam-questions";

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

/** 30 Computer Science questions (positions 71-100 in the new exam). */
export const computerScienceQuestions: SeedQuestion[] = [
  // Programming fundamentals (5)
  q("Which keyword is used to define a function in Python?", "B", "def", [
    "function",
    "func",
    "define",
  ]),
  q("What is the output of print(2 + 3 * 4)?", "C", "14", ["20", "24", "9"]),
  q("Which of the following Python data types is immutable?", "D", "tuple", [
    "list",
    "dict",
    "set",
  ]),
  q(
    "In Python, how many times is the loop body executed by `for i in range(3):`?",
    "A",
    "3 times",
    ["2 times", "4 times", "0 times"],
  ),
  q("Which operator performs floor division in Python?", "B", "//", [
    "/",
    "%",
    "**",
  ]),
  // Data structures (5)
  q("A stack data structure follows which order?", "C", "LIFO (last in, first out)", [
    "FIFO (first in, first out)",
    "Alphabetical order",
    "Random order",
  ]),
  q("In a queue, elements are removed from which end?", "A", "The front", [
    "The rear",
    "The middle",
    "Both ends",
  ]),
  q("Which Python data type stores key-value pairs?", "D", "dict", [
    "list",
    "tuple",
    "set",
  ]),
  q(
    "An inorder traversal of a valid binary search tree visits nodes in which order?",
    "B",
    "Ascending order",
    ["Descending order", "Insertion order", "Level by level"],
  ),
  q(
    "What is a main advantage of a linked list over an array?",
    "C",
    "Its elements need not be stored in contiguous memory",
    [
      "It allows random access in O(1) time",
      "It uses no extra memory for links",
      "Its elements are always sorted",
    ],
  ),
  // Algorithms and complexity (5)
  q(
    "What is the time complexity of binary search on a sorted array of n elements?",
    "A",
    "O(log n)",
    ["O(n)", "O(n log n)", "O(1)"],
  ),
  q("What is the worst-case time complexity of linear search?", "D", "O(n)", [
    "O(log n)",
    "O(n log n)",
    "O(n²)",
  ]),
  q("Which sorting algorithm is based on the divide-and-conquer strategy?", "B", "Merge sort", [
    "Bubble sort",
    "Insertion sort",
    "Selection sort",
  ]),
  q(
    "If an algorithm's running time grows in direct proportion to the input size n, its time complexity is:",
    "C",
    "O(n)",
    ["O(1)", "O(log n)", "O(n²)"],
  ),
  q("What is the purpose of the base case in a recursive function?", "D", "To stop the recursion", [
    "To call the function again",
    "To increase the input size",
    "To store the result in an array",
  ]),
  // Databases and SQL (5)
  q("Which SQL keyword is used to retrieve data from a table?", "B", "SELECT", [
    "INSERT",
    "UPDATE",
    "DELETE",
  ]),
  q("What does a primary key do in a table?", "A", "Uniquely identifies each row", [
    "Sorts the rows alphabetically",
    "Stores duplicate rows",
    "Encrypts the table",
  ]),
  q(
    "A foreign key in one table references which of the following in another table?",
    "C",
    "Its primary key",
    ["Its table name", "Its first row", "Its indexes"],
  ),
  q(
    "Which normal form is reached when transitive dependencies are eliminated?",
    "D",
    "Third normal form (3NF)",
    [
      "First normal form (1NF)",
      "Second normal form (2NF)",
      "Fourth normal form (4NF)",
    ],
  ),
  q("In SQL, what does COUNT(*) return?", "B", "The number of rows", [
    "The sum of all columns",
    "The largest value in the table",
    "The number of tables",
  ]),
  // Operating systems (5)
  q("What is the primary role of an operating system?", "C", "To manage hardware resources and provide an interface between users and hardware", [
    "To compile programs written in Python",
    "To store web pages on a server",
    "To design computer hardware",
  ]),
  q(
    "Threads belonging to the same process share which of the following?",
    "A",
    "The process's memory space (address space)",
    ["Separate memory spaces", "A separate CPU each", "Nothing at all"],
  ),
  q(
    "A deadlock occurs when:",
    "D",
    "Processes wait indefinitely for resources held by other waiting processes",
    [
      "The computer is switched off",
      "Two processes use the same file name",
      "A process finishes too quickly",
    ],
  ),
  q("What does virtual memory allow a computer to do?", "B", "Run programs whose total size exceeds physical RAM, using disk storage", [
    "Delete unused files automatically",
    "Copy RAM onto a second monitor",
    "Prevent all viruses",
  ]),
  q("What does the CPU scheduler decide?", "C", "Which ready process runs next", [
    "Which disk sector to read next",
    "Which user logs in first",
    "Which file to print first",
  ]),
  // Computer networks (5)
  q("Which protocol provides reliable, ordered delivery of data?", "B", "TCP", [
    "UDP",
    "IP",
    "HTTP",
  ]),
  q("How many bits long is an IPv4 address?", "D", "32 bits", [
    "16 bits",
    "64 bits",
    "128 bits",
  ]),
  q("What is the standard port number for HTTP?", "A", "80", ["21", "22", "443"]),
  q("What does DNS do?", "C", "Translates domain names into IP addresses", [
    "Encrypts web traffic",
    "Assigns MAC addresses",
    "Stores passwords",
  ]),
  q(
    "In which topology are all devices connected to a central hub or switch?",
    "B",
    "Star topology",
    ["Bus topology", "Ring topology", "Mesh topology"],
  ),
];
