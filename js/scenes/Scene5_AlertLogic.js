import * as THREE from 'three';

export class Scene5_AlertLogic {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.objects = [];

        // State
        this.state = window.sceneManager ? window.sceneManager.simulationState : {};

        this.rainExpected = this.state.rainForecast || false;
        this.highWindExpected = this.state.highWindForecast || false;
        this.isDirty = this.state.isDirty;
        if (this.isDirty === undefined) this.isDirty = true; // Fallback for testing

        this.flowParticles = [];
        this.createUI();
        this.updateGlobalDecision();
    }

    updateGlobalDecision() {
        let decision = 'OPTIMIZED';
        if (!this.isDirty) {
            decision = 'OPTIMIZED';
        } else {
            if (this.rainExpected || this.highWindExpected) {
                decision = 'SUPPRESS';
            } else {
                decision = 'ALERT';
            }
        }

        if (window.sceneManager) {
            window.sceneManager.updateSimulationState({
                rainForecast: this.rainExpected,
                highWindForecast: this.highWindExpected,
                finalDecision: decision
            });
        }
    }

    createUI() {
        this.uiContainer = document.createElement('div');
        Object.assign(this.uiContainer.style, {
            position: 'absolute',
            bottom: '30px',
            left: '50%',
            transform: 'translateX(-50%)',
            textAlign: 'center',
            width: '400px',
            background: 'rgba(10, 10, 15, 0.95)',
            padding: '25px',
            borderRadius: '20px',
            border: '1px solid #444',
            boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
            color: 'white',
            fontFamily: 'sans-serif',
            pointerEvents: 'auto'
        });

        if (!this.isDirty) {
            // Case: CLEAN
            this.uiContainer.innerHTML = `
                <div style="font-size:3rem; margin-bottom:10px;">✅</div>
                <h2 style="margin:0 0 10px 0; color:#00ff88;">Visual Inspection Passed</h2>
                <p style="color:#aaa; font-size:0.95rem; line-height:1.4;">
                    The prediction model indicates the panels are clean.<br>
                    <span style="color:#fff;">No weather check required.</span>
                </p>
                <div style="margin-top:20px;">
                    <button id="btn-next" style="width:100%; padding:14px; background:#333; color:white; border:none; border-radius:10px; cursor:pointer; font-weight:bold; transition:background 0.2s;">
                        View Final Report ➔
                    </button>
                </div>
            `;
        } else {
            // Case: DIRTY -> Logic Gate
            this.uiContainer.innerHTML = `
                <h3 style="margin:0 0 5px 0; color:#ffd700; text-transform:uppercase; letter-spacing:1px; font-size:1rem;">Decision Gate</h3>
                <h2 style="margin:0 0 20px 0; font-size:1.4rem;">Cleaning Required?</h2>
                
                <div style="background:rgba(255,255,255,0.05); padding:12px; border-radius:12px; margin-bottom:12px;">
                    <div style="font-size:0.75rem; color:#888; margin-bottom:8px;">NATURAL CLEANING FORECAST</div>
                    <div style="display:flex; gap:10px;">
                        <button id="btn-rain" style="flex:1; padding:10px; font-size:0.9rem; border-radius:8px; border:none; color:white; font-weight:bold; cursor:pointer; transition:all 0.3s; display:flex; justify-content:space-between; align-items:center;">
                            <span>🌧️ Rain</span>
                            <span id="txt-rain-val" style="background:rgba(0,0,0,0.3); padding:2px 6px; border-radius:4px; font-size:0.7rem;">${this.rainExpected ? 'YES' : 'NO'}</span>
                        </button>
                        <button id="btn-wind" style="flex:1; padding:10px; font-size:0.9rem; border-radius:8px; border:none; color:white; font-weight:bold; cursor:pointer; transition:all 0.3s; display:flex; justify-content:space-between; align-items:center;">
                            <span>💨 Wind</span>
                            <span id="txt-wind-val" style="background:rgba(0,0,0,0.3); padding:2px 6px; border-radius:4px; font-size:0.7rem;">${this.highWindExpected ? 'YES' : 'NO'}</span>
                        </button>
                    </div>
                </div>

                <div style="margin-top:10px; font-weight:bold; padding:10px; border-radius:8px; border:1px solid transparent; transition:all 0.3s;" id="status-box">
                    Outcome: <span id="txt-outcome">...</span>
                </div>
                
                <div style="margin-top:20px;">
                    <button id="btn-next" style="width:100%; padding:14px; background:linear-gradient(90deg, #4facfe, #00f2fe); color:#000; border:none; border-radius:10px; cursor:pointer; font-weight:bold;">
                         Generate Notification ➔
                    </button>
                </div>
            `;

            setTimeout(() => {
                this.updateUIState();

                const btnRain = this.uiContainer.querySelector('#btn-rain');
                if (btnRain) {
                    btnRain.onclick = () => {
                        this.rainExpected = !this.rainExpected;
                        this.updateUIState();
                        this.updateGlobalDecision();
                    };
                }

                const btnWind = this.uiContainer.querySelector('#btn-wind');
                if (btnWind) {
                    btnWind.onclick = () => {
                        this.highWindExpected = !this.highWindExpected;
                        this.updateUIState();
                        this.updateGlobalDecision();
                    };
                }
            }, 0);
        }

        // Common Next Button Logic
        setTimeout(() => {
            const btnNext = this.uiContainer.querySelector('#btn-next');
            if (btnNext) {
                btnNext.onclick = () => {
                    if (window.sceneManager) window.sceneManager.loadScene(5);
                }
                // Hover effect
                btnNext.onmouseenter = () => btnNext.style.transform = 'scale(1.02)';
                btnNext.onmouseleave = () => btnNext.style.transform = 'scale(1)';
            }
        }, 0);

        document.querySelector('#ui-container').appendChild(this.uiContainer);
    }

    updateUIState() {
        const btnRain = this.uiContainer.querySelector('#btn-rain');
        const txtRainVal = this.uiContainer.querySelector('#txt-rain-val');
        const btnWind = this.uiContainer.querySelector('#btn-wind');
        const txtWindVal = this.uiContainer.querySelector('#txt-wind-val');

        const txtOutcome = this.uiContainer.querySelector('#txt-outcome');
        const statusBox = this.uiContainer.querySelector('#status-box');

        if (btnRain) {
            btnRain.style.background = this.rainExpected ? '#4facfe' : '#555';
            txtRainVal.innerText = this.rainExpected ? "YES" : "NO";
        }
        if (btnWind) {
            btnWind.style.background = this.highWindExpected ? '#00f2fe' : '#555';
            txtWindVal.innerText = this.highWindExpected ? "YES" : "NO";
        }

        if (this.rainExpected || this.highWindExpected) {
            txtOutcome.innerText = "SUPPRESS ALERT (Natural Cleaning)";
            txtOutcome.style.color = '#4facfe';
            statusBox.style.borderColor = '#4facfe';
            statusBox.style.background = 'rgba(79, 172, 254, 0.1)';
        } else {
            txtOutcome.innerText = "SEND ALERT (Clean Now)";
            txtOutcome.style.color = '#ff4444';
            statusBox.style.borderColor = '#ff4444';
            statusBox.style.background = 'rgba(255, 68, 68, 0.1)';
        }
    }

    updateGateVisuals() {
        // Change flow color or active path
        // We handle this in update() by routing particles
    }

    init() {
        // Lighting
        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(0, 5, 0);
        this.scene.add(light);
        this.objects.push(light);
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.2));

        if (!this.isDirty) {
            // --- CLEAN STATE VISUALS ---
            // 3D Checkmark
            const checkGroup = new THREE.Group();

            const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2, 0.5), new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x004422 }));
            leg1.rotation.z = -Math.PI / 6;
            leg1.position.set(1, 1, 0);

            const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4, 0.5), new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x004422 }));
            leg2.rotation.z = Math.PI / 6; // Checkmark shape? 
            // Let's do simple V layout
            // Actually, checkmark is short stroke, long stroke.
            leg1.geometry = new THREE.BoxGeometry(0.4, 1.5, 0.4);
            leg1.rotation.z = -Math.PI / 4;
            leg1.position.set(-1, -0.5, 0);

            leg2.geometry = new THREE.BoxGeometry(0.4, 3, 0.4);
            leg2.rotation.z = Math.PI / 8; // Slant up right
            leg2.position.set(1, 0.5, 0);

            // Adjust positioning visually
            // V shape: \/ 
            // Check: \/ but right side longer.

            const s1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.5, 4, 8), new THREE.MeshStandardMaterial({ color: 0x00ff88 }));
            s1.position.set(-1, -1, 0);
            s1.rotation.z = Math.PI / 4;

            const s2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 3, 4, 8), new THREE.MeshStandardMaterial({ color: 0x00ff88 }));
            s2.position.set(1, 0, 0);
            s2.rotation.z = -Math.PI / 6;

            // This is hard to model with primitives. Let's use a Ring + Particle Swirl.
            const ring = new THREE.Mesh(
                new THREE.TorusGeometry(2, 0.1, 16, 100),
                new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 0.5 })
            );
            this.scene.add(ring);
            this.objects.push(ring);
            this.cleanIcon = ring;

            // Add "Sparkles"
            const pGeo = new THREE.BufferGeometry();
            const pos = new Float32Array(30 * 3);
            for (let i = 0; i < 30; i++) {
                pos[i * 3] = (Math.random() - 0.5) * 3;
                pos[i * 3 + 1] = (Math.random() - 0.5) * 3;
                pos[i * 3 + 2] = (Math.random() - 0.5) * 1;
            }
            pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            const sparkles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.1 }));
            this.scene.add(sparkles);
            this.objects.push(sparkles);
            this.sparkles = sparkles;

        } else {
            // --- LOGIC GATE VISUALS ---
            this.createPipes();
        }
    }

    createPipes() {
        const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0xffffff, transparent: true, opacity: 0.15, roughness: 0.1, transmission: 0.9, thickness: 0.5
        });

        // 1. Junction Core
        const core = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 32), glassMat);
        this.scene.add(core);
        this.objects.push(core);

        // 2. Input Pipe (From Left)
        const inPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 6, 32), glassMat);
        inPipe.rotation.z = Math.PI / 2;
        inPipe.position.set(-4, 0, 0);
        this.scene.add(inPipe);
        this.objects.push(inPipe);

        // 3. Output Pipe 1 (Top Right - Suppress)
        const out1 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 6, 32), glassMat);
        out1.rotation.z = Math.PI / 4; // 45 deg up
        out1.position.set(3, 2, 0);
        this.scene.add(out1);
        this.objects.push(out1);

        // 4. Output Pipe 2 (Bottom Right - Alert)
        const out2 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 6, 32), glassMat);
        out2.rotation.z = -Math.PI / 4; // 45 deg down
        out2.position.set(3, -2, 0);
        this.scene.add(out2);
        this.objects.push(out2);

        // Labels (Spheres with icons color)
        const iconAlert = new THREE.Mesh(new THREE.SphereGeometry(0.5), new THREE.MeshBasicMaterial({ color: 0xff4444 })); // Red
        iconAlert.position.set(6, -5, 0);
        this.scene.add(iconAlert);
        this.objects.push(iconAlert);

        const iconSuppress = new THREE.Mesh(new THREE.SphereGeometry(0.5), new THREE.MeshBasicMaterial({ color: 0x4facfe })); // Blue
        iconSuppress.position.set(6, 5, 0);
        this.scene.add(iconSuppress);
        this.objects.push(iconSuppress);

        // Light inside pipes?
        const pLight = new THREE.PointLight(0xffaa00, 1, 10);
        this.scene.add(pLight);
        this.objects.push(pLight);

        // --- Particles ---
        this.flowParticles = [];
        const pGeo = new THREE.SphereGeometry(0.15, 8, 8);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });

        for (let i = 0; i < 40; i++) {
            const p = new THREE.Mesh(pGeo, pMat);
            this.resetParticle(p);
            this.scene.add(p);
            this.objects.push(p);
            this.flowParticles.push({
                mesh: p,
                offset: Math.random() * 10,
                speed: 3 + Math.random()
            });
        }
    }

    resetParticle(mesh) {
        mesh.position.set(-7, 0, (Math.random() - 0.5) * 0.5); // Start far left inside pipe
        mesh.visible = false;
    }

    update(dt, et) {
        if (this.cleanIcon) {
            this.cleanIcon.rotation.y += dt;
            this.cleanIcon.rotation.x = Math.sin(et) * 0.2;
            if (this.sparkles) this.sparkles.rotation.y -= dt * 0.2;
            return;
        }

        // Logic Gate Flow
        this.flowParticles.forEach(fp => {
            const p = fp.mesh;
            if (!p.visible) {
                fp.offset -= dt * 5;
                if (fp.offset <= 0) {
                    p.visible = true;
                    p.position.set(-7, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5);
                }
                return;
            }

            // Move Right
            const speed = fp.speed * dt;
            const x = p.position.x;

            if (x < 0) {
                // In straight pipe
                p.position.x += speed;
            } else {
                // In junction
                if (this.rainExpected || this.highWindExpected) {
                    // Go UP (Suppress)
                    p.position.x += speed * 0.7; // Cos 45
                    p.position.y += speed * 0.7; // Sin 45
                } else {
                    // Go DOWN (Alert)
                    p.position.x += speed * 0.7;
                    p.position.y -= speed * 0.7;
                }
            }

            // Boundary
            if (p.position.x > 6) {
                p.visible = false;
                fp.offset = Math.random(); // quick recycle
            }
        });
    }

    cleanup() {
        this.objects.forEach(o => { this.scene.remove(o); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.objects = [];
        this.flowParticles = [];
        if (this.uiContainer.parentNode) this.uiContainer.parentNode.removeChild(this.uiContainer);
    }

    onResize(w, h) { }
    onMouseMove(x, y) { }
}
