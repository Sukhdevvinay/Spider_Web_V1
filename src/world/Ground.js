import * as THREE from 'three';

export function addGround(scene) {
    const groundGeometry = new THREE.PlaneGeometry(40, 40);
    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x172333,
        roughness: 0.95,
        metalness: 0.05
    });

    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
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
}
