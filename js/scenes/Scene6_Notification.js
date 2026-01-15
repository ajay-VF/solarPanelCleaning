import * as THREE from 'three';

export class Scene6_Notification {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.objects = [];

        // Get Outcome
        const state = window.sceneManager ? window.sceneManager.simulationState : {};
        this.outcome = state.finalDecision || 'OPTIMIZED';

        this.createUI();
    }

    createUI() {
        // Phone Container
        this.phoneWrapper = document.createElement('div');
        Object.assign(this.phoneWrapper.style, {
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '320px',
            height: '640px',
            background: '#000',
            borderRadius: '40px',
            border: '8px solid #333',
            boxShadow: '0 20px 60px rgba(0,0,0,0.8), inset 0 0 20px rgba(255,255,255,0.1)',
            overflow: 'hidden',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
            zIndex: '10',
            pointerEvents: 'auto'
        });

        // Dynamic Island / Notch
        const notch = `
            <div style="position:absolute; top:10px; left:50%; transform:translateX(-50%); width:100px; height:25px; background:#000; border-radius:15px; z-index:20;"></div>
            <div style="position:absolute; top:10px; width:100%; padding:0 20px; display:flex; justify-content:space-between; color:#fff; font-size:12px; font-weight:bold; box-sizing:border-box; z-index:15;">
                <span>9:41</span>
                <span>Signal 5G 🔋</span>
            </div>
        `;

        // Content
        let bgGradient = 'linear-gradient(180deg, #1a1a1a 0%, #000 100%)';
        let cardColor = '#222';
        let icon = '✅';
        let title = 'System Optimized';
        let body = 'Solar panels are operating at peak efficiency.';
        let glow = '#00ff00';

        if (this.outcome === 'ALERT') {
            bgGradient = 'linear-gradient(180deg, #2a0a0a 0%, #000 100%)';
            cardColor = 'rgba(255, 50, 50, 0.15)';
            icon = '⚠️';
            title = 'Cleaning Required';
            body = 'Critical dust levels detected. No rain forecast. Schedule cleaning immediately to prevent loss.';
            glow = '#ff4444';
        } else if (this.outcome === 'SUPPRESS') {
            bgGradient = 'linear-gradient(180deg, #0a1a2a 0%, #000 100%)';
            cardColor = 'rgba(50, 150, 255, 0.15)';
            icon = '🌧️';
            title = 'Alert Postponed';
            body = 'Soiling detected, but rain is expected soon. Cleaning postponed to save costs.';
            glow = '#4facfe';
        }

        const screenContent = `
            <div style="width:100%; height:100%; background:${bgGradient}; color:white; display:flex; flex-direction:column; padding-top:60px;">
                
                <!-- Date -->
                <div style="text-align:center; color:#ddd; font-size:1.2rem; margin-bottom:40px;">
                    <div>Monday, Jan 6</div>
                </div>

                <!-- Notification Card -->
                <div style="margin:0 15px; background:rgba(255,255,255,0.15); backdrop-filter:blur(20px); border-radius:18px; padding:15px; box-shadow:0 10px 30px rgba(0,0,0,0.3); animation: slideDown 0.5s ease-out;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:5px; align-items:center;">
                        <span style="font-size:0.8rem; font-weight:bold; color:rgba(255,255,255,0.8);">SOLAR GUARD</span>
                        <span style="font-size:0.7rem; color:rgba(255,255,255,0.5);">Now</span>
                    </div>
                    <div style="display:flex; gap:12px;">
                        <div style="font-size:2rem; background:${cardColor}; width:50px; height:50px; display:flex; align-items:center; justify-content:center; border-radius:12px;">${icon}</div>
                        <div>
                            <div style="font-weight:bold; font-size:1rem; margin-bottom:3px;">${title}</div>
                            <div style="font-size:0.85rem; color:#ddd; line-height:1.3;">${body}</div>
                        </div>
                    </div>
                </div>

                <div style="flex-grow:1;"></div>

                <!-- Action Button -->
                <div style="padding:20px; text-align:center;">
                    <button id="btn-restart" style="
                        width:100%; 
                        padding:16px; 
                        background:rgba(255,255,255,0.1); 
                        border:1px solid rgba(255,255,255,0.2); 
                        border-radius:30px; 
                        color:white; 
                        font-size:1rem; 
                        cursor:pointer; 
                        backdrop-filter:blur(10px);
                        transition: background 0.2s;
                    ">
                        start new simulation
                    </button>
                    <div style="margin-top:10px; width:40%; height:5px; background:rgba(255,255,255,0.3); border-radius:3px; display:inline-block;"></div>
                </div>
            </div>
        `;

        this.phoneWrapper.innerHTML = notch + screenContent;

        // CSS for Animation
        const style = document.createElement('style');
        style.innerHTML = `
            @keyframes slideDown {
                0% { opacity:0; transform:translateY(-20px); }
                100% { opacity:1; transform:translateY(0); }
            }
        `;
        this.phoneWrapper.appendChild(style);

        document.querySelector('#ui-container').appendChild(this.phoneWrapper);

        // Logic
        setTimeout(() => {
            const btn = this.phoneWrapper.querySelector('#btn-restart');
            if (btn) {
                btn.onmouseenter = () => btn.style.background = 'rgba(255,255,255,0.2)';
                btn.onmouseleave = () => btn.style.background = 'rgba(255,255,255,0.1)';
                btn.onclick = () => {
                    // Go back to Prediction (Scene 4) - Index 3? 
                    // Scene indices: 0:Collection, 1:Feature, 2:Model, 3:Prediction, 4:Alert, 5:Notif
                    // Let's go to Scene 4 (Index 3)
                    if (window.sceneManager) window.sceneManager.loadScene(3);
                };
            }
        }, 0);
    }

    init() {
        // Lighting
        const light = new THREE.DirectionalLight(0xffffff, 0.5);
        light.position.set(2, 2, 5);
        this.scene.add(light);
        this.objects.push(light);
        this.scene.add(new THREE.AmbientLight(0xffffff, 0.2));

        // Ambient Background Particles
        const geom = new THREE.BufferGeometry();
        const count = 300;
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count * 3; i++) {
            pos[i] = (Math.random() - 0.5) * 20;
        }
        geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({ color: 0x444444, size: 0.05, transparent: true, opacity: 0.5 });
        this.particles = new THREE.Points(geom, mat);
        this.scene.add(this.particles);
        this.objects.push(this.particles);
    }

    update(dt, et) {
        if (this.particles) {
            this.particles.rotation.y += dt * 0.05;
            this.particles.rotation.z += dt * 0.02;
        }
    }

    cleanup() {
        this.objects.forEach(o => { this.scene.remove(o); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.objects = [];
        if (this.phoneWrapper.parentNode) this.phoneWrapper.parentNode.removeChild(this.phoneWrapper);
    }

    onResize(w, h) { }
    onMouseMove(x, y) { }
}
