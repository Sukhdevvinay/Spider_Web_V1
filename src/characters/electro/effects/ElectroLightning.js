import * as THREE from 'three';

export function createElectroLightningSystem({ scene, camera, createMaterial }) {
    let vfx = null;
    const tempDirection = new THREE.Vector3();
    const tempSide = new THREE.Vector3();
    const tempView = new THREE.Vector3();
    const tempBase = new THREE.Vector3();
    const tempEnd = new THREE.Vector3();

// CREATE THICK LIGHTNING RIBBON
// ------------------------------------------------------------

function createBoltLayer(pointCount, color, opacity) {
    const geometry = new THREE.BufferGeometry();

    const positions = new Float32Array(pointCount * 2 * 3);
    const indices = [];

    for (let i = 0; i < pointCount - 1; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;

        indices.push(a, b, c);
        indices.push(b, d, c);
    }

    geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(positions, 3)
    );

    geometry.setIndex(indices);

    const material = createMaterial(color, opacity);

    const mesh = new THREE.Mesh(geometry, material);

    mesh.frustumCulled = false;

    scene.add(mesh);

    return {
        mesh,
        geometry,
        positions,
        material
    };
}

function createBolt(
    pointCount,
    outerColor,
    coreColor,
    thickness = 0.012,
    opacity = 1
) {
    const outer = createBoltLayer(
        pointCount,
        outerColor,
        opacity * 0.48
    );

    const core = createBoltLayer(
        pointCount,
        0xb8f5ff,
        opacity
    );

    return {
        pointCount,
        outer,
        core,
        thickness,
        opacity,
        centerPositions: new Float32Array(pointCount * 3)
    };
}

// ------------------------------------------------------------
// CREATE ARM LIGHTNING
// ------------------------------------------------------------

function createLightning() {
    const definitions = [
        {
            start: 'leftUpper',
            end: 'leftForearm',
            outer: 0x087aff,
            core: 0xb8f5ff,
            thickness: 0.013,
            opacity: 0.95
        },
        {
            start: 'leftForearm',
            end: 'leftHand',
            outer: 0x087aff,
            core: 0xb8f5ff,
            thickness: 0.014,
            opacity: 1
        },
        {
            start: 'rightUpper',
            end: 'rightForearm',
            outer: 0x087aff,
            core: 0xb8f5ff,
            thickness: 0.013,
            opacity: 0.95
        },
        {
            start: 'rightForearm',
            end: 'rightHand',
            outer: 0x087aff,
            core: 0xb8f5ff,
            thickness: 0.014,
            opacity: 1
        },
        {
            start: 'chest',
            end: 'leftUpper',
            outer: 0x087aff,
            core: 0xb8f5ff,
            thickness: 0.008,
            opacity: 0.55
        },
        {
            start: 'chest',
            end: 'rightUpper',
            outer: 0x087aff,
            core: 0xb8f5ff,
            thickness: 0.008,
            opacity: 0.55
        }
    ];

    for (const definition of definitions) {
        const bolt = createBolt(
            9,
            definition.outer,
            definition.core,
            definition.thickness,
            definition.opacity
        );

        bolt.start = definition.start;
        bolt.end = definition.end;

        vfx.arcs.push(bolt);
    }

    for (let i = 0; i < 8; i++) {
        const branch = createBolt(
            4,
            0x168bff,
            0xb8f5ff,
            0.0065,
            0.7
        );

        branch.parentArc = i % 4;
        branch.parentPoint = 2 + (i % 4);
        branch.sideSign = i % 2 === 0 ? 1 : -1;
        branch.directionSeed = i * 2.37;

        vfx.branches.push(branch);
    }
}

// ------------------------------------------------------------

// UPDATE ONE THICK LIGHTNING BOLT
// ------------------------------------------------------------

function updateBoltLayer(
    layer,
    centerPositions,
    pointCount,
    width,
    intensity
) {
    const positions = layer.positions;

    for (let i = 0; i < pointCount; i++) {
        const index = i * 3;

        const center = tempBase.set(
            centerPositions[index],
            centerPositions[index + 1],
            centerPositions[index + 2]
        );

        const previous = Math.max(0, i - 1);
        const next = Math.min(pointCount - 1, i + 1);

        tempDirection.set(
            centerPositions[next * 3] - centerPositions[previous * 3],
            centerPositions[next * 3 + 1] - centerPositions[previous * 3 + 1],
            centerPositions[next * 3 + 2] - centerPositions[previous * 3 + 2]
        );

        if (tempDirection.lengthSq() < 0.000001) {
            tempDirection.set(1, 0, 0);
        } else {
            tempDirection.normalize();
        }

        tempView.subVectors(camera.position, center);

        if (tempView.lengthSq() < 0.000001) {
            tempView.set(0, 0, 1);
        } else {
            tempView.normalize();
        }

        tempSide.crossVectors(tempDirection, tempView);

        if (tempSide.lengthSq() < 0.000001) {
            tempSide.set(0, 1, 0);
        } else {
            tempSide.normalize();
        }

        const taper = 0.55 + Math.sin(
            (i / (pointCount - 1)) * Math.PI
        ) * 0.45;

        const halfWidth = width * taper * 0.5;

        const leftIndex = index * 2;
        const rightIndex = leftIndex + 3;

        positions[leftIndex] =
            center.x + tempSide.x * halfWidth;

        positions[leftIndex + 1] =
            center.y + tempSide.y * halfWidth;

        positions[leftIndex + 2] =
            center.z + tempSide.z * halfWidth;

        positions[rightIndex] =
            center.x - tempSide.x * halfWidth;

        positions[rightIndex + 1] =
            center.y - tempSide.y * halfWidth;

        positions[rightIndex + 2] =
            center.z - tempSide.z * halfWidth;
    }

    layer.geometry.attributes.position.needsUpdate = true;
    layer.geometry.computeBoundingSphere();
}

// ------------------------------------------------------------
// UPDATE COMPLETE BOLT
// ------------------------------------------------------------

function updateBolt(
    bolt,
    start,
    end,
    time,
    seed,
    intensity
) {
    const count = bolt.pointCount;
    const centerPositions = bolt.centerPositions;

    tempDirection.subVectors(end, start);

    tempSide.set(
        tempDirection.z,
        0,
        -tempDirection.x
    );

    if (tempSide.lengthSq() < 0.0001) {
        tempSide.set(1, 0, 0);
    } else {
        tempSide.normalize();
    }

    const phase = time * 34 + seed * 5.7;

    for (let i = 0; i < count; i++) {
        const t = i / (count - 1);

        tempBase.lerpVectors(start, end, t);

        const envelope = Math.sin(t * Math.PI);

        const waveA = Math.sin(phase + i * 4.1);
        const waveB = Math.cos(phase * 1.31 + i * 6.3);
        const waveC = Math.sin(phase * 1.7 + i * 2.8);

        const jitter = envelope * (
            waveA * 0.040 +
            waveB * 0.022
        );

        tempBase.addScaledVector(tempSide, jitter);

        tempBase.y += envelope * waveC * 0.030;

        tempBase.z +=
            envelope * Math.cos(phase + i * 3.2) * 0.018;

        const index = i * 3;

        centerPositions[index] = tempBase.x;
        centerPositions[index + 1] = tempBase.y;
        centerPositions[index + 2] = tempBase.z;
    }

    const flicker = 0.82 + Math.sin(
        time * 45 + seed * 7
    ) * 0.18;

    const boltIntensity = intensity * bolt.opacity * flicker;

    updateBoltLayer(
        bolt.outer,
        centerPositions,
        count,
        bolt.thickness,
        boltIntensity
    );

    updateBoltLayer(
        bolt.core,
        centerPositions,
        count,
        bolt.thickness * 0.36,
        boltIntensity
    );

    bolt.outer.material.opacity = boltIntensity * 0.48;
    bolt.core.material.opacity = boltIntensity;
}

// ------------------------------------------------------------
// UPDATE LIGHTNING NETWORK
// ------------------------------------------------------------

function updateLightning(time, intensity, electro, getEndpoints) {
    if (!vfx || !electro) return;

    electro.updateMatrixWorld(true);

    const points = getEndpoints();
    if (!points) return;

    for (let i = 0; i < vfx.arcs.length; i++) {
        const bolt = vfx.arcs[i];

        updateBolt(
            bolt,
            points[bolt.start],
            points[bolt.end],
            time,
            i,
            intensity
        );
    }

    for (let i = 0; i < vfx.branches.length; i++) {
        const branch = vfx.branches[i];

        const parent = vfx.arcs[branch.parentArc];
        const parentPositions = parent.centerPositions;

        const pointIndex = branch.parentPoint * 3;

        const branchStart = tempBase.set(
            parentPositions[pointIndex],
            parentPositions[pointIndex + 1],
            parentPositions[pointIndex + 2]
        ).clone();

        tempDirection.subVectors(
            points[parent.end],
            points[parent.start]
        );

        if (tempDirection.lengthSq() < 0.0001) {
            tempDirection.set(1, 0, 0);
        } else {
            tempDirection.normalize();
        }

        const angle = branch.directionSeed + time * 1.8;

        tempSide.set(
            Math.cos(angle),
            Math.sin(angle * 1.3),
            Math.sin(angle)
        );

        tempSide.addScaledVector(
            tempDirection,
            -tempSide.dot(tempDirection)
        );

        if (tempSide.lengthSq() < 0.0001) {
            tempSide.set(0, 0, 1);
        } else {
            tempSide.normalize();
        }

        const length = 0.075 + (
            0.055 * (
                0.5 + 0.5 * Math.sin(time * 17 + i * 2)
            )
        );

        tempEnd.copy(branchStart);

        tempEnd.addScaledVector(
            tempSide,
            length * branch.sideSign
        );

        tempEnd.y += Math.sin(time * 22 + i * 3) * 0.025;

        updateBolt(
            branch,
            branchStart,
            tempEnd,
            time,
            i + 20,
            intensity
        );
    }
}

// ------------------------------------------------------------

    return {
        initialize(effectState) {
            vfx = effectState;
            createLightning();
        },
        update(time, intensity, electro, getEndpoints) {
            updateLightning(time, intensity, electro, getEndpoints);
        }
    };
}
