import * as THREE from 'three';

export function addLighting(scene) {
    const ambient = new THREE.HemisphereLight(
        0xdceaff,
        0x253047,
        2.0
    );
    scene.add(ambient);

    const mainLight = new THREE.DirectionalLight(0xffffff, 2.2);
    mainLight.position.set(4, 7, 5);
    scene.add(mainLight);

    const blueLight = new THREE.PointLight(0x1677ff, 12, 12);
    blueLight.position.set(-3, 2, 2);
    scene.add(blueLight);
}
