
document.addEventListener("DOMContentLoaded", () => {
    const titleInput = document.getElementById("surveyTitle");
    const descriptionInput = document.getElementById("surveyDescription");
    const questionsContainer = document.getElementById("questionsContainer");
    const addQuestionButton = document.getElementById("addQuestionButton");

    if (!titleInput || !descriptionInput || !questionsContainer) return;

    const timers = new Map();
    const versions = new Map();
    const suggestionCache = new Map();

    const minimumLengths = {
        description: 4,
        questions: 12,
        options: 8
    };

    let activeQuestionCard = null;

    const supportedOptionTypes = [
        "multiple-choice",
        "checkbox",
        "dropdown"
    ];

    // ======================================
    // SURVEY CONTEXT
    // ======================================

    function getContext() {
        return {
            surveyTitle: titleInput.value.trim(),
            surveyDescription: descriptionInput.value.trim(),

            existingQuestions: Array.from(
                questionsContainer.querySelectorAll(".question-card")
            ).map(card => ({
                questionText:
                    card.querySelector(".question-text")?.value.trim() || "",
                questionType:
                    card.querySelector(".question-type")?.value || "text"
            })).filter(question => question.questionText)
        };
    }

    // ======================================
    // SUGGESTION PANELS
    // ======================================

    function getPanel(container, name) {
        let panel = container.querySelector(
            `[data-questra-panel="${name}"]`
        );

        if (!panel) {
            panel = document.createElement("div");
            panel.className = "questra-live-panel";
            panel.dataset.questraPanel = name;
            panel.hidden = true;
            container.appendChild(panel);
        }

        return panel;
    }

    function setStatus(panel, message, state = "loading") {
        panel.replaceChildren();

        const status = document.createElement("div");
        status.className = `questra-live-status ${state}`;
        status.textContent = message;

        panel.appendChild(status);
        panel.hidden = false;
    }

    function debounce(key, callback, delay = 850) {
        clearTimeout(timers.get(key));

        timers.set(
            key,
            setTimeout(callback, delay)
        );
    }

    // ======================================
    // QUESTION SUGGESTION LIFECYCLE
    // ======================================

    function hideOtherQuestionSuggestions(activeCard) {
        activeQuestionCard = activeCard;

        questionsContainer.querySelectorAll(
            '[data-questra-panel^="related-"]'
        ).forEach(panel => {
            const ownerCard = panel.closest(".question-card");

            if (ownerCard !== activeCard) {
                panel.remove();
            }
        });
    }

    function clearQuestionSuggestions(card) {
        if (!card) return;

        const questionId = card.dataset.questionId;
        if (!questionId) return;

        const key = `related-${questionId}`;

        clearTimeout(timers.get(key));
        versions.set(key, (versions.get(key) || 0) + 1);
        suggestionCache.delete(key);

        card.querySelectorAll(
            '[data-questra-panel^="related-"]'
        ).forEach(panel => panel.remove());
    }

    // When a new question card is added, remove old
    // question-writing suggestions from previous cards.
    const questionObserver = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(node => {
                if (
                    node.nodeType === 1 &&
                    node.matches?.(".question-card")
                ) {
                    hideOtherQuestionSuggestions(node);
                }
            });
        });
    });

    questionObserver.observe(questionsContainer, {
        childList: true
    });

    // ======================================
    // RENDER SUGGESTIONS
    // ======================================

    function getCurrentOptions(input) {
        return input.value
            .split(",")
            .map(option => option.trim())
            .filter(Boolean);
    }

    function renderSuggestions(
        panel,
        suggestions,
        type,
        targetResolver,
        key
    ) {
        panel.replaceChildren();

        const target = targetResolver();

        if (!target) {
            panel.hidden = true;
            return;
        }

        let availableSuggestions = [...suggestions];

        // Remove options that have already been entered.
        if (type === "options") {
            const selected = getCurrentOptions(target).map(
                option => option.toLowerCase()
            );

            availableSuggestions = availableSuggestions.filter(
                suggestion =>
                    !selected.includes(suggestion.toLowerCase())
            );
        }

        suggestionCache.set(key, suggestions);

        const heading = document.createElement("div");
        heading.className = "questra-live-heading";

        const icon = document.createElement("span");
        icon.className = "questra-live-icon";
        icon.textContent = "✦";

        const headingText = document.createElement("span");
        headingText.textContent = "QUESTRA Suggestions";

        const powered = document.createElement("span");
        powered.className = "questra-live-powered";
        powered.textContent = "AI Powered";

        heading.append(icon, headingText, powered);
        panel.appendChild(heading);

        if (availableSuggestions.length === 0) {
            const message = document.createElement("div");
            message.className = "questra-live-status info";

            message.textContent = type === "options"
                ? "All suggestions have been added. You can still enter your own options."
                : "No suggestions available.";

            panel.appendChild(message);
            panel.hidden = false;
            return;
        }

        const list = document.createElement("div");
        list.className = "questra-live-list";

        availableSuggestions.forEach(suggestion => {
            const item = document.createElement("div");
            item.className = "questra-live-item";

            const text = document.createElement("span");
            text.className = "questra-live-text";
            text.textContent = suggestion;

            const button = document.createElement("button");
            button.type = "button";
            button.className = "questra-live-use";
            button.textContent = type === "options" ? "Add option" : "Use";

            button.addEventListener("click", () => {
                const currentTarget = targetResolver();

                if (!currentTarget) return;

                if (type === "options") {
                    const currentOptions = getCurrentOptions(currentTarget);

                    const exists = currentOptions.some(
                        option =>
                            option.toLowerCase() === suggestion.toLowerCase()
                    );

                    if (!exists) {
                        currentOptions.push(suggestion);
                    }

                    currentTarget.value = currentOptions.join(", ");

                    // Keep the remaining suggestions visible.
                    const remainingSuggestions = (
                        suggestionCache.get(key) || []
                    ).filter(
                        option =>
                            option.toLowerCase() !== suggestion.toLowerCase()
                    );

                    suggestionCache.set(key, remainingSuggestions);

                    renderSuggestions(
                        panel,
                        remainingSuggestions,
                        "options",
                        targetResolver,
                        key
                    );

                    currentTarget.dispatchEvent(
                        new Event("input", { bubbles: true })
                    );

                    currentTarget.focus();
                    return;
                }

                currentTarget.value = suggestion;

                currentTarget.dispatchEvent(
                    new Event("input", { bubbles: true })
                );

                currentTarget.focus();
                panel.hidden = true;
            });

            item.append(text, button);
            list.appendChild(item);
        });

        panel.appendChild(list);
        panel.hidden = false;
    }

    // ======================================
    // BACKEND REQUEST
    // ======================================

    async function fetchSuggestions({
        type,
        panel,
        key,
        targetResolver,
        currentQuestion = "",
        questionType = ""
    }) {
        const context = getContext();

        let source = "";

        if (type === "description") {
            source = context.surveyTitle;
        } else if (type === "questions") {
            source = currentQuestion ||
                context.surveyDescription ||
                context.surveyTitle;
        } else if (type === "options") {
            source = currentQuestion;
        }

        if (source.length < minimumLengths[type]) {
            panel.hidden = true;
            return;
        }

        const version = (versions.get(key) || 0) + 1;
        versions.set(key, version);

        setStatus(panel, "QUESTRA is thinking...");

        try {
            const response = await FormoraAPI.post(
                "/questra/live-suggestions",
                {
                    type,
                    ...context,
                    currentQuestion,
                    questionType
                }
            );

            if (versions.get(key) !== version) return;

            if (!response?.success) {
                throw new Error(
                    response?.message || "Unable to load suggestions."
                );
            }

            const suggestions = response.data?.suggestions || [];

            renderSuggestions(
                panel,
                suggestions,
                type,
                targetResolver,
                key
            );

        } catch (error) {
            if (versions.get(key) !== version) return;

            console.error("QUESTRA Live Suggestions:", error);

            setStatus(
                panel,
                error.message || "Unable to load suggestions. Please try again.",
                "error"
            );
        }
    }

    // ======================================
    // 1. TITLE -> DESCRIPTION SUGGESTIONS
    // ======================================

    const titleGroup = titleInput.closest(".builder-form-group");

    if (titleGroup) {
        const panel = getPanel(
            titleGroup,
            "description-suggestions"
        );

        titleInput.addEventListener("input", () => {
            debounce("description", () => {
                fetchSuggestions({
                    type: "description",
                    panel,
                    key: "description",
                    targetResolver: () => descriptionInput
                });
            });
        });
    }

    // ======================================
    // 2. DESCRIPTION -> QUESTION SUGGESTIONS
    // ======================================

    const descriptionGroup = descriptionInput.closest(
        ".builder-form-group"
    );

    if (descriptionGroup) {
        const panel = getPanel(
            descriptionGroup,
            "question-suggestions"
        );

        descriptionInput.addEventListener("input", () => {
            debounce("description-questions", () => {
                fetchSuggestions({
                    type: "questions",
                    panel,
                    key: "description-questions",

                    targetResolver: () => {
                        let emptyQuestion = Array.from(
                            questionsContainer.querySelectorAll(".question-text")
                        ).find(input => !input.value.trim());

                        if (!emptyQuestion) {
                            addQuestionButton?.click();

                            const cards = questionsContainer.querySelectorAll(
                                ".question-card"
                            );

                            emptyQuestion = cards[cards.length - 1]
                                ?.querySelector(".question-text");
                        }

                        if (emptyQuestion) {
                            hideOtherQuestionSuggestions(
                                emptyQuestion.closest(".question-card")
                            );
                        }

                        return emptyQuestion || null;
                    }
                });
            });
        });
    }

    // ======================================
    // 3. ACTIVE QUESTION -> RELATED QUESTIONS
    // ======================================

    function requestRelatedQuestions(input) {
        const card = input.closest(".question-card");
        const group = input.closest(".builder-form-group");

        if (!card || !group) return;

        hideOtherQuestionSuggestions(card);

        const key = `related-${card.dataset.questionId}`;
        const panel = getPanel(group, `${key}-panel`);

        debounce(key, () => {
            if (activeQuestionCard !== card || !card.isConnected) return;

            fetchSuggestions({
                type: "questions",
                panel,
                key,
                currentQuestion: input.value.trim(),
                targetResolver: () => {
                    if (activeQuestionCard !== card || !card.isConnected) {
                        return null;
                    }

                    return input;
                }
            });
        });
    }

    questionsContainer.addEventListener("focusin", event => {
        const input = event.target.closest(".question-text");
        if (!input) return;

        hideOtherQuestionSuggestions(
            input.closest(".question-card")
        );
    });

    questionsContainer.addEventListener("input", event => {
        const input = event.target.closest(".question-text");
        if (!input) return;

        requestRelatedQuestions(input);

        // Update answer-option suggestions while the question is edited.
        const card = input.closest(".question-card");
        const typeSelect = card?.querySelector(".question-type");

        if (typeSelect && supportedOptionTypes.includes(typeSelect.value)) {
            debounce(
                `options-${card.dataset.questionId}`,
                () => requestOptions(card),
                1000
            );
        }
    });

    // ======================================
    // 4. QUESTION TYPE -> ANSWER OPTIONS
    // ======================================

    function requestOptions(card) {
        if (!card || !card.isConnected) return;

        const questionInput = card.querySelector(".question-text");
        const typeSelect = card.querySelector(".question-type");
        const optionsInput = card.querySelector(".question-option-input");
        const optionsArea = card.querySelector(".question-options");

        if (!questionInput || !typeSelect || !optionsInput || !optionsArea) {
            return;
        }

        const key = `options-${card.dataset.questionId}`;
        const panel = getPanel(optionsArea, `${key}-panel`);

        if (!supportedOptionTypes.includes(typeSelect.value)) {
            clearTimeout(timers.get(key));
            versions.set(key, (versions.get(key) || 0) + 1);
            suggestionCache.delete(key);
            panel.hidden = true;
            return;
        }

        if (questionInput.value.trim().length < minimumLengths.options) {
            panel.hidden = true;
            return;
        }

        fetchSuggestions({
            type: "options",
            panel,
            key,
            currentQuestion: questionInput.value.trim(),
            questionType: typeSelect.value,
            targetResolver: () => {
                if (!card.isConnected) return null;

                const currentType = card.querySelector(".question-type")?.value;

                if (!supportedOptionTypes.includes(currentType)) {
                    return null;
                }

                return optionsInput;
            }
        });
    }

    questionsContainer.addEventListener("change", event => {
        const typeSelect = event.target.closest(".question-type");

        if (typeSelect) {
            const card = typeSelect.closest(".question-card");

            if (card) {
                requestOptions(card);
            }
        }

        const questionInput = event.target.closest(".question-text");

        if (questionInput) {
            const card = questionInput.closest(".question-card");

            if (card) {
                requestOptions(card);
            }
        }
    });

    // ======================================
    // 5. KEEP OPTION SUGGESTIONS AVAILABLE
    // ======================================

    questionsContainer.addEventListener("input", event => {
        const optionsInput = event.target.closest(".question-option-input");
        if (!optionsInput) return;

        const card = optionsInput.closest(".question-card");
        if (!card) return;

        const key = `options-${card.dataset.questionId}`;
        const panel = card.querySelector(
            `[data-questra-panel="${key}-panel"]`
        );

        const suggestions = suggestionCache.get(key);

        if (!panel || !suggestions) return;

        renderSuggestions(
            panel,
            suggestions,
            "options",
            () => optionsInput,
            key
        );
    });

    // ======================================
    // 6. REMOVE STALE SUGGESTIONS ON DELETE
    // ======================================

    questionsContainer.addEventListener("click", event => {
        const removeButton = event.target.closest(
            ".remove-question-button"
        );

        if (!removeButton) return;

        const card = removeButton.closest(".question-card");
        if (!card) return;

        clearQuestionSuggestions(card);

        const optionsKey = `options-${card.dataset.questionId}`;

        clearTimeout(timers.get(optionsKey));
        versions.set(optionsKey, (versions.get(optionsKey) || 0) + 1);
        suggestionCache.delete(optionsKey);

        if (activeQuestionCard === card) {
            activeQuestionCard = null;
        }
    });

    console.log("QUESTRA question-specific live suggestions initialized.");
});
