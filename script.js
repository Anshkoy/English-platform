import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
  setDoc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyADh3oXMo5zjVslzlMv8-k2NcymNgsgd2U",
  authDomain: "english-platform-f5d68.firebaseapp.com",
  projectId: "english-platform-f5d68",
  storageBucket: "english-platform-f5d68.firebasestorage.app",
  messagingSenderId: "946875720701",
  appId: "1:946875720701:web:91c54a3b707eaf13716f94"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);



// ---------- Mode detection ----------

// Read the URL to check if there is a ?class= parameter
const urlParams = new URLSearchParams(window.location.search);
const classIdFromUrl = urlParams.get("class");

// If ?class= exists in the URL, this is a student opening their link.
// If not, this is the teacher.
const isStudentMode = !!classIdFromUrl;

console.log("URL:", window.location.href);
console.log("classIdFromUrl:", classIdFromUrl);
console.log("isStudentMode:", isStudentMode);

// ---------- Student mode ----------

let studentName = "";

async function initStudentMode() {

  console.log("initStudentMode running, classId:", classIdFromUrl);
  
  // Hide the teacher tab - students should not see it
  document.querySelector('[data-tab="teacher"]').classList.add("hidden");
  // Hide the teacher tab - students should not see it
  document.querySelector('[data-tab="teacher"]').classList.add("hidden");

  // Show the landing screen
  document.getElementById("student-landing").classList.remove("hidden");

  // Load the class from Firestore to get its name
  try {
    const classDoc = await getDoc(doc(db, "classes", classIdFromUrl));

    if (!classDoc.exists()) {
      document.getElementById("student-class-name").textContent = "Class not found. Check your link.";
      return;
    }

    const classData = classDoc.data();
    document.getElementById("student-class-name").textContent = `You are joining: ${classData.name}`;

    // Check if the student's name is already saved in localStorage
    const savedName = localStorage.getItem(`studentName_${classIdFromUrl}`);
    if (savedName) {
      studentName = savedName;
      document.getElementById("student-landing").classList.add("hidden");
      await loadStudentLessons();
      return;
    }

  } catch (error) {
    console.error("Could not load class:", error);
    console.log("CAUGHT ERROR - function is returning early");
    document.getElementById("student-class-name").textContent = "Could not load class. Try again.";
    return;
  }

  // Handle the Start button click
  document.getElementById("student-start-button").addEventListener("click", async () => {
    const input = document.getElementById("student-name-input");
    const error = document.getElementById("student-name-error");
    const name = input.value.trim();

    if (!name) {
      error.textContent = "Please enter your name.";
      error.classList.remove("hidden");
      return;
    }

    // Save name to localStorage so they don't have to enter it again
    localStorage.setItem(`studentName_${classIdFromUrl}`, name);
    studentName = name;

    document.getElementById("student-landing").classList.add("hidden");
    await loadStudentLessons();
  });
}

async function loadStudentLessons() {
  // Show the lesson picker screen
  const lessonScreen = document.getElementById("student-lessons");
  lessonScreen.classList.remove("hidden");

  // Fill in the greeting with the student's name
  document.getElementById("student-greeting").textContent = `Hello, ${studentName}!`;

  try {
    // Load all lessons from Firestore that belong to this class
    const snapshot = await getDocs(collection(db, "lessons"));
    const lessons = snapshot.docs
      .filter((d) => d.data().classId === classIdFromUrl)
      .map((d) => ({ id: d.id, ...d.data() }));

    const list = document.getElementById("student-lessons-list");

    if (lessons.length === 0) {
      list.innerHTML = "<p>No lessons yet. Ask your teacher to add some.</p>";
      return;
    }

    // Draw a button for each lesson
    lessons.forEach((lesson) => {
      const btn = document.createElement("button");
      btn.textContent = lesson.title;
      btn.className = "lesson-pick-btn";
      btn.addEventListener("click", () => {
        lessonScreen.classList.add("hidden");
        loadLessonQuestions(lesson);
      });
      list.appendChild(btn);
    });

  } catch (error) {
    console.error("Could not load lessons:", error);
    document.getElementById("student-lessons-list").innerHTML = "Could not load lessons. Try again.";
  }
}

async function loadLessonQuestions(lesson) {
  try {
    // Load only the questions that belong to this lesson
    const lessonQuestions = [];

    for (const questionId of lesson.questionIds) {
      const questionDoc = await getDoc(doc(db, "questions", questionId));
      if (questionDoc.exists()) {
        lessonQuestions.push({ id: questionDoc.id, ...questionDoc.data() });
      }
    }

    // Replace the global questions array with only this lesson's questions
    questions.length = 0;
    questions.push(...lessonQuestions);

    // Reset progress so everything starts from question 1
    progressByType.fill.index = 0;
    progressByType.fill.score = 0;
    progressByType.choice.index = 0;
    progressByType.choice.score = 0;
    progressByType.match.index = 0;
    progressByType.match.score = 0;

    // Show the main app and start on the fill tab
    setActiveTab("fill");

    // Show the back button so student can switch lessons
    document.getElementById("back-to-lessons-btn").classList.remove("hidden");

    // When clicked, go back to the lesson picker
    document.getElementById("back-to-lessons-btn").onclick = () => {
      document.getElementById("back-to-lessons-btn").classList.add("hidden");
      document.getElementById("student-lessons-list").innerHTML = "";
      loadStudentLessons();
    };

  } catch (error) {
    console.error("Could not load lesson questions:", error);
    alert("Could not load questions. Try again.");
  }
}

const defaultQuestions = [
  {
    type: "fill",
    question: "Yesterday I ___ to school.",
    answers: ["went"],
    explanation: "The Past Simple form of go is went."
  },
  {
    type: "fill",
    question: "She has ___ her homework.",
    answers: ["done"],
    explanation: "The third form of do is done."
  },
  {
    type: "fill",
    question: "I have ___ that film, but he has never ___ it.",
    answers: ["seen", "seen"],
    explanation: "Present Perfect: have/has + past participle (see -> seen)."
  },
  {
    type: "choice",
    question: "We ___ football every Saturday.",
    options: ["play", "plays", "playing", "played"],
    answers: ["play"],
    explanation: "Use Present Simple for regular habits."
  },
  {
    type: "choice",
    question: "I have never ___ to London.",
    options: ["went", "go", "been", "going"],
    answers: ["been"],
    explanation: "Use been after have for life experience."
  },
  {
    type: "match",
    question: "Match the verb to its Past Simple form.",
    pairs: [
      { left: "go", right: "went" },
      { left: "see", right: "saw" },
      { left: "have", right: "had" },
      { left: "do", right: "did" }
    ],
    explanation: "These are common irregular Past Simple forms."
  },
  {
    type: "match",
    question: "Match the word to its definition.",
    pairs: [
      { left: "rare", right: "not common" },
      { left: "huge", right: "very big" },
      { left: "tiny", right: "very small" }
    ],
    explanation: "Vocabulary: adjectives describing size and frequency."
  }
];

const questions = [...defaultQuestions];

// Per-task-type progress, kept independently so switching tabs doesn't lose your place.
const progressByType = {
  fill: { index: 0, score: 0 },
  choice: { index: 0, score: 0 },
  match: { index: 0, score: 0 }
};

let currentQuizType = "fill"; // "fill" | "choice" while the quiz panel is active
let answeredCurrentQuestion = false;
let selectedChoiceIndex = null;

// Matching-task working state
let selectedLeft = null;
let matchedCount = 0;

const QUIZ_TITLES = {
  fill: "Fill in the Gaps",
  choice: "Multiple Choice"
};

// ---------- Element references ----------

const tabButtons = document.querySelectorAll(".tab-button");
const panelQuiz = document.getElementById("panel-quiz");
const panelMatch = document.getElementById("panel-match");
const panelTeacher = document.getElementById("panel-teacher");

const quizCard = document.getElementById("quiz-card");
const quizHeading = document.getElementById("quiz-heading");
const quizEmpty = document.getElementById("quiz-empty");
const questionElement = document.getElementById("question");
const answerArea = document.getElementById("answer-area");
const messageElement = document.getElementById("message");
const scoreElement = document.getElementById("score");
const progressElement = document.getElementById("progress");
const checkButton = document.getElementById("check-button");
const nextButton = document.getElementById("next-button");
const finishScreen = document.getElementById("finish-screen");
const finalScoreElement = document.getElementById("final-score");
const restartButton = document.getElementById("restart-button");

const matchCard = document.getElementById("match-card");
const matchEmpty = document.getElementById("match-empty");
const matchProgress = document.getElementById("match-progress");
const matchScoreElement = document.getElementById("match-score");
const matchInstructions = document.getElementById("match-instructions");
const matchLeftColumn = document.getElementById("match-left");
const matchRightColumn = document.getElementById("match-right");
const matchMessage = document.getElementById("match-message");
const matchNextButton = document.getElementById("match-next-button");
const matchFinishScreen = document.getElementById("match-finish-screen");
const matchFinalScore = document.getElementById("match-final-score");
const matchRestartButton = document.getElementById("match-restart-button");

const newTypeSelect = document.getElementById("new-type");
const fillFields = document.getElementById("fill-fields");
const choiceFields = document.getElementById("choice-fields");
const matchFields = document.getElementById("match-fields");
const newQuestionInput = document.getElementById("new-question");
const newAnswerInput = document.getElementById("new-answer");
const newOptionsInput = document.getElementById("new-options");
const newChoiceAnswerInput = document.getElementById("new-choice-answer");
const newPairsInput = document.getElementById("new-pairs");
const newExplanationInput = document.getElementById("new-explanation");
const addQuestionButton = document.getElementById("add-question-button");
const teacherMessage = document.getElementById("teacher-message");
const resetQuestionsButton = document.getElementById("reset-questions-button");
const questionList = document.getElementById("question-list");

// ---------- Helpers ----------

function getQuestionsByType(type) {
  return questions.filter((q) => q.type === type);
}

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ---------- Tab switching ----------

function setActiveTab(tab) {
  tabButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });

  panelQuiz.classList.add("hidden");
  panelMatch.classList.add("hidden");
  panelTeacher.classList.add("hidden");

  if (tab === "fill" || tab === "choice") {
    panelQuiz.classList.remove("hidden");
    loadQuizForType(tab);
  } else if (tab === "match") {
    panelMatch.classList.remove("hidden");
    loadMatchTask();
  } else if (tab === "teacher") {
    panelTeacher.classList.remove("hidden");
    renderQuestionList();
  }
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
});

// ---------- Quiz panel (fill + choice share this) ----------

function loadQuizForType(type) {
  currentQuizType = type;
  quizHeading.textContent = QUIZ_TITLES[type];

  const list = getQuestionsByType(type);
  finishScreen.classList.add("hidden");

  if (list.length === 0) {
    quizCard.classList.add("hidden");
    quizEmpty.classList.remove("hidden");
    return;
  }

  quizEmpty.classList.add("hidden");
  quizCard.classList.remove("hidden");

  if (progressByType[type].index >= list.length) {
    progressByType[type].index = 0;
  }

  scoreElement.textContent = progressByType[type].score;
  showQuestion();
}

function showQuestion() {
  const list = getQuestionsByType(currentQuizType);
  const progress = progressByType[currentQuizType];
  const currentQuestion = list[progress.index];

  progressElement.textContent = `Question ${progress.index + 1} of ${list.length}`;

  messageElement.textContent = "";
  messageElement.className = "message";
  answeredCurrentQuestion = false;
  selectedChoiceIndex = null;

  if (currentQuestion.type === "choice") {
    questionElement.textContent = currentQuestion.question;
    renderChoiceOptions(currentQuestion);
  } else {
    renderFillBlanks(currentQuestion);
  }
}

function renderFillBlanks(currentQuestion) {
  answerArea.innerHTML = "";
  questionElement.innerHTML = "";

  const parts = currentQuestion.question.split("___");

  parts.forEach((part, index) => {
    questionElement.appendChild(document.createTextNode(part));

    if (index < parts.length - 1) {
      const input = document.createElement("input");
      input.type = "text";
      input.className = "blank-input";
      input.autocomplete = "off";
      input.dataset.blankIndex = index;
      questionElement.appendChild(input);
    }
  });

  const firstBlank = questionElement.querySelector(".blank-input");
  if (firstBlank) firstBlank.focus();
}

function renderChoiceOptions(currentQuestion) {
  answerArea.innerHTML = "";

  currentQuestion.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-option";
    button.textContent = option;
    button.dataset.index = index;
    button.addEventListener("click", () => selectChoice(index));
    answerArea.appendChild(button);
  });
}

function selectChoice(index) {
  if (answeredCurrentQuestion) return;

  selectedChoiceIndex = index;

  const buttons = answerArea.querySelectorAll(".choice-option");
  buttons.forEach((btn) => btn.classList.remove("selected"));
  buttons[index].classList.add("selected");
}

function disableCurrentInputs() {
  questionElement
    .querySelectorAll(".blank-input")
    .forEach((input) => (input.disabled = true));

  answerArea
    .querySelectorAll(".choice-option")
    .forEach((btn) => (btn.disabled = true));
}

function highlightCorrectChoice(currentQuestion) {
  const buttons = answerArea.querySelectorAll(".choice-option");

  buttons.forEach((btn, index) => {
    const optionText = currentQuestion.options[index].trim().toLowerCase();
    const isCorrectOption = currentQuestion.answers.some(
      (a) => a.toLowerCase() === optionText
    );

    if (isCorrectOption) {
      btn.classList.add("correct-option");
    } else if (index === selectedChoiceIndex) {
      btn.classList.add("wrong-option");
    }
  });
}

function checkAnswer() {
  if (answeredCurrentQuestion) return;

  const list = getQuestionsByType(currentQuizType);
  const progress = progressByType[currentQuizType];
  const currentQuestion = list[progress.index];
  let isCorrect = false;

  if (currentQuestion.type === "choice") {
    if (selectedChoiceIndex === null) {
      messageElement.textContent = "Please choose an option.";
      messageElement.className = "message wrong";
      return;
    }

    const chosenText = currentQuestion.options[selectedChoiceIndex]
      .trim()
      .toLowerCase();

    isCorrect = currentQuestion.answers.some(
      (a) => a.toLowerCase() === chosenText
    );
  } else {
    const blankInputs = questionElement.querySelectorAll(".blank-input");
    const userAnswers = Array.from(blankInputs).map((input) =>
      input.value.trim().toLowerCase()
    );

    if (userAnswers.some((answer) => !answer)) {
      messageElement.textContent = "Please fill in all the blanks.";
      messageElement.className = "message wrong";
      return;
    }

    isCorrect = userAnswers.every((answer, index) => {
      const correct = currentQuestion.answers[index];
      return correct && correct.toLowerCase() === answer;
    });
  }

  answeredCurrentQuestion = true;
  disableCurrentInputs();

  if (isCorrect) {
    progress.score += 1;
    scoreElement.textContent = progress.score;
    messageElement.textContent = `Correct! ${currentQuestion.explanation}`;
    messageElement.className = "message correct";
  } else {
    const correctAnswerText =
      currentQuestion.type === "choice"
        ? currentQuestion.answers[0]
        : currentQuestion.answers.join(", ");

    messageElement.textContent =
      `Not quite. Correct answer: ${correctAnswerText}. ${currentQuestion.explanation}`;
    messageElement.className = "message wrong";

    if (currentQuestion.type === "choice") {
      highlightCorrectChoice(currentQuestion);
    }
  }
}

function nextQuestion() {
  if (!answeredCurrentQuestion) {
    messageElement.textContent = "Check your answer first.";
    messageElement.className = "message wrong";
    return;
  }

  const list = getQuestionsByType(currentQuizType);
  const progress = progressByType[currentQuizType];
  progress.index += 1;

  if (progress.index >= list.length) {
    quizCard.classList.add("hidden");
    finishScreen.classList.remove("hidden");
    finalScoreElement.textContent = `${progress.score} / ${list.length}`;
    return;
  }

  showQuestion();
}

function restartQuiz() {
  const progress = progressByType[currentQuizType];
  progress.index = 0;
  progress.score = 0;
  scoreElement.textContent = 0;

  finishScreen.classList.add("hidden");
  quizCard.classList.remove("hidden");

  showQuestion();
}

// ---------- Matching panel ----------

function loadMatchTask() {
  const list = getQuestionsByType("match");
  const progress = progressByType.match;

  matchFinishScreen.classList.add("hidden");

  if (list.length === 0) {
    matchCard.classList.add("hidden");
    matchEmpty.classList.remove("hidden");
    return;
  }

  matchEmpty.classList.add("hidden");
  matchCard.classList.remove("hidden");

  if (progress.index >= list.length) {
    progress.index = 0;
  }

  matchScoreElement.textContent = progress.score;
  renderMatchTask(list[progress.index], list.length);
}

function renderMatchTask(task, total) {
  const progress = progressByType.match;

  matchProgress.textContent = `Task ${progress.index + 1} of ${total}`;
  matchInstructions.textContent = task.question;
  matchMessage.textContent = "";
  matchMessage.className = "message";
  matchNextButton.classList.add("hidden");

  selectedLeft = null;
  matchedCount = 0;

  const leftItems = task.pairs.map((pair, index) => ({
    text: pair.left,
    pairIndex: index
  }));
  const rightItems = shuffle(
    task.pairs.map((pair, index) => ({ text: pair.right, pairIndex: index }))
  );

  renderMatchColumn(matchLeftColumn, leftItems, "left", task);
  renderMatchColumn(matchRightColumn, rightItems, "right", task);
}

function renderMatchColumn(container, items, side, task) {
  container.innerHTML = "";

  items.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "match-item";
    button.textContent = item.text;
    button.dataset.pairIndex = item.pairIndex;
    button.dataset.side = side;
    button.addEventListener("click", () =>
      handleMatchClick(button, side, item.pairIndex, task)
    );
    container.appendChild(button);
  });
}

function handleMatchClick(button, side, pairIndex, task) {
  if (button.classList.contains("matched")) return;

  if (side === "left") {
    matchLeftColumn
      .querySelectorAll(".match-item")
      .forEach((btn) => btn.classList.remove("selected"));
    button.classList.add("selected");
    selectedLeft = { button, pairIndex };
    return;
  }

  if (!selectedLeft) return;

  if (selectedLeft.pairIndex === pairIndex) {
    selectedLeft.button.classList.add("matched");
    selectedLeft.button.classList.remove("selected");
    selectedLeft.button.disabled = true;
    button.classList.add("matched");
    button.disabled = true;

    matchedCount += 1;
    selectedLeft = null;

    if (matchedCount === task.pairs.length) {
      progressByType.match.score += 1;
      matchScoreElement.textContent = progressByType.match.score;
      matchMessage.textContent = `All matched! ${task.explanation || ""}`.trim();
      matchMessage.className = "message correct";
      matchNextButton.classList.remove("hidden");
    }
  } else {
    const wrongLeft = selectedLeft.button;
    button.classList.add("shake-wrong");
    wrongLeft.classList.add("shake-wrong");

    setTimeout(() => {
      button.classList.remove("shake-wrong");
      wrongLeft.classList.remove("shake-wrong");
      wrongLeft.classList.remove("selected");
    }, 400);

    selectedLeft = null;
  }
}

function nextMatchTask() {
  const list = getQuestionsByType("match");
  const progress = progressByType.match;
  progress.index += 1;

  if (progress.index >= list.length) {
    matchCard.classList.add("hidden");
    matchFinishScreen.classList.remove("hidden");
    matchFinalScore.textContent = `${progress.score} / ${list.length}`;
    return;
  }

  renderMatchTask(list[progress.index], list.length);
}

function restartMatch() {
  progressByType.match.index = 0;
  progressByType.match.score = 0;
  matchScoreElement.textContent = 0;

  matchFinishScreen.classList.add("hidden");
  loadMatchTask();
}

// ---------- Teacher mode: storage ----------

async function loadQuestionsFromFirestore() {
  try {
    const snapshot = await getDocs(collection(db, "questions"));

    const onlineQuestions = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    questions.length = 0;
    questions.push(...onlineQuestions);

    // Only load the quiz after Firestore has finished.
    loadQuizForType("fill");
  } catch (error) {
    console.error("Could not load questions:", error);

    // Show the normal page even if Firestore has a problem.
    questions.length = 0;
    questions.push(...defaultQuestions);

    loadQuizForType("fill");
  }
}

async function resetQuestions() {
  const confirmed = confirm(
    "Delete ALL online questions and restore the default questions?"
  );

  if (!confirmed) return;

  resetQuestionsButton.disabled = true;
  teacherMessage.textContent = "Resetting online questions...";
  teacherMessage.className = "message";

  try {
    // Delete every question currently in Firestore
    const snapshot = await getDocs(collection(db, "questions"));

    for (const documentSnapshot of snapshot.docs) {
      await deleteDoc(doc(db, "questions", documentSnapshot.id));
    }

    // Add the original default questions back online
    for (const item of defaultQuestions) {
      await addDoc(collection(db, "questions"), {
        ...item,
        createdAt: new Date().toISOString()
      });
    }

    await loadQuestionsFromFirestore();

    teacherMessage.textContent = "Questions reset successfully.";
    teacherMessage.className = "message correct";
  } catch (error) {
    console.error("Could not reset questions:", error);

    teacherMessage.textContent =
      "Could not reset questions. Check F12 → Console.";
    teacherMessage.className = "message wrong";
  } finally {
    resetQuestionsButton.disabled = false;
  }
}

// ---------- Teacher mode: add / edit / delete ----------

function toggleTeacherFields() {
  const type = newTypeSelect.value;
  fillFields.classList.toggle("hidden", type !== "fill");
  choiceFields.classList.toggle("hidden", type !== "choice");
  matchFields.classList.toggle("hidden", type !== "match");
}

function parsePairsBlock(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [left, right] = line.split("|").map((part) => (part || "").trim());
      return { left, right };
    });
}

async function addQuestion() {
  const type = newTypeSelect.value;
  const question = newQuestionInput.value.trim();
  const explanation = newExplanationInput.value.trim();

  if (!question) {
    teacherMessage.textContent = "Please enter a question or task instructions.";
    teacherMessage.className = "message wrong";
    return;
  }

  let newItem;

  if (type === "choice") {
    const options = newOptionsInput.value
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean);

    const correctAnswer = newChoiceAnswerInput.value.trim();

    if (options.length < 2) {
      teacherMessage.textContent =
        "Please add at least two options, separated by commas.";
      teacherMessage.className = "message wrong";
      return;
    }

    if (!correctAnswer) {
      teacherMessage.textContent = "Please enter the correct option.";
      teacherMessage.className = "message wrong";
      return;
    }

    if (!options.some((o) => o.toLowerCase() === correctAnswer.toLowerCase())) {
      teacherMessage.textContent =
        "The correct answer must match one of the options exactly.";
      teacherMessage.className = "message wrong";
      return;
    }

    newItem = {
      type: "choice",
      question,
      options,
      answers: [correctAnswer],
      explanation: explanation || "No explanation added."
    };

  } else if (type === "match") {
    const pairs = parsePairsBlock(newPairsInput.value);
    const invalid = pairs.some((p) => !p.left || !p.right);

    if (pairs.length < 2 || invalid) {
      teacherMessage.textContent =
        "Please add at least two valid pairs, one per line, formatted as left | right.";
      teacherMessage.className = "message wrong";
      return;
    }

    newItem = {
      type: "match",
      question,
      pairs,
      explanation: explanation || "No explanation added."
    };

  } else {
    const blankCount = (question.match(/___/g) || []).length;

    const answers = newAnswerInput.value
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);

    if (blankCount === 0) {
      teacherMessage.textContent =
        "Fill-in questions need at least one ___ blank.";
      teacherMessage.className = "message wrong";
      return;
    }

    if (answers.length !== blankCount) {
      teacherMessage.textContent =
        `This question has ${blankCount} blank(s). Please give the same number of answers, separated by commas, in order.`;
      teacherMessage.className = "message wrong";
      return;
    }

    newItem = {
      type: "fill",
      question,
      answers,
      explanation: explanation || "No explanation added."
    };
  }

  // Save to Firestore
  addQuestionButton.disabled = true;
  teacherMessage.textContent = "Saving online...";
  teacherMessage.className = "message";

  try {
    const questionData = {
      ...newItem,
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, "questions"), questionData);

    // Keep the local array updated without refreshing
    questions.push({
      id: docRef.id,
      ...questionData
    });

    // Clear the teacher form
    newQuestionInput.value = "";
    newAnswerInput.value = "";
    newExplanationInput.value = "";
    newOptionsInput.value = "";
    newChoiceAnswerInput.value = "";
    newPairsInput.value = "";

    renderQuestionList();

    teacherMessage.textContent = "Question saved online.";
    teacherMessage.className = "message correct";
  } catch (error) {
    console.error("Could not save question:", error);

    teacherMessage.textContent =
      "Could not save the question. Open F12 → Console to see the error.";
    teacherMessage.className = "message wrong";
  } finally {
    addQuestionButton.disabled = false;
  }
}

async function deleteQuestion(index) {
  const item = questions[index];

  if (!item) return;

  const confirmed = confirm("Delete this question?");
  if (!confirmed) return;

  if (!item.id) {
    teacherMessage.textContent =
      "This question has no Firestore ID, so it cannot be deleted online.";
    teacherMessage.className = "message wrong";
    return;
  }

  try {
    await deleteDoc(doc(db, "questions", item.id));

    questions.splice(index, 1);
    renderQuestionList();

    teacherMessage.textContent = "Question deleted online.";
    teacherMessage.className = "message correct";
  } catch (error) {
    console.error("Could not delete question:", error);

    teacherMessage.textContent =
      "Could not delete the question. Check F12 → Console.";
    teacherMessage.className = "message wrong";
  }
}

async function editQuestion(index) {
  const item = questions[index];

  const newQuestionText = prompt("Question / task instructions:", item.question);
  if (newQuestionText === null) return;

  const trimmedQuestion = newQuestionText.trim();
  if (!trimmedQuestion) {
    alert("This field cannot be empty.");
    return;
  }

  if (item.type === "choice") {
    const newOptionsText = prompt(
      "Options (comma separated):",
      item.options.join(", ")
    );
    if (newOptionsText === null) return;

    const newCorrectText = prompt("Correct option:", item.answers[0]);
    if (newCorrectText === null) return;

    const options = newOptionsText.split(",").map((o) => o.trim()).filter(Boolean);
    const correctAnswer = newCorrectText.trim();

    if (options.length < 2 || !correctAnswer) {
      alert("Please provide at least two options and a correct answer.");
      return;
    }

    if (!options.some((o) => o.toLowerCase() === correctAnswer.toLowerCase())) {
      alert("The correct answer must match one of the options exactly.");
      return;
    }

    const newExplanationText = prompt("Explanation:", item.explanation);
    if (newExplanationText === null) return;

    questions[index] = {
      id: item.id,   // preserve the Firestore ID
      type: "choice",
      question: trimmedQuestion,
      options,
      answers: [correctAnswer],
      explanation: newExplanationText.trim() || "No explanation added."
    };
  } else if (item.type === "match") {
    const pairsLine = item.pairs.map((p) => `${p.left}|${p.right}`).join("; ");
    const newPairsLine = prompt(
      "Pairs, separated by semicolons (left|right; left|right):",
      pairsLine
    );
    if (newPairsLine === null) return;

    const pairs = newPairsLine
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const [left, right] = s.split("|").map((p) => (p || "").trim());
        return { left, right };
      });

    const invalid = pairs.some((p) => !p.left || !p.right);

    if (pairs.length < 2 || invalid) {
      alert("Please provide at least two valid pairs formatted as left|right, separated by semicolons.");
      return;
    }

    const newExplanationText = prompt("Explanation:", item.explanation);
    if (newExplanationText === null) return;

    questions[index] = {
      id: item.id,   // preserve the Firestore ID
      type: "match",
      question: trimmedQuestion,
      pairs,
      explanation: newExplanationText.trim() || "No explanation added."
    };
  } else {
    const blankCount = (trimmedQuestion.match(/___/g) || []).length;
    const newAnswersText = prompt(
      `Correct answer(s), comma separated (${blankCount} blank(s) found):`,
      item.answers.join(", ")
    );
    if (newAnswersText === null) return;

    const answers = newAnswersText.split(",").map((a) => a.trim()).filter(Boolean);

    if (blankCount === 0) {
      alert("This question needs at least one ___ blank.");
      return;
    }

    if (answers.length !== blankCount) {
      alert(`This question has ${blankCount} blank(s); please give the same number of answers.`);
      return;
    }

    const newExplanationText = prompt("Explanation:", item.explanation);
    if (newExplanationText === null) return;

    questions[index] = {
      id: item.id,   // preserve the Firestore ID
      type: "fill",
      question: trimmedQuestion,
      answers,
      explanation: newExplanationText.trim() || "No explanation added."
    };
  }

  // Save to Firestore
  const updatedItem = questions[index];

  if (!updatedItem.id) {
    teacherMessage.textContent = "This question has no Firestore ID and cannot be saved online.";
    teacherMessage.className = "message wrong";
    renderQuestionList();
    return;
  }

  try {
    const { id, ...dataToSave } = updatedItem;
    await updateDoc(doc(db, "questions", id), dataToSave);

    renderQuestionList();
    teacherMessage.textContent = "Question updated online.";
    teacherMessage.className = "message correct";
  } catch (error) {
    console.error("Could not update question:", error);
    teacherMessage.textContent = "Could not save the edit. Check F12 → Console.";
    teacherMessage.className = "message wrong";
  }
}

const TYPE_LABELS = {
  fill: "Fill in the gap(s)",
  choice: "Multiple choice",
  match: "Matching pairs"
};

function renderQuestionList() {
  questionList.innerHTML = "";

  questions.forEach((item, index) => {
    const questionItem = document.createElement("div");
    questionItem.className = "question-item";

    let detailsHtml = "";
    if (item.type === "choice") {
      detailsHtml = `<p>Options: ${item.options.join(", ")}</p><p>Correct: ${item.answers[0]}</p>`;
    } else if (item.type === "match") {
      const pairsText = item.pairs.map((p) => `${p.left} → ${p.right}`).join(", ");
      detailsHtml = `<p>Pairs: ${pairsText}</p>`;
    } else {
      detailsHtml = `<p>Answer(s): ${item.answers.join(", ")}</p>`;
    }

    questionItem.innerHTML = `
      <p><strong>${index + 1}. ${item.question}</strong> <span class="type-tag">${TYPE_LABELS[item.type]}</span></p>
      ${detailsHtml}
      <p>Explanation: ${item.explanation}</p>
      <button class="edit-button" data-index="${index}">Edit</button>
      <button class="delete-button" data-index="${index}">Delete</button>
    `;

    questionList.appendChild(questionItem);
  });
}

// ---------- Event listeners ----------

newTypeSelect.addEventListener("change", toggleTeacherFields);
resetQuestionsButton.addEventListener("click", resetQuestions);

checkButton.addEventListener("click", checkAnswer);
nextButton.addEventListener("click", nextQuestion);
restartButton.addEventListener("click", restartQuiz);

matchNextButton.addEventListener("click", nextMatchTask);
matchRestartButton.addEventListener("click", restartMatch);

addQuestionButton.addEventListener("click", addQuestion);

questionList.addEventListener("click", (event) => {
  const button = event.target;
  if (!button.dataset.index) return;

  const index = Number(button.dataset.index);

  if (button.classList.contains("delete-button")) {
    deleteQuestion(index);
  }

  if (button.classList.contains("edit-button")) {
    editQuestion(index);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  if (panelQuiz.classList.contains("hidden")) return;
  if (!finishScreen.classList.contains("hidden")) return;

  if (!answeredCurrentQuestion) {
    checkAnswer();
  } else {
    nextQuestion();
  }
});


function generateClassId() {
  return Math.random().toString(36).substring(2, 8);
}

async function createClass() {
  const nameInput = document.getElementById("class-name-input");
  const classMessage = document.getElementById("class-message");
  const name = nameInput.value.trim();

  if (!name) {
    classMessage.textContent = "Please enter a class name.";
    classMessage.className = "message wrong";
    return;
  }

  const classId = generateClassId();

  try {
    await setDoc(doc(db, "classes", classId), {
      name,
      createdAt: new Date().toISOString()
    });

    nameInput.value = "";
    classMessage.textContent = "Class created!";
    classMessage.className = "message correct";

    await renderClassesList();
  } catch (error) {
    console.error("Could not create class:", error);
    classMessage.textContent = "Could not create class. Check F12 → Console.";
    classMessage.className = "message wrong";
  }
}

async function renderClassesList() {
  const classesList = document.getElementById("classes-list");
  classesList.innerHTML = "Loading...";

  try {
    const snapshot = await getDocs(collection(db, "classes"));

    if (snapshot.empty) {
      classesList.innerHTML = "<p>No classes yet. Create one above.</p>";
      return;
    }

    classesList.innerHTML = "";

    snapshot.docs.forEach((classDoc) => {
      const data = classDoc.data();
      const link = `${window.location.origin}${window.location.pathname}?class=${classDoc.id}`;

      const item = document.createElement("div");
      item.className = "question-item";
      item.innerHTML = `
        <p><strong>${data.name}</strong></p>
        <p class="class-link-label">Student link:</p>
        <div class="class-link-row">
          <input class="class-link-input" value="${link}" readonly />
          <button class="copy-btn" data-link="${link}">Copy</button>
        </div>
        <button class="lessons-btn" data-classid="${classDoc.id}" data-classname="${data.name}">Manage lessons</button>
        <button class="delete-button" data-classid="${classDoc.id}">Delete class</button>
        <div class="lessons-panel" id="lessons-panel-${classDoc.id}"></div>
      `;
      classesList.appendChild(item);
    });

    classesList.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigator.clipboard.writeText(btn.dataset.link);
        btn.textContent = "Copied!";
        setTimeout(() => (btn.textContent = "Copy"), 2000);
      });
    });

    classesList.querySelectorAll(".delete-button").forEach((btn) => {
      btn.addEventListener("click", () => deleteClass(btn.dataset.classid));
    });

    classesList.querySelectorAll(".lessons-btn").forEach((btn) => {
      btn.addEventListener("click", () => renderLessons(btn.dataset.classid, btn.dataset.classname));
    });

  } catch (error) {
    classesList.innerHTML = "Could not load classes.";
    console.error(error);
  }
}


async function deleteClass(classId) {
  if (!confirm("Delete this class? Students will lose access.")) return;

  try {
    await deleteDoc(doc(db, "classes", classId));
    await renderClassesList();
  } catch (error) {
    console.error("Could not delete class:", error);
  }
}

async function renderLessons(classId, className) {
  const panel = document.getElementById(`lessons-panel-${classId}`);

  if (panel.innerHTML !== "") {
    panel.innerHTML = "";
    return;
  }

  panel.innerHTML = "Loading...";

  try {
    const snapshot = await getDocs(collection(db, "lessons"));
    const lessons = snapshot.docs
      .filter((d) => d.data().classId === classId)
      .map((d) => ({ id: d.id, ...d.data() }));

    panel.innerHTML = `
      <div class="lessons-header">
        <h4>Lessons in ${className}</h4>
      </div>
      <div class="lessons-list" id="lessons-list-${classId}"></div>
      <div class="add-lesson-form">
        <input 
          id="lesson-title-${classId}" 
          type="text" 
          placeholder="e.g. Lesson 1 - Past Simple" 
        />
        <button class="add-lesson-btn" data-classid="${classId}">Add lesson</button>
      </div>
    `;

    const lessonsList = document.getElementById(`lessons-list-${classId}`);

    if (lessons.length === 0) {
      lessonsList.innerHTML = "<p>No lessons yet. Add one below.</p>";
    } else {
      lessons.forEach((lesson) => {
        const lessonItem = document.createElement("div");
        lessonItem.className = "lesson-item";
        lessonItem.innerHTML = `
          <p><strong>${lesson.title}</strong></p>
          <p class="lesson-question-count">${lesson.questionIds.length} question(s)</p>
          <button class="delete-button" data-lessonid="${lesson.id}">Delete lesson</button>
        `;
        lessonsList.appendChild(lessonItem);
      });

      lessonsList.querySelectorAll(".delete-button").forEach((btn) => {
        btn.addEventListener("click", () => deleteLesson(btn.dataset.lessonid, classId, className));
      });
    }

    document.querySelector(`.add-lesson-btn[data-classid="${classId}"]`)
      .addEventListener("click", () => showAddLessonForm(classId, className));

  } catch (error) {
    panel.innerHTML = "Could not load lessons.";
    console.error(error);
  }
}

function showAddLessonForm(classId, className) {
  const panel = document.querySelector(`.add-lesson-form`);
  
  const existingForm = document.getElementById(`lesson-form-${classId}`);
  if (existingForm) {
    existingForm.remove();
    return;
  }

  const form = document.createElement("div");
  form.id = `lesson-form-${classId}`;
  form.className = "lesson-form";

  const fillQuestions = getQuestionsByType("fill");
  const choiceQuestions = getQuestionsByType("choice");
  const matchQuestions = getQuestionsByType("match");

  function renderGroup(title, list) {
    if (list.length === 0) return "";
    return `
      <p class="question-group-title">${title}</p>
      ${list.map((q) => `
        <label class="checkbox-label">
          <input type="checkbox" value="${q.id}" />
          ${q.question}
        </label>
      `).join("")}
    `;
  }

  form.innerHTML = `
    <h4>Select questions for this lesson</h4>
    ${renderGroup("Fill in the Gaps", fillQuestions)}
    ${renderGroup("Multiple Choice", choiceQuestions)}
    ${renderGroup("Matching Pairs", matchQuestions)}
    <button class="save-lesson-btn" data-classid="${classId}">Save lesson</button>
    <button class="cancel-lesson-btn">Cancel</button>
  `;

  document.querySelector(`.add-lesson-form`).appendChild(form);

  form.querySelector(".cancel-lesson-btn").addEventListener("click", () => {
    form.remove();
  });

  form.querySelector(".save-lesson-btn").addEventListener("click", () => {
    saveLesson(classId, className);
  });
}

async function saveLesson(classId, className) {
  const titleInput = document.getElementById(`lesson-title-${classId}`);
  const title = titleInput.value.trim();

  if (!title) {
    alert("Please enter a lesson title.");
    return;
  }

  const checkboxes = document.querySelectorAll(`#lesson-form-${classId} input[type="checkbox"]:checked`);
  const questionIds = Array.from(checkboxes).map((cb) => cb.value);

  if (questionIds.length === 0) {
    alert("Please select at least one question.");
    return;
  }

  try {
    await addDoc(collection(db, "lessons"), {
      classId,
      title,
      questionIds,
      createdAt: new Date().toISOString()
    });

    titleInput.value = "";
    document.getElementById(`lesson-form-${classId}`).remove();

    await renderLessons(classId, className);
    await renderLessons(classId, className);

  } catch (error) {
    console.error("Could not save lesson:", error);
    alert("Could not save lesson. Check F12 → Console.");
  }
}

document.querySelectorAll(".teacher-tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".teacher-tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    document.getElementById("teacher-panel-questions").classList.add("hidden");
    document.getElementById("teacher-panel-classes").classList.add("hidden");

    if (btn.dataset.teacherTab === "questions") {
      document.getElementById("teacher-panel-questions").classList.remove("hidden");
    } else {
      document.getElementById("teacher-panel-classes").classList.remove("hidden");
      renderClassesList();
    }
  });
});

async function deleteLesson(lessonId, classId, className) {
  if (!confirm("Delete this lesson?")) return;

  try {
    await deleteDoc(doc(db, "lessons", lessonId));
    await renderLessons(classId, className);
    await renderLessons(classId, className);
  } catch (error) {
    console.error("Could not delete lesson:", error);
    alert("Could not delete lesson. Check F12 → Console.");
  }
}

const createClassButton = document.getElementById("create-class-button");
if (createClassButton) {
  createClassButton.addEventListener("click", createClass);
}
// ---------- Init ----------

toggleTeacherFields();

if (isStudentMode) {
  initStudentMode();
} else {
  setActiveTab("fill");
  loadQuestionsFromFirestore();
}