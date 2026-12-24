import * as THREE from 'three';

export function createElectroSparksSystem({ scene, getCharacterHeight, getElectro }) {
    let vfx = null;
    let characterHeight = 1;
    let electro = null;

// SPARKS
// ------------------------------------------------------------

function createSparks() {
    const count = 40;

    const positions = new Float32Array(count * 3);
    const velocities = [];

    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 0.55;

        positions[i * 3 + 1] =
            characterHeight * (0.35 + Math.random() * 0.45);

        positions[i * 3 + 2] = (Math.random() - 0.5) * 0.35;

        velocities.push(
            new THREE.Vector3(
                (Math.random() - 0.5) * 0.7,
                0.25 + Math.random() * 0.8,
                (Math.random() - 0.5) * 0.7
            )
        );
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
        color: 0x70dcff,
        size: 0.018,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true
    });

    const points = new THREE.Points(geometry, material);

    points.frustumCulled = false;

    scene.add(points);

    points.position.copy(electro.position);

    vfx.sparks = {
        points,
        positions,
        velocities,
        count
    };
}

// ------------------------------------------------------------

// UPDATE SPARKS
// ------------------------------------------------------------

const sparkCenter = new THREE.Vector3();

function updateSparks(delta, intensity) {
    if (!vfx || !vfx.sparks) return;

    const sparks = vfx.sparks;
    const positions = sparks.positions;

    sparkCenter.set(
        0,
        characterHeight * 0.55,
        0
    );

    sparks.points.position.copy(electro.position);

    for (let i = 0; i < sparks.count; i++) {
        const index = i * 3;

        let x = positions[index];
        let y = positions[index + 1];
        let z = positions[index + 2];

        const velocity = sparks.velocities[i];

        x += velocity.x * delta;
        y += velocity.y * delta;
        z += velocity.z * delta;

        const dx = x - sparkCenter.x;
        const dy = y - sparkCenter.y;
        const dz = z - sparkCenter.z;

        const distance = Math.sqrt(
            dx * dx + dy * dy + dz * dz
        );

        if (
            distance > 0.85 ||
            y > characterHeight * 1.05 ||
            y < 0
        ) {
            x = (Math.random() - 0.5) * 0.55;

            y = characterHeight * (
                0.35 + Math.random() * 0.45
            );

            z = (Math.random() - 0.5) * 0.35;

            velocity.set(
                (Math.random() - 0.5) * 0.7,
                0.25 + Math.random() * 0.8,
                (Math.random() - 0.5) * 0.7
            );
        }

        positions[index] = x;
        positions[index + 1] = y;
        positions[index + 2] = z;
    }

    sparks.points.geometry.attributes.position.needsUpdate = true;

    sparks.points.material.opacity = intensity * 0.75;
}

// ------------------------------------------------------------

    return {
        initialize(character, height, effectState) {
            electro = character;
            characterHeight = height;
            vfx = effectState;
            createSparks();
        },
        update(delta, intensity) {
            updateSparks(delta, intensity);
        }
    };
}
