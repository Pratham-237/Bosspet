
const STORAGE_KEY = "bosspet-game-data";

const DEFAULT_STATE = {
    pet: {
        name: "Spark",
        level: 1,
        xp: 0
    },

    stats: {
        sessionsCompleted: 0,
        focusMinutes: 0,
        bossesDefeated: 0,
        totalXp: 0
    },

    streak: {
        current: 0,
        longest: 0,
        lastStudyDate: null
    },

    achievements: {
        firstBlood: false,
        dedicatedLearner: false,
        consistencyKing: false,
        evolutionMaster: false,
        bossSlayer: false
    },

    dailyQuests: {
        date: null,
        sessions: 0,
        damage: 0,
        xp: 0,
        claimed: {
            sessions: false,
            damage: false,
            xp: false
        }
    },

    selectedTopicId: "topic-1",

    topics: [
        {
            id: "topic-1",
            name: "Trigonometry",
            bossHp: 100
        }
    ]
};

function getDefaultState() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function isValidNumber(value) {
    return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value >= 0
    );
}

function safeNumber(value, fallback = 0) {
    return isValidNumber(value) ? value : fallback;
}

export function loadGame() {
    const defaults = getDefaultState();

    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (!savedData) {
            return defaults;
        }

        const parsedData = JSON.parse(savedData);

        if (
            !parsedData ||
            typeof parsedData !== "object" ||
            Array.isArray(parsedData)
        ) {
            return defaults;
        }

        // Restore pet.
        const savedPet = parsedData.pet ?? {};

        const pet = {
            name:
                typeof savedPet.name === "string" &&
                savedPet.name.trim()
                    ? savedPet.name
                    : defaults.pet.name,

            level: Math.max(
                1,
                Math.floor(safeNumber(
                    savedPet.level,
                    defaults.pet.level
                ))
            ),

            xp: safeNumber(
                savedPet.xp,
                defaults.pet.xp
            )
        };

        // Restore statistics.
        const savedStats = parsedData.stats ?? {};

        const stats = {};

        for (const key of Object.keys(defaults.stats)) {
            stats[key] = safeNumber(
                savedStats[key],
                defaults.stats[key]
            );
        }

        // Restore streak.
        const savedStreak = parsedData.streak ?? {};

        const streak = {
            current: Math.floor(safeNumber(savedStreak.current)),
            longest: Math.floor(safeNumber(savedStreak.longest)),

            lastStudyDate:
                typeof savedStreak.lastStudyDate === "string"
                    ? savedStreak.lastStudyDate
                    : null
        };

        // Restore achievements.
        const savedAchievements = parsedData.achievements ?? {};

        const achievements = {};

        for (const key of Object.keys(defaults.achievements)) {
            achievements[key] = savedAchievements[key] === true;
        }

        // Restore daily quests.
        const savedQuests = parsedData.dailyQuests ?? {};
        const savedClaims = savedQuests.claimed ?? {};

        const dailyQuests = {
            date:
                typeof savedQuests.date === "string"
                    ? savedQuests.date
                    : null,

            sessions: safeNumber(savedQuests.sessions),
            damage: safeNumber(savedQuests.damage),
            xp: safeNumber(savedQuests.xp),

            claimed: {
                sessions: savedClaims.sessions === true,
                damage: savedClaims.damage === true,
                xp: savedClaims.xp === true
            }
        };

        // Restore topics.
        const savedTopics = Array.isArray(parsedData.topics)
            ? parsedData.topics
            : [];

        const topics = savedTopics
            .filter(topic =>
                topic &&
                typeof topic.id === "string" &&
                typeof topic.name === "string" &&
                topic.name.trim() !== "" &&
                isValidNumber(topic.bossHp)
            )
            .map(topic => ({
                id: topic.id,
                name: topic.name,
                bossHp: Math.min(100, topic.bossHp)
            }));

        if (topics.length === 0) {
            topics.push(...defaults.topics);
        }

        // Restore selected topic.
        const selectedTopicExists = topics.some(
            topic => topic.id === parsedData.selectedTopicId
        );

        const selectedTopicId = selectedTopicExists
            ? parsedData.selectedTopicId
            : topics[0].id;

        return {
            pet,
            stats,
            streak,
            achievements,
            dailyQuests,
            topics,
            selectedTopicId
        };

    } catch (error) {
        console.error(
            "Failed to load BossPet game data:",
            error
        );

        return defaults;
    }
}

export function saveGame(gameData) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(gameData)
        );

        return true;

    } catch (error) {
        console.error(
            "Failed to save BossPet game data:",
            error
        );

        return false;
    }
}
