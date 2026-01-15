import * as THREE from 'three';
import { Dashboard } from './Dashboard.js';

// Global variables
let scene, camera, renderer;
let dashboard;
let clock;

function init() {
    // 1. Setup Three.js Scene
    const canvas = document.querySelector('#webgl-canvas');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050505);
    scene.fog = new THREE.FogExp2(0x050505, 0.02);

    // 2. Setup Camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 5;

    // 3. Setup Renderer
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 4. Initialize Dashboard (Single Screen)
    dashboard = new Dashboard(scene, camera, renderer);
    dashboard.init();

    // 5. Setup Clock
    clock = new THREE.Clock();

    // 6. Events
    window.addEventListener('resize', onWindowResize);

    // Update live clock
    setInterval(() => {
        const now = new Date();
        const timeStr = now.toTimeString().split(' ')[0];
        const dateStr = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        document.getElementById('current-time').innerText = `${dateStr} | ${timeStr}`;
    }, 1000);

    // Start loop
    animate();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (dashboard) dashboard.onResize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);

    const deltaTime = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();

    if (dashboard) dashboard.update(deltaTime, elapsedTime);

    renderer.render(scene, camera);
}

// Boot up
document.addEventListener('DOMContentLoaded', init);
