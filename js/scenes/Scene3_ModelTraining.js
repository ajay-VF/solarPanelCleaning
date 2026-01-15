import * as THREE from 'three';

export class Scene3_ModelTraining {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.objects = [];
        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this.hoveredObj = null;

        // "What is this?" Tooltip
        this.tooltip = document.createElement('div');
        Object.assign(this.tooltip.style, {
            position: 'absolute',
            background: 'rgba(0,0,0,0.9)',
            border: '1px solid #00ddee',
            padding: '10px 15px',
            borderRadius: '8px',
            color: 'white',
            pointerEvents: 'none',
            opacity: '0',
            transition: 'opacity 0.2s',
            fontFamily: 'sans-serif',
            zIndex: '100'
        });
        document.body.appendChild(this.tooltip);

        this.season = 'Summer';
        this.particles = null; // System for rain/dust
        this.createControls();
    }

    createControls() {
        // Main Container
        this.uiContainer = document.createElement('div');
        Object.assign(this.uiContainer.style, {
            position: 'absolute',
            bottom: '50px',
            left: '50%',
            transform: 'translateX(-50%)',
            textAlign: 'center',
            width: '80%',
            maxWidth: '600px',
            pointerEvents: 'none'
        });

        // 1. Narrative Box ( The "Teacher" )
        this.narrative = document.createElement('div');
        Object.assign(this.narrative.style, {
            background: 'rgba(20,20,30, 0.85)',
            padding: '20px',
            borderRadius: '15px',
            marginBottom: '20px',
            borderLeft: '5px solid #ffd700',
            color: '#eee',
            fontSize: '1.1rem',
            lineHeight: '1.5',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            transition: 'all 0.3s'
        });
        this.uiContainer.appendChild(this.narrative);

        // 2. Season Toggles
        const btnGroup = document.createElement('div');
        btnGroup.style.pointerEvents = 'auto';
        btnGroup.style.display = 'inline-flex';
        btnGroup.style.gap = '10px';
        btnGroup.style.background = 'rgba(255,255,255,0.1)';
        btnGroup.style.padding = '5px';
        btnGroup.style.borderRadius = '30px';

        ['Summer', 'Monsoon', 'Winter'].forEach(s => {
            const btn = document.createElement('button');
            btn.innerText = s;
            Object.assign(btn.style, {
                background: s === this.season ? '#ffd700' : 'transparent',
                color: s === this.season ? '#000' : '#fff',
                border: 'none',
                padding: '10px 25px',
                borderRadius: '25px',
                cursor: 'pointer',
                fontWeight: 'bold',
                transition: 'all 0.2s'
            });

            btn.onmouseenter = () => { if (btn.innerText !== this.season) btn.style.background = 'rgba(255,255,255,0.2)'; };
            btn.onmouseleave = () => { if (btn.innerText !== this.season) btn.style.background = 'transparent'; };

            btn.onclick = () => {
                this.setSeason(s);
                // Update UI
                Array.from(btnGroup.children).forEach(b => {
                    b.style.background = 'transparent';
                    b.style.color = '#fff';
                });
                btn.style.background = '#ffd700';
                btn.style.color = '#000';

                // Narrative color accent
                const col = s === 'Monsoon' ? '#4facfe' : (s === 'Winter' ? '#aaccff' : '#ffd700');
                this.narrative.style.borderLeftColor = col;
            };
            btnGroup.appendChild(btn);
        });

        this.uiContainer.appendChild(btnGroup);
        document.querySelector('#ui-container').appendChild(this.uiContainer);
    }

    setSeason(s) {
        this.season = s;
        this.updateFeatureImportance();
        this.updateEnvironment();
        this.updateNarrative();
    }

    updateNarrative() {
        let title = "";
        let desc = "";

        if (this.season === 'Summer') {
            title = "☀️ It's Summer!";
            desc = "Trained on <strong>2 years of seasonal data</strong>, the <strong>XGBoost Ensemble</strong> model identifies Dust as the primary driver. It ignores rain forecasts and pays 90% attention to the <strong>Dust Sensor</strong>.";
        } else if (this.season === 'Monsoon') {
            title = "🌧️ It's Raining!";
            desc = "During the Monsoon, the Ensemble model identifies natural cleaning patterns. It pays 90% attention to the <strong>Rain Forecast</strong>. If rain is coming, it suppresses alerts to save costs.";
        } else {
            title = "❄️ It's Winter";
            desc = "The model balances multiple factors. The sun is lower, and dust sticks differently. The AI tries to balance <strong>Efficiency Drop</strong> and <strong>Days Since Clean</strong> equally.";
        }

        this.narrative.innerHTML = `
            <strong style="display:block; font-size:1.2rem; margin-bottom:5px;">${title}</strong>
            ${desc}
        `;
    }

    updateEnvironment() {
        // Clear old particles
        if (this.particleSystem) {
            this.scene.remove(this.particleSystem);
            this.objects = this.objects.filter(o => o !== this.particleSystem);
            this.particleSystem.geometry.dispose();
            this.particleSystem.material.dispose();
            this.particleSystem = null;
        }

        const count = 500;
        const geom = new THREE.BufferGeometry();
        const pos = new Float32Array(count * 3);
        const vel = []; // custom velocity tracking

        for (let i = 0; i < count; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 20; // x
            pos[i * 3 + 1] = (Math.random() - 0.5) * 10 + 5; // y (high)
            pos[i * 3 + 2] = (Math.random() - 0.5) * 10; // z

            if (this.season === 'Monsoon') {
                vel.push(0, -0.3 - Math.random() * 0.2, 0); // Fast down
            } else if (this.season === 'Winter') {
                vel.push((Math.random() - 0.5) * 0.05, -0.05 - Math.random() * 0.05, (Math.random() - 0.5) * 0.05); // Slow drift
            } else { // Summer
                vel.push((Math.random() - 0.5) * 0.02, 0.05 + Math.random() * 0.05, (Math.random() - 0.5) * 0.02); // Heat rise
            }
        }
        geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));

        let color = 0xffffaa;
        let size = 0.1;
        let opacity = 0.6;

        if (this.season === 'Monsoon') { color = 0x4facfe; size = 0.15; opacity = 0.8; }
        if (this.season === 'Winter') { color = 0xffffff; size = 0.08; opacity = 0.4; }

        const mat = new THREE.PointsMaterial({
            color: color,
            size: size,
            transparent: true,
            opacity: opacity
        });

        this.particleSystem = new THREE.Points(geom, mat);
        this.particleSystem.userData = { velocities: vel, season: this.season };
        this.scene.add(this.particleSystem);
        this.objects.push(this.particleSystem);
    }

    init() {
        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);
        this.objects.push(ambientLight);

        const ptLight = new THREE.PointLight(0xaa00ff, 2, 20);
        ptLight.position.set(0, 0, 0);
        this.scene.add(ptLight);
        this.objects.push(ptLight);

        // --- 1. ML Brain (Central) ---
        const geometry = new THREE.IcosahedronGeometry(1.5, 1);
        const material = new THREE.MeshStandardMaterial({
            color: 0x8800ff,
            wireframe: true,
            emissive: 0x4400aa,
            emissiveIntensity: 0.5
        });
        const brain = new THREE.Mesh(geometry, material);
        this.scene.add(brain);
        this.objects.push(brain);
        this.brain = brain;

        // Inner Glow Core
        const core = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.8, 1),
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 })
        );
        brain.add(core);

        // Neural nodes
        const nodes = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0x00ffff, size: 0.1 }));
        brain.add(nodes);


        // --- 2. Feature Importance Bars (Orbiting) ---
        this.features = [
            { id: 'pm10', name: 'Dust (PM10)', importance: { Summer: 0.9, Monsoon: 0.2, Winter: 0.7 } },
            { id: 'rain', name: 'Rain Forecast', importance: { Summer: 0.1, Monsoon: 0.9, Winter: 0.1 } },
            { id: 'days', name: 'Days Since Clean', importance: { Summer: 0.8, Monsoon: 0.3, Winter: 0.6 } },
            { id: 'pr', name: 'Efficiency Loss', importance: { Summer: 0.7, Monsoon: 0.5, Winter: 0.8 } },
            { id: 'wind', name: 'Wind Speed', importance: { Summer: 0.3, Monsoon: 0.4, Winter: 0.2 } },
            { id: 'hum', name: 'Humidity', importance: { Summer: 0.4, Monsoon: 0.6, Winter: 0.5 } }
        ];

        this.bars = [];
        this.features.forEach((feat, i) => {
            const barGroup = new THREE.Group();

            // Track/Rail
            const baseGeo = new THREE.CylinderGeometry(0.02, 0.02, 5);
            const baseMat = new THREE.MeshBasicMaterial({ color: 0x333333, transparent: true, opacity: 0.3 });
            const track = new THREE.Mesh(baseGeo, baseMat);
            track.rotation.z = Math.PI / 2;
            track.position.x = 2.5; // Start from 0 to 5
            barGroup.add(track);

            // The Active Bar (Grows out)
            // Anchor at left
            const barGeo = new THREE.BoxGeometry(1, 0.3, 0.3);
            barGeo.translate(0.5, 0, 0); // Pivot to left
            const barMat = new THREE.MeshStandardMaterial({ color: 0x00ddee });
            const bar = new THREE.Mesh(barGeo, barMat);
            bar.userData = { feature: feat };
            barGroup.add(bar);
            this.bars.push(bar);

            // Label (Text or Icon? Simple text sprite is best for vanilla, but expensive to impl.
            // Let's rely on tooltip as defined in previous step, but requested accessibility.
            // Simple approach: Always show feature name via HTML overlay labels? 
            // Better: Let the user explore. Tooltips are fine if discoverable.

            // Position in circle
            const angle = (i / this.features.length) * Math.PI * 2;
            barGroup.position.set(0, 0, 0); // Center
            barGroup.rotation.z = angle; // Rotate outwards

            // Push out slightly
            // Actually, let's have them radiate from center

            this.scene.add(barGroup);
            this.objects.push(barGroup);
        });

        // Initial State
        this.setSeason('Summer');
    }

    updateFeatureImportance() {
        this.bars.forEach(bar => {
            const val = bar.userData.feature.importance[this.season];

            // Visual mapping: 0.1 -> 0.5 length, 0.9 -> 4.0 length
            const targetLen = val * 4;

            gsap.to(bar.scale, { x: targetLen, duration: 0.6, ease: "back.out(1.7)" });

            // Color: Blue (Low) -> Red (High)
            // HSL: Blue ~ 0.6, Red ~ 0.0
            const hue = 0.6 - (val * 0.6);
            const col = new THREE.Color().setHSL(hue, 1, 0.5);
            gsap.to(bar.material.color, { r: col.r, g: col.g, b: col.b, duration: 0.6 });
        });
    }

    onMouseMove(x, y) {
        this.pointer.x = x;
        this.pointer.y = y;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const intersects = this.raycaster.intersectObjects(this.bars);

        if (intersects.length > 0) {
            const obj = intersects[0].object;
            const feat = obj.userData.feature;
            const val = feat.importance[this.season];
            const pct = (val * 100).toFixed(0);

            // Friendly Tooltip
            let comment = "";
            if (val > 0.7) comment = "Very Important!";
            else if (val < 0.3) comment = "Ignored.";
            else comment = "Considering...";

            this.tooltip.innerHTML = `
                <div style="font-size:0.9rem; color:#aaa;">Feature</div>
                <div style="font-size:1.2rem; font-weight:bold; margin-bottom:5px;">${feat.name}</div>
                <div style="display:flex; justify-content:space-between; align-items:center gap:10px;">
                    <div style="background:#333; height:6px; width:60px; border-radius:3px; overflow:hidden;">
                        <div style="background:${obj.material.color.getStyle()}; width:${pct}%; height:100%;"></div>
                    </div>
                    <span>${pct}% Impact</span>
                </div>
                <div style="font-size:0.85rem; color:#ffd700; margin-top:5px;">${comment}</div>
            `;
            this.tooltip.style.opacity = '1';
            this.tooltip.style.left = `${(x + 1) / 2 * window.innerWidth + 20}px`;
            this.tooltip.style.top = `${-(y - 1) / 2 * window.innerHeight + 20}px`;
            document.body.style.cursor = 'pointer';
        } else {
            this.tooltip.style.opacity = '0';
            document.body.style.cursor = 'default';
        }
    }

    update(dt, et) {
        if (this.brain) {
            this.brain.rotation.y += dt * 0.2;
            this.brain.rotation.z += dt * 0.1;

            // Pulse based on season?
            const s = 1 + Math.sin(et * 2) * 0.05;
            this.brain.scale.set(s, s, s);
        }

        // Particle System
        if (this.particleSystem) {
            const pos = this.particleSystem.geometry.attributes.position.array;
            const vels = this.particleSystem.userData.velocities;

            for (let i = 0; i < pos.length / 3; i++) {
                // Update Pos
                pos[i * 3] += vels[i * 3];     // X
                pos[i * 3 + 1] += vels[i * 3 + 1]; // Y
                pos[i * 3 + 2] += vels[i * 3 + 2]; // Z

                // Reset Logic
                if (pos[i * 3 + 1] < -5 || pos[i * 3 + 1] > 10) {
                    pos[i * 3] = (Math.random() - 0.5) * 20;
                    pos[i * 3 + 1] = 5 + Math.random() * 5;
                    pos[i * 3 + 2] = (Math.random() - 0.5) * 10;
                }
            }
            this.particleSystem.geometry.attributes.position.needsUpdate = true;
        }
    }

    cleanup() {
        this.objects.forEach(o => { this.scene.remove(o); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.objects = [];
        if (this.uiContainer.parentNode) this.uiContainer.parentNode.removeChild(this.uiContainer);
        if (this.tooltip.parentNode) this.tooltip.parentNode.removeChild(this.tooltip);
    }

    onResize(w, h) { }
}
