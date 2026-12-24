import * as THREE from 'three';
import { createElectroLightningSystem } from './ElectroLightning.js';
import { createElectroSparksSystem } from './ElectroSparks.js';

export function createElectroVFXSystem({ scene, camera }) {
    let electro = null;
    let characterHeight = 1;
    let vfx = null;
    let chargeIntensity = 0;

    const lightning = createElectroLightningSystem({
        scene,
        camera,
        createMaterial: createVFXMaterial
    });

    const sparks = createElectroSparksSystem({ scene });

    let bones = {
        left: {},
        right: {},
        chest: null
    };

function createVFXMaterial(color, opacity = 1) {
    return new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false
    });
}

// ------------------------------------------------------------
// FIND BONES
// ------------------------------------------------------------

function findVFXBones() {
    const boneMap = {};

    electro.traverse(object => {
        if (!object.isBone) return;
        boneMap[object.name] = object;
    });

    bones.left = {
        upper: boneMap.upper_armL || null,
        forearm: boneMap.forearmL || null,
        hand: boneMap.handL || null
    };

    bones.right = {
        upper: boneMap.upper_armR || null,
        forearm: boneMap.forearmR || null,
        hand: boneMap.handR || null
    };

    bones.chest = boneMap.chest || null;

    console.log('Left arm bones:', bones.left);
    console.log('Right arm bones:', bones.right);
    console.log('Chest bone:', bones.chest);

    for (const side of ['left', 'right']) {
        for (const part of ['upper', 'forearm', 'hand']) {
            if (!bones[side][part]) {
                console.warn(`Missing ${side} ${part} bone.`);
            }
        }
    }
}

// ------------------------------------------------------------
// REUSABLE VECTORS
// ------------------------------------------------------------

const tempPositionA = new THREE.Vector3();
const tempPositionB = new THREE.Vector3();
const tempPositionC = new THREE.Vector3();
const tempPositionD = new THREE.Vector3();

const tempDirection = new THREE.Vector3();
const tempSide = new THREE.Vector3();
const tempUp = new THREE.Vector3();
const tempView = new THREE.Vector3();
const tempTangent = new THREE.Vector3();
const tempBase = new THREE.Vector3();
const tempEnd = new THREE.Vector3();

const tempLeftShoulder = new THREE.Vector3();
const tempRightShoulder = new THREE.Vector3();

function getBonePosition(bone, target) {
    if (!bone) {
        return target.set(0, characterHeight * 0.5, 0);
    }

    bone.getWorldPosition(target);
    return target;
}

// ------------------------------------------------------------
// CHEST ANCHOR
// ------------------------------------------------------------

function getChestAnchor(target) {
    const chestPosition = getBonePosition(
        bones.chest,
        tempPositionA
    );

    const leftShoulder = getBonePosition(
        bones.left.upper,
        tempLeftShoulder
    );

    const rightShoulder = getBonePosition(
        bones.right.upper,
        tempRightShoulder
    );

    tempPositionB
        .addVectors(leftShoulder, rightShoulder)
        .multiplyScalar(0.5);

    target.lerpVectors(
        chestPosition,
        tempPositionB,
        0.48
    );

    target.z += 0.035;

    return target;
}

// ------------------------------------------------------------
// HAND LIGHTS
// ------------------------------------------------------------

function createHandEnergy() {
    for (const side of ['left', 'right']) {
        const bone = bones[side].hand;

        if (!bone) continue;

        const light = new THREE.PointLight(
            0x62dfff,
            0,
            0.32,
            2
        );

        light.name = `ELECTRO_HAND_LIGHT_${side}`;
        light.position.set(0, 0, 0);

        bone.add(light);

        vfx.handLights.push(light);
    }
}

// ------------------------------------------------------------
// CHEST CORE
// ------------------------------------------------------------

function createChestCore() {
    const group = new THREE.Group();

    group.name = 'ELECTRO_CHEST_ENERGY_CORE';

    const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.043, 10, 8),
        createVFXMaterial(0x42dfff, 0)
    );

    const innerCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 8, 6),
        createVFXMaterial(0xffffff, 0)
    );

    group.add(core);
    group.add(innerCore);

    const rings = [];

    for (let i = 0; i < 2; i++) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(
                0.070 + i * 0.032,
                0.0035,
                4,
                20
            ),
            createVFXMaterial(0x16aaff, 0)
        );

        group.add(ring);
        rings.push(ring);
    }

    scene.add(group);

    vfx.chestCore = group;
    vfx.chestCoreSphere = core;
    vfx.chestInnerCore = innerCore;
    vfx.chestRings = rings;

    vfx.chestLight = new THREE.PointLight(
        0x19aaff,
        0,
        0.85
    );

    group.add(vfx.chestLight);
}

// ------------------------------------------------------------


// INITIALIZE VFX
// ------------------------------------------------------------

function createElectroVFX() {
    vfx = {
        handLights: [],

        chestCore: null,
        chestCoreSphere: null,
        chestInnerCore: null,
        chestRings: [],
        chestLight: null,

        arcs: [],
        branches: [],

        sparks: null,

        endpoints: {
            leftUpper: new THREE.Vector3(),
            leftForearm: new THREE.Vector3(),
            leftHand: new THREE.Vector3(),

            rightUpper: new THREE.Vector3(),
            rightForearm: new THREE.Vector3(),
            rightHand: new THREE.Vector3(),

            chest: new THREE.Vector3()
        }
    };

    findVFXBones();

    createHandEnergy();
    createChestCore();
    lightning.initialize(vfx);
    sparks.initialize(electro, characterHeight, vfx);

    console.log('Electro V6 V2 VFX initialized.');
}

// ------------------------------------------------------------
// UPDATE LIGHTNING ENDPOINTS
// ------------------------------------------------------------

function updateLightningEndpoints() {
    const points = vfx.endpoints;

    getBonePosition(bones.left.upper, points.leftUpper);
    getBonePosition(bones.left.forearm, points.leftForearm);
    getBonePosition(bones.left.hand, points.leftHand);

    getBonePosition(bones.right.upper, points.rightUpper);
    getBonePosition(bones.right.forearm, points.rightForearm);
    getBonePosition(bones.right.hand, points.rightHand);

    getChestAnchor(points.chest);

    return points;
}

// ------------------------------------------------------------

// UPDATE CHEST CORE
// ------------------------------------------------------------

function updateChestCore(time, intensity) {
    if (!vfx || !vfx.chestCore) return;

    const chestPosition = getChestAnchor(tempPositionC);

    vfx.chestCore.position.copy(chestPosition);

    const pulse = 0.82 + Math.sin(time * 13) * 0.18;

    vfx.chestCoreSphere.material.opacity =
        0.85 * intensity * pulse;

    vfx.chestInnerCore.material.opacity =
        intensity * pulse;

    const scale = 0.85 + Math.sin(time * 16) * 0.08;

    vfx.chestCore.scale.setScalar(scale);

    for (let i = 0; i < vfx.chestRings.length; i++) {
        const ring = vfx.chestRings[i];

        ring.material.opacity =
            0.55 * intensity * pulse;

        ring.rotation.z +=
            (i === 0 ? 1 : -1) * 0.025;
    }

    vfx.chestLight.intensity =
        1.2 * intensity * pulse;
}

// ------------------------------------------------------------
// UPDATE HAND LIGHTS
// ------------------------------------------------------------

function updateHandEnergy(time, intensity) {
    for (let i = 0; i < vfx.handLights.length; i++) {
        const light = vfx.handLights[i];

        const pulse = 0.7 + Math.sin(time * 22 + i * 2) * 0.3;

        light.intensity = 0.55 * intensity * pulse;
    }
}

// ------------------------------------------------------------

// UPDATE ALL VFX
// ------------------------------------------------------------

function updateVFX(delta, isCharging, elapsedTime) {
    if (!vfx) return;

    const targetIntensity = isCharging ? 1 : 0;

    chargeIntensity = THREE.MathUtils.damp(
        chargeIntensity,
        targetIntensity,
        4.5,
        delta
    );

    const time = elapsedTime;

    updateChestCore(time, chargeIntensity);
    updateHandEnergy(time, chargeIntensity);
    lightning.update(time, chargeIntensity, electro, updateLightningEndpoints());
    sparks.update(delta, chargeIntensity);
}

    return {
        initialize(character, height) {
            electro = character;
            characterHeight = height;
            createElectroVFX();
        },
        update(delta, isCharging, elapsedTime) {
            updateVFX(delta, isCharging, elapsedTime);
        }
    };
}
