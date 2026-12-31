
(() => {
    if (window.questFeedbackInitialized) return;
    window.questFeedbackInitialized = true;

    const style = document.createElement("style");

    style.textContent = `
        .quest-reward-toast {
            position: fixed;
            top: 25px;
            left: 50%;
            z-index: 10000;
            width: min(360px, calc(100vw - 30px));
            padding: 17px 20px;
            display: flex;
            align-items: center;
            gap: 14px;
            background: var(--panel, #151d33);
            border: 1px solid var(--green, #5ee6a8);
            border-radius: 18px;
            box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4);
            opacity: 0;
            transform: translate(-50%, -140%);
            transition: opacity 0.35s ease, transform 0.35s ease;
            pointer-events: none;
        }

        .quest-reward-toast.show {
            opacity: 1;
            transform: translate(-50%, 0);
        }

        .quest-reward-toast-icon {
            font-size: 34px;
        }

        .quest-reward-toast-content {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .quest-reward-toast-content strong {
            color: var(--green, #5ee6a8);
            font-size: 12px;
            letter-spacing: 1px;
            text-transform: uppercase;
        }

        .quest-reward-toast-content span {
            color: var(--text, #f4f6ff);
            font-size: 16px;
            font-weight: 900;
        }

        @media (prefers-reduced-motion: reduce) {
            .quest-reward-toast {
                transition: none;
            }
        }
    `;

    document.head.appendChild(style);

    const toast = document.createElement("div");

    toast.className = "quest-reward-toast";
    toast.innerHTML = `
        <div class="quest-reward-toast-icon">🏆</div>
        <div class="quest-reward-toast-content">
            <strong>Daily Quest Completed!</strong>
            <span>+25 Bonus XP Earned!</span>
        </div>
    `;

    document.body.appendChild(toast);

    let toastTimeout;

    function showQuestReward() {
        toast.classList.remove("show");

        requestAnimationFrame(() => {
            toast.classList.add("show");
        });

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            toast.classList.remove("show");
        }, 3500);
    }

    const notifiedQuests = new Set();

    function getQuestKey(quest) {
        const dateElement = document.getElementById("dailyQuestDate");

        const currentDate = dateElement
            ? dateElement.textContent.trim()
            : "unknown-date";

        const questName = quest.textContent
            .replace(/\s+/g, " ")
            .trim();

        return `${currentDate}:${questName}`;
    }

    function observeQuestList(questList) {
        // Do not show notifications for quests already completed on page load.
        questList.querySelectorAll(".topic-item.active").forEach(quest => {
            notifiedQuests.add(getQuestKey(quest));
        });

        const observer = new MutationObserver(() => {
            questList.querySelectorAll(".topic-item.active").forEach(quest => {
                const key = getQuestKey(quest);

                if (!key || notifiedQuests.has(key)) return;

                notifiedQuests.add(key);
                showQuestReward();
            });
        });

        observer.observe(questList, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class"]
        });
    }

    function findQuestList() {
        const questList = document.getElementById("dailyQuestList");

        if (!questList) return false;

        observeQuestList(questList);
        return true;
    }

    if (!findQuestList()) {
        const pageObserver = new MutationObserver(() => {
            if (findQuestList()) {
                pageObserver.disconnect();
            }
        });

        pageObserver.observe(document.body, {
            childList: true,
            subtree: true
        });
    }
})();
