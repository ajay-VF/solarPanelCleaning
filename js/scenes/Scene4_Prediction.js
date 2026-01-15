import * as THREE from 'three';

export class Scene4_Prediction {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.objects = [];
        this.needles = [];

        this.sceneManager = window.sceneManager;

        // State
        this.pm10 = 100;
        this.days = 5;
        this.wattage = 350; // Wattage capacity of panel
        this.generation = 1.2; // kWh
        this.score = 0;

        if (this.sceneManager && this.sceneManager.simulationState) {
            this.pm10 = this.sceneManager.simulationState.pm10;
            this.days = this.sceneManager.simulationState.daysSinceClean;
        }

        this.highlightMap = { pm10: null, days: null, score: null }; // track mesh for highlight

        this.createUI();
    }

    createUI() {
        this.uiContainer = document.createElement('div');
        Object.assign(this.uiContainer.style, {
            position: 'absolute',
            bottom: '30px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(10, 10, 15, 0.95)',
            padding: '25px',
            borderRadius: '20px',
            border: '1px solid #444',
            color: 'white',
            width: '380px',
            boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
            pointerEvents: 'auto',
            textAlign: 'center',
            fontFamily: 'sans-serif'
        });

        this.uiContainer.innerHTML = `
            <h3 style="margin:0 0 20px 0; color:#4facfe; font-size:1.1rem; text-transform:uppercase; letter-spacing:1px;">Simulation Parameters</h3>
            
            <div class="control-group" data-target="pm10" style="margin-bottom:15px; text-align:left;">
                <label style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:5px; color:#ccc;">
                    <span>Dust Level (PM10)</span>
                    <span style="color:#4facfe; font-weight:bold;"><span id="val-pm10">${this.pm10}</span> µg/m³</span>
                </label>
                <input type="range" id="in-pm10" min="50" max="300" value="${this.pm10}" style="width:100%; cursor:pointer; accent-color:#4facfe;">
            </div>

            <div class="control-group" data-target="wattage" style="margin-bottom:15px; text-align:left;">
                <label style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:5px; color:#ccc;">
                    <span>Waitage Capacity</span>
                    <span style="color:#00ff88; font-weight:bold;"><span id="val-wattage">${this.wattage}</span> W</span>
                </label>
                <input type="range" id="in-wattage" min="100" max="600" value="${this.wattage}" style="width:100%; cursor:pointer; accent-color:#00ff88;">
            </div>
            
            <div class="control-group" data-target="days" style="margin-bottom:20px; text-align:left;">
                <label style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:5px; color:#ccc;">
                    <span>Time Accumulation</span>
                    <span style="color:#ffaa00; font-weight:bold;"><span id="val-days">${this.days}</span> days</span>
                </label>
                <input type="range" id="in-days" min="1" max="30" value="${this.days}" style="width:100%; cursor:pointer; accent-color:#ffaa00;">
            </div>
            
            <div style="background:rgba(255,255,255,0.05); padding:12px; border-radius:12px; margin-bottom:15px; border:1px solid rgba(255,255,255,0.1);">
                <div style="font-size:0.75rem; color:#888; margin-bottom:5px; text-transform:uppercase;">Normalized Generation</div>
                <div id="val-norm" style="font-size:1.1rem; font-weight:bold; color:#00f2fe;">0.0034 kWh / W</div>
            </div>

            <div style="background:rgba(255,255,255,0.05); padding:12px; border-radius:12px; margin-bottom:20px; border:1px solid rgba(255,255,255,0.1);">
                <div style="font-size:0.75rem; color:#888; margin-bottom:5px; text-transform:uppercase;">Predicted Risk</div>
                <div id="val-pred" style="font-size:1.4rem; font-weight:bold; color:#00ff00; text-shadow:0 0 10px rgba(0,255,0,0.3);">CLEAN</div>
            </div>

            <button id="btn-run" style="width:100%; padding:14px; background:linear-gradient(90deg, #4facfe, #00f2fe); border:none; border-radius:10px; color:#000; font-weight:bold; cursor:pointer; font-size:0.95rem; letter-spacing:0.5px; transition:transform 0.2s;">
                RUN DECISION ENGINE ➔
            </button>
        `;

        document.querySelector('#ui-container').appendChild(this.uiContainer);

        // Listeners
        this.inputPM10 = this.uiContainer.querySelector('#in-pm10');
        this.inputWattage = this.uiContainer.querySelector('#in-wattage');
        this.inputDays = this.uiContainer.querySelector('#in-days');
        this.textPM10 = this.uiContainer.querySelector('#val-pm10');
        this.textWattage = this.uiContainer.querySelector('#val-wattage');
        this.textDays = this.uiContainer.querySelector('#val-days');
        this.textNorm = this.uiContainer.querySelector('#val-norm');
        this.textPred = this.uiContainer.querySelector('#val-pred');
        this.btnRun = this.uiContainer.querySelector('#btn-run');

        const update = () => {
            this.pm10 = parseInt(this.inputPM10.value);
            this.wattage = parseInt(this.inputWattage.value);
            this.days = parseInt(this.inputDays.value);
            this.textPM10.innerText = this.pm10;
            this.textWattage.innerText = this.wattage;
            this.textDays.innerText = this.days;
            this.calculate();
        };

        this.inputPM10.addEventListener('input', update);
        this.inputWattage.addEventListener('input', update);
        this.inputDays.addEventListener('input', update);

        // Hover effects to highlight gauges
        const groups = this.uiContainer.querySelectorAll('.control-group');
        groups.forEach(g => {
            g.addEventListener('mouseenter', () => {
                const target = g.dataset.target;
                this.highlightGauge(target, true);
            });
            g.addEventListener('mouseleave', () => {
                const target = g.dataset.target;
                this.highlightGauge(target, false);
            });
        });

        this.btnRun.addEventListener('click', () => {
            if (this.sceneManager) {
                this.sceneManager.loadScene(4);
            }
        });
    }

    highlightGauge(target, active) {
        // Simple scale effect
        let mesh = null;
        if (target === 'pm10') mesh = this.highlightMap.pm10;
        if (target === 'days') mesh = this.highlightMap.days;

        if (mesh) {
            if (active) {
                gsap.to(mesh.scale, { x: 1.2, y: 1.2, z: 1.2, duration: 0.3 });
            } else {
                gsap.to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.3 });
            }
        }
    }

    calculate() {
        // Normalization logic: generation normalized by wattage
        const normGen = this.generation / this.wattage;
        if (this.textNorm) this.textNorm.innerText = `${normGen.toFixed(5)} kWh/W`;

        const s1 = (this.pm10 - 50) / 250;
        const s2 = this.days / 30;
        const s3 = Math.max(0, 1 - (normGen * 200)); // Performance Ratio drop proxy

        this.score = (s1 * 0.4) + (s2 * 0.3) + (s3 * 0.3);
        this.score = Math.min(Math.max(this.score, 0), 1);

        const isDirty = this.score > 0.55;

        if (this.textPred) {
            if (isDirty) {
                this.textPred.innerText = "HIGH RISK";
                this.textPred.style.color = "#ff4444";
                this.textPred.style.textShadow = "0 0 15px rgba(255,68,68,0.4)";

                // Highlight Main Gauge Red
                if (this.highlightMap.score) {
                    // We can't easily change color of pre-built segs without ref, but visuals change via text
                }
            } else {
                this.textPred.innerText = "OPTIMAL";
                this.textPred.style.color = "#00ff88";
                this.textPred.style.textShadow = "0 0 15px rgba(0,255,136,0.4)";
            }
        }

        if (this.needles.length >= 4) {
            this.needles[0].targetRot = -Math.PI / 2 + (this.score * Math.PI);
            this.needles[1].targetRot = -Math.PI / 2 + (s1 * Math.PI);
            this.needles[2].targetRot = -Math.PI / 2 + (s2 * Math.PI);
            this.needles[3].targetRot = -Math.PI / 2 + (s3 * Math.PI);
        }

        if (window.sceneManager) {
            window.sceneManager.updateSimulationState({
                pm10: this.pm10,
                daysSinceClean: this.days,
                predictionScore: this.score,
                isDirty: isDirty
            });
        }
    }

    init() {
        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(0, 5, 5);
        this.scene.add(light);
        this.objects.push(light);
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.3));

        // --- Create Gauges ---
        // Moved Gauges UP to clear the bottom UI

        // 1. Center - Risk (Main)
        // Pos: y=1.5 (Up from 0.5)
        const centerG = this.createGauge(new THREE.Vector3(0, 1.5, -2), 2.8, "RISK", [0x00ff00, 0xff0000]);
        this.highlightMap.score = centerG;

        // 2. Left - PM10
        const leftG = this.createGauge(new THREE.Vector3(-6.5, 0.5, 0), 1.5, "PM10", [0x4facfe, 0x00f2fe]);
        this.highlightMap.pm10 = leftG;

        // 3. Right - Days
        const rightG = this.createGauge(new THREE.Vector3(6.5, 0.5, 0), 1.5, "DAYS", [0xffaa00, 0xff5500]);
        this.highlightMap.days = rightG;

        // 4. Bottom - PR DROP (Soiling)
        const prG = this.createGauge(new THREE.Vector3(0, -1.8, -1), 1.5, "PR DROP", [0xffffff, 0xff5555]);
        this.highlightMap.pr = prG;

        this.calculate();
    }

    createGauge(pos, scale, label, colors) {
        const group = new THREE.Group();
        group.position.copy(pos);

        // Ring Thickness
        const tube = scale * 0.06;
        const radius = scale * 0.8;

        // Segments
        const seg1 = new THREE.Mesh(
            new THREE.TorusGeometry(radius, tube, 16, 60, Math.PI * 0.6),
            new THREE.MeshStandardMaterial({ color: colors[0], roughness: 0.3, metalness: 0.6 })
        );
        seg1.rotation.z = Math.PI;

        const seg2 = new THREE.Mesh(
            new THREE.TorusGeometry(radius, tube, 16, 60, Math.PI * 0.4),
            new THREE.MeshStandardMaterial({ color: colors[1], roughness: 0.3, metalness: 0.6 })
        );
        seg2.rotation.z = Math.PI + Math.PI * 0.6;

        group.add(seg1);
        group.add(seg2);

        // Backplate (Dark glass look)
        const plate = new THREE.Mesh(
            new THREE.CircleGeometry(radius * 0.95, 32, 0, Math.PI),
            new THREE.MeshStandardMaterial({ color: 0x000000, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
        );
        plate.rotation.z = Math.PI;
        group.add(plate);

        // Needle
        const needleLen = radius * 0.9;
        const needleGeo = new THREE.BoxGeometry(tube * 0.8, needleLen, tube * 0.5);
        needleGeo.translate(0, needleLen / 2, 0);
        const needleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x444444 });
        const needle = new THREE.Mesh(needleGeo, needleMat);
        needle.rotation.z = -Math.PI / 2;
        group.add(needle);

        // Cap
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(tube * 2, tube * 2, tube), new THREE.MeshStandardMaterial({ color: 0x888888 }));
        cap.rotation.x = Math.PI / 2;
        group.add(cap);

        this.scene.add(group);
        this.objects.push(group);

        this.needles.push({
            mesh: needle,
            targetRot: -Math.PI / 2
        });

        return group; // Return group for highlighting
    }

    update(dt, et) {
        this.needles.forEach(n => {
            // Elastic ease
            n.mesh.rotation.z += (n.targetRot - n.mesh.rotation.z) * dt * 4;
        });

        // Gentle float for everything
        this.objects.forEach((obj, i) => {
            // Skip lights (usually first few)
            if (obj.type === 'Group') {
                obj.position.y += Math.sin(et + i) * 0.001;
            }
        });
    }

    cleanup() {
        this.objects.forEach(o => { this.scene.remove(o); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.objects = [];
        this.needles = [];
        this.highlightMap = {};
        if (this.uiContainer.parentNode) this.uiContainer.parentNode.removeChild(this.uiContainer);
    }

    onResize(w, h) { }
    onMouseMove(x, y) { }
}
