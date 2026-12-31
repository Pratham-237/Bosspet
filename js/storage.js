
const STORAGE_KEY = "bosspet-game-data";

const DEFAULT_STATE = {
    pet: {
        name: "Spark",
        level: 1,
        xp: 0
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

export function loadGame() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (!savedData) {
            return JSON.parse(JSON.stringify(DEFAULT_STATE));
        }

        const parsedData = JSON.parse(savedData);

        if (
            !Array.isArray(parsedData.topics) ||
            !parsedData.pet
        ) {
            return JSON.parse(JSON.stringify(DEFAULT_STATE));
        }

        return parsedData;

    } catch (error) {
        console.error("Could not load saved game:", error);

        return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
}

export function saveGame(gameData) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(gameData)
        );
    } catch (error) {
        console.error("Could not save game:", error);
    }
}
