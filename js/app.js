
import { FocusTimer, BreakTimer } from "./timer.js";

import {
    applyBossDamage,
    BOSS_MAX_HP,
    DAMAGE_PER_BLOCK
} from "./battle.js";

import { loadGame, saveGame } from "./storage.js";

import {
    initializeAudio,
    playAttackSound,
    playVictorySound,
    playLevelUpSound,
    playSoundTest,
    isSoundEnabled,
    toggleSound
} from "./sounds.js";

const game = loadGame();

game.pet.name ||= "Spark";
game.pet.level ??= 1;
game.pet.xp ??= 0;

game.stats ??= {
    sessionsCompleted: 0,
    focusMinutes: 0,
    bossesDefeated: 0,
    totalXp: game.pet.xp
};

game.streak ??= {
    current: 0,
    longest: 0,
    lastStudyDate: null
};

game.achievements ??= {};

const DEFAULT_ACHIEVEMENTS = {
    firstBlood: false,
    dedicatedLearner: false,
    consistencyKing: false,
    evolutionMaster: false,
    bossSlayer: false
};

for (const key of Object.keys(DEFAULT_ACHIEVEMENTS)) {
    game.achievements[key] ??= false;
}

game.dailyQuests ??= {
    date: null,
    sessions: 0,
    damage: 0,
    xp: 0,
    claimed: {
        sessions: false,
        damage: false,
        xp: false
    }
};

game.dailyQuests.claimed ??= {};

for (const key of ["sessions", "damage", "xp"]) {
    game.dailyQuests.claimed[key] =
        game.dailyQuests.claimed[key] === true;
}

// HTML elements
const topicForm = document.getElementById("topicForm");
const topicInput = document.getElementById("topicInput");
const topicList = document.getElementById("topicList");

const bossName = document.getElementById("bossName");
const bossHpText = document.getElementById("bossHpText");
const bossHpFill = document.getElementById("bossHpFill");
const bossAvatar = document.getElementById("bossAvatar");

const timerDisplay = document.getElementById("timerDisplay");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resetBtn = document.getElementById("resetBtn");

const sessionMessage = document.getElementById("sessionMessage");
const sessionStatus = document.getElementById("sessionStatus");

const petName = document.getElementById("petName");
const petLevel = document.getElementById("petLevel");
const petXp = document.getElementById("petXp");

const petAvatar = document.getElementById("petAvatar");
const battlePetAvatar = document.getElementById("battlePetAvatar");
const battlePetName = document.getElementById("battlePetName");
const petEvolution = document.getElementById("petEvolution");

const sessionsCompleted = document.getElementById("sessionsCompleted");
const focusMinutes = document.getElementById("focusMinutes");
const bossesDefeated = document.getElementById("bossesDefeated");
const totalXp = document.getElementById("totalXp");

const currentStreak = document.getElementById("currentStreak");
const longestStreak = document.getElementById("longestStreak");
const lastStudyDate = document.getElementById("lastStudyDate");

const soundToggleBtn = document.getElementById("soundToggleBtn");
const testSoundBtn = document.getElementById("testSoundBtn");

// Trigger CSS animation again.

function triggerAnimation(element, className) {
    if (!element) return;

    element.classList.remove(className);

    void element.offsetWidth;

    element.classList.add(className);

    if (className === "boss-defeated") return;

    element.addEventListener("animationend", () => {
        element.classList.remove(className);
    }, { once: true });
}


// Create break dashboard.
const breakPanel = document.createElement("div");

breakPanel.className = "break-panel";
breakPanel.hidden = true;

breakPanel.innerHTML = `
    <h3>☕ Spark's Rest Time!</h3>
    <p>Take a short break and recharge.</p>

    <div id="breakTimerDisplay" class="break-timer-display">
        05:00
    </div>

    <p id="breakMessage">Your pet is recovering!</p>

    <div class="break-actions">
        <button id="skipBreakBtn" type="button" class="button secondary">
            Skip Break
        </button>

        <button id="studyAgainBtn" type="button" class="button primary" hidden>
            Start Studying Again
        </button>
    </div>
`;

timerDisplay.parentElement.after(breakPanel);

const breakTimerDisplay = breakPanel.querySelector("#breakTimerDisplay");
const breakMessage = breakPanel.querySelector("#breakMessage");
const skipBreakBtn = breakPanel.querySelector("#skipBreakBtn");
const studyAgainBtn = breakPanel.querySelector("#studyAgainBtn");

// =====================================
// BOSS COLLECTION
// =====================================

const collectionPanel = document.createElement("section");
collectionPanel.className = "panel";

collectionPanel.innerHTML = `
    <h2>🏆 Boss Collection</h2>
    <p id="collectionCount">0 bosses defeated</p>
    <div id="bossCollectionList" class="topic-list"></div>
`;

topicList.parentElement.after(collectionPanel);

const collectionCount =
    collectionPanel.querySelector("#collectionCount");

const bossCollectionList =
    collectionPanel.querySelector("#bossCollectionList");

function renderBossCollection() {
    const defeatedBosses = game.topics.filter(
        topic => topic.bossHp <= 0
    );

    collectionCount.textContent =
        `${defeatedBosses.length} / ${game.topics.length} bosses defeated`;

    bossCollectionList.replaceChildren();

    if (defeatedBosses.length === 0) {
        const emptyMessage = document.createElement("p");

        emptyMessage.className = "helper";
        emptyMessage.textContent =
            "No bosses defeated yet. Start studying and build your collection! ⚔️";

        bossCollectionList.appendChild(emptyMessage);
        return;
    }

    defeatedBosses.forEach((topic, index) => {
        const card = document.createElement("div");

        card.className = "topic-item";

        const name = document.createElement("span");
        name.textContent = `🏆 ${topic.name}`;

        const status = document.createElement("small");
        status.textContent = `Defeated #${index + 1}`;

        card.append(name, status);
        bossCollectionList.appendChild(card);
    });
}

// =====================================
// ACHIEVEMENT SYSTEM
// =====================================

const achievementDefinitions = [
    {
        id: "firstBlood",
        icon: "🥇",
        name: "First Blood",
        description: "Defeat your first boss."
    },
    {
        id: "dedicatedLearner",
        icon: "📚",
        name: "Dedicated Learner",
        description: "Complete 5 focus sessions."
    },
    {
        id: "consistencyKing",
        icon: "🔥",
        name: "Consistency King",
        description: "Reach a 3-day study streak."
    },
    {
        id: "evolutionMaster",
        icon: "🐉",
        name: "Evolution Master",
        description: "Evolve Spark into Dragon Form at Level 5."
    },
    {
        id: "bossSlayer",
        icon: "🏆",
        name: "Boss Slayer",
        description: "Defeat 5 different bosses."
    }
];

const achievementPanel = document.createElement("section");
achievementPanel.className = "panel";

achievementPanel.innerHTML = `
    <h2>🏅 Achievements</h2>
    <p id="achievementCount">0 / 5 achievements unlocked</p>
    <p id="achievementMessage" class="helper">
        Complete challenges to earn achievements!
    </p>
    <div id="achievementList" class="topic-list"></div>
`;

collectionPanel.after(achievementPanel);

const achievementCount =
    achievementPanel.querySelector("#achievementCount");

const achievementMessage =
    achievementPanel.querySelector("#achievementMessage");

const achievementList =
    achievementPanel.querySelector("#achievementList");

// Achievement unlock popup.
const achievementPopup = document.createElement("div");

achievementPopup.className = "achievement-popup";
achievementPopup.setAttribute("role", "status");
achievementPopup.setAttribute("aria-live", "polite");
achievementPopup.hidden = true;

achievementPopup.innerHTML = `
    <div class="achievement-popup-icon">🏆</div>
    <div class="achievement-popup-content">
        <strong>Achievement Unlocked!</strong>
        <span id="achievementPopupName"></span>
        <small id="achievementPopupDescription"></small>
    </div>
`;

document.body.appendChild(achievementPopup);

const achievementPopupName =
    achievementPopup.querySelector("#achievementPopupName");

const achievementPopupDescription =
    achievementPopup.querySelector("#achievementPopupDescription");

let achievementPopupTimeout;
let isAchievementPopupVisible = false;
const achievementQueue = [];

function showNextAchievementPopup() {
    if (
        isAchievementPopupVisible ||
        achievementQueue.length === 0
    ) {
        return;
    }

    const achievement = achievementQueue.shift();

    isAchievementPopupVisible = true;

    achievementPopupName.textContent = achievement.name;
    achievementPopupDescription.textContent = achievement.description;

    achievementPopup.hidden = false;

    requestAnimationFrame(() => {
        achievementPopup.classList.add("show");
    });

    achievementPopupTimeout = setTimeout(() => {
        achievementPopup.classList.remove("show");

        setTimeout(() => {
            achievementPopup.hidden = true;
            isAchievementPopupVisible = false;

            showNextAchievementPopup();
        }, 350);

    }, 3500);
}

function renderAchievements() {
    achievementList.replaceChildren();

    const unlockedCount = achievementDefinitions.filter(
        achievement => game.achievements[achievement.id]
    ).length;

    achievementCount.textContent =
        `${unlockedCount} / ${achievementDefinitions.length} achievements unlocked`;

    achievementDefinitions.forEach(achievement => {
        const unlocked = game.achievements[achievement.id];

        const card = document.createElement("div");

        card.className = unlocked
            ? "topic-item active"
            : "topic-item";

        const details = document.createElement("span");

        details.textContent = unlocked
            ? `${achievement.icon} ${achievement.name}`
            : `🔒 ${achievement.name}`;

        const status = document.createElement("small");

        status.textContent = unlocked
            ? "Unlocked!"
            : achievement.description;

        card.append(details, status);
        achievementList.appendChild(card);
    });
}

function unlockAchievements() {
    const conditions = {
        firstBlood: game.stats.bossesDefeated >= 1,
        dedicatedLearner: game.stats.sessionsCompleted >= 5,
        consistencyKing: game.streak.current >= 3,
        evolutionMaster: game.pet.level >= 5,
        bossSlayer: game.stats.bossesDefeated >= 5
    };

    const newlyUnlocked = [];

    for (const achievement of achievementDefinitions) {
        const id = achievement.id;

        if (!game.achievements[id] && conditions[id]) {
            game.achievements[id] = true;
            newlyUnlocked.push(achievement);
        }
    }

    if (newlyUnlocked.length > 0) {
        const names = newlyUnlocked.map(
            achievement => `${achievement.icon} ${achievement.name}`
        );

        achievementMessage.textContent =
            `🎉 Achievement unlocked: ${names.join(", ")}!`;

        achievementQueue.push(...newlyUnlocked);

        showNextAchievementPopup();

        saveGame(game);
        renderAchievements();
    }
}

// =====================================
// DAILY QUEST SYSTEM
// =====================================

const dailyQuestDefinitions = [
    {
        id: "sessions",
        icon: "📚",
        name: "Study Session",
        description: "Complete 1 focus session.",
        goal: 1,
        reward: 25
    },
    {
        id: "damage",
        icon: "⚔️",
        name: "Boss Hunter",
        description: "Deal 30 total damage to bosses.",
        goal: 30,
        reward: 25
    },
    {
        id: "xp",
        icon: "⭐",
        name: "XP Hunter",
        description: "Earn 50 XP.",
        goal: 50,
        reward: 25
    }
];

const dailyQuestPanel = document.createElement("section");
dailyQuestPanel.className = "panel";

dailyQuestPanel.innerHTML = `
    <h2>🎯 Daily Quests</h2>
    <p id="dailyQuestDate" class="helper"></p>
    <p id="dailyQuestCount">0 / 3 quests completed</p>
    <div id="dailyQuestList" class="topic-list"></div>
    <p id="dailyQuestMessage" class="helper">
        Complete daily missions to earn bonus XP!
    </p>
`;

achievementPanel.after(dailyQuestPanel);

const dailyQuestDate =
    dailyQuestPanel.querySelector("#dailyQuestDate");

const dailyQuestCount =
    dailyQuestPanel.querySelector("#dailyQuestCount");

const dailyQuestList =
    dailyQuestPanel.querySelector("#dailyQuestList");

const dailyQuestMessage =
    dailyQuestPanel.querySelector("#dailyQuestMessage");

function ensureDailyQuestDate() {
    const today = getTodayDate();

    if (game.dailyQuests.date !== today) {
        game.dailyQuests.date = today;

        game.dailyQuests.sessions = 0;
        game.dailyQuests.damage = 0;
        game.dailyQuests.xp = 0;

        game.dailyQuests.claimed = {
            sessions: false,
            damage: false,
            xp: false
        };

        saveGame(game);
    }
}

function renderDailyQuests() {
    ensureDailyQuestDate();

    dailyQuestList.replaceChildren();

    const completedCount = dailyQuestDefinitions.filter(
        quest => game.dailyQuests.claimed[quest.id]
    ).length;

    dailyQuestCount.textContent =
        `${completedCount} / ${dailyQuestDefinitions.length} quests completed`;

    dailyQuestDate.textContent =
        `📅 ${new Date().toLocaleDateString(undefined, {
            weekday: "long",
            day: "numeric",
            month: "long"
        })}`;

    dailyQuestDefinitions.forEach(quest => {
        const progress = Math.min(
            game.dailyQuests[quest.id],
            quest.goal
        );

        const completed = game.dailyQuests.claimed[quest.id];

        const card = document.createElement("div");
        card.className = completed
            ? "topic-item active"
            : "topic-item";

        card.style.cursor = "default";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.alignItems = "stretch";
        card.style.gap = "10px";

        const heading = document.createElement("span");
        heading.textContent =
            `${quest.icon} ${quest.name}`;

        heading.style.fontWeight = "900";

        const description = document.createElement("small");
        description.textContent = quest.description;

        const progressText = document.createElement("small");
        progressText.textContent = completed
            ? "✅ Completed!"
            : `${progress} / ${quest.goal} progress`;

        const progressTrack = document.createElement("div");

        progressTrack.style.width = "100%";
        progressTrack.style.height = "9px";
        progressTrack.style.background = "rgba(255,255,255,0.10)";
        progressTrack.style.borderRadius = "20px";
        progressTrack.style.overflow = "hidden";

        const progressFill = document.createElement("div");

        progressFill.style.height = "100%";
        progressFill.style.width =
            `${(progress / quest.goal) * 100}%`;

        progressFill.style.background = completed
            ? "var(--green)"
            : "var(--purple)";

        progressFill.style.borderRadius = "20px";
        progressFill.style.transition = "width 0.3s ease";

        progressTrack.appendChild(progressFill);

        const reward = document.createElement("small");

        reward.textContent = completed
            ? "🎁 +25 XP claimed"
            : `🎁 Reward: +${quest.reward} XP`;

        card.append(
            heading,
            description,
            progressText,
            progressTrack,
            reward
        );

        dailyQuestList.appendChild(card);
    });

    if (completedCount === dailyQuestDefinitions.length) {
        dailyQuestMessage.textContent =
            "🏆 All daily quests completed! Amazing work!";
    } else {
        dailyQuestMessage.textContent =
            "Complete your missions to earn up to 75 bonus XP today!";
    }
}

function updateDailyQuestProgress(questId, amount) {
    ensureDailyQuestDate();

    const quest = dailyQuestDefinitions.find(
        item => item.id === questId
    );

    if (!quest || game.dailyQuests.claimed[questId]) {
        return;
    }

    game.dailyQuests[questId] = Math.min(
        quest.goal,
        game.dailyQuests[questId] + amount
    );

    if (game.dailyQuests[questId] >= quest.goal) {
        game.dailyQuests.claimed[questId] = true;

        dailyQuestMessage.textContent =
            `🎉 ${quest.name} completed! +${quest.reward} bonus XP!`;

        // Quest rewards do not count towards the XP quest itself.
        awardXp(quest.reward, false);
    }

    renderDailyQuests();
    saveGame(game);
}

// =====================================
// SOUND SYSTEM
// =====================================

function updateSoundButton() {
    const enabled = isSoundEnabled();

    soundToggleBtn.textContent = enabled
        ? "🔊 Sound ON"
        : "🔇 Sound OFF";

    soundToggleBtn.setAttribute("aria-pressed", String(enabled));
}

updateSoundButton();

soundToggleBtn.addEventListener("click", () => {
    const enabled = toggleSound();

    updateSoundButton();

    if (enabled) {
        initializeAudio();
        sessionMessage.textContent = "🔊 Sound enabled!";
    } else {
        sessionMessage.textContent = "🔇 Sound muted.";
    }
});

testSoundBtn.addEventListener("click", async () => {
    if (!isSoundEnabled()) {
        sessionMessage.textContent =
            "Turn Sound ON first to test the sounds.";
        return;
    }

    testSoundBtn.disabled = true;
    testSoundBtn.textContent = "🔊 Playing...";

    try {
        await playSoundTest();

        sessionMessage.textContent =
            "🎵 Sound test played! Did you hear the effects?";
    } catch (error) {
        console.warn("Sound test failed:", error);

        sessionMessage.textContent =
            "Sound test failed. Check your browser console.";
    }

    setTimeout(() => {
        testSoundBtn.disabled = false;
        testSoundBtn.textContent = "🎵 Test Sounds";
    }, 2500);
});

// =====================================
// DATE AND STREAK SYSTEM
// =====================================

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

function getTodayDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getYesterdayDate() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const year = yesterday.getFullYear();
    const month = String(yesterday.getMonth() + 1).padStart(2, "0");
    const day = String(yesterday.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function updateStudyStreak() {
    const today = getTodayDate();
    const yesterday = getYesterdayDate();

    if (game.streak.lastStudyDate === today) {
        return false;
    }

    if (game.streak.lastStudyDate === yesterday) {
        game.streak.current++;
    } else {
        game.streak.current = 1;
    }

    game.streak.lastStudyDate = today;

    game.streak.longest = Math.max(
        game.streak.longest,
        game.streak.current
    );

    saveGame(game);

    return true;
}

// =====================================
// PET SYSTEM
// =====================================

function getPetEvolution(level) {
    if (level >= 5) {
        return { emoji: "🔥", name: "Dragon Form" };
    }

    if (level >= 3) {
        return { emoji: "🐉", name: "Growing Form" };
    }

    return { emoji: "🥚", name: "Baby Form" };
}

function getSelectedTopic() {
    return game.topics.find(
        topic => topic.id === game.selectedTopicId
    );
}

// =====================================
// RENDER FUNCTIONS
// =====================================

function renderTopics() {
    topicList.replaceChildren();

    game.topics.forEach(topic => {
        const button = document.createElement("button");

        button.type = "button";

        button.className = topic.id === game.selectedTopicId
            ? "topic-item active"
            : "topic-item";

        const name = document.createElement("span");
        name.textContent = topic.name;

        const health = document.createElement("small");

        health.textContent = topic.bossHp <= 0
            ? "Defeated!"
            : `${topic.bossHp} HP left`;

        button.append(name, health);

        button.addEventListener("click", () => {
            if (timer.getState().isRunning) {
                sessionMessage.textContent =
                    "⏳ Finish or pause your focus session before switching topics!";
                return;
            }

            game.selectedTopicId = topic.id;

            timer.reset();
            breakTimer.reset();
            hideBreakPanel();

            sessionMessage.textContent =
                "New topic selected. Ready for battle?";

            renderAll();
        });

        topicList.appendChild(button);
    });
}

function renderBattle() {
    const topic = getSelectedTopic();

    if (!topic) return;

    bossName.textContent = `${topic.name} Monster`;

    bossHpText.textContent =
        `${topic.bossHp} / ${BOSS_MAX_HP}`;

    const healthPercentage = Math.max(
        0,
        Math.min(100, (topic.bossHp / BOSS_MAX_HP) * 100)
    );

    bossHpFill.style.width = `${healthPercentage}%`;

    if (topic.bossHp > 0) {
        bossAvatar.classList.remove("boss-defeated");
        bossHpFill.classList.remove("boss-defeated");
    }
}

function renderPet() {
    const evolution = getPetEvolution(game.pet.level);

    petName.textContent = game.pet.name;
    petLevel.textContent = game.pet.level;
    petXp.textContent = game.pet.xp;

    petAvatar.textContent = evolution.emoji;
    battlePetAvatar.textContent = evolution.emoji;

    battlePetName.textContent = game.pet.name;
    petEvolution.textContent = evolution.name;
}

function renderStats() {
    sessionsCompleted.textContent = game.stats.sessionsCompleted;
    focusMinutes.textContent = game.stats.focusMinutes;
    bossesDefeated.textContent = game.stats.bossesDefeated;
    totalXp.textContent = game.stats.totalXp;

    currentStreak.textContent = game.streak.current;
    longestStreak.textContent = game.streak.longest;

    lastStudyDate.textContent =
        game.streak.lastStudyDate || "Not yet";
}

// =====================================
// XP AND LEVEL SYSTEM
// =====================================

function awardXp(amount, countForDailyQuest = true) {
    const oldLevel = game.pet.level;
    const oldEvolution = getPetEvolution(oldLevel);

    game.pet.xp += amount;
    game.stats.totalXp += amount;

    while (game.pet.xp >= 100) {
        game.pet.xp -= 100;
        game.pet.level++;
    }

    const newEvolution = getPetEvolution(game.pet.level);

    const hasLevelledUp = game.pet.level > oldLevel;
    const hasEvolved = oldEvolution.name !== newEvolution.name;

    renderPet();
    renderStats();

    unlockAchievements();

    if (countForDailyQuest) {
        updateDailyQuestProgress("xp", amount);
    }

    saveGame(game);

    if (hasLevelledUp) {
        playLevelUpSound();

        if (hasEvolved) {
            triggerAnimation(petAvatar, "pet-evolution");
            triggerAnimation(battlePetAvatar, "pet-evolution");

            sessionMessage.textContent =
                `🌟 AMAZING! ${game.pet.name} evolved into ${newEvolution.name}!`;
        } else {
            triggerAnimation(petAvatar, "pet-level-up");
            triggerAnimation(battlePetAvatar, "pet-level-up");

            sessionMessage.textContent =
                `🎉 LEVEL UP! Your pet reached Level ${game.pet.level}!`;
        }
    }
}

// =====================================
// TIMER UI
// =====================================

function updateTimerUI(state) {
    timerDisplay.textContent = formatTime(state.remainingSeconds);

    startBtn.disabled =
        state.isRunning || state.remainingSeconds === 0;

    pauseBtn.disabled = !state.isRunning;

    startBtn.textContent = state.elapsedSeconds > 0
        ? "Resume Focus"
        : "Start Focus";

    sessionStatus.textContent = state.isRunning
        ? "FOCUSING"
        : state.remainingSeconds === 0
            ? "COMPLETE"
            : state.elapsedSeconds > 0
                ? "PAUSED"
                : "READY";

    sessionStatus.className = state.isRunning
        ? "status status-live"
        : "status";
}

function updateBreakUI(state) {
    breakTimerDisplay.textContent =
        formatTime(state.remainingSeconds);

    skipBreakBtn.disabled = !state.isRunning;
}

function showBreakPanel() {
    breakPanel.hidden = false;

    skipBreakBtn.hidden = false;
    skipBreakBtn.disabled = false;

    studyAgainBtn.hidden = true;
}

function hideBreakPanel() {
    breakPanel.hidden = true;
}

function startStudyingAgain() {
    breakTimer.reset();
    hideBreakPanel();

    timer.reset();
    timer.start();

    sessionMessage.textContent =
        "🔥 New study session started! Spark is ready to fight!";
}

// =====================================
// RENDER ALL
// =====================================

function renderAll() {
    renderTopics();
    renderBattle();
    renderPet();
    renderStats();
    renderBossCollection();
    renderAchievements();
    renderDailyQuests();

    saveGame(game);
}

// =====================================
// BREAK TIMER
// =====================================

const breakTimer = new BreakTimer({
    durationSeconds: 5 * 60,

    onTick: (state) => {
        updateBreakUI(state);
    },

    onComplete: () => {
        breakMessage.textContent =
            "Your break is over! Spark is ready for another adventure.";

        skipBreakBtn.hidden = true;
        studyAgainBtn.hidden = false;

        sessionStatus.textContent = "BREAK COMPLETE";
        sessionStatus.className = "status";

        sessionMessage.textContent =
            "☕ Break completed! Start your next study session whenever you're ready.";
    }
});

// =====================================
// FOCUS TIMER
// =====================================

const timer = new FocusTimer({
    durationSeconds: 25 * 60,
    blockSeconds: 5*60,

    onTick: (state) => {
        updateTimerUI(state);
    },

    onBlockComplete: () => {
        const topic = getSelectedTopic();

        if (!topic || topic.bossHp <= 0) {
            sessionMessage.textContent =
                "The boss has already been defeated!";
            return;
        }

        const previousHp = topic.bossHp;

        topic.bossHp = applyBossDamage(
            topic.bossHp,
            DAMAGE_PER_BLOCK
        );

        const actualDamage = previousHp - topic.bossHp;

        if (actualDamage > 0) {
            updateDailyQuestProgress("damage", actualDamage);
        }

        playAttackSound();
        triggerAnimation(battlePetAvatar, "pet-attack");

        if (topic.bossHp <= 0) {
            game.stats.bossesDefeated++;

            playVictorySound();
            awardXp(20);

            triggerAnimation(bossAvatar, "boss-defeated");

            sessionMessage.textContent =
                `🎉 ${topic.name} Monster defeated! +20 bonus XP!`;

            renderBossCollection();
        } else {
            triggerAnimation(bossAvatar, "boss-hit");

            sessionMessage.textContent =
                `Amazing! Your pet dealt ${actualDamage} damage!`;
        }

        unlockAchievements();

        renderBattle();
        renderTopics();
        renderStats();

        saveGame(game);
    },

    onComplete: () => {
        game.stats.sessionsCompleted++;
        game.stats.focusMinutes += 25;

        const streakIncreased = updateStudyStreak();

        updateDailyQuestProgress("sessions", 1);

        awardXp(50);
        unlockAchievements();

        renderStats();

        sessionMessage.textContent = streakIncreased
            ? `🎉 Session completed! +50 XP! 🔥 Your streak is now ${game.streak.current} day(s)!`
            : "🎉 Session completed! +50 XP! Your daily streak is already counted.";

        showBreakPanel();

        breakMessage.textContent =
            "Your pet is recovering! Enjoy your break.";

        sessionStatus.textContent = "ON BREAK";
        sessionStatus.className = "status";

        breakTimer.reset();
        breakTimer.start();
    }
});

// =====================================
// TOPIC FORM
// =====================================

topicForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (timer.getState().isRunning) {
        sessionMessage.textContent =
            "⏳ Pause or finish your focus session before adding a new topic!";
        return;
    }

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
    breakTimer.reset();
    hideBreakPanel();

    sessionMessage.textContent =
        "Your new boss is waiting. Start studying!";

    renderAll();
});

// =====================================
// BUTTON EVENTS
// =====================================

startBtn.addEventListener("click", () => {
    initializeAudio();

    timer.start();

    sessionMessage.textContent =
        "Stay focused! Your pet is ready to attack.";
});

pauseBtn.addEventListener("click", () => {
    timer.pause();

    sessionMessage.textContent =
        "Session paused. Your progress is safe.";
});

resetBtn.addEventListener("click", () => {
    timer.reset();
    breakTimer.reset();

    hideBreakPanel();

    sessionMessage.textContent =
        "Timer reset. Previously earned boss damage is saved.";
});

skipBreakBtn.addEventListener("click", () => {
    breakTimer.skip();

    breakMessage.textContent =
        "Break skipped! You can start studying again.";

    skipBreakBtn.hidden = true;
    studyAgainBtn.hidden = false;

    sessionStatus.textContent = "BREAK SKIPPED";
    sessionStatus.className = "status";

    sessionMessage.textContent =
        "Break skipped. Ready for another study session?";
});

studyAgainBtn.addEventListener("click", () => {
    initializeAudio();
    startStudyingAgain();
});

// =====================================
// INITIALIZE APP
// =====================================

if (!getSelectedTopic() && game.topics.length > 0) {
    game.selectedTopicId = game.topics[0].id;
}

ensureDailyQuestDate();

unlockAchievements();
renderAll();

updateTimerUI(timer.getState());
updateBreakUI(breakTimer.getState());

console.log("BossPet initialized successfully!");
