import * as THREE from 'three';
// Optional: Import GSAP if you want specific tweaks, but global is fine too.

export class Scene1_DataCollection {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.objects = [];
        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this.hoveredObj = null;

        // Data for tooltips
        this.dataMap = new Map();

        // UI element for tooltip
        this.tooltip = document.createElement('div');
        this.tooltip.className = 'tooltip';
        this.tooltip.style.opacity = '0';
        document.body.appendChild(this.tooltip);
    }

    init() {
        // --- 1. Lighting ---
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);
        this.objects.push(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1);
        dirLight.position.set(5, 10, 7);
        this.scene.add(dirLight);
        this.objects.push(dirLight);

        // --- 2. Central Solar Panel ---
        const panelGroup = new THREE.Group();
        const geometry = new THREE.BoxGeometry(4, 0.1, 2.5);
        const material = new THREE.MeshStandardMaterial({ color: 0x112244, roughness: 0.2, metalness: 0.8 });
        const panel = new THREE.Mesh(geometry, material);

        // Grid logic for visual detail
        const gridHelper = new THREE.GridHelper(4, 8, 0xaaaaaa, 0x555555);
        gridHelper.rotation.x = Math.PI / 2;
        gridHelper.position.y = 0.06;
        gridHelper.scale.set(0.62, 1, 1); // Aspect ratio fix rough
        panel.add(gridHelper);

        panelGroup.add(panel);

        // Stand
        const poleGeo = new THREE.CylinderGeometry(0.1, 0.1, 3);
        const poleMat = new THREE.MeshStandardMaterial({ color: 0x555555 });
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(0, -1.5, 0);
        pole.rotation.x = -0.2;
        panelGroup.add(pole);

        panelGroup.rotation.x = 0.4;
        this.scene.add(panelGroup);
        this.objects.push(panelGroup);
        this.panelGroup = panelGroup;

        // Register data for panel
        this.dataMap.set(panel.uuid, "Solar Panel\nTilt: 22°\nGeneration: 4.2 kW");

        // --- 3. Floating Icons ---
        this.icons = [];

        // Sun
        const sunGeo = new THREE.SphereGeometry(0.4, 16, 16);
        const sunMat = new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xffaa00, emissiveIntensity: 0.8 });
        const sunCtx = this.createFloatingIcon(sunGeo, sunMat, { x: -3, y: 2, z: -1 });
        this.scene.add(sunCtx.mesh);
        this.objects.push(sunCtx.mesh);
        this.icons.push(sunCtx);
        this.dataMap.set(sunCtx.mesh.uuid, "Irradiance\nValue: 850 W/m²");

        // Cloud (Rain/Weather)
        const cloudGroup = new THREE.Group();
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, flatShading: true });
        const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.3), cloudMat);
        const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.4), cloudMat);
        c2.position.x = 0.4;
        const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.3), cloudMat);
        c3.position.x = -0.4;
        cloudGroup.add(c1, c2, c3);

        // Make the group interactive by checking children, or wrap in a hit box. 
        // For simplicity, let's put a invisible hit box or just check intersection with children.
        // Easiest is to traverse upwards on hit.

        // Let's add an invisible hitbox sphere for easier raycasting
        const hitGeo = new THREE.SphereGeometry(0.8);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        cloudGroup.add(hitMesh);

        cloudGroup.position.set(3, 2.5, -1);
        this.scene.add(cloudGroup);
        this.objects.push(cloudGroup);
        this.icons.push({ mesh: cloudGroup, speed: 1.2, offset: 1 });
        this.dataMap.set(hitMesh.uuid, "Weather\nTemp: 32°C\nHumidity: 65%");

        // Wind Arrows
        this.createWindArrows();

        // Particles
        this.createParticles();
    }

    createWindArrows() {
        // Group of arrows flowing
        const arrowGroup = new THREE.Group();
        const arrowGeo = new THREE.ConeGeometry(0.1, 0.4, 8);
        const arrowMat = new THREE.MeshStandardMaterial({ color: 0x88ccff });

        arrowGeo.rotateX(Math.PI / 2); // Point forward

        for (let i = 0; i < 5; i++) {
            const arrow = new THREE.Mesh(arrowGeo, arrowMat);
            arrow.position.set(-4 + i * 0.5, 0 + Math.random(), 1 + Math.random());
            arrow.userData = { speed: 2 + Math.random() };
            arrowGroup.add(arrow);
        }

        this.scene.add(arrowGroup);
        this.objects.push(arrowGroup);
        this.windArrows = arrowGroup;

        // For Raycasting, checking group children is hard without recursion. 
        // We'll skip specific tooltip for wind for now or add a hitbox later.
    }

    createParticles() {
        const particleCount = 100;
        const particlesGeo = new THREE.BufferGeometry();
        const posArray = new Float32Array(particleCount * 3);

        for (let i = 0; i < particleCount * 3; i++) {
            posArray[i] = (Math.random() - 0.5) * 8;
        }

        particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
        const particlesMat = new THREE.PointsMaterial({
            size: 0.05,
            color: 0xaa8866,
            transparent: true,
            opacity: 0.6
        });

        const particleSystem = new THREE.Points(particlesGeo, particlesMat);
        this.scene.add(particleSystem);
        this.objects.push(particleSystem);
        this.particleSystem = particleSystem;

        // Add a dust icon for data
        const dustGeo = new THREE.DodecahedronGeometry(0.3);
        const dustMat = new THREE.MeshStandardMaterial({ color: 0x997755 });
        const dustObj = this.createFloatingIcon(dustGeo, dustMat, { x: 0, y: 3, z: 2 });
        this.scene.add(dustObj.mesh);
        this.objects.push(dustObj.mesh);
        this.icons.push(dustObj);
        this.dataMap.set(dustObj.mesh.uuid, "Pollution\nPM10: 145 µg/m³\nPM2.5: 85 µg/m³");
    }

    createFloatingIcon(geometry, material, pos) {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(pos.x, pos.y, pos.z);
        return {
            mesh: mesh,
            baseY: pos.y,
            speed: 1 + Math.random(),
            offset: Math.random() * Math.PI * 2
        };
    }

    onMouseMove(x, y) {
        this.pointer.x = x;
        this.pointer.y = y;
        this.checkIntersection();

        // Update tooltip position
        // We need screen coordinates for the DOM element
        const screenX = (x + 1) * window.innerWidth / 2;
        const screenY = -(y - 1) * window.innerHeight / 2;
        this.tooltip.style.left = `${screenX + 15}px`;
        this.tooltip.style.top = `${screenY + 15}px`;
    }

    checkIntersection() {
        this.raycaster.setFromCamera(this.pointer, this.camera);

        // Intersect recursive
        const intersects = this.raycaster.intersectObjects(this.scene.children, true);

        if (intersects.length > 0) {
            const object = intersects[0].object;
            const text = this.dataMap.get(object.uuid);

            if (text) {
                this.tooltip.innerText = text;
                this.tooltip.style.opacity = '1';
                this.hoveredObj = object;
                document.body.style.cursor = 'pointer';
            } else {
                this.tooltip.style.opacity = '0';
                this.hoveredObj = null;
                document.body.style.cursor = 'default';
            }
        } else {
            this.tooltip.style.opacity = '0';
            this.hoveredObj = null;
            document.body.style.cursor = 'default';
        }
    }

    update(deltaTime, elapsedTime) {
        // 1. Panel Hover
        if (this.panelGroup) {
            this.panelGroup.position.y = Math.sin(elapsedTime * 0.5) * 0.1;
        }

        // 2. Icons
        this.icons.forEach(icon => {
            if (icon.baseY !== undefined) {
                icon.mesh.position.y = icon.baseY + Math.sin(elapsedTime * icon.speed + icon.offset) * 0.2;
            } else {
                icon.mesh.position.y = 2.5 + Math.sin(elapsedTime * icon.speed + icon.offset) * 0.2;
            }
            icon.mesh.rotation.y += deltaTime * 0.5;
        });

        // 3. Particles
        if (this.particleSystem) {
            const positions = this.particleSystem.geometry.attributes.position.array;
            for (let i = 1; i < positions.length; i += 3) {
                positions[i] -= deltaTime * 0.5;
                if (positions[i] < -3) {
                    positions[i] = 3;
                }
            }
            this.particleSystem.geometry.attributes.position.needsUpdate = true;
        }

        // 4. Wind Arrows
        if (this.windArrows) {
            this.windArrows.children.forEach(arrow => {
                arrow.position.x += deltaTime * arrow.userData.speed;
                if (arrow.position.x > 4) {
                    arrow.position.x = -4;
                }
            });
        }
    }

    cleanup() {
        this.objects.forEach(obj => {
            if (obj.parent) obj.parent.remove(obj); // Safety
            this.scene.remove(obj);
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) obj.material.dispose();
        });

        // Remove DOM
        if (this.tooltip && this.tooltip.parentNode) {
            this.tooltip.parentNode.removeChild(this.tooltip);
        }

        this.objects = [];
        this.icons = [];
    }

    onResize(width, height) { }
}
