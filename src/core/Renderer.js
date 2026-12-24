import * as THREE from 'three';

export function createRenderer(viewport) {
    const renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'low-power'
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 1.25)
    );

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;

    viewport.appendChild(renderer.domElement);
    return renderer;
}
