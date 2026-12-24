import * as THREE from 'three';

export function setupEnvironment(scene) {
    scene.background = new THREE.Color(0x07101c);
    scene.fog = new THREE.Fog(0x07101c, 15, 45);
}
