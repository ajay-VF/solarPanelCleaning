import * as THREE from 'three';
import gsap from 'gsap';

const VISUALIZER_CONFIG = {
    audio: {
        scene1: './Audio/Scene1.mp3',
        scene2: './Audio/Scene2.mp3',
        scene3: './Audio/Scene3.mp3',
        scene4: './Audio/Scene4.mp3',
        conclusion: './Audio/Conlusion.mp3'
    },
    delays: {
        stage4Alert: 2.5 // Fallback if audio fails
    }
};

export class Dashboard {
    constructor(scene, camera, renderer) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        this.objects = [];
        this.audioElements = {};
        this.isAudioReady = false;

        // Steps Configuration
        this.steps = [
            {
                id: 1,
                title: "Stage 1: Daily Solar and Weather Data",
                text: "Power generation and weather data are collected automatically",
                focusPanel: "step-panel-1",
                focusObjects: ["panel"],
                duration: 6,
                audioKey: 'scene1'
            },
            {
                id: 2,
                title: "Stage 2: Learning from Past Performance",
                text: "Today’s data is compared with past solar rooftop system performance",
                focusPanel: null,
                focusObjects: ["swirl"],
                duration: 8,
                audioKey: 'scene2'
            },
            {
                id: 3,
                title: "Stage 3:  AI Performance Check",
                text: "AI checks if the power loss is due to the soiling of panels",
                focusPanel: "step-panel-3",
                focusObjects: ["core", "panel"],
                duration: 7,
                audioKey: 'scene3'
            },
            {
                id: 4,
                title: "Stage 4: Smart Cleaning Alert",
                text: "Cleaning alerts are sent only when needed.",
                focusPanel: "step-panel-4",
                focusObjects: ["core", "mobile"],
                duration: 15,
                audioKey: 'scene4',
                conclusionKey: 'conclusion'
            }
        ];

        this.currentStepIndex = 0;
        this.stepTimer = 0;

        // Data State
        this.modelData = {
            wattage: 330,
            insolation: 850,
            generation: 165,
            temp: 34,
            hum: 22,
            wind: 15,
            rain: 0,
            risk: 85
        };
        this.isPaused = true; // Start paused for user interaction
        this.setupControls();
        this.preloadAudio();
    }

    preloadAudio() {
        let loadedCount = 0;
        const totalTracks = Object.keys(VISUALIZER_CONFIG.audio).length;

        Object.entries(VISUALIZER_CONFIG.audio).forEach(([key, path]) => {
            const audio = new Audio(path);
            this.audioElements[key] = audio;

            audio.oncanplaythrough = () => {
                loadedCount++;
                if (loadedCount === totalTracks) {
                    this.isAudioReady = true;
                    this.syncDurationsWithAudio();
                }
            };
        });
    }

    syncDurationsWithAudio() {
        this.steps.forEach(step => {
            if (step.audioKey && this.audioElements[step.audioKey]) {
                step.duration = this.audioElements[step.audioKey].duration;

                // For Stage 4, duration is Scene4 + Conclusion
                if (step.id === 4) {
                    step.triggerDelay = step.duration;
                    const conclusionDuration = this.audioElements[step.conclusionKey].duration;
                    step.duration += conclusionDuration;
                }
            }
        });
        console.log("Audio Durations Synced", this.steps);
    }

    init() {
        this.setupLights();
        this.createEnvironment();
        this.createSolarPanel();
        this.createNeuralCore();
        this.createTrainingHistory();

        // Initial state
        this.updateStep(0);
    }

    setupControls() {
        const btnToggle = document.getElementById('playback-toggle');
        const btnPrev = document.getElementById('nav-prev');
        const btnNext = document.getElementById('nav-next');

        if (btnToggle) {
            btnToggle.onclick = () => {
                this.isPaused = !this.isPaused;
                btnToggle.innerText = this.isPaused ? '▶' : '⏸';

                // Sync Audio
                const currentStep = this.steps[this.currentStepIndex];
                const activeAudio = this.audioElements[currentStep.audioKey];

                // Stage 4 might have conclusion playing
                let conclusionAudio = null;
                if (currentStep.id === 4) conclusionAudio = this.audioElements[currentStep.conclusionKey];

                if (this.isPaused) {
                    if (activeAudio) activeAudio.pause();
                    if (conclusionAudio) conclusionAudio.pause();
                } else {
                    // Only resume if it was already playing or supposed to be
                    if (activeAudio && !activeAudio.ended && this.stepTimer < (currentStep.triggerDelay || currentStep.duration)) {
                        activeAudio.play();
                    } else if (conclusionAudio && !conclusionAudio.ended && this.stepTimer >= currentStep.triggerDelay) {
                        conclusionAudio.play();
                    }
                }
            };
        }

        const btnStart = document.getElementById('btn-start-simulation');
        if (btnStart) {
            btnStart.onclick = () => {
                this.isPaused = false;
                const overlay = document.getElementById('start-overlay');
                if (overlay) overlay.classList.add('hidden');

                // Explicitly trigger first step audio after interaction
                this.updateStep(0);
            };
        }

        if (btnPrev) {
            btnPrev.onclick = () => {
                this.stepTimer = 0;
                let prev = (this.currentStepIndex - 1);
                if (prev < 0) prev = this.steps.length - 1;
                this.updateStep(prev);
            };
        }

        if (btnNext) {
            btnNext.onclick = () => {
                this.stepTimer = 0;
                let next = (this.currentStepIndex + 1) % this.steps.length;
                this.updateStep(next);
            };
        }
    }

    setupLights() {
        const ambient = new THREE.AmbientLight(0xffffff, 0.4);
        const dir = new THREE.DirectionalLight(0xffffff, 1);
        dir.position.set(5, 10, 7);
        this.scene.add(ambient, dir);
        this.objects.push(ambient, dir);
    }

    createEnvironment() {
        const pCount = 500;
        const pGeo = new THREE.BufferGeometry();
        const pPos = new Float32Array(pCount * 3);
        const pColors = new Float32Array(pCount * 3);
        for (let i = 0; i < pCount; i++) {
            pPos[i * 3] = (Math.random() - 0.5) * 50;
            pPos[i * 3 + 1] = (Math.random() - 0.5) * 50;
            pPos[i * 3 + 2] = (Math.random() - 0.5) * 50;
            pColors[i * 3] = 0.3; pColors[i * 3 + 1] = 0.5; pColors[i * 3 + 2] = 1.0;
        }
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
        const pMat = new THREE.PointsMaterial({ size: 0.1, vertexColors: true, transparent: true, opacity: 0.2 });
        this.stars = new THREE.Points(pGeo, pMat);
        this.scene.add(this.stars);
        this.objects.push(this.stars);
    }

    createSolarPanel() {
        this.panelGroup = new THREE.Group();
        const body = new THREE.Mesh(
            new THREE.BoxGeometry(4, 0.1, 2.5),
            new THREE.MeshStandardMaterial({ color: 0x443322, roughness: 0.1, metalness: 0.8, transparent: true }) // Dusty color
        );
        const grid = new THREE.GridHelper(4, 8, 0xaaaaaa, 0x555555);
        grid.rotation.x = Math.PI / 2;
        grid.position.y = 0.06;
        grid.scale.set(0.62, 1, 1);
        if (grid.material) grid.material.transparent = true;
        body.add(grid);
        this.panelGroup.add(body);

        const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.1, 0.1, 3),
            new THREE.MeshStandardMaterial({ color: 0x555555, transparent: true })
        );
        pole.position.set(0, -1.5, 0);
        this.panelGroup.add(pole);

        this.panelGroup.position.set(-8, -2, -6);
        this.panelGroup.rotation.set(0.4, 0.3, 0);
        this.scene.add(this.panelGroup);
        this.objects.push(this.panelGroup);
    }

    createNeuralCore() {
        this.coreGroup = new THREE.Group();
        const coreGeo = new THREE.IcosahedronGeometry(1.2, 2);
        const coreMat = new THREE.MeshStandardMaterial({
            color: 0xff4d4d, // Alert color for this demo
            wireframe: true,
            emissive: 0xff4d4d,
            emissiveIntensity: 0.5,
            transparent: true, opacity: 0.2
        });
        this.modelCore = new THREE.Mesh(coreGeo, coreMat);
        this.coreGroup.add(this.modelCore);

        const innerGeo = new THREE.SphereGeometry(0.6, 16, 16);
        const innerMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 });
        this.innerCore = new THREE.Mesh(innerGeo, innerMat);
        this.modelCore.add(this.innerCore);

        // Alert Beam
        const beamGeo = new THREE.CylinderGeometry(0.05, 0.5, 12);
        const beamMat = new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, opacity: 0 });
        this.alertBeam = new THREE.Mesh(beamGeo, beamMat);
        this.alertBeam.rotation.z = Math.PI / 2;
        this.alertBeam.position.set(0, 0, 0);
        this.coreGroup.add(this.alertBeam);

        this.coreGroup.position.set(0, 0, -4);
        this.scene.add(this.coreGroup);
        this.objects.push(this.coreGroup);
    }

    createTrainingHistory() {
        const count = 730;
        const pGeo = new THREE.BufferGeometry();
        const pPos = new Float32Array(count * 3);
        const pColors = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
            const angle = i * 0.1;
            const dist = 4 + Math.random() * 6;
            pPos[i * 3] = Math.cos(angle) * dist;
            pPos[i * 3 + 1] = (i / count) * 6 - 3;
            pPos[i * 3 + 2] = Math.sin(angle) * dist - 8;

            const isSynthetic = Math.random() > 0.85;
            const color = isSynthetic ? new THREE.Color(0xffd700) : new THREE.Color(0x00f2fe);
            pColors[i * 3] = color.r; pColors[i * 3 + 1] = color.g; pColors[i * 3 + 2] = color.b;
        }

        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
        const pMat = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0 });
        this.trainingSwirl = new THREE.Points(pGeo, pMat);
        this.scene.add(this.trainingSwirl);
        this.objects.push(this.trainingSwirl);
    }

    updateStep(index) {
        this.currentStepIndex = index;
        const step = this.steps[index];

        // 0. Audio Playback
        // Stop all previous audio
        Object.values(this.audioElements).forEach(a => {
            a.pause();
            a.currentTime = 0;
        });

        // Start current audio
        if (this.isAudioReady && step.audioKey && !this.isPaused) {
            this.audioElements[step.audioKey].play();
        }

        // 1. Update UI Indicator
        document.querySelectorAll('.step-dot').forEach((dot, i) => {
            dot.classList.toggle('active', i === index);
        });

        // 2. Update Narrative
        gsap.to('#narrative-box', {
            opacity: 0, y: 10, duration: 0.3, onComplete: () => {
                const elTitle = document.getElementById('narrative-title');
                const elText = document.getElementById('narrative-text');
                const elScenario = document.getElementById('scenario-name');
                if (elTitle) elTitle.innerText = step.title;
                if (elText) elText.innerText = step.text;
                if (elScenario) elScenario.innerText = step.title;
                gsap.to('#narrative-box', { opacity: 1, y: 0, duration: 0.4 });
            }
        });

        // 3. UI Focus Management
        document.querySelectorAll('.step-container').forEach(panel => {
            panel.classList.remove('focused');
            panel.classList.add('dimmed');
        });
        if (step.focusPanel) {
            const target = document.getElementById(step.focusPanel);
            if (target) {
                target.classList.remove('dimmed');
                target.classList.add('focused');
            }
        }

        // 4. Three.js Visual Focus
        this.focusThreeJS(step.focusObjects);

        // 5. Data values (Initial call or relevant stage)
        // Update other data values for Stage 1
        if (index === 0) {
            const elGen = document.getElementById('val-generation'); if (elGen) elGen.innerText = this.modelData.generation;
            const elWatt = document.getElementById('val-wattage'); if (elWatt) elWatt.innerText = this.modelData.wattage;
            const elInso = document.getElementById('val-insolation'); if (elInso) elInso.innerText = this.modelData.insolation;
            const elTemp = document.getElementById('val-temp'); if (elTemp) elTemp.innerText = this.modelData.temp;
            const elHum = document.getElementById('val-humidity'); if (elHum) elHum.innerText = this.modelData.hum;
            const elRain = document.getElementById('val-rain');
            if (elRain) {
                elRain.innerText = this.modelData.rain === 1 ? 'Rain Expected' : 'No Rain';
                elRain.style.color = this.modelData.rain === 1 ? '#00f2fe' : '#888';
            }

            const elRisk = document.getElementById('val-risk');
            if (elRisk) {
                elRisk.innerText = this.modelData.risk > 70 ? 'CRITICAL' : (this.modelData.risk > 30 ? 'CAUTION' : 'STABLE');
                elRisk.style.color = this.modelData.risk > 70 ? '#ff4d4d' : (this.modelData.risk > 30 ? '#ffd700' : '#00ff88');
            }
            // Note: Risk animation moved to Stage 3 (Inference)
        }

        const normalized = (this.modelData.generation / this.modelData.wattage).toFixed(2);
        const elNorm = document.getElementById('val-normalized'); if (elNorm) elNorm.innerText = normalized;
        gsap.to('#bar-normalized', { width: `${normalized * 100}%`, duration: 1 });

        // Stage 3: Inference / Risk Calculation
        if (index === 2) {
            // Animate the risk meter during the check
            gsap.to('#risk-cursor', {
                left: `${this.modelData.risk}%`,
                duration: 2,
                delay: 0.5,
                ease: "elastic.out(1, 0.5)"
            });
        }


        // Final Stage: Mobile Alert Dispatch
        if (index === 3) {
            const delay = step.triggerDelay || 2.5;

            // 1. Delayed Mobile Transition
            gsap.to('#mobile-popup', { opacity: 1, scale: 1, duration: 0.8, ease: "back.out(1.7)", delay: delay });
            gsap.to(this.alertBeam.material, { opacity: 0.4, duration: 0.5, delay: delay + 0.2 });

            // 2. Delayed UI Feedback and Conclusion Audio
            setTimeout(() => {
                if (this.currentStepIndex !== index) return; // Prevent if navigated away

                // Play Conclusion Audio
                if (this.isAudioReady && step.conclusionKey && !this.isPaused) {
                    this.audioElements[step.conclusionKey].play();
                }

                // Update Banner
                const banner = document.getElementById('alert-banner');
                if (banner) {
                    banner.className = `alert-banner critical`;
                    document.getElementById('alert-status').innerText = "ALERT: Maintenance Required";
                    document.getElementById('alert-logic').innerText = "Generation dropped significantly relative to insolation. Cleaning alert dispatched to mobile.";
                }

                // Status indicator
                const statusInd = document.getElementById('system-status');
                if (statusInd) {
                    statusInd.innerText = "Cleaning Required";
                    statusInd.style.color = '#ff4d4d';
                    statusInd.style.background = 'rgba(255, 77, 77, 0.1)';
                }
            }, delay * 1000);
        } else {
            gsap.to('#mobile-popup', { opacity: 0, scale: 0.8, duration: 0.5 });
            gsap.to(this.alertBeam.material, { opacity: 0, duration: 0.5 });
            // Reset banner/status for other stages
            const banner = document.getElementById('alert-banner');
            if (banner) {
                banner.className = `alert-banner optimal`;
                document.getElementById('alert-status').innerText = "Status: Optimal Performance";
                document.getElementById('alert-logic').innerText = "System operating normally.";
            }
            const statusInd = document.getElementById('system-status');
            if (statusInd) {
                statusInd.innerText = "System Healthy";
                statusInd.style.color = '#00ff88';
                statusInd.style.background = 'rgba(0, 255, 136, 0.1)';
            }
        }
    }

    focusThreeJS(types) {
        // Fade everything out first
        gsap.to(this.panelGroup.children[0].material, { opacity: types.includes("panel") ? 1 : 0.1, duration: 1 });
        gsap.to(this.trainingSwirl.material, { opacity: types.includes("swirl") ? 0.6 : 0.05, duration: 1 });
        gsap.to(this.modelCore.material, { opacity: types.includes("core") ? 0.8 : 0.1, duration: 1 });
        gsap.to(this.innerCore.material, { opacity: types.includes("core") ? 0.5 : 0.05, duration: 1 });
    }

    update(dt, et) {
        if (!this.isPaused) {
            this.stepTimer += dt;
        }
        const currentStep = this.steps[this.currentStepIndex];

        // Narrative Progress Bar
        const progress = (this.stepTimer / currentStep.duration) * 100;
        document.getElementById('narrative-progress').style.width = `${progress}%`;

        if (this.stepTimer >= currentStep.duration) {
            this.stepTimer = 0;
            const next = (this.currentStepIndex + 1) % this.steps.length;
            this.updateStep(next);
        }

        // Animations
        if (this.modelCore) {
            this.modelCore.rotation.y += dt * 0.4;
            this.innerCore.scale.setScalar(1 + Math.sin(et * 3) * 0.15);
        }
        if (this.trainingSwirl) {
            this.trainingSwirl.rotation.y += dt * 0.1;
        }
        if (this.panelGroup) {
            this.panelGroup.position.y = -2 + Math.sin(et * 0.6) * 0.15;
            this.panelGroup.rotation.y = 0.3 + Math.sin(et * 0.3) * 0.05;
        }
        if (this.stars) this.stars.rotation.y += dt * 0.02;
    }

    onResize(w, h) {
        // Handle resizing if needed
    }
    cleanup() {
        this.objects.forEach(o => { this.scene.remove(o); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
}
