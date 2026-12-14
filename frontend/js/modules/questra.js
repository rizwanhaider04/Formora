
import * as THREE from "three";

// ==========================================
// QUESTRA — 3D VIRTUAL SURVEY ASSISTANT
// ==========================================

const container = document.getElementById("questra-canvas");
const mascotContainer = document.getElementById("questra-container");

if (!container || !mascotContainer) {
    console.error("QUESTRA: Required HTML elements were not found.");
} else {

    // ======================================
    // SCENE AND CAMERA
    // ======================================

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
        35,
        container.clientWidth / Math.max(container.clientHeight, 1),
        0.1,
        100
    );

    camera.position.set(0, 0, 4.8);

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
        Math.max(container.clientWidth, 1),
        Math.max(container.clientHeight, 1)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    container.appendChild(renderer.domElement);

    // ======================================
    // LIGHTING
    // ======================================

    scene.add(new THREE.AmbientLight(0xffffff, 2));

    const mainLight = new THREE.DirectionalLight(0xffffff, 3);
    mainLight.position.set(3, 4, 5);
    scene.add(mainLight);

    const greenLight = new THREE.PointLight(0x16a36a, 2, 5);
    greenLight.position.set(-2, 0, 2);
    scene.add(greenLight);

    const blueLight = new THREE.PointLight(0x2563eb, 1.8, 5);
    blueLight.position.set(2, -1, 2);
    scene.add(blueLight);

    // ======================================
    // MATERIALS
    // ======================================

    const whiteMaterial = new THREE.MeshStandardMaterial({
        color: 0xf8fbff,
        roughness: 0.3,
        metalness: 0.12
    });

    const greenMaterial = new THREE.MeshStandardMaterial({
        color: 0x16845b,
        roughness: 0.3,
        metalness: 0.2
    });

    const blueMaterial = new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        roughness: 0.3,
        metalness: 0.2
    });

    const darkMaterial = new THREE.MeshStandardMaterial({
        color: 0x10243c,
        roughness: 0.25
    });

    const eyeMaterial = new THREE.MeshStandardMaterial({
        color: 0x72d8ff,
        emissive: 0x168acb,
        emissiveIntensity: 0.8,
        roughness: 0.2
    });

    // ======================================
    // ROBOT
    // ======================================

    const robot = new THREE.Group();
    scene.add(robot);

    // ======================================
    // HEAD
    // ======================================

    const head = new THREE.Group();
    head.position.set(0, 0.55, 0);
    robot.add(head);

    const headMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.57, 40, 32),
        whiteMaterial
    );

    headMesh.scale.set(1, 0.92, 0.85);
    head.add(headMesh);

    // Face
    const face = new THREE.Mesh(
        new THREE.SphereGeometry(0.43, 32, 24),
        darkMaterial
    );

    face.scale.set(1, 0.73, 0.2);
    face.position.set(0, -0.015, 0.455);
    head.add(face);

    // ======================================
    // EYES
    // ======================================

    function createEye(x) {
        const eyeGroup = new THREE.Group();

        const eye = new THREE.Mesh(
            new THREE.SphereGeometry(0.075, 24, 20),
            eyeMaterial
        );

        eye.scale.set(1, 1.25, 0.55);
        eyeGroup.add(eye);

        eyeGroup.position.set(x, 0.015, 0.535);
        head.add(eyeGroup);

        return eyeGroup;
    }

    const leftEye = createEye(-0.17);
    const rightEye = createEye(0.17);

    // ======================================
    // IDLE SMILE
    // ======================================

    const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.012, 8, 24, Math.PI),
        eyeMaterial
    );

    smile.position.set(0, -0.13, 0.535);
    smile.rotation.z = Math.PI;
    head.add(smile);

    // ======================================
    // SPEAKING MOUTH
    // ======================================

    const mouthMaterial = new THREE.MeshStandardMaterial({
        color: 0x061522,
        roughness: 0.3,
        emissive: 0x071b2c,
        emissiveIntensity: 0.5
    });

    const mouth = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 24, 20),
        mouthMaterial
    );

    mouth.position.set(0, -0.13, 0.548);
    mouth.scale.set(1, 0.08, 0.22);
    mouth.visible = false;
    head.add(mouth);

    const mouthRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.008, 8, 24),
        eyeMaterial
    );

    mouthRim.position.set(0, -0.13, 0.552);
    mouthRim.scale.set(1, 0.08, 1);
    mouthRim.visible = false;
    head.add(mouthRim);

    // ======================================
    // ANTENNA
    // ======================================

    const antenna = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 20, 16),
        greenMaterial
    );

    antenna.position.set(0, 1.13, 0);
    robot.add(antenna);

    const antennaStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.025, 0.14, 12),
        blueMaterial
    );

    antennaStem.position.set(0, 1.04, 0);
    robot.add(antennaStem);

    // ======================================
    // BODY
    // ======================================

    const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.35, 0.48, 8, 24),
        whiteMaterial
    );

    body.position.set(0, -0.55, 0);
    body.scale.set(1, 1, 0.85);
    robot.add(body);

    // Chest badge
    const chestBadge = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 24, 20),
        greenMaterial
    );

    chestBadge.scale.set(1.15, 1, 0.35);
    chestBadge.position.set(0, -0.49, 0.305);
    robot.add(chestBadge);

    const chestDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 16, 12),
        blueMaterial
    );

    chestDot.position.set(0, -0.49, 0.355);
    robot.add(chestDot);

    // ======================================
    // ARMS
    // ======================================

    function createArm(side) {
        const armGroup = new THREE.Group();

        const shoulder = new THREE.Mesh(
            new THREE.SphereGeometry(0.15, 24, 20),
            blueMaterial
        );

        armGroup.add(shoulder);

        const arm = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.105, 0.25, 6, 16),
            whiteMaterial
        );

        arm.position.set(0, -0.22, 0);
        arm.rotation.z = side * -0.15;
        armGroup.add(arm);

        const hand = new THREE.Mesh(
            new THREE.SphereGeometry(0.115, 20, 16),
            greenMaterial
        );

        hand.position.set(0, -0.43, 0.015);
        armGroup.add(hand);

        armGroup.position.set(side * 0.43, -0.42, 0);
        armGroup.rotation.z = side * -0.18;

        robot.add(armGroup);

        return armGroup;
    }

    const leftArm = createArm(-1);
    const rightArm = createArm(1);

    // ======================================
    // FLOATING RINGS
    // ======================================

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.025, 12, 48),
        greenMaterial
    );

    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -1.24, 0);
    robot.add(ring);

    const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.29, 0.012, 10, 40),
        blueMaterial
    );

    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.set(0, -1.25, 0);
    robot.add(innerRing);

    // ======================================
    // SPEECH STATE
    // ======================================

    let speechSession = 0;
    let currentState = "idle";

    function setMascotState(state) {
        mascotContainer.dataset.state = state;
    }

    // ======================================
    // SHARED SPEECH FUNCTION
    // ======================================

    function speakQuestra(text) {
        if (
            !text ||
            !("speechSynthesis" in window)
        ) {
            return;
        }

        const session = ++speechSession;

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        utterance.lang = "en-US";
        utterance.rate = 0.95;
        utterance.pitch = 1.08;
        utterance.volume = 1;

        utterance.onstart = () => {
            if (session !== speechSession) return;

            setMascotState("speaking");

            mascotContainer.dispatchEvent(
                new CustomEvent("questra-speaking-start")
            );
        };

        utterance.onpause = () => {
            if (session !== speechSession) return;

            setMascotState("idle");
        };

        utterance.onresume = () => {
            if (session !== speechSession) return;

            setMascotState("speaking");
        };

        utterance.onend = () => {
            if (session !== speechSession) return;

            setMascotState("idle");
        };

        utterance.onerror = event => {
            if (session !== speechSession) return;

            setMascotState("idle");

            if (
                event.error !== "canceled" &&
                event.error !== "interrupted"
            ) {
                console.warn("QUESTRA speech error:", event.error);
            }
        };

        window.speechSynthesis.speak(utterance);

        return utterance;
    }

    // Make speech function available to other page modules.
    window.questraSpeak = speakQuestra;

    window.questraStopSpeaking = () => {
        speechSession++;

        window.speechSynthesis?.cancel();

        setMascotState("idle");
    };

    // ======================================
    // ANIMATION
    // ======================================

    const clock = new THREE.Clock();

    function animate() {
        const time = clock.getElapsedTime();

        const requestedState =
            mascotContainer.dataset.state || "idle";

        if (requestedState !== currentState) {
            currentState = requestedState;
        }

        const speaking = currentState === "speaking";
        const listening = currentState === "listening";

        // Floating movement
        robot.position.y = Math.sin(
            time * (speaking ? 3.2 : 1.8)
        ) * (speaking ? 0.075 : 0.055);

        // Body movement
        if (speaking) {
            robot.rotation.y = Math.sin(time * 2.1) * 0.12;
            robot.rotation.x = Math.sin(time * 3.4) * 0.025;

            body.position.y =
                -0.55 + Math.sin(time * 5.5) * 0.018;

        } else if (listening) {
            robot.rotation.y = Math.sin(time * 0.9) * 0.045;
            robot.rotation.x = 0.025;
            body.position.y = -0.55;

        } else {
            robot.rotation.y = Math.sin(time * 0.7) * 0.09;
            robot.rotation.x = 0;
            body.position.y = -0.55;
        }

        // Head movement
        if (speaking) {
            head.rotation.z = Math.sin(time * 3.3) * 0.055;
            head.rotation.x = Math.sin(time * 4.2) * 0.035;

        } else if (listening) {
            head.rotation.z =
                Math.sin(time * 1.1) * 0.025 - 0.045;

            head.rotation.x = 0.035;

        } else {
            head.rotation.z = Math.sin(time * 1.2) * 0.025;
            head.rotation.x = 0;
        }

        // Mouth movement
        if (speaking) {
            const mouthMovement =
                Math.abs(Math.sin(time * 10.5)) *
                (0.35 + Math.abs(Math.sin(time * 3.2)) * 0.65);

            const mouthOpen = 0.12 + mouthMovement * 1.9;

            smile.visible = false;
            mouth.visible = true;
            mouthRim.visible = true;

            mouth.scale.y = mouthOpen;
            mouthRim.scale.y = mouthOpen;

        } else {
            smile.visible = true;
            mouth.visible = false;
            mouthRim.visible = false;

            mouth.scale.y = 0.08;
            mouthRim.scale.y = 0.08;
        }

        // Arm gestures
        if (speaking) {
            leftArm.rotation.z =
                -0.18 + Math.sin(time * 4.2) * 0.16;

            rightArm.rotation.z =
                0.18 - Math.sin(time * 4.2 + 0.8) * 0.16;

            leftArm.rotation.x = Math.sin(time * 3.5) * 0.08;
            rightArm.rotation.x = Math.cos(time * 3.5) * 0.08;

        } else if (listening) {
            leftArm.rotation.z = -0.28;
            rightArm.rotation.z = 0.28;

            leftArm.rotation.x = 0;
            rightArm.rotation.x = 0;

        } else {
            leftArm.rotation.z =
                -0.18 + Math.sin(time * 1.5) * 0.035;

            rightArm.rotation.z =
                0.18 - Math.sin(time * 1.5) * 0.035;

            leftArm.rotation.x = 0;
            rightArm.rotation.x = 0;
        }

        // Eye blinking
        const blinkPosition = time % 4;
        let blink = 0;

        if (blinkPosition > 3.82) {
            blink = Math.max(
                0,
                1 - Math.abs(blinkPosition - 3.91) / 0.09
            );
        }

        const eyeScale = 1 - blink * 0.88;

        leftEye.scale.y = eyeScale;
        rightEye.scale.y = eyeScale;

        // Ring animation
        ring.rotation.z = time * (speaking ? 0.75 : 0.4);
        innerRing.rotation.z = -time * (speaking ? 0.85 : 0.55);

        renderer.render(scene, camera);
    }

    renderer.setAnimationLoop(animate);

    // ======================================
    // RESPONSIVE CANVAS
    // ======================================

    function resizeMascot() {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
    }

    window.addEventListener("resize", resizeMascot);

    if (window.ResizeObserver) {
        const resizeObserver = new ResizeObserver(resizeMascot);
        resizeObserver.observe(container);
    }

    // ======================================
    // DRAGGABLE MASCOT
    // ======================================

    let dragging = false;
    let moved = false;

    let startX = 0;
    let startY = 0;
    let originalLeft = 0;
    let originalTop = 0;

    mascotContainer.addEventListener("pointerdown", event => {
        if (event.button !== 0 && event.pointerType === "mouse") return;

        dragging = true;
        moved = false;

        const rect = mascotContainer.getBoundingClientRect();

        startX = event.clientX;
        startY = event.clientY;
        originalLeft = rect.left;
        originalTop = rect.top;

        mascotContainer.setPointerCapture(event.pointerId);
    });

    mascotContainer.addEventListener("pointermove", event => {
        if (!dragging) return;

        const deltaX = event.clientX - startX;
        const deltaY = event.clientY - startY;

        if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
            moved = true;
        }

        if (!moved) return;

        const maxLeft = window.innerWidth - mascotContainer.offsetWidth;
        const maxTop = window.innerHeight - mascotContainer.offsetHeight;

        const newLeft = Math.max(
            0,
            Math.min(maxLeft, originalLeft + deltaX)
        );

        const newTop = Math.max(
            0,
            Math.min(maxTop, originalTop + deltaY)
        );

        mascotContainer.style.left = `${newLeft}px`;
        mascotContainer.style.top = `${newTop}px`;
        mascotContainer.style.right = "auto";
        mascotContainer.style.bottom = "auto";
    });

    function stopDragging() {
        dragging = false;

        setTimeout(() => {
            moved = false;
        }, 300);
    }

    mascotContainer.addEventListener("pointerup", stopDragging);
    mascotContainer.addEventListener("pointercancel", stopDragging);

    // ======================================
    // ASSISTANT PANEL
    // ======================================

    const questraToggle = document.getElementById("questra-toggle");
    const questraPanel = document.getElementById("questra-panel");
    const questraClose = document.getElementById("questra-close");
    const questraSpeech = document.getElementById("questra-speech");

    function openQuestra() {
        if (!questraPanel || !questraToggle) return;

        questraPanel.classList.add("open");
        questraPanel.setAttribute("aria-hidden", "false");
        questraToggle.setAttribute("aria-expanded", "true");

        questraSpeech?.classList.remove("show");
    }

    function closeQuestra() {
        if (!questraPanel || !questraToggle) return;

        questraPanel.classList.remove("open");
        questraPanel.setAttribute("aria-hidden", "true");
        questraToggle.setAttribute("aria-expanded", "false");
    }

    function toggleQuestra() {
        if (!questraPanel) return;

        if (questraPanel.classList.contains("open")) {
            closeQuestra();
        } else {
            openQuestra();
        }
    }

    questraToggle?.addEventListener("click", toggleQuestra);
    questraClose?.addEventListener("click", closeQuestra);

    mascotContainer.addEventListener("click", event => {
        if (event.target.closest("#questra-toggle")) return;

        if (moved) {
            moved = false;
            return;
        }

        toggleQuestra();
    });

    document.addEventListener("click", event => {
        if (
            questraPanel?.classList.contains("open") &&
            !questraPanel.contains(event.target) &&
            !mascotContainer.contains(event.target)
        ) {
            closeQuestra();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeQuestra();
        }
    });

    // ======================================
    // CREATE SURVEY WELCOME INTRODUCTION
    // ======================================

    const welcomeMessage =
        "Hello! I'm QUESTRA, your intelligent survey companion. " +
        "I'll help you create better survey questions, choose suitable " +
        "answer options, and build your survey with AI. " +
        "Let's create something great together!";

    let welcomeStarted = false;

    function showWelcome() {
        if (!questraSpeech) return;

        questraSpeech.textContent = welcomeMessage;
        questraSpeech.classList.add("show");

        setTimeout(() => {
            questraSpeech.classList.remove("show");
        }, 10000);
    }

    function tryWelcomeSpeech() {
        if (
            welcomeStarted ||
            !("speechSynthesis" in window)
        ) {
            return;
        }

        speakQuestra(welcomeMessage);
        welcomeStarted = true;
    }

    showWelcome();

    // Attempt autoplay.
    setTimeout(() => {
        tryWelcomeSpeech();
    }, 1800);

    // Browser autoplay fallback.
    function unlockWelcomeSpeech() {
        if (!welcomeStarted) {
            tryWelcomeSpeech();
        }

        window.removeEventListener("pointerdown", unlockWelcomeSpeech);
        window.removeEventListener("keydown", unlockWelcomeSpeech);
    }

    window.addEventListener("pointerdown", unlockWelcomeSpeech);
    window.addEventListener("keydown", unlockWelcomeSpeech);

    // ======================================
    // FEATURE NAVIGATION
    // ======================================

    // ======================================
    // WISE — SHARED VOICE COMMAND ENGINE
    // ======================================

    const WISE_API = (
        window.API_BASE_URL || "https://formora-backend-f231b.containers.snapdeploy.app/api"
    ).replace(/\/$/, "");

    const WISE_TOKEN = () =>
        localStorage.getItem("formora_token");

    const pageName = window.location.pathname.toLowerCase();

    let pageMode = pageName.includes("questra-generate")
        ? "generate"
        : pageName.includes("questra-improve")
            ? "improve"
            : pageName.includes("questra-suggestions")
                ? "suggest"
                : "home";

    let recognition = null;
    let isListening = false;
    let isPaused = false;
    let lastTranscript = "";
    let pendingAction = null;
    let recognitionSupported = false;

    const pageIntroductions = {
        suggest:
            "Welcome to QUESTRA. Tell me your survey topic and I will suggest relevant questions. You can also ask me to read or change your suggestions.",

        generate:
            "Welcome to QUESTRA. Tell me what kind of survey you want to create. I can generate questions, add or edit questions, change question types and manage answer options.",

        improve:
            "Welcome to QUESTRA. Share your existing questions and I will help improve them. You can ask me to review, rewrite or explain your questions.",

        home:
            "Welcome to QUESTRA. I am your intelligent survey assistant. Choose a feature and I will help you."
    };

    // ======================================
    // WISE VOICE CONTROL INTERFACE
    // ======================================

    if (questraPanel) {
        let voiceControls = document.getElementById("wise-controls");

        if (!voiceControls) {
            voiceControls = document.createElement("div");
            voiceControls.id = "wise-controls";

            voiceControls.style.cssText = `
                display:flex;
                flex-wrap:wrap;
                align-items:center;
                gap:10px;
                padding:14px;
                margin:12px 0;
                border-radius:14px;
                background:rgba(22,132,91,.08);
                border:1px solid rgba(22,132,91,.2);
            `;

            voiceControls.innerHTML = `
                <button type="button" id="wise-mic"
                    style="border:0;border-radius:10px;padding:10px 15px;
                    background:#16845b;color:white;cursor:pointer;">
                    🎙 Start Listening
                </button>

                <button type="button" id="wise-stop"
                    style="border:0;border-radius:10px;padding:10px 12px;
                    background:#e8eef5;color:#10243c;cursor:pointer;">
                    ■ Stop
                </button>

                <button type="button" id="wise-repeat"
                    style="border:0;border-radius:10px;padding:10px 12px;
                    background:#e8eef5;color:#10243c;cursor:pointer;">
                    ↻ Repeat
                </button>

                <span id="wise-status"
                    style="font-size:13px;color:#16845b;font-weight:600;">
                    Voice assistant ready
                </span>
            `;

            questraPanel.prepend(voiceControls);
        }
    }

    const wiseMic = document.getElementById("wise-mic");
    const wiseStop = document.getElementById("wise-stop");
    const wiseRepeat = document.getElementById("wise-repeat");
    const wiseStatus = document.getElementById("wise-status");

    function setWiseStatus(message) {
        if (wiseStatus) wiseStatus.textContent = message;
    }

    function setWiseState(state) {
        setMascotState(state);
        if (state === "listening") {
            setWiseStatus("Listening...");
        } else if (state === "speaking") {
            setWiseStatus("QUESTRA is speaking...");
        } else if (state === "idle") {
            if (!isListening) setWiseStatus("Voice assistant ready");
        }
    }

    // ======================================
    // PAGE INTRODUCTION
    // ======================================

    let pageIntroSpoken = false;

    function speakPageIntroduction() {
        if (pageIntroSpoken) return;

        pageIntroSpoken = true;

        const introduction =
            pageIntroductions[pageMode] || pageIntroductions.home;

        if (questraSpeech) {
            questraSpeech.textContent = introduction;
            questraSpeech.classList.add("show");
        }

        speakQuestra(introduction);
    }

    // Browser speech autoplay may be blocked.
    // Speak the introduction after the user's first interaction.
    document.addEventListener("click", function wiseFirstInteraction() {
        if (!pageIntroSpoken) {
            speakPageIntroduction();
        }
    }, { once: true });

    // ======================================
    // SPEECH RECOGNITION
    // ======================================

    const SpeechRecognitionAPI =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (SpeechRecognitionAPI) {
        recognitionSupported = true;

        recognition = new SpeechRecognitionAPI();
        recognition.lang = "en-US";
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            isListening = true;
            isPaused = false;

            setWiseState("listening");

            if (wiseMic) {
                wiseMic.textContent = "🎙 Listening...";
            }
        };

        recognition.onresult = async event => {
            const transcript = event.results[
                event.results.length - 1
            ][0].transcript.trim();

            if (!transcript) return;

            lastTranscript = transcript;

            setWiseStatus("Processing: " + transcript);

            setMascotState("idle");

            await processWiseCommand(transcript);
        };

        recognition.onerror = event => {
            console.warn("WISE recognition error:", event.error);

            if (event.error === "not-allowed" ||
                event.error === "service-not-allowed") {
                setWiseStatus("Microphone permission denied.");
            } else if (event.error === "no-speech") {
                setWiseStatus("No speech detected. Try again.");
            } else {
                setWiseStatus("Voice recognition error: " + event.error);
            }

            isListening = false;

            if (wiseMic) {
                wiseMic.textContent = "🎙 Start Listening";
            }

            setMascotState("idle");
        };

        recognition.onend = () => {
            isListening = false;

            if (wiseMic) {
                wiseMic.textContent = "🎙 Start Listening";
            }

            if (!isPaused) {
                setMascotState("idle");
            }
        };
    } else {
        setWiseStatus(
            "Voice recognition is not supported in this browser."
        );

        if (wiseMic) wiseMic.disabled = true;
    }

    function startWiseListening() {
        if (!recognitionSupported || !recognition) {
            speakQuestra(
                "Voice recognition is not supported in this browser."
            );
            return;
        }

        if (isListening) return;

        try {
            window.speechSynthesis?.cancel();
            recognition.start();
        } catch (error) {
            console.warn("WISE microphone:", error);
            setWiseStatus("Microphone could not start. Try again.");
        }
    }

    function stopWiseListening() {
        isPaused = false;

        if (recognition && isListening) {
            recognition.stop();
        }

        isListening = false;

        window.questraStopSpeaking();

        if (wiseMic) {
            wiseMic.textContent = "🎙 Start Listening";
        }

        setMascotState("idle");
        setWiseStatus("Voice assistant stopped.");
    }

    window.questraStartListening = startWiseListening;
    window.questraStopListening = stopWiseListening;

    window.questraVoiceState = () => ({
        pageMode,
        isListening,
        isPaused,
        lastTranscript
    });

    wiseMic?.addEventListener("click", startWiseListening);
    wiseStop?.addEventListener("click", stopWiseListening);

    wiseRepeat?.addEventListener("click", () => {
        if (lastTranscript) {
            speakQuestra("You said: " + lastTranscript);
        } else {
            speakQuestra(
                pageIntroductions[pageMode] || pageIntroductions.home
            );
        }
    });

    // ======================================
    // WISE ACTION DISPATCH
    // ======================================

    function dispatchWiseAction(action, extra = {}) {
        const detail = {
            action,
            pageMode,
            ...extra
        };

        document.dispatchEvent(
            new CustomEvent("questra-ai-action", { detail })
        );

        document.dispatchEvent(
            new CustomEvent("questra-voice-command", { detail })
        );
    }

    function getGeneratedSurvey() {
        return window.questraGeneratedSurvey || null;
    }

    function speakActionResult(message) {
        setWiseStatus(message);
        speakQuestra(message);
    }

    // ======================================
    // QUESTION NUMBER EXTRACTION
    // ======================================

   
    // ======================================
    // WISE — SMART NUMBER RECOGNITION
    // ======================================

    function wiseNumber(value) {
        const numbers = {
            first: 1,
            one: 1,
            two: 2,
            three: 3,
            four: 4,
            five: 5,
            six: 6,
            seven: 7,
            eight: 8,
            nine: 9,
            ten: 10,
            eleven: 11,
            twelve: 12,
            thirteen: 13,
            fourteen: 14,
            fifteen: 15,
            sixteen: 16,
            seventeen: 17,
            eighteen: 18,
            nineteen: 19,
            twenty: 20,
            last: -1
        };

        const normalized = String(value || "").toLowerCase().trim();

        if (/^\d+$/.test(normalized)) {
            return Number(normalized);
        }

        return numbers[normalized] ?? null;
    }

    function extractQuestionIndex(text, survey) {
        const command = text.toLowerCase();

        if (/\blast question\b/.test(command)) {
            return survey.questions.length - 1;
        }

        if (/\b(first question|question first)\b/.test(command)) {
            return 0;
        }

        const match = command.match(
            /(?:question|q)\s*(?:number\s*)?(\d+|first|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)/i
        );

        if (!match) return -1;

        const number = wiseNumber(match[1]);

        return number === null ? -1 : number - 1;
    }

    function extractCount(text) {
        const match = text.toLowerCase().match(
            /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b/
        );

        if (!match) return 1;

        return Math.max(1, Math.min(20, wiseNumber(match[1]) || 1));
    }

    // ======================================
    // WISE — COMPLETE GENERATOR COMMANDS
    // ======================================

    async function executeGenerateCommand(text) {
        const command = text.toLowerCase().trim();
        const generated = getGeneratedSurvey();

        // CONFIRM PENDING ACTION
        if (/^(confirm|yes|do it|yes please|go ahead)$/i.test(command)) {
            if (!pendingAction) {
                speakActionResult("There is no pending action.");
                return true;
            }

            const action = pendingAction;
            pendingAction = null;

            const success = await action();

            speakActionResult(
                success ? "Confirmed. Done." : "The action could not be completed."
            );

            return true;
        }

        // CANCEL
        if (/^(cancel|no|never mind|cancel it)$/i.test(command)) {
            pendingAction = null;
            speakActionResult("The action has been cancelled.");
            return true;
        }

        if (!generated || !generated.get()) {
            if (/generate|create/i.test(command)) {
                const topic = document.getElementById("questra-topic");
                const button = document.getElementById("questra-submit");

                if (topic && button) {
                    topic.value = text.replace(
                        /^(please\s+)?(generate|create)\s+(a\s+)?survey\s*(about|on|for)?\s*/i,
                        ""
                    ).trim();

                    if (!topic.value) {
                        speakActionResult("Please tell me your survey topic.");
                        return true;
                    }

                    button.click();
                    speakActionResult("Generating your survey.");
                    return true;
                }
            }

            speakActionResult("Please generate a survey first.");
            return true;
        }

        const survey = generated.get();

        // STOP READING
        if (/^(stop reading|stop speaking|be quiet)$/i.test(command)) {
            window.questraStopSpeaking();
            return true;
        }

        // READ ALL
        if (/read all|read every question|read all questions|speak all questions|tell me all questions|recite all questions/i.test(command)) {
            speakQuestra(generated.read());
            return true;
        }

        // READ FIRST QUESTION
        if (/read (the )?first question|speak (the )?first question|tell me (the )?first question/i.test(command)) {
            const q = survey.questions[0];

            if (q) {
                speakQuestra(
                    `First question. ${q.questionText}. ${q.questionType}. ${
                        q.options?.length ? "Options: " + q.options.join(", ") : ""
                    }`
                );
            } else {
                speakActionResult("There are no questions.");
            }

            return true;
        }

        // READ LAST QUESTION
        if (/read (the )?last question|speak (the )?last question|tell me (the )?last question/i.test(command)) {
            const index = survey.questions.length - 1;
            const q = survey.questions[index];

            if (q) {
                speakQuestra(
                    `Last question. ${q.questionText}. ${q.questionType}. ${
                        q.options?.length ? "Options: " + q.options.join(", ") : ""
                    }`
                );
            } else {
                speakActionResult("There are no questions.");
            }

            return true;
        }

        // READ QUESTION NUMBER
        if (/^(read|speak|tell me|recite|repeat)\b/i.test(command)) {
            const index = extractQuestionIndex(command, survey);

            if (index >= 0 && survey.questions[index]) {
                const q = survey.questions[index];

                speakQuestra(
                    `Question ${index + 1}. ${q.questionText}. ` +
                    `Answer type: ${q.questionType}. ` +
                    (q.options?.length
                        ? `Options: ${q.options.join(", ")}.`
                        : "")
                );
            } else {
                speakActionResult("I could not find that question number.");
            }

            return true;
        }

        // GENERATE MORE — AI QUESTIONS
if (/\b(generate|create|make|produce)\b/i.test(command) &&
    /\b(more|additional|extra|new)\b/i.test(command)) {

            const count = extractCount(command);

            speakActionResult(`Generating ${count} additional questions.`);

            try {
                const added = await generated.generateMore(count);

                speakActionResult(
                    `${added} new AI-generated questions have been added.`
                );
            } catch (error) {
                speakActionResult(error.message || "Could not generate more questions.");
            }

            return true;
        }

        // ADD MULTIPLE BLANK QUESTIONS
        if (/\b(add|insert|include)\b/i.test(command) &&
            /\b(question|questions)\b/i.test(command)) {

            const count = extractCount(command);

            for (let i = 0; i < count; i++) {
                generated.addQuestion({
                    questionText: "",
                    questionType: "text"
                });
            }

            speakActionResult(
                count === 1
                    ? "One new question has been added."
                    : `${count} new empty questions have been added.`
            );

            return true;
        }

        // EDIT QUESTION TEXT
        const editMatch = command.match(
            /^(?:please\s+)?(?:edit|change|modify|update|rewrite)\s+(?:the\s+)?question\s+(?:number\s+)?(\d+|first|one|two|three|four|five|six|seven|eight|nine|ten|last)\s+(?:to|as|with|into)\s+(.+)$/i
        );

        if (editMatch) {
            const number = wiseNumber(editMatch[1]);

            const index = number === -1
                ? survey.questions.length - 1
                : number - 1;

            const success = generated.editQuestion(index, editMatch[2]);

            speakActionResult(
                success
                    ? `Question ${index + 1} has been updated.`
                    : "I could not update that question."
            );

            return true;
        }

        // CHANGE QUESTION TYPE / ANSWER TYPE
        const typeMatch = command.match(
            /(?:change|convert|switch|set|make)\s+(?:the\s+)?(?:answer\s+type|question\s+type|type)?\s*(?:of\s+)?question\s+(?:number\s+)?(\d+|first|one|two|three|four|five|six|seven|eight|nine|ten|last)\s+(?:to|into|as)\s+(.+)$/i
        );

        if (typeMatch) {
            const number = wiseNumber(typeMatch[1]);

            const index = number === -1
                ? survey.questions.length - 1
                : number - 1;

            const typeText = typeMatch[2];

            let type = null;

            if (/multiple choice|multiple-choice|radio/i.test(typeText)) type = "multiple-choice";
            else if (/checkbox/i.test(typeText)) type = "checkbox";
            else if (/dropdown|drop down/i.test(typeText)) type = "dropdown";
            else if (/rating|scale/i.test(typeText)) type = "rating";
            else if (/yes.?no|boolean/i.test(typeText)) type = "yes-no";
            else if (/text|written|open.?ended/i.test(typeText)) type = "text";

            if (!type) {
                speakActionResult("I did not recognize that answer type.");
                return true;
            }

            const success = generated.changeQuestionType(index, type);

            speakActionResult(
                success
                    ? `Question ${index + 1} is now ${type}.`
                    : "I could not change that question type."
            );

            return true;
        }

        // ADD ANSWER OPTION
        if (/\b(add|insert|include)\b/i.test(command) &&
            /\b(option|choice|answer)\b/i.test(command)) {

            const index = extractQuestionIndex(command, survey);

            const optionMatch = text.match(
                /(?:option|choice|answer)\s+(?:called\s+)?(.+?)\s+(?:to|for|in)\s+question/i
            );

            const option = optionMatch ? optionMatch[1].trim() : "";

            if (index < 0 || !option) {
                speakActionResult(
                    "Please say the option text and the question number."
                );
                return true;
            }

            const success = generated.addOption(index, option);

            speakActionResult(
                success ? "Option added." : "I could not add that option."
            );

            return true;
        }

        // REMOVE ANSWER OPTION
        if (/\b(remove|delete|drop|erase)\b/i.test(command) &&
            /\b(option|choice)\b/i.test(command)) {

            const index = extractQuestionIndex(command, survey);

            const optionMatch = command.match(
                /(?:option|choice)\s*(\d+|first|one|two|three|four|five|six|seven|eight|nine|ten)/
            );

            const optionNumber = optionMatch
                ? wiseNumber(optionMatch[1])
                : null;

            if (index < 0 || optionNumber === null) {
                speakActionResult(
                    "Please specify both the option number and question number."
                );
                return true;
            }

            const optionIndex = optionNumber - 1;

            pendingAction = () =>
                generated.removeOption(index, optionIndex);

            speakActionResult(
                `Are you sure you want to delete option ${optionNumber} from question ${index + 1}? Say confirm or cancel.`
            );

            return true;
        }

        // REMOVE / DELETE QUESTION
        if (/\b(remove|delete|drop|erase)\b/i.test(command) &&
            /\b(question|questions)\b/i.test(command)) {

            const index = extractQuestionIndex(command, survey);

            if (index < 0 || !survey.questions[index]) {
                speakActionResult(
                    "Please specify a valid question number."
                );
                return true;
            }

            pendingAction = () => generated.removeQuestion(index);

            speakActionResult(
                `Are you sure you want to delete question ${index + 1}? Say confirm or cancel.`
            );

            return true;
        }

        // SAVE DRAFT
        if (/save.*draft|save as draft/i.test(command)) {
            generated.save("draft");
            speakActionResult("Saving your survey as a draft.");
            return true;
        }

        // PUBLISH
        if (/publish/i.test(command)) {
            pendingAction = () => {
                generated.save("published");
                return true;
            };

            speakActionResult(
                "Are you sure you want to publish this survey? Say confirm or cancel."
            );

            return true;
        }

        return false;
    }


    // ======================================
    // WISE BACKEND COMMAND INTERPRETATION
    // ======================================

    async function sendCommandToBackend(transcript) {
        const authToken = WISE_TOKEN();

        if (!authToken) return null;

        try {
            const response = await fetch(`${WISE_API}/questra/command`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    transcript,
                    pageMode,
                    context: {
                        page: window.location.pathname,
                        survey: getGeneratedSurvey()?.get?.() || null
                    }
                })
            });

            const data = await response.json();

            if (!response.ok || data.success === false) {
                console.warn("WISE command API:", data.message);
                return null;
            }

            return data.data || data.result || data;
        } catch (error) {
            console.warn(
                "WISE command interpretation unavailable:",
                error.message
            );
            return null;
        }
    }

    // ======================================
    // MAIN VOICE COMMAND PROCESSOR
    // ======================================

    async function processWiseCommand(transcript) {
        const command = transcript.toLowerCase().trim();

        if (!command) return;

        // Stop command.
        if (/^(stop|stop speaking|be quiet|silence)$/i.test(command)) {
            stopWiseListening();
            return;
        }

        // Repeat command.
        if (/^(repeat|say again|repeat that|read again)$/i.test(command)) {
            if (lastTranscript) {
                speakQuestra("You said: " + lastTranscript);
            }
            return;
        }

        // Cancel pending action.
        if (/^(cancel|never mind|cancel it)$/i.test(command)) {
            pendingAction = null;
            speakActionResult("Cancelled.");
            return;
        }

        // Page-specific generator commands.
        if (pageMode === "generate") {
           const handled = await executeGenerateCommand(transcript);
if (handled) return;
        }

        // Page-specific commands for Suggestions and Improve.
        if (pageMode === "suggest" || pageMode === "improve") {
            if (/read|speak|repeat/i.test(command)) {
                const resultArea =
                    document.getElementById("questra-result") ||
                    document.querySelector(".questra-result");

                if (resultArea?.innerText.trim()) {
                    speakQuestra(resultArea.innerText);
                } else {
                    speakActionResult("There is no result to read yet.");
                }

                return;
            }

            if (/generate|suggest|improve|rewrite|review|create/i.test(command)) {
                const input =
                    document.getElementById("questra-topic") ||
                    document.getElementById("questra-input") ||
                    document.querySelector("textarea");

                if (input && !input.value.trim()) {
                    speakActionResult(
                        pageMode === "suggest"
                            ? "Please tell me your survey topic."
                            : "Please provide the questions you want me to improve."
                    );
                    input.focus();
                    return;
                }

                dispatchWiseAction("process_request", {
                    transcript,
                    input: input?.value || ""
                });

                const button =
                    document.getElementById("questra-submit") ||
                    document.getElementById("questra-continue");

                if (button) {
                    button.click();
                    speakActionResult("I am processing your request.");
                } else {
                    speakActionResult(
                        "Your request has been sent to the page."
                    );
                }

                return;
            }
        }

        // Try the backend interpreter for other commands.
        const backendResult = await sendCommandToBackend(transcript);

        if (backendResult) {
            const action =
                backendResult.action ||
                backendResult.command ||
                backendResult.intent;

            if (action) {
                dispatchWiseAction(action, {
                    ...backendResult,
                    transcript
                });
            }

            const message =
                backendResult.message ||
                backendResult.response ||
                backendResult.reply;

            if (message) {
                speakQuestra(String(message));
                return;
            }
        }

        dispatchWiseAction("unrecognized", { transcript });

        speakActionResult(
            "I am sorry, I did not understand that command. Please try again."
        );
    }

    // ======================================
    // PANEL LIFECYCLE
    // ======================================

    const originalCloseQuestra = closeQuestra;

    closeQuestra = function () {
        stopWiseListening();
        originalCloseQuestra();
    };

    console.log("WISE shared voice command engine initialized.");

    const questraHome = document.getElementById("questra-home");
    const questraWorkspace = document.getElementById("questra-workspace");

    const questraBack = document.getElementById("questra-back");
    const questraInput = document.getElementById("questra-input");
    const questraContinue = document.getElementById("questra-continue");

    const questraModeTitle = document.getElementById("questra-mode-title");
    const questraModeDescription =
        document.getElementById("questra-mode-description");
    const questraModeIcon = document.getElementById("questra-mode-icon");

    const questraInputLabel = document.getElementById("questra-input-label");
    const questraInputHint = document.getElementById("questra-input-hint");

    const questraResult = document.getElementById("questra-result");

    let currentQuestraMode = null;

    const questraModes = {
        suggest: {
            title: "Suggest Questions",
            description: "Get intelligent questions for your survey.",
            icon: "bi-lightbulb",
            label: "Survey Topic",
            placeholder: "e.g. Customer satisfaction with our online shopping service...",
            hint: "Describe your survey topic. QUESTRA will use it to suggest relevant questions."
        },

        generate: {
            title: "Generate a Survey",
            description: "Create a complete survey from a simple idea.",
            icon: "bi-magic",
            label: "Survey Topic and Details",
            placeholder: "e.g. Create a customer satisfaction survey for an online clothing store...",
            hint: "Explain your survey purpose and target audience."
        },

        improve: {
            title: "Improve My Questions",
            description: "Make your survey questions clearer and more effective.",
            icon: "bi-chat-square-text",
            label: "Existing Questions",
            placeholder: "Paste your existing survey questions here...",
            hint: "Enter the questions you want QUESTRA to review and improve."
        }
    };

    // ======================================
    // DEDICATED FEATURE PAGE NAVIGATION
    // ======================================

    const questraFeaturePages = {
        suggest: "questra-suggestions.html",
        generate: "questra-generate.html",
        improve: "questra-improve.html"
    };

    document.querySelectorAll("[data-questra-mode]").forEach(button => {
        button.addEventListener("click", () => {
            const mode = button.dataset.questraMode;
            const page = questraFeaturePages[mode];

            if (!page) {
                console.error("QUESTRA: Invalid feature selected.");
                return;
            }

            window.location.href = page;
        });
    });

    // ======================================
    // RETURN TO ASSISTANT HOME
    // ======================================

    questraBack?.addEventListener("click", () => {
        if (questraWorkspace) questraWorkspace.hidden = true;
        if (questraHome) questraHome.hidden = false;

        currentQuestraMode = null;

        if (questraResult) questraResult.hidden = true;
    });

    // ======================================
    // AI REQUESTS
    // ======================================

    questraContinue?.addEventListener("click", async () => {
        const userInput = questraInput?.value.trim();

        if (!userInput) {
            questraInput?.focus();

            if (questraInput) {
                questraInput.style.borderColor = "#dc3545";

                questraInput.addEventListener("input", () => {
                    questraInput.style.borderColor = "";
                }, { once: true });
            }

            return;
        }

        const token = localStorage.getItem("formora_token");

        if (!token) {
            if (questraResult) {
                questraResult.hidden = false;
                questraResult.textContent =
                    "Please log in again to use QUESTRA.";
            }
            return;
        }

        const endpoints = {
            suggest: "suggest",
            generate: "generate",
            improve: "improve"
        };

        const endpoint = endpoints[currentQuestraMode];

        if (!endpoint) return;

        // Stop previous speech before processing a new request.
        window.questraStopSpeaking();

        questraContinue.disabled = true;
        questraContinue.innerHTML =
            '<span class="spinner-border spinner-border-sm"></span> QUESTRA is thinking...';

        if (questraResult) {
            questraResult.hidden = false;
            questraResult.textContent =
                "QUESTRA is analyzing your input. Please wait...";
        }

        try {
            const response = await fetch(
                const response = await fetch(
    `${window.APP_CONFIG.API_BASE_URL}/questra/${endpoint}`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },

                    body: JSON.stringify(
                        currentQuestraMode === "improve"
                            ? { questions: userInput }
                            : { topic: userInput }
                    )
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message ||
                    "QUESTRA could not process your request."
                );
            }

            if (questraResult) {
                questraResult.textContent = result.data;
            }

            // Speak the AI-generated response.
            if (typeof result.data === "string" && result.data.trim()) {
                speakQuestra(result.data.trim());
            }

        } catch (error) {
            console.error("QUESTRA AI Error:", error);

            if (questraResult) {
                questraResult.textContent =
                    error.message || "Unable to connect to QUESTRA AI.";
            }

        } finally {
            questraContinue.disabled = false;
            questraContinue.innerHTML =
                'Continue <i class="bi bi-arrow-right"></i>';
        }
    });

    console.log("QUESTRA 3D mascot and Create Survey assistant initialized.");
}
