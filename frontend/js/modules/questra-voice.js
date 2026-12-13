(() => {
    document.addEventListener("DOMContentLoaded", () => {
        const page = document.querySelector("[data-questra-mode]");
        const pageMode = page?.dataset.questraMode || "general";

        const micButton = document.getElementById("questra-mic");
        const speakButton = document.getElementById("questra-speak");
        const stopButton = document.getElementById("questra-stop");
        const voiceToggle = document.getElementById("questra-voice-enabled");
        const topicInput = document.getElementById("questra-topic");
        const speechElement = document.getElementById("questra-speech");

        const API_BASE_URL =
            window.API_BASE_URL || "https://formora-backend-f231b.containers.snapdeploy.app/api";

        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;

        let recognition = null;
        let listeningIntent = false;
        let recognitionRunning = false;
        let isSpeaking = false;
        let isProcessing = false;
        let isHandlingTranscript = false;
        let restartTimer = null;
        let speechQueueId = 0;
        let greetingStarted = false;
        let greetingAttempted = false;

        // =====================================
        // SPEECH OUTPUT
        // =====================================

        function speakText(message) {
            if (!message || !("speechSynthesis" in window)) return;

            const text = String(message).trim();
            if (!text) return;

            const queueId = ++speechQueueId;

            window.speechSynthesis.cancel();
            isSpeaking = false;

            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = "en-US";
            utterance.rate = 1.08;
            utterance.pitch = 1;

            utterance.onstart = () => {
                if (queueId !== speechQueueId) return;

                isSpeaking = true;

                if (speechElement) {
                    speechElement.textContent = text;
                }
            };

            utterance.onend = () => {
                if (queueId !== speechQueueId) return;
                isSpeaking = false;
            };

            utterance.onerror = () => {
                if (queueId !== speechQueueId) return;
                isSpeaking = false;
            };

            window.speechSynthesis.speak(utterance);
        }

        function stopSpeaking() {
            speechQueueId++;
            isSpeaking = false;

            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }
        }

        window.questraSpeak = speakText;
        window.questraStopSpeaking = stopSpeaking;

        // =====================================
        // STOP COMMAND - HIGHEST PRIORITY
        // =====================================

        function isStopCommand(text) {
            return /\b(stop|stop speaking|be quiet|silence|that's enough|that is enough|shut up|quiet please|questra stop)\b/i
                .test(text.trim());
        }

        // =====================================
        // CONTEXT
        // =====================================

        function getCurrentContext() {
            const questions = [];

            document.querySelectorAll(".questra-question-item").forEach(card => {
                questions.push({
                    questionText:
                        card.querySelector(".questra-question-text")
                            ?.textContent?.trim() || "",
                    questionType:
                        card.querySelector(".questra-question-type")
                            ?.value || "text"
                });
            });

            return {
                topic: topicInput?.value?.trim() || "",
                questions
            };
        }

        // =====================================
        // EXPLICIT TOPIC DICTATION
        // =====================================

        function appendDictation(text) {
            if (!topicInput || !text) {
                speakText("There is no topic input field available.");
                return;
            }

            topicInput.value = text.trim();

            topicInput.dispatchEvent(
                new Event("input", { bubbles: true })
            );

            topicInput.dispatchEvent(
                new Event("change", { bubbles: true })
            );

            speakText("I have entered your survey topic.");
        }

        // =====================================
        // GEMINI COMMAND INTERPRETER
        // =====================================

        async function interpretTranscript(transcript) {
            if (isProcessing) return;

            isProcessing = true;

            try {
                const token = localStorage.getItem("formora_token");

                if (!token) {
                    speakText("Please log in before using QUESTRA.");
                    return;
                }

                const response = await fetch(
                    `${API_BASE_URL}/questra/command`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            transcript,
                            pageMode,
                            context: getCurrentContext()
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Unable to understand your request."
                    );
                }

                const command = result.data || {};

                if (command.intent === "conversation") {
                    speakText(command.response);
                    return;
                }

                if (command.intent === "clarification") {
                    speakText(
                        command.clarification ||
                        command.response ||
                        "Could you explain what you mean?"
                    );
                    return;
                }

                if (command.intent === "dictation") {
                    if (
                        command.action === "add_to_topic" &&
                        command.parameters?.text
                    ) {
                        appendDictation(command.parameters.text);
                    } else {
                        speakText("Please tell me exactly what you want inserted.");
                    }

                    return;
                }

                if (command.intent === "execute_action") {
                    const actionEvent = new CustomEvent(
                        "questra-ai-action",
                        {
                            detail: command,
                            cancelable: true
                        }
                    );

                    const handled = !window.dispatchEvent(actionEvent);

                    if (!handled) {
                        speakText(
                            "I understood your request, but this action is not available on this page."
                        );
                    }

                    return;
                }

                speakText("I am not sure what you mean. Could you explain?");
            } catch (error) {
                console.error("QUESTRA command error:", error);

                speakText(
                    "I am having trouble connecting to my AI service. Please try again."
                );
            } finally {
                isProcessing = false;
            }
        }

        // =====================================
        // LOCAL COMMAND DISPATCH
        // =====================================

        async function processTranscript(transcript) {
            const cleanTranscript = transcript.trim();

            if (!cleanTranscript) return;

            // Stop must work even while QUESTRA is speaking.
            if (isStopCommand(cleanTranscript)) {
                stopSpeaking();
                return;
            }

            // Ignore speech captured from QUESTRA itself.
            if (isSpeaking || isProcessing || isHandlingTranscript) {
                return;
            }

            isHandlingTranscript = true;

            try {
                const event = new CustomEvent(
                    "questra-voice-command",
                    {
                        detail: {
                            transcript: cleanTranscript,
                            pageMode
                        },
                        cancelable: true
                    }
                );

                const handled = !window.dispatchEvent(event);

                if (handled) return;

                await interpretTranscript(cleanTranscript);
            } finally {
                isHandlingTranscript = false;
            }
        }

        // =====================================
        // SPEECH RECOGNITION
        // =====================================

        if (SpeechRecognition) {
            recognition = new SpeechRecognition();

            recognition.continuous = true;
            recognition.interimResults = false;
            recognition.lang = "en-US";
            recognition.maxAlternatives = 1;

            recognition.onstart = () => {
                recognitionRunning = true;
            };

            recognition.onresult = async event => {
                for (
                    let i = event.resultIndex;
                    i < event.results.length;
                    i++
                ) {
                    const result = event.results[i];

                    if (!result.isFinal) continue;

                    const transcript = result[0]?.transcript?.trim();

                    if (transcript) {
                        await processTranscript(transcript);
                    }
                }
            };

            recognition.onend = () => {
                recognitionRunning = false;

                clearTimeout(restartTimer);

                if (!listeningIntent) return;

                restartTimer = setTimeout(() => {
                    if (!listeningIntent || recognitionRunning) return;

                    try {
                        recognition.start();
                    } catch (error) {
                        console.warn("QUESTRA restart:", error);
                    }
                }, 250);
            };

            recognition.onerror = event => {
                console.error("QUESTRA recognition error:", event.error);

                if (
                    event.error === "not-allowed" ||
                    event.error === "service-not-allowed"
                ) {
                    listeningIntent = false;
                    updateMicButton(false);

                    speakText(
                        "Please allow microphone access to use voice commands."
                    );
                }
            };
        }

        // =====================================
        // MICROPHONE CONTROLS
        // =====================================

        function updateMicButton(active) {
            if (!micButton) return;

            micButton.classList.toggle("active", active);

            micButton.setAttribute(
                "aria-label",
                active ? "Stop listening" : "Start listening"
            );
        }

        function startListening() {
            if (!recognition) {
                speakText(
                    "Voice recognition is not supported in this browser."
                );
                return;
            }

            if (listeningIntent) return;

            listeningIntent = true;
            updateMicButton(true);

            try {
                recognition.start();
            } catch (error) {
                console.warn("QUESTRA microphone:", error);
            }
        }

        function stopListening() {
            listeningIntent = false;

            clearTimeout(restartTimer);
            updateMicButton(false);

            if (recognition) {
                try {
                    recognition.stop();
                } catch (error) {
                    console.warn(error);
                }
            }
        }

        window.questraStartListening = startListening;
        window.questraStopListening = stopListening;

        window.questraVoiceState = {
            get listening() {
                return listeningIntent;
            },
            get speaking() {
                return isSpeaking;
            },
            get processing() {
                return isProcessing;
            }
        };

        micButton?.addEventListener("click", () => {
            listeningIntent ? stopListening() : startListening();
        });

        // =====================================
        // GREETING
        // =====================================

        function getGreeting() {
            const greetings = {
                suggest:
                    "Welcome to QUESTRA. Tell me your survey topic, ask me to suggest questions, or give me a voice command.",
                generate:
                    "Welcome to QUESTRA. Tell me what kind of survey you want to create.",
                improve:
                    "Welcome to QUESTRA. Share your questions and I will help improve them.",
                create:
                    "Hello! I am QUESTRA, your intelligent survey companion. How can I help you today?"
            };

            return greetings[pageMode] || greetings.create;
        }

        function startGreeting() {
            if (greetingAttempted || greetingStarted) return;

            greetingAttempted = true;

            if (voiceToggle && !voiceToggle.checked) return;

            speakText(getGreeting());
            greetingStarted = true;
        }

        function unlockGreeting() {
            if (greetingStarted || greetingAttempted) return;

            startGreeting();

            document.removeEventListener("click", unlockGreeting);
            document.removeEventListener("keydown", unlockGreeting);
        }

        document.addEventListener("click", unlockGreeting);
        document.addEventListener("keydown", unlockGreeting);

        // =====================================
        // SPEECH BUTTONS
        // =====================================

        speakButton?.addEventListener("click", () => {
            if (!voiceToggle || voiceToggle.checked) {
                speakText(getGreeting());
                greetingStarted = true;
            }
        });

        stopButton?.addEventListener("click", () => {
            stopSpeaking();
            stopListening();
        });

        voiceToggle?.addEventListener("change", () => {
            if (!voiceToggle.checked) {
                stopSpeaking();
            }
        });

    });
})();