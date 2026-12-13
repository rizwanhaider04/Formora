
import * as THREE from "three";

const container = document.getElementById("questra-canvas");
const mascot = document.getElementById("questra-container");

if (!container || !mascot) {
    console.error("QUESTRA: Mascot HTML elements not found.");
} else {
    // =====================================
    // SCENE AND CAMERA
    // =====================================

    const scene = new THREE.Scene();

   const camera = new THREE.PerspectiveCamera(
    33,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    100
);

camera.position.set(0, 0, 4.0);

   const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";
renderer.domElement.style.display = "block";

container.appendChild(renderer.domElement);

    // =====================================
    // LIGHTING
    // =====================================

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

    // =====================================
    // MATERIALS
    // =====================================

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

    // =====================================
    // ROBOT
    // =====================================

    const robot = new THREE.Group();
robot.scale.set(1.10, 1.10, 1.10);
scene.add(robot);

    // =====================================
    // HEAD
    // =====================================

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

    // =====================================
    // EYES
    // =====================================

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

    // =====================================
    // IDLE SMILE
    // =====================================

    const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.012, 8, 24, Math.PI),
        eyeMaterial
    );

    smile.position.set(0, -0.13, 0.535);
    smile.rotation.z = Math.PI;
    head.add(smile);

    // =====================================
    // ANIMATED DIGITAL MOUTH
    // =====================================

    const mouth = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 24, 20),
        new THREE.MeshStandardMaterial({
            color: 0x061522,
            roughness: 0.3,
            emissive: 0x071b2c,
            emissiveIntensity: 0.5
        })
    );

    mouth.position.set(0, -0.13, 0.548);
    mouth.scale.set(1, 0.08, 0.22);
    mouth.visible = false;
    head.add(mouth);

    // Blue mouth rim
    const mouthRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.065, 0.008, 8, 24),
        eyeMaterial
    );

    mouthRim.position.set(0, -0.13, 0.552);
    mouthRim.scale.set(1, 0.08, 1);
    mouthRim.visible = false;
    head.add(mouthRim);

    // =====================================
    // ANTENNA
    // =====================================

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

    // =====================================
    // BODY
    // =====================================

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

    // =====================================
    // ARMS
    // =====================================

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

    // =====================================
    // FLOATING RINGS
    // =====================================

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

    // =====================================
    // ANIMATION STATE
    // =====================================

    const clock = new THREE.Clock();

    let currentState = "idle";

    function animate() {
        const time = clock.getElapsedTime();

        // Read the state updated by the voice engine.
        const requestedState = mascot.dataset.state || "idle";

        if (requestedState !== currentState) {
            currentState = requestedState;
        }

        const speaking = currentState === "speaking";
        const listening = currentState === "listening";

        // =================================
        // FLOATING MOVEMENT
        // =================================

        const floatSpeed = speaking ? 3.2 : 1.8;
        const floatAmount = speaking ? 0.075 : 0.055;

        robot.position.y =
            Math.sin(time * floatSpeed) * floatAmount;

        // =================================
        // BODY MOVEMENT
        // =================================

        if (speaking) {
            robot.rotation.y =
                Math.sin(time * 2.1) * 0.12;

            robot.rotation.x =
                Math.sin(time * 3.4) * 0.025;

            body.position.y =
                -0.55 + Math.sin(time * 5.5) * 0.018;
        } else if (listening) {
            robot.rotation.y =
                Math.sin(time * 0.9) * 0.045;

            robot.rotation.x = 0.025;
            body.position.y = -0.55;
        } else {
            robot.rotation.y =
                Math.sin(time * 0.7) * 0.09;

            robot.rotation.x = 0;
            body.position.y = -0.55;
        }

        // =================================
        // HEAD MOVEMENT
        // =================================

        if (speaking) {
            head.rotation.z =
                Math.sin(time * 3.3) * 0.055;

            head.rotation.x =
                Math.sin(time * 4.2) * 0.035;
        } else if (listening) {
            head.rotation.z =
                Math.sin(time * 1.1) * 0.025 - 0.045;

            head.rotation.x = 0.035;
        } else {
            head.rotation.z =
                Math.sin(time * 1.2) * 0.025;

            head.rotation.x = 0;
        }

        // =================================
        // MOUTH ANIMATION
        // =================================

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

        // =================================
        // ARM GESTURES
        // =================================

        if (speaking) {
            leftArm.rotation.z =
                -0.18 + Math.sin(time * 4.2) * 0.16;

            rightArm.rotation.z =
                0.18 - Math.sin(time * 4.2 + 0.8) * 0.16;

            leftArm.rotation.x =
                Math.sin(time * 3.5) * 0.08;

            rightArm.rotation.x =
                Math.cos(time * 3.5) * 0.08;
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

        // =================================
        // EYE BLINKING
        // =================================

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

        // =================================
        // RING ANIMATION
        // =================================

        ring.rotation.z = time * (speaking ? 0.75 : 0.4);
        innerRing.rotation.z = -time * (speaking ? 0.85 : 0.55);

        renderer.render(scene, camera);
    }

    renderer.setAnimationLoop(animate);

    // =====================================
    // RESPONSIVE CANVAS
    // =====================================

   function resizeMascot() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (width <= 0 || height <= 0) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);
}

resizeMascot();

window.addEventListener("resize", resizeMascot);

if (window.ResizeObserver) {
    const resizeObserver = new ResizeObserver(resizeMascot);
    resizeObserver.observe(container);
}

    window.addEventListener("resize", resizeMascot);

    if (window.ResizeObserver) {
        const resizeObserver = new ResizeObserver(resizeMascot);
        resizeObserver.observe(container);
    }

    // =====================================
    // DRAGGABLE MASCOT
    // =====================================

    let dragging = false;
    let moved = false;

    let startX = 0;
    let startY = 0;
    let originalLeft = 0;
    let originalTop = 0;

    mascot.addEventListener("pointerdown", event => {
        if (event.button !== 0 && event.pointerType === "mouse") {
            return;
        }

        dragging = true;
        moved = false;

        const rect = mascot.getBoundingClientRect();

        startX = event.clientX;
        startY = event.clientY;
        originalLeft = rect.left;
        originalTop = rect.top;

        mascot.setPointerCapture(event.pointerId);
    });

    mascot.addEventListener("pointermove", event => {
        if (!dragging) return;

        const deltaX = event.clientX - startX;
        const deltaY = event.clientY - startY;

        if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
            moved = true;
        }

        if (!moved) return;

        const maxLeft = window.innerWidth - mascot.offsetWidth;
        const maxTop = window.innerHeight - mascot.offsetHeight;

        const newLeft = Math.max(
            0,
            Math.min(maxLeft, originalLeft + deltaX)
        );

        const newTop = Math.max(
            0,
            Math.min(maxTop, originalTop + deltaY)
        );

        mascot.style.left = `${newLeft}px`;
        mascot.style.top = `${newTop}px`;
        mascot.style.right = "auto";
        mascot.style.bottom = "auto";
    });

    function stopDragging() {
        dragging = false;

        setTimeout(() => {
            moved = false;
        }, 300);
    }

    mascot.addEventListener("pointerup", stopDragging);
    mascot.addEventListener("pointercancel", stopDragging);

    console.log("QUESTRA shared animated 3D mascot initialized.");
}
