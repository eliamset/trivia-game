document.addEventListener('DOMContentLoaded', async () => {
    // --- ELEMENTOS DEL DOM ---
    const startScreen = document.getElementById('start-screen');
    const gameScreen = document.getElementById('game-screen');
    const endScreen = document.getElementById('end-screen');
    const highscoreScreen = document.getElementById('highscore-screen');
    

    const startButton = document.getElementById('start-button');
    const playAgainButton = document.getElementById('play-again-button');
    const backToStartButton = document.getElementById('back-to-start-button');
    const highscoreNavButton = document.getElementById('highscore-nav-button');
    const backFromHsButton = document.getElementById('back-from-hs-button');

    const scoreText = document.getElementById('score');
    const highScoreText = document.getElementById('high-score');
    const livesContainer = document.getElementById('lives-container');
    const livesDisplay = document.getElementById('lives-display');
    const categoryText = document.getElementById('category');
    const difficultyText = document.getElementById('difficulty');
    const questionText = document.getElementById('question');
    const answerButtonsElement = document.getElementById('answer-buttons');
    const bonusIndicator = document.getElementById('bonus-indicator');
    
    const endMessage = document.getElementById('end-message');
    const saveScoreForm = document.getElementById('save-score-form');
    const usernameInput = document.getElementById('username-input');
    const endHighScoreText = document.getElementById('end-highscore-text');
    const highscoreList = document.getElementById('highscore-list');

    const playerNameInput = document.getElementById('player-name');
    const gameModeSelect = document.getElementById('game-mode-select');
    const categorySelect = document.getElementById('category-select');
    const difficultySelect = document.getElementById('difficulty-select');

    const timerText = document.getElementById('timer-text');
    const progressBarFull = document.getElementById('progress-bar-full');
    const gameTimerText = document.getElementById('game-timer-text');

    // --- COMODINES Y MODALES ---
    const lifeline5050Button = document.getElementById('lifeline-5050');
    const lifelineAudienceButton = document.getElementById('lifeline-audience');
    const lifelineSkipButton = document.getElementById('lifeline-skip');
    const audiencePollModal = document.getElementById('audience-poll-modal');
    const pollChart = document.getElementById('poll-chart');

    // --- ELEMENTOS DE AUDIO ---
    const correctSound = document.getElementById('correct-sound');
    const wrongSound = document.getElementById('wrong-sound');
    const endSound = document.getElementById('end-sound');


    localStorage.clear();
    

    // --- CONSTANTES Y ESTADO DEL JUEGO ---
const HIGH_SCORES_KEY = 'triviaHighScores';
const INITIAL_LIVES = 3;
const TIME_ATTACK_DURATION = 120; // 2 minutos en segundos
const TIME_PER_QUESTION = 15; // segundos
let allQuestions = [];
let shuffledQuestions, currentQuestionIndex;
let score;
let currentPlayerName;
let lives;
let correctStreak;
let isNextQuestionBonus;
let gameMode;
let is5050Used, isSkipUsed, isAudienceUsed;
let gameTimerInterval;
let timerInterval;
let timeLeft;

// --- GESTIÓN DE RÉCORDS ---
// Recuperar récords
function getHighScores() {
    return JSON.parse(localStorage.getItem(HIGH_SCORES_KEY)) || [];
}

// Guardar un nuevo récord
function saveHighScore(name, score) {
    if (!name || typeof score !== "number" || isNaN(score) || score <= 0) {
        return; // no guardar si los datos son inválidos
    }

    const highScores = getHighScores();
    const newEntry = { name, score };

    highScores.push(newEntry);
    highScores.sort((a, b) => b.score - a.score); // Ordenar de mayor a menor
    const top5 = highScores.slice(0, 5); // Mantener solo los mejores 5

    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(top5));
}

// Mostrar récords en la tabla
function showHighScores() {
    const highScores = getHighScores();
    highscoreList.innerHTML = "";

    highScores.forEach((entry, index) => {
        const li = document.createElement("li");
        li.innerHTML = `<span>${index + 1}. ${entry.name}</span> <span class="score">${entry.score}</span>`;
        highscoreList.appendChild(li);
    });
}


    

    // --- MANEJO DE RÉCORDS ---
    function getHighScores() {
        const scoresJSON = localStorage.getItem(HIGH_SCORES_KEY);
        return scoresJSON ? JSON.parse(scoresJSON) : [];
    }

    function saveHighScore(name, newScore) {
        if (newScore <= 0 || !name) return;
        const highScores = getHighScores();
        const newEntry = { name, score: newScore };

        highScores.push(newEntry);
        highScores.sort((a, b) => b.score - a.score); // Ordenar de mayor a menor
        const top5 = highScores.slice(0, 5); // Mantener solo el Top 5
        localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(top5));
    }

    function getTopScore() {
        const highScores = getHighScores();
        return highScores.length > 0 ? highScores[0].score : 0;
    }

    function playSound(sound) {
        sound.currentTime = 0;
        sound.play().catch(error => console.log("La interacción del usuario es necesaria para reproducir audio."));
    }

    // --- CARGAR PREGUNTAS DESDE JSON ---
    // Función para decodificar entidades HTML (ej. &quot; -> ")
    function decodeHtml(html) {
        const txt = document.createElement("textarea");
        txt.innerHTML = html;
        return txt.value;
    }

    async function loadQuestions(category, difficulty, amount) {
        let apiUrl = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
        if (category) {
            apiUrl += `&category=${category}`;
        }
        if (difficulty) {
            apiUrl += `&difficulty=${difficulty}`;
        }

        // La API a veces devuelve menos preguntas de las solicitadas si no tiene suficientes para los criterios.
        // Para el modo contrarreloj, pedimos el máximo (50) para tener un buen colchón.
        // Para el modo clásico, pedimos 10.

        try {
            const response = await fetch(apiUrl);
            const data = await response.json();
            
            // Transformar los datos de la API a nuestro formato
            allQuestions = data.results.map(apiQuestion => {
                const formattedQuestion = {
                    category: decodeHtml(apiQuestion.category),
                    difficulty: apiQuestion.difficulty,
                    // Mapeo de categorías para el fondo
                    categoryClass: getCategoryClass(apiQuestion.category),
                    question: decodeHtml(apiQuestion.question),
                };

                const answerChoices = [...apiQuestion.incorrect_answers];
                formattedQuestion.answers = answerChoices.map(answer => ({ text: decodeHtml(answer), correct: false }));
                
                const correctIndex = Math.floor(Math.random() * 4);
                formattedQuestion.answers.splice(correctIndex, 0, { text: decodeHtml(apiQuestion.correct_answer), correct: true });

                return formattedQuestion;
            });
            return true; // Indicar que las preguntas se cargaron
        } catch (error) {
            console.error("No se pudieron cargar las preguntas:", error);
            alert("Could not load questions. Check your connection or try again later.");
            return false; // Indicar que hubo un error
        }
    }

    async function loadCategories() {
        try {
            const response = await fetch('https://opentdb.com/api_category.php');
            const data = await response.json();
            data.trivia_categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.innerText = category.name;
                categorySelect.appendChild(option);
            });
        } catch (error) {
            console.error("No se pudieron cargar las categorías:", error);
        }
    }

    function getCategoryClass(categoryName) {
        const mapping = {
            "Sports": "bg-sports",
            "History": "bg-history",
            "Science & Nature": "bg-science",
            "Science: Computers": "bg-science",
            "Geography": "bg-geography",
            "Entertainment: Film": "bg-entertainment",
            "Entertainment: Music": "bg-entertainment",
            "Art": "bg-art"
        };
        return mapping[categoryName] || ''; // Devuelve una clase o un string vacío
    }

    // --- EVENT LISTENERS ---
    startButton.addEventListener('click', startGame); // Inicia el juego
    playAgainButton.addEventListener('click', showStartScreen); // Vuelve al inicio
    backToStartButton.addEventListener('click', showStartScreen);
    highscoreNavButton.addEventListener('click', showHighscoreScreen);
    backFromHsButton.addEventListener('click', showStartScreen);

    saveScoreForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const playerName = usernameInput.value.trim();
    if (!playerName) return;

    saveHighScore(playerName, score);
    saveScoreForm.classList.add('hidden');
    endMessage.innerHTML = `High Score Saved!`;

    // 🔥 Actualizar texto de mejor puntuación en la pantalla final
    endHighScoreText.innerText = `Best Score: ${getTopScore()}`;

    // 🔥 Refrescar la tabla de récords inmediatamente
    const highScores = getHighScores();
    highscoreList.innerHTML = '';
    highScores.forEach((entry, index) => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${index + 1}. ${entry.name}</span> <span class="score">${entry.score}</span>`;
        highscoreList.appendChild(li);
    });
});

    
    lifeline5050Button.addEventListener('click', useLifeline5050);
    lifelineAudienceButton.addEventListener('click', useLifelineAudience);
    lifelineSkipButton.addEventListener('click', useLifelineSkip);

    // --- INICIALIZACIÓN ---
    await loadCategories();

    // --- FUNCIONES PRINCIPALES ---
    async function startGame() {
        gameMode = gameModeSelect.value;
        const selectedCategory = categorySelect.value;
        const selectedDifficulty = difficultySelect.value;
        currentPlayerName = playerNameInput.value.trim() || 'Anonymous';

        const questionAmount = gameMode === 'timeAttack' ? 50 : 10;

        // Mostrar un indicador de carga
        startButton.disabled = true;
        startButton.innerText = "Loading...";

        const questionsLoaded = await loadQuestions(selectedCategory, selectedDifficulty, questionAmount);

        startButton.disabled = false;
        startButton.innerText = "Start Playing!";

        if (!questionsLoaded || allQuestions.length === 0) {
            alert("No questions found for the current selection. Please try another category or difficulty.");
            return;
        }

        // Resetear estado
        score = 0;
        is5050Used = false;
        isSkipUsed = false;
        isAudienceUsed = false;
        correctStreak = 0;
        isNextQuestionBonus = false;
        shuffledQuestions = allQuestions.sort(() => Math.random() - 0.5);
        currentQuestionIndex = 0;

        // Actualizar UI
        const topScore = getTopScore();
        highScoreText.innerText = topScore;
        scoreText.innerText = score;
        // Resetear comodines
        lifeline5050Button.disabled = false;
        lifelineAudienceButton.disabled = false;
        lifelineSkipButton.disabled = false;
        saveScoreForm.classList.add('hidden');

        // Cambiar de pantalla
        startScreen.classList.remove('active');
        endScreen.classList.remove('active');
        highscoreScreen.classList.remove('active');
        gameScreen.classList.add('active');

        if (gameMode === 'timeAttack') {
            livesContainer.classList.add('hidden'); // Ocultar vidas en contrarreloj
            startGameTimer();
        } else {
            lives = INITIAL_LIVES;
            updateLivesDisplay();
            livesContainer.classList.remove('hidden'); // Mostrar vidas en clásico
            gameTimerText.innerText = '--:--';
        }

        setNextQuestion();
    }

    function setNextQuestion() {
        resetState();
        startQuestionTimer();
        // En modo clásico, el juego termina si se acaban las preguntas. En contrarreloj, el tiempo manda.
        if (currentQuestionIndex < shuffledQuestions.length) { 
            showQuestion(shuffledQuestions[currentQuestionIndex]);
        } else {
            endGame();
        }
    }

    function showQuestion(questionData) {
        // Cambiar fondo según categoría
        document.body.className = ''; // Limpiar clases anteriores
        if (questionData.categoryClass) {
            document.body.classList.add(questionData.categoryClass);
        }

        // Mostrar indicador de bonus si aplica
        isNextQuestionBonus ? bonusIndicator.classList.remove('hidden') : bonusIndicator.classList.add('hidden');

        // Actualizar HUD
        categoryText.innerText = questionData.category;
        difficultyText.innerText = questionData.difficulty;
        questionText.innerText = questionData.question;

        // Crear botones de respuesta con etiquetas A, B, C, D
        questionData.answers.forEach((answer, index) => {
            const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
            const button = document.createElement('button');
            button.innerText = answer.text;
            button.classList.add('btn', 'hidden'); // Oculto para animar la entrada
            if (answer.correct) {
                button.dataset.correct = answer.correct;
            }
            button.addEventListener('click', selectAnswer);
            button.dataset.option = optionLetter;
            answerButtonsElement.appendChild(button);

            // Aplicar animación con un pequeño retraso
            setTimeout(() => {
                button.classList.remove('hidden');
                button.classList.add('animate-in');
            }, index * 100);
        });
    }

    function resetState() {
        clearInterval(gameTimerInterval);
        clearInterval(timerInterval);
        bonusIndicator.classList.add('hidden');
        document.body.className = ''; // Limpiar clase de fondo
        while (answerButtonsElement.firstChild) {
            answerButtonsElement.removeChild(answerButtonsElement.firstChild);
        }
    }

    function selectAnswer(e) {
        clearInterval(timerInterval); // Detener el temporizador al responder
        const selectedButton = e.target;
        const correct = selectedButton.dataset.correct === "true";

        let pointsGained = calculatePoints(shuffledQuestions[currentQuestionIndex].difficulty);

        // Aplicar bonus si corresponde
        if (isNextQuestionBonus) {
            pointsGained *= 2;
        }

        // Actualizar puntuación
        if (correct) {
            playSound(correctSound);
            score += pointsGained;
            scoreText.innerText = score;
            correctStreak++;
            // La *siguiente* pregunta será bonus si la racha es múltiplo de 3
            isNextQuestionBonus = correctStreak > 0 && correctStreak % 3 === 0;
        } else {
            playSound(wrongSound);
            correctStreak = 0; // Romper la racha
            isNextQuestionBonus = false;
            if (gameMode === 'classic') {
                lives--;
                updateLivesDisplay();
                if (lives <= 0) { endGame(); return; }
            }
        }

        // Feedback visual
        setStatusClass(selectedButton, correct);
        Array.from(answerButtonsElement.children).forEach(button => {
            if (button.dataset.correct === "true") {
                setStatusClass(button, true);
            }
            button.disabled = true; // Deshabilitar botones después de responder
        });

        // Ir a la siguiente pregunta después de un momento
        setTimeout(() => {
            currentQuestionIndex++;
            setNextQuestion();
        }, 1500);
    }

    function handleTimeUp() {
        playSound(wrongSound);
        correctStreak = 0; // Romper la racha
        isNextQuestionBonus = false;
        if (gameMode === 'classic') {
            lives--;
            updateLivesDisplay();
            if (lives <= 0) { endGame(); return; }
        }
        // Marcar como incorrecta
        Array.from(answerButtonsElement.children).forEach(button => {
            if (button.dataset.correct === "true") {
                setStatusClass(button, true); // Mostrar la correcta
            }
            button.disabled = true;
        });

        setTimeout(() => {
            currentQuestionIndex++;
            setNextQuestion();
        }, 1500);
    }

    function setStatusClass(element, correct) {
        clearStatusClass(element);
        if (correct) {
            element.classList.add('correct');
        } else {
            element.classList.add('wrong');
        }
    }

    function clearStatusClass(element) {
        element.classList.remove('correct');
        element.classList.remove('wrong');
    }

    function calculatePoints(difficulty) {
    switch (difficulty.toLowerCase()) {
        case 'easy':
            return 10;
        case 'medium':
            return 20;
        case 'hard':
            return 30;
        default:
            return 10;
    }
}


    function endGame() {
        clearInterval(gameTimerInterval);
        gameScreen.classList.remove('active');
        endScreen.classList.add('active');
        playSound(endSound);
        
        const highScores = getHighScores();
        // Determina si el puntaje actual califica para el Top 5.
        const qualifiesForHighScore = score > 0 && (highScores.length < 5 || score > highScores[highScores.length - 1].score);

        if (qualifiesForHighScore) {
            endMessage.innerHTML = `You made it to the Top 5! 🏆`;
            saveScoreForm.classList.remove('hidden');
            usernameInput.value = currentPlayerName;
        } else {
            endMessage.innerHTML = `Your final score is: <span id="final-score">${score}</span>`;
        }
        endHighScoreText.innerText = `Best Score: ${getTopScore()}`;
    }



    function showStartScreen() {
        clearInterval(gameTimerInterval);
        clearInterval(timerInterval); // Asegurarse de que el timer se detenga si volvemos del juego
        gameScreen.classList.remove('active');
        highscoreScreen.classList.remove('active');
        startScreen.classList.add('active');
    }

    function showHighscoreScreen() {
        const highScores = getHighScores();
        highscoreList.innerHTML = '';
        if (highScores.length === 0) {
            highscoreList.innerHTML = '<li>No high scores yet. Be the first!</li>';
        } else {
            highScores.forEach((entry, index) => {
                const li = document.createElement('li');
                li.innerHTML = `<span>${index + 1}. ${entry.name}</span> <span class="score">${entry.score}</span>`;
                highscoreList.appendChild(li);
            });
        }
        startScreen.classList.remove('active');
        highscoreScreen.classList.add('active');
    }

    function updateLivesDisplay() {
        livesDisplay.innerHTML = '';
        for (let i = 0; i < INITIAL_LIVES; i++) {
            const heart = document.createElement('i');
            heart.classList.add('fas', 'fa-heart', 'life-heart');
            if (i >= lives) {
                heart.classList.add('lost');
            }
            livesDisplay.appendChild(heart);
        }
    }

    // --- LÓGICA DE TEMPORIZADORES ---
    function startGameTimer() {
        let totalTime = TIME_ATTACK_DURATION;
        gameTimerInterval = setInterval(() => {
            totalTime--;
            const minutes = Math.floor(totalTime / 60);
            const seconds = totalTime % 60;
            gameTimerText.innerText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

            if (totalTime <= 0) {
                endGame();
            }
        }, 1000);
    }

    function startQuestionTimer() {
        // Renombrada de startTimer a startQuestionTimer para mayor claridad
        timeLeft = TIME_PER_QUESTION;
        timerText.innerText = timeLeft;
        progressBarFull.style.width = '100%';

        timerInterval = setInterval(() => {
            timeLeft--;
            timerText.innerText = timeLeft;
            progressBarFull.style.width = `${(timeLeft / TIME_PER_QUESTION) * 100}%`;
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                handleTimeUp();
            }
        }, 1000);
    }

    // --- LÓGICA DE COMODINES ---

    function useLifeline5050() {
        if (is5050Used) return;
        is5050Used = true;
        lifeline5050Button.disabled = true;

        const correctButton = Array.from(answerButtonsElement.children).find(button => button.dataset.correct === "true");
        
        const incorrectButtons = Array.from(answerButtonsElement.children).filter(button => button.dataset.correct !== "true");

        // Barajar los botones incorrectos y ocultar dos de ellos
        incorrectButtons.sort(() => Math.random() - 0.5);
        
        let buttonsToHide = 0;
        for(let i = 0; i < incorrectButtons.length; i++) {
            if(buttonsToHide < 2) {
                incorrectButtons[i].style.display = 'none';
                buttonsToHide++;
            }
        }
    }

    function useLifelineAudience() {
        if (isAudienceUsed) return;
        isAudienceUsed = true;
        lifelineAudienceButton.disabled = true;

        const buttons = Array.from(answerButtonsElement.children);
        const correctButton = buttons.find(button => button.dataset.correct === "true");

        // Generar porcentajes falsos
        let percentages = [];
        let remaining = 100;

        // La respuesta correcta obtiene entre 40% y 70%
        const correctPercentage = Math.floor(Math.random() * 31) + 40;
        percentages.push(correctPercentage);
        remaining -= correctPercentage;

        // Distribuir el resto entre las incorrectas
        for (let i = 0; i < 2; i++) {
            const randomPercentage = Math.floor(Math.random() * (remaining + 1));
            percentages.push(randomPercentage);
            remaining -= randomPercentage;
        }
        percentages.push(remaining); // La última incorrecta se queda con lo que sobre
        percentages.sort(() => Math.random() - 0.5); // Barajar para que no siempre sea el mismo orden

        pollChart.innerHTML = ''; // Limpiar gráfico anterior
        buttons.forEach(button => {
            const isCorrect = button.dataset.correct === "true";
            const percentage = isCorrect ? Math.max(...percentages) : percentages.pop();

            pollChart.innerHTML += `
                <div class="poll-bar-container">
                    <div class="poll-bar" style="height: ${percentage}%;"></div>
                    <div class="poll-label">${button.dataset.option}</div>
                </div>`;
        });

        audiencePollModal.classList.remove('hidden');
        setTimeout(() => audiencePollModal.classList.add('hidden'), 4000);
    }

    function useLifelineSkip() {
        if (isSkipUsed) return;
        isSkipUsed = true;
        lifelineSkipButton.disabled = true;

        clearInterval(timerInterval);
        // Simplemente pasa a la siguiente pregunta
        currentQuestionIndex++;
        setNextQuestion();
    }

});