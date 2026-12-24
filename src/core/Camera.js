import * as THREE from 'three';

export function createCamera() {
    return new THREE.PerspectiveCamera(
        42,
        window.innerWidth / window.innerHeight,
        0.01,
        500
    );
}
