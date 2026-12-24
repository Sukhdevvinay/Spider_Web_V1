import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ------------------------------------------------------------
// SCENE
// ------------------------------------------------------------

export function createScene(viewport) {
    let scene;
    let camera;
    let renderer;
    let controls;
    let clock;
    scene = new THREE.Scene();

    scene.background = new THREE.Color(0x07101c);
    scene.fog = new THREE.Fog(0x07101c, 15, 45);

    camera = new THREE.PerspectiveCamera(
        42,
        window.innerWidth / window.innerHeight,
        0.01,
        500
    );

    renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'low-power'
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.25)
    );

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;

    viewport.appendChild(renderer.domElement);

    const ambient = new THREE.HemisphereLight(
        0xdceaff,
        0x253047,
        2.0
    );

    scene.add(ambient);

    const mainLight = new THREE.DirectionalLight(
        0xffffff,
        2.2
    );

    mainLight.position.set(4, 7, 5);
    scene.add(mainLight);

    const blueLight = new THREE.PointLight(
        0x1677ff,
        12,
        12
    );

    blueLight.position.set(-3, 2, 2);
    scene.add(blueLight);

    const groundGeometry = new THREE.PlaneGeometry(40, 40);

    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x172333,
        roughness: 0.95,
        metalness: 0.05
    });

    const ground = new THREE.Mesh(
        groundGeometry,
        groundMaterial
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;

    scene.add(ground);

    const grid = new THREE.GridHelper(
        20,
        20,
        0x285078,
        0x20334b
    );

    grid.position.y = 0.003;
    scene.add(grid);

    controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;

    controls.minDistance = 0.8;
    controls.maxDistance = 10;
    controls.maxPolarAngle = Math.PI * 0.49;

    clock = new THREE.Clock();

    return { scene, camera, renderer, controls, clock };
}
