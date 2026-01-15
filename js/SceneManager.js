import * as THREE from 'three';
// We will import scenes dynamically or statically
import { Scene1_DataCollection } from './scenes/Scene1_DataCollection.js';
import { Scene2_FeatureEngineering } from './scenes/Scene2_FeatureEngineering.js';
import { Scene3_ModelTraining } from './scenes/Scene3_ModelTraining.js';
import { Scene4_Prediction } from './scenes/Scene4_Prediction.js';
import { Scene5_AlertLogic } from './scenes/Scene5_AlertLogic.js';
import { Scene6_Notification } from './scenes/Scene6_Notification.js';
// Add other imports as we build them

export class SceneManager {
    constructor(scene, camera, renderer) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;

        this.currentSceneIndex = 0;
        this.scenes = [];
        this.activeSceneInstance = null;

        // Shared Simulation State
        this.simulationState = {
            pm10: 100,
            daysSinceClean: 5,
            predictionScore: 0,
            isDirty: false,
            rainForecast: false,
            finalDecision: 'OPTIMIZED' // 'ALERT', 'SUPPRESS', 'OPTIMIZED'
        };

        this.isPaused = false;

        // UI References
        this.uiTitle = document.getElementById('scene-title');
        this.uiDesc = document.getElementById('scene-description');
        this.uiIndicator = document.getElementById('scene-indicator');
        this.navNext = document.getElementById('nav-next');
        this.navPrev = document.getElementById('nav-prev');

        this.setupNavigation();
    }

    init() {
        // Define our scene configurations
        this.sceneConfig = [
            {
                id: 0,
                title: "Data Collection",
                description: "Electricity generation, environmental sensors, and historical logs collected daily. Monitoring Solar Insolation, Temperature, Humidity, and Wind Speed.",
                classDef: Scene1_DataCollection
            },
            {
                id: 1,
                title: "Feature Engineering & Extrapolation",
                description: "Raw data is transformed into meaningful signals. Rare cleaning events are extrapolated to balance the dataset for better accuracy.",
                classDef: Scene2_FeatureEngineering
            },
            {
                id: 2,
                title: "Model Training",
                description: "XGBoost model learns patterns between dust, weather, and performance loss. Feature importance highlights key drivers.",
                classDef: Scene3_ModelTraining
            },
            {
                id: 3,
                title: "Prediction Engine",
                description: "Daily cleaning decision based on current state. Determines probability of cleaning necessity.",
                classDef: Scene4_Prediction
            },
            {
                id: 4,
                title: "Alert Logic",
                description: "Checks forecast to suppress unnecessary alerts. 'Wait for Rain' logic saves costs.",
                classDef: Scene5_AlertLogic
            },
            {
                id: 5,
                title: "User Notification",
                description: "Actionable alerts sent only when truly required. Mobile and Dashboard integrations.",
                classDef: Scene6_Notification
            },
        ];

        this.loadScene(0);
    }

    loadScene(index) {
        if (index < 0 || index >= this.sceneConfig.length) return;

        // Cleanup previous scene
        if (this.activeSceneInstance) {
            this.activeSceneInstance.cleanup();
            this.activeSceneInstance = null;
        }

        // Clear Three.js scene (except lights if global, but we'll manage lights per scene for full control)
        // For this visualizer, let's clear everything and let the scene build itself
        while (this.scene.children.length > 0) {
            this.scene.remove(this.scene.children[0]);
        }

        this.currentSceneIndex = index;
        const config = this.sceneConfig[index];

        // Update UI
        this.updateUI(config);

        // Instantiate new scene
        if (config.classDef) {
            this.activeSceneInstance = new config.classDef(this.scene, this.camera);
            this.activeSceneInstance.init();
        } else {
            console.log(`Scene ${index} not implemented yet`);
            // Add a placeholder object
            const geometry = new THREE.BoxGeometry();
            const material = new THREE.MeshBasicMaterial({ color: 0x444444, wireframe: true });
            const cube = new THREE.Mesh(geometry, material);
            this.scene.add(cube);
        }
    }

    updateUI(config) {
        // Simple GSAP animation for text transition
        const tl = gsap.timeline();

        tl.to('.scene-info', {
            opacity: 0, x: -20, duration: 0.2, onComplete: () => {
                this.uiTitle.innerText = config.title;
                this.uiDesc.innerText = config.description;
                this.uiIndicator.innerText = `0${config.id + 1} / 06`;
            }
        })
            .to('.scene-info', { opacity: 1, x: 0, duration: 0.3 });

        // Update progress bar
        const progress = ((this.currentSceneIndex) / (this.sceneConfig.length - 1)) * 100;
        gsap.to('.scroll-progress', { height: `${progress}%`, duration: 0.5 });
    }

    setupNavigation() {
        this.navNext.addEventListener('click', () => {
            if (this.currentSceneIndex < this.sceneConfig.length - 1) {
                this.loadScene(this.currentSceneIndex + 1);
            }
        });

        this.navPrev.addEventListener('click', () => {
            if (this.currentSceneIndex > 0) {
                this.loadScene(this.currentSceneIndex - 1);
            }
        });

        // Play / Pause Support
        const btnToggle = document.getElementById('playback-toggle');
        if (btnToggle) {
            btnToggle.onclick = () => {
                this.isPaused = !this.isPaused;
                btnToggle.innerText = this.isPaused ? '▶' : '⏸';
            };
        }

        // Mouse Move for Raycasting
        window.addEventListener('mousemove', (e) => {
            // Normalized Device Coordinates (-1 to +1)
            const x = (e.clientX / window.innerWidth) * 2 - 1;
            const y = -(e.clientY / window.innerHeight) * 2 + 1;

            if (this.activeSceneInstance && this.activeSceneInstance.onMouseMove) {
                this.activeSceneInstance.onMouseMove(x, y);
            }
        });

        // Basic Scroll support (debounced)
        let isScrolling = false;
        window.addEventListener('wheel', (e) => {
            if (isScrolling) return;
            isScrolling = true;
            setTimeout(() => isScrolling = false, 1000); // 1 sec cooldown

            if (e.deltaY > 0) {
                // Next
                if (this.currentSceneIndex < this.sceneConfig.length - 1) {
                    this.loadScene(this.currentSceneIndex + 1);
                }
            } else {
                // Prev
                if (this.currentSceneIndex > 0) {
                    this.loadScene(this.currentSceneIndex - 1);
                }
            }
        });
    }

    update(deltaTime, elapsedTime) {
        if (this.isPaused) return;
        if (this.activeSceneInstance && this.activeSceneInstance.update) {
            this.activeSceneInstance.update(deltaTime, elapsedTime);
        }
    }

    onResize(width, height) {
        if (this.activeSceneInstance && this.activeSceneInstance.onResize) {
            this.activeSceneInstance.onResize(width, height);
        }
    }

    updateSimulationState(updates) {
        this.simulationState = { ...this.simulationState, ...updates };
        console.log("Sim State Updated:", this.simulationState);
        // Optional: Notify active scene if it needs to react immediately
        if (this.activeSceneInstance && this.activeSceneInstance.onStateUpdate) {
            this.activeSceneInstance.onStateUpdate(this.simulationState);
        }
    }
}
