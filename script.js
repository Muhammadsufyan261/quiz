// script.js - Updated quiz with timer, no previous, no immediate feedback
import { initializeApp } from 'https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js';
import { getDatabase, ref, push, set } from 'https://www.gstatic.com/firebasejs/9.22.2/firebase-database.js';

// Firebase config (user provided)
const firebaseConfig = {
  apiKey: "AIzaSyDbg6nFdF66rq4A3po0iyCPX2bY37EHZuo",
  authDomain: "quizapp-d1de1.firebaseapp.com",
  databaseURL: "https://quizapp-d1de1-default-rtdb.firebaseio.com",
  projectId: "quizapp-d1de1",
  storageBucket: "quizapp-d1de1.firebasestorage.app",
  messagingSenderId: "5156123953",
  appId: "1:5156123953:web:2f3f523357aa0c98d3ec10"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// DOM elements
const startCard = document.getElementById('startCard');
const quizCard = document.getElementById('quizCard');
const resultCard = document.getElementById('resultCard');

const userForm = document.getElementById('userForm');
const nameInput = document.getElementById('nameInput');
const classInput = document.getElementById('classInput');

const quizTitleEl = document.getElementById('quizTitle');
const qIndexEl = document.getElementById('qIndex');
const qTotalEl = document.getElementById('qTotal');
const questionTextEl = document.getElementById('questionText');
const optionsEl = document.getElementById('options');
const nextBtn = document.getElementById('nextBtn');
const feedbackEl = document.getElementById('feedback');
const scoreEl = document.getElementById('score');
const timerEl = document.getElementById('timer');

const finalScoreEl = document.getElementById('finalScore');
const finalTotalEl = document.getElementById('finalTotal');
const userInfoEl = document.getElementById('userInfo');
const restartBtn = document.getElementById('restartBtn');

// State
let questions = {"q1": {"text": "What does HTML stand for?", "options": ["Hyper Text Markup Language", "Home Tool Markup Language", "Hyperlinks and Text Markup Language", "Hyperlinking Text Mark Language"], "answerIndex": 0}, "q2": {"text": "Which tag is used for the largest heading in HTML?", "options": ["<h1>", "<head>", "<heading>", "<h6>"], "answerIndex": 0}, "q3": {"text": "Which attribute is used to provide an alternate text for an image if the image cannot be displayed?", "options": ["alt", "title", "src", "caption"], "answerIndex": 0}, "q4": {"text": "Which tag is used to create a hyperlink?", "options": ["<a>", "<link>", "<href>", "<url>"], "answerIndex": 0}, "q5": {"text": "Which HTML element is used to define an unordered list?", "options": ["<ul>", "<ol>", "<li>", "<list>"], "answerIndex": 0}, "q6": {"text": "What does CSS stand for?", "options": ["Cascading Style Sheets", "Computer Style Sheets", "Creative Style System", "Coded Style Syntax"], "answerIndex": 0}, "q7": {"text": "Which property is used to change the text color in CSS?", "options": ["color", "font-color", "text-color", "fgcolor"], "answerIndex": 0}, "q8": {"text": "How do you select an element with id \"main\" in CSS?", "options": ["#main", ".main", "main", "*main"], "answerIndex": 0}, "q9": {"text": "Which CSS property controls the spacing between lines of text?", "options": ["line-height", "text-spacing", "letter-spacing", "word-spacing"], "answerIndex": 0}, "q10": {"text": "Which property adds space inside an element's border?", "options": ["padding", "margin", "border-spacing", "gap"], "answerIndex": 0}, "q11": {"text": "How do you make a list that displays items with numbers?", "options": ["<ol>", "<ul>", "<li>", "<dl>"], "answerIndex": 0}, "q12": {"text": "Which HTML tag is used to embed JavaScript?", "options": ["<script>", "<js>", "<code>", "<javascript>"], "answerIndex": 0}, "q13": {"text": "Which CSS property is used to change the font size?", "options": ["font-size", "text-size", "fontsize", "font-style"], "answerIndex": 0}, "q14": {"text": "How can you make a comment in HTML?", "options": ["<!-- comment -->", "// comment", "/* comment */", "' comment"], "answerIndex": 0}, "q15": {"text": "Which attribute is used to open a link in a new tab/window?", "options": ["target", "href", "rel", "download"], "answerIndex": 0}, "q16": {"text": "What is the correct HTML element for inserting a line break?", "options": ["<br>", "<break>", "<lb>", "<newline>"], "answerIndex": 0}, "q17": {"text": "Which property is used to change the background color in CSS?", "options": ["background-color", "bgcolor", "color", "background"], "answerIndex": 0}, "q18": {"text": "Which HTML element defines the footer for a document or section?", "options": ["<footer>", "<bottom>", "<section-footer>", "<foot>"], "answerIndex": 0}, "q19": {"text": "In CSS, how do you make text bold?", "options": ["font-weight: bold;", "text-weight: bold;", "font-style: bold;", "font:bold;"], "answerIndex": 0}, "q20": {"text": "Which HTML attribute is used to specify inline CSS styles?", "options": ["style", "class", "styles", "css"], "answerIndex": 0}};
let questionList = Object.keys(questions).map(k => ( { id: k, ...questions[k] } ));
let index = 0;
let score = 0;
let answersLog = [];
let currentUser = null;
let timer = null;
let timeLeft = 600; // 10 minutes in seconds
let quizStarted = false;

qTotalEl.textContent = questionList.length;

// Start quiz (save user and start timer)
userForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const cls = classInput.value.trim();
  if(!name || !cls) return alert('Please enter name and class.');
  // Save user to /users
  const usersRef = ref(db, 'users');
  const newUserRef = push(usersRef);
  const userId = newUserRef.key;
  const payload = { name, class: cls, createdAt: Date.now() };
  await set(newUserRef, payload);
  currentUser = { ...payload, userId };
  // show quiz
  startCard.classList.add('hidden');
  quizCard.classList.remove('hidden');
  // start timer
  startTimer();
  quizStarted = true;
  renderQuestion();
});

function startTimer(){
  updateTimerDisplay();
  timer = setInterval(() => {
    timeLeft--;
    if(timeLeft <= 0){
      clearInterval(timer);
      timeLeft = 0;
      updateTimerDisplay();
      // Auto-submit
      finishQuiz();
      return;
    }
    updateTimerDisplay();
  }, 1000);
}

function updateTimerDisplay(){
  const mm = String(Math.floor(timeLeft / 60)).padStart(2,'0');
  const ss = String(timeLeft % 60).padStart(2,'0');
  timerEl.textContent = `Time Left: ${mm}:${ss}`;
}

// Render question (user cannot go back to change previous answers)
function renderQuestion() {
  const q = questionList[index];
  qIndexEl.textContent = index + 1;
  questionTextEl.textContent = q.text;
  optionsEl.innerHTML = '';
  feedbackEl.textContent = '';
  nextBtn.disabled = true;
  scoreEl.textContent = score;

  q.options.forEach((opt, i) => {
    const el = document.createElement('div');
    el.className = 'option';
    el.tabIndex = 0;
    el.innerHTML = `<strong style="width:24px;display:inline-block">${String.fromCharCode(65 + i)}</strong><div>${opt}</div>`;
    el.addEventListener('click', () => selectOption(i, el));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') selectOption(i, el); });
    optionsEl.appendChild(el);
  });
}

function selectOption(i, el) {
  const q = questionList[index];
  // Prevent changing after selection or revisiting
  if (optionsEl.querySelector('.option.disabled')) return;
  const isCorrect = i === q.answerIndex;
  if (isCorrect) score++;
  scoreEl.textContent = score;
  answersLog.push({ questionId: q.id, selected: i, correct: isCorrect, timestamp: Date.now() });
  // Disable options so user cannot change answer and cannot revisit
  Array.from(optionsEl.children).forEach((child, idx) => {
    child.classList.add('disabled');
    if (idx === i) child.classList.add('selected');
  });
  // No immediate feedback text; only enable Next
  nextBtn.disabled = false;
  nextBtn.textContent = (index === questionList.length -1) ? 'Finish' : 'Next';
}

// Next button
nextBtn.addEventListener('click', async () => {
  // If last question -> finish
  if (index === questionList.length - 1) {
    await finishQuiz();
    return;
  }
  index++;
  renderQuestion();
});

// Finish quiz: stop timer, show result, save to Firebase
async function finishQuiz() {
  if(timer) { clearInterval(timer); timer = null; }
  quizCard.classList.add('hidden');
  resultCard.classList.remove('hidden');
  finalScoreEl.textContent = score;
  finalTotalEl.textContent = questionList.length;
  userInfoEl.textContent = `${currentUser.name} — Class: ${currentUser.class}`;
  try {
    const resultsRef = ref(db, `results/${currentUser.userId}`);
    const newRef = push(resultsRef);
    const payload = {
      userId: currentUser.userId,
      name: currentUser.name,
      class: currentUser.class,
      quiz: 'HTML & CSS Quiz',
      score,
      total: questionList.length,
      answers: answersLog,
      finishedAt: Date.now()
    };
    await set(newRef, payload);
    console.log('Result saved');
  } catch (err) {
    console.error('Failed saving result', err);
  }
}

// Restart
restartBtn.addEventListener('click', () => {
  // reset state
  index = 0; score = 0; answersLog = [];
  timeLeft = 600;
  quizStarted = false;
  if(timer){ clearInterval(timer); timer = null; }
  nameInput.value = ''; classInput.value = '';
  resultCard.classList.add('hidden');
  startCard.classList.remove('hidden');
});
