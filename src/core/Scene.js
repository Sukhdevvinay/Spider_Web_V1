import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCamera } from './Camera.js';
import { createRenderer } from './Renderer.js';
import { setupEnvironment } from '../world/Environment.js';
import { addLighting } from '../world/Lighting.js';
import { addGround } from '../world/Ground.js';

export function createScene(viewport) {
    const scene = new THREE.Scene();
    setupEnvironment(scene);

    const camera = createCamera();
    const renderer = createRenderer(viewport);

    addLighting(scene);
    addGround(scene);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 0.8;
    controls.maxDistance = 10;
    controls.maxPolarAngle = Math.PI * 0.49;

    const clock = new THREE.Clock();

    return { scene, camera, renderer, controls, clock };
}
