(function () {
    "use strict";

    if (!window.THREE) {
        return;
    }

    const canvas = document.getElementById("infrastructure-canvas");
    const container = document.getElementById("infrastructure-visual");
    if (!canvas || !container) {
        return;
    }

    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const camera = new THREE.OrthographicCamera(-5.5, 5.5, 5.5, -5.5, 0.1, 100);
    camera.position.set(9, 8, 10);
    camera.lookAt(0, 0, 0);

    const colors = {
        ink: 0x14212b,
        panel: 0xf8fafb,
        blue: 0x1b55c9,
        green: 0x35c47a,
        grey: 0x9fb0bd,
        dark: 0x263743
    };

    scene.add(new THREE.HemisphereLight(0xffffff, 0x14212b, 1.35));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(7, 12, 8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    function material(color, options) {
        return new THREE.MeshStandardMaterial(Object.assign({
            color: color,
            roughness: 0.58,
            metalness: 0.08
        }, options || {}));
    }

    function box(width, height, depth, color, position, bevel) {
        const geometry = new THREE.BoxGeometry(width, height, depth);
        const mesh = new THREE.Mesh(geometry, material(color));
        mesh.position.copy(position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);
        return mesh;
    }

    function line(points, color, opacity) {
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const mesh = new THREE.Line(
            geometry,
            new THREE.LineBasicMaterial({
                color: color,
                transparent: true,
                opacity: opacity
            })
        );
        scene.add(mesh);
        return mesh;
    }

    const platform = box(7.2, 0.12, 5.8, 0x324653, new THREE.Vector3(0, -2.18, 0));

    // Lenovo ThinkCentre M700 Tiny proportions: compact, nearly square, and thin.
    const host = box(2.72, 0.78, 2.38, 0x20272d, new THREE.Vector3(-1.25, -1.03, -0.05));
    box(2.50, 0.08, 2.14, 0x39434a, new THREE.Vector3(-1.25, -0.60, -0.05));
    box(2.72, 0.08, 2.38, 0x151c21, new THREE.Vector3(-1.25, -1.43, -0.05));

    const hostFront = box(2.50, 0.64, 0.055, 0x171f24,
        new THREE.Vector3(-1.25, -1.02, 1.17));

    const powerRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.035, 32),
        material(0xcbd4da, { emissive: 0x7eb69a, emissiveIntensity: 0.18 })
    );
    powerRing.rotation.x = Math.PI / 2;
    powerRing.position.set(-2.20, -0.98, 1.20);
    scene.add(powerRing);

    const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 16, 16),
        material(colors.green, { emissive: colors.green, emissiveIntensity: 2 })
    );
    led.position.set(-2.20, -0.98, 1.23);
    led.castShadow = false;
    scene.add(led);

    box(0.28, 0.18, 0.045, 0x0a0f12,
        new THREE.Vector3(-1.58, -1.02, 1.22));
    box(0.14, 0.07, 0.050, 0x4f5a61,
        new THREE.Vector3(-1.58, -1.02, 1.25));
    box(0.28, 0.18, 0.045, 0x0a0f12,
        new THREE.Vector3(-1.15, -1.02, 1.22));
    box(0.28, 0.18, 0.045, 0x0a0f12,
        new THREE.Vector3(-0.72, -1.02, 1.22));

    function labelTexture(text, subtext) {
        const canvasLabel = document.createElement("canvas");
        canvasLabel.width = 512;
        canvasLabel.height = 128;
        const context = canvasLabel.getContext("2d");
        context.clearRect(0, 0, canvasLabel.width, canvasLabel.height);
        context.fillStyle = "#dce5ea";
        context.font = "700 46px Arial";
        context.textAlign = "left";
        context.textBaseline = "middle";
        context.fillText(text, 30, 58);
        if (subtext) {
            context.fillStyle = "#7f8c95";
            context.font = "600 22px Arial";
            context.fillText(subtext, 32, 96);
        }
        const texture = new THREE.CanvasTexture(canvasLabel);
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return texture;
    }

    const brandMaterial = new THREE.MeshBasicMaterial({
        map: labelTexture("Lenovo", "ThinkCentre"),
        transparent: true
    });
    const brand = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.26), brandMaterial);
    brand.position.set(-0.10, -1.08, 1.20);
    scene.add(brand);

    const redDot = new THREE.Mesh(
        new THREE.CircleGeometry(0.075, 24),
        new THREE.MeshBasicMaterial({ color: 0xe2231a })
    );
    redDot.position.set(-0.50, -0.88, 1.21);
    scene.add(redDot);

    for (let i = 0; i < 7; i += 1) {
        box(0.035, 0.055, 0.025, 0x697680,
            new THREE.Vector3(-2.12 + i * 0.11, -1.30, 1.21));
    }

    const sideVent = new THREE.Group();
    for (let i = 0; i < 6; i += 1) {
        box(0.035, 0.45 - i * 0.012, 0.025, 0x10161a,
            new THREE.Vector3(-2.64, -0.93 + i * 0.065, -0.62));
    }

    const slabPositions = [1.15, 0.18, -0.79];
    const slabColors = [colors.blue, colors.green, 0x9fb0bd];
    const slabNames = ["PROXMOX", "JELLYFIN", "MEDIA"];
    const slabDescriptions = ["HOST", "STREAM", "LOCAL"];
    const slabs = [];

    slabPositions.forEach((y, index) => {
        const slab = box(2.35, 0.62, 1.65, slabColors[index],
            new THREE.Vector3(1.55, y, 0));
        slab.userData.baseY = y;
        slab.userData.phase = index * 1.3;
        slabs.push(slab);

        box(0.18, 0.18, 0.06, index === 2 ? colors.ink : 0xffffff,
            new THREE.Vector3(0.55, y, 0.86));

        const labelCanvas = document.createElement("canvas");
        labelCanvas.width = 512;
        labelCanvas.height = 192;
        const labelContext = labelCanvas.getContext("2d");
        labelContext.clearRect(0, 0, 512, 192);
        labelContext.textAlign = "center";
        labelContext.textBaseline = "middle";
        labelContext.fillStyle = index === 2 ? "#14212B" : "#FFFFFF";
        labelContext.font = "700 74px Arial";
        if (index === 1) {
            labelContext.strokeStyle = "#14212B";
            labelContext.lineWidth = 10;
            labelContext.lineJoin = "round";
            labelContext.strokeText(slabNames[index], 256, 82);
        }
        labelContext.fillText(slabNames[index], 256, 82);
        labelContext.fillStyle = index === 1 ? "#14212B" : (index === 2 ? "#4C5B68" : "#DCE5EA");
        labelContext.font = "600 34px Arial";
        labelContext.fillText(slabDescriptions[index], 256, 145);

        const labelTexture = new THREE.CanvasTexture(labelCanvas);
        labelTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        const label = new THREE.Mesh(
            new THREE.PlaneGeometry(1.82, 0.68),
            new THREE.MeshBasicMaterial({ map: labelTexture, transparent: true })
        );
        label.position.set(1.55, y + 0.02, 0.86);
        label.userData.baseY = y + 0.02;
        label.userData.phase = index * 1.3;
        scene.add(label);
        slabs.push(label);
    });

    line([
        new THREE.Vector3(-1.25, -1.55, 1.25),
        new THREE.Vector3(-1.25, -1.55, 2.25),
        new THREE.Vector3(1.55, -1.55, 2.25),
        new THREE.Vector3(1.55, slabPositions[2], 0.82)
    ], colors.green, 0.75);

    let targetRotation = 0;
    let dragging = false;
    let previousX = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motionPaused = reducedMotion.matches;
    const motionToggle = document.getElementById("infra-motion-toggle");

    function updateMotionButton() {
        if (!motionToggle) {
            return;
        }
        motionToggle.setAttribute("aria-pressed", motionPaused ? "true" : "false");
        motionToggle.textContent = motionPaused ? "Resume animation" : "Pause animation";
    }

    if (motionToggle) {
        motionToggle.addEventListener("click", () => {
            motionPaused = !motionPaused;
            updateMotionButton();
        });
    }

    updateMotionButton();

    canvas.addEventListener("pointerdown", (event) => {
        dragging = true;
        previousX = event.clientX;
        canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener("pointermove", (event) => {
        if (!dragging) return;
        targetRotation += (event.clientX - previousX) * 0.007;
        targetRotation = Math.max(-0.55, Math.min(0.55, targetRotation));
        previousX = event.clientX;
    });

    canvas.addEventListener("pointerup", () => { dragging = false; });
    canvas.addEventListener("pointercancel", () => { dragging = false; });

    canvas.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
            return;
        }
        event.preventDefault();
        targetRotation += event.key === "ArrowLeft" ? -0.12 : 0.12;
        targetRotation = Math.max(-0.55, Math.min(0.55, targetRotation));
    });

    reducedMotion.addEventListener?.("change", (event) => {
        motionPaused = event.matches;
        updateMotionButton();
    });

    function resize() {
        const width = container.clientWidth;
        const height = container.clientHeight;
        renderer.setSize(width, height, false);
        const aspect = width / height;
        const view = 6.5;
        camera.left = -view * aspect / 2;
        camera.right = view * aspect / 2;
        camera.top = view / 2;
        camera.bottom = -view / 2;
        camera.updateProjectionMatrix();
    }

    const clock = new THREE.Clock();
    function animate() {
        const elapsed = clock.getElapsedTime();
        scene.rotation.y += (targetRotation - scene.rotation.y) * 0.06;

        if (!motionPaused) {
            slabs.forEach((slab) => {
                slab.position.y = slab.userData.baseY + Math.sin(elapsed * 1.4 + slab.userData.phase) * 0.07;
            });

            led.scale.setScalar(0.85 + Math.sin(elapsed * 4) * 0.15);
        }

        renderer.render(scene, camera);
        requestAnimationFrame(animate);
    }

    window.addEventListener("resize", resize);
    resize();
    animate();
})();
