import * as THREE from 'three';

export class Scene2_FeatureEngineering {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.objects = [];
        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this.hoveredObj = null;

        // Data for features interaction
        this.featureMap = new Map();

        // UI Overlay
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'tooltip';
        this.tooltip.style.opacity = '0';
        document.body.appendChild(this.tooltip);

        this.featureList = [
            { name: "7-day PM10 Avg", formula: "mean(PM10[t-7:t])", color: 0xff5555 },
            { name: "PR Drop %", formula: "(Baseline - Actual) / Baseline", color: 0x55ff55 },
            { name: "Days Since Clean", formula: "CurrentDate - LastCleanDate", color: 0x5555ff },
            { name: "Days Since Rain", formula: "CurrentDate - LastRainDate", color: 0xffff55 }
        ];
    }

    init() {
        // Light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);
        this.objects.push(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(-5, 5, 5);
        this.scene.add(dirLight);
        this.objects.push(dirLight);

        // --- 1. Processing Box (Central Node) ---
        const boxGeo = new THREE.BoxGeometry(2, 2, 2);
        const boxMat = new THREE.MeshStandardMaterial({
            color: 0x00ff88,
            wireframe: true,
            emissive: 0x00ff88,
            emissiveIntensity: 0.2
        });
        const box = new THREE.Mesh(boxGeo, boxMat);
        this.scene.add(box);
        this.objects.push(box);
        this.processorBox = box;

        // Inner core
        const coreGeo = new THREE.OctahedronGeometry(0.8);
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true });
        const core = new THREE.Mesh(coreGeo, coreMat);
        box.add(core);

        // --- 2. Input Particles (Raw Data) ---
        // Left side entering
        this.rawParticles = new THREE.Group();
        const rawGeo = new THREE.SphereGeometry(0.1, 8, 8);
        const rawMat = new THREE.MeshBasicMaterial({ color: 0xaaaaaa });

        for (let i = 0; i < 20; i++) {
            const p = new THREE.Mesh(rawGeo, rawMat);
            p.position.set(-5 - Math.random() * 5, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
            p.userData = { speed: 2 + Math.random() };
            this.rawParticles.add(p);
        }
        this.scene.add(this.rawParticles);
        this.objects.push(this.rawParticles);

        // --- 3. Output Features (Structured) ---
        // Right side exiting
        this.featureGroup = new THREE.Group();

        this.featureList.forEach((feat, index) => {
            // Visualize feature as a bar/capsule
            const geo = new THREE.CapsuleGeometry(0.2, 1, 4, 8);
            const mat = new THREE.MeshStandardMaterial({ color: feat.color });
            const mesh = new THREE.Mesh(geo, mat);

            // Align horizontally
            mesh.rotation.z = Math.PI / 2;
            mesh.position.set(2 + index * 1.5, (index - 1.5) * 1.0, 0); // Staggered

            // Interaction Data
            mesh.userData = {
                name: feat.name,
                formula: feat.formula,
                baseX: mesh.position.x
            };

            this.featureGroup.add(mesh);
            this.featureMap.set(mesh.uuid, feat);
        });

        this.scene.add(this.featureGroup);
        this.objects.push(this.featureGroup);
    }

    onMouseMove(x, y) {
        this.pointer.x = x;
        this.pointer.y = y;
        this.checkIntersection();

        // Tooltip pos
        const screenX = (x + 1) * window.innerWidth / 2;
        const screenY = -(y - 1) * window.innerHeight / 2;
        this.tooltip.style.left = `${screenX + 15}px`;
        this.tooltip.style.top = `${screenY + 15}px`;
    }

    checkIntersection() {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const intersects = this.raycaster.intersectObjects(this.featureGroup.children);

        if (intersects.length > 0) {
            const obj = intersects[0].object;
            const data = this.featureMap.get(obj.uuid);

            if (data) {
                this.tooltip.innerHTML = `<strong>${data.name}</strong><br/>${data.formula}`;
                this.tooltip.style.opacity = '1';
                document.body.style.cursor = 'pointer';

                // Highlight
                if (this.hoveredObj !== obj) {
                    if (this.hoveredObj) this.hoveredObj.scale.set(1, 1, 1);
                    this.hoveredObj = obj;
                    obj.scale.set(1.2, 1.2, 1.2);
                }
            }
        } else {
            this.tooltip.style.opacity = '0';
            document.body.style.cursor = 'default';
            if (this.hoveredObj) {
                this.hoveredObj.scale.set(1, 1, 1);
                this.hoveredObj = null;
            }
        }
    }

    update(deltaTime, elapsedTime) {
        // Animate Processor
        if (this.processorBox) {
            this.processorBox.rotation.x += deltaTime * 0.5;
            this.processorBox.rotation.y += deltaTime * 0.8;
            this.processorBox.children[0].rotation.y -= deltaTime; // Counter-rotate core
        }

        // Animate Raw Particles (Flow in)
        this.rawParticles.children.forEach(p => {
            p.position.x += deltaTime * p.userData.speed;
            if (p.position.x > 0) {
                // Reset when hitting box
                p.position.x = -6 - Math.random() * 2;

                // DATA EXTRAPOLATION TRIGGER: 
                // When a particle hits the box, emit additional "synthetic" particles
                this.emitSyntheticParticle(p.position.y, p.position.z);
            }
        });

        // Animate Synthetic Particles
        if (this.syntheticGroup) {
            this.syntheticGroup.children.forEach(p => {
                p.position.x += deltaTime * p.userData.speed;
                p.material.opacity -= deltaTime * 0.5;
                if (p.position.x > 3 || p.material.opacity <= 0) {
                    p.visible = false;
                }
            });
        }

        // Animate Features (Bobbing logic or Flow out logic)
        // Let's make them pulse slightly
        this.featureGroup.children.forEach((mesh, i) => {
            mesh.position.y = (i - 1.5) * 1.0 + Math.sin(elapsedTime * 2 + i) * 0.1;
        });
    }

    emitSyntheticParticle(y, z) {
        if (!this.syntheticGroup) {
            this.syntheticGroup = new THREE.Group();
            this.scene.add(this.syntheticGroup);
            this.objects.push(this.syntheticGroup);
        }

        // Find an invisible particle to recycle or create new
        let p = this.syntheticGroup.children.find(c => !c.visible);
        if (!p) {
            const geo = new THREE.SphereGeometry(0.05, 8, 8);
            const mat = new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true });
            p = new THREE.Mesh(geo, mat);
            this.syntheticGroup.add(p);
        }

        p.visible = true;
        p.position.set(0, y, z);
        p.material.opacity = 1.0;
        p.userData.speed = 3 + Math.random() * 2;
        // Random drift
        p.userData.vy = (Math.random() - 0.5) * 2;
        p.userData.vz = (Math.random() - 0.5) * 2;
    }

    cleanup() {
        this.objects.forEach(obj => {
            this.scene.remove(obj);
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) obj.material.dispose();
        });

        if (this.tooltip && this.tooltip.parentNode) {
            this.tooltip.parentNode.removeChild(this.tooltip);
        }

        this.objects = [];
        this.featureMap.clear();
    }

    onResize(width, height) { }
}
