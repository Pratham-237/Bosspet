
import { FocusTimer } from "./timer.js";

import {
    applyBossDamage,
    BOSS_MAX_HP,
    DAMAGE_PER_BLOCK
} from "./battle.js";

import { loadGame, saveGame } from "./storage.js";

// Load saved game data.
const game = loadGame();

// Get HTML elements.
const topicForm = document.getElementById("topicForm");
const topicInput = document.getElementById("topicInput");
const topicList = document.getElementById("topicList");

const bossName = document.getElementById("bossName");
const bossHpText = document.getElementById("bossHpText");
const bossHpFill = document.getElementById("bossHpFill");

const timerDisplay = document.getElementById("timerDisplay");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");

const sessionMessage = document.getElementById("sessionMessage");
const sessionStatus = document.getElementById("sessionStatus");

const petName = document.getElementById("petName");
const petLevel = document.getElementById("petLevel");
const petXp = document.getElementById("petXp");

// Get currently selected topic.
function getSelectedTopic() {
    return game.topics.find(
        topic => topic.id === game.selectedTopicId
    );
}

// Display all topics.
function renderTopics() {
    topicList.replaceChildren();

    game.topics.forEach(topic => {

        const button = document.createElement("button");

        button.type = "button";

        button.className =
            topic.id === game.selectedTopicId
                ? "topic-item active"
                : "topic-item";

        const name = document.createElement("span");
        name.textContent = topic.name;

        const health = document.createElement("small");

        health.textContent =
            topic.bossHp === 0
                ? "Defeated!"
                : `${topic.bossHp} HP left`;

        button.append(name, health);

        button.addEventListener("click", () => {

            game.selectedTopicId = topic.id;

            timer.reset();

            sessionMessage.textContent =
                "New topic selected. Ready for battle?";

            renderAll();

        });

        topicList.appendChild(button);
    });
}

// Display selected boss information.
function renderBattle() {

    const topic = getSelectedTopic();

    if (!topic) return;

    bossName.textContent = `${topic.name} Monster`;

    bossHpText.textContent =
        `${topic.bossHp} / ${BOSS_MAX_HP}`;

    bossHpFill.style.width =
        `${(topic.bossHp / BOSS_MAX_HP) * 100}%`;

}

// Display pet information.
function renderPet() {

    petName.textContent = game.pet.name;
    petLevel.textContent = game.pet.level;
    petXp.textContent = game.pet.xp;

}

// Display timer information.
function updateTimerUI(state) {

    const minutes = Math.floor(
        state.remainingSeconds / 60
    );

    const seconds = state.remainingSeconds % 60;

    timerDisplay.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    startBtn.disabled =
        state.isRunning || state.remainingSeconds === 0;

    pauseBtn.disabled = !state.isRunning;

    startBtn.textContent =
        state.elapsedSeconds > 0
            ? "Resume Focus"
            : "Start Focus";

    sessionStatus.textContent =
        state.isRunning
            ? "FOCUSING"
            : state.remainingSeconds === 0
                ? "COMPLETE"
                : state.elapsedSeconds > 0
                    ? "PAUSED"
                    : "READY";

    sessionStatus.className =
        state.isRunning
            ? "status status-live"
            : "status";

}

// Refresh the entire application.
function renderAll() {

    renderTopics();
    renderBattle();
    renderPet();

    saveGame(game);

}

// Create the focus timer.
const timer = new FocusTimer({

    durationSeconds: 25 * 60,

    blockSeconds: 5 * 60,

    // Update the countdown.
    onTick: (state) => {

        updateTimerUI(state);

    },

    // Attack the boss after every 5 focused minutes.
    onBlockComplete: () => {

        const topic = getSelectedTopic();

        if (!topic) return;

        if (topic.bossHp <= 0) {
            sessionMessage.textContent =
                "The boss has already been defeated!";
            return;
        }

        topic.bossHp = applyBossDamage(
            topic.bossHp,
            DAMAGE_PER_BLOCK
        );

        saveGame(game);

        renderBattle();
        renderTopics();

        sessionMessage.textContent =
            `Amazing! Your pet dealt ${DAMAGE_PER_BLOCK} damage!`;

        if (topic.bossHp === 0) {

            sessionMessage.textContent =
                `You defeated the ${topic.name} Monster!`;

        }

    },

    // When the full 25-minute session ends.
    onComplete: () => {

        sessionMessage.textContent =
            "25 minutes completed! Great focus!";

        sessionStatus.textContent = "COMPLETE";

    }

});

// Add a new syllabus topic.
topicForm.addEventListener("submit", (event) => {

    event.preventDefault();

    const topicName = topicInput.value.trim();

    if (!topicName) return;

    const newTopic = {

        id: `topic-${Date.now()}`,

        name: topicName,

        bossHp: BOSS_MAX_HP

    };

    game.topics.push(newTopic);

    game.selectedTopicId = newTopic.id;

    topicInput.value = "";

    timer.reset();

    sessionMessage.textContent =
        "Your new boss is waiting. Start studying!";

    renderAll();

});

// Start studying.
startBtn.addEventListener("click", () => {

    timer.start();

    sessionMessage.textContent =
        "Stay focused! Your pet is ready to attack.";

});

// Pause studying.
pauseBtn.addEventListener("click", () => {

    timer.pause();

    sessionMessage.textContent =
        "Session paused. Your progress is safe.";

});

// Reset timer.
resetBtn.addEventListener("click", () => {

    timer.reset();

    sessionMessage.textContent =
        "Timer reset. Previously earned boss damage is saved.";

});

// Make sure selected topic exists.
if (!getSelectedTopic() && game.topics.length > 0) {

    game.selectedTopicId = game.topics[0].id;

}

// Start with the correct display.
renderAll();

updateTimerUI(timer.getState());

console.log("BossPet successfully initialized!");
