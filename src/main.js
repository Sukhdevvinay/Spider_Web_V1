
import './style.css';

import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================
// SPIDER-MAN VS ELECTRO
// ELECTRO MOVEMENT SYSTEM V1
//
// Model: Electro V6
// Animations: Idle + Walk V2 + Run V2 + Jump V2 + Charge
// Movement: Forward + Backward + Turning
// VFX: Existing V2 lightning + chest core + sparks
// ============================================================

// ------------------------------------------------------------
// DOM
// ------------------------------------------------------------

const app = document.querySelector('#app');

app.innerHTML = `
    <div id="game-shell">
        <div id="viewport"></div>

        <div id="hud">
            <div class="brand">
                <div class="brand-title">ELECTRO</div>
                <div class="brand-subtitle">MOVEMENT SYSTEM V1</div>
            </div>

            <div id="status">Preparing Electro...</div>

            <div class="controls-info">
                <div><kbd>W</kbd> Walk &nbsp; <kbd>Shift</kbd> + <kbd>W</kbd> Run</div>
                <div><kbd>S</kbd> Move backward</div>
                <div><kbd>A</kbd> Turn left &nbsp; <kbd>D</kbd> Turn right</div>
                <div><kbd>Space</kbd> Jump &nbsp; <kbd>E</kbd> Charge</div>
                <div><kbd>Mouse</kbd> Rotate camera</div>
                <div><kbd>Scroll</kbd> Zoom</div>
            </div>

            <button id="charge-button" disabled>
                CHARGE ELECTRICITY
            </button>
        </div>
    </div>
`;

const viewport = document.querySelector('#viewport');
const statusElement = document.querySelector('#status');
const chargeButton = document.querySelector('#charge-button');

// ------------------------------------------------------------
// ASSETS
// ------------------------------------------------------------

const ASSETS = {
    model: '/models/electro/Electro_Model_V6.fbx',
    idle: '/models/electro/Electro_Idle.fbx',
    charge: '/models/electro/Electro_Charge.fbx',
    walk: '/models/electro/Electro_Walk_V2.fbx',
    run: '/models/electro/Electro_Run_V2.fbx',
    jump: '/models/electro/Electro_Jump_V2.fbx',

    baseColor: '/textures/Electro_BaseColor.png',
    metallicRoughness: '/textures/Electro_MetallicRoughness.png'
};

// ------------------------------------------------------------
// MOVEMENT SETTINGS
// ------------------------------------------------------------

const MOVEMENT = {
    walkSpeed: 1.35,
    runSpeed: 2.65,
    backwardSpeed: 1.0,
    turnSpeed: 2.4
};

// Electro is assumed to face local +Z.
// If W makes him move backward, change this to -1.
const MODEL_FORWARD_SIGN = 1;

// ------------------------------------------------------------
// GLOBAL VARIABLES
// ------------------------------------------------------------

let scene;
let camera;
let renderer;
let controls;
let clock;

let electro;
let mixer;

let idleAction;
let chargeAction;
let walkAction;
let runAction;
let jumpAction;

let currentAction = null;
let currentMovement = 'idle';

let isCharging = false;
let isJumping = false;

const inputState = {
    forward: false,
    backward: false,
    turnLeft: false,
    turnRight: false,
    run: false
};

let characterHeight = 1;
let vfx;

let bones = {
    left: {},
    right: {},
    chest: null
};

let chargeIntensity = 0;
let electroTextures = {};

const movementDelta = new THREE.Vector3();

// ------------------------------------------------------------
// STATUS
// ------------------------------------------------------------

function setStatus(message) {
    statusElement.textContent = message;
    console.log('[ELECTRO]', message);
}

// ------------------------------------------------------------
// SCENE
// ------------------------------------------------------------

function createScene() {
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
}

// ------------------------------------------------------------
// LOADERS
// ------------------------------------------------------------

const loader = new FBXLoader();
const textureLoader = new THREE.TextureLoader();

async function loadFBX(path, label) {
    setStatus(`Loading ${label}...`);

    try {
        return await loader.loadAsync(path);
    } catch (error) {
        console.error(`Failed to load ${label}:`, error);

        throw new Error(
            `Could not load ${label}. Check this file:\n${path}`
        );
    }
}

// ------------------------------------------------------------
// LOAD TEXTURES
// ------------------------------------------------------------

async function loadElectroTextures() {
    setStatus('Loading Electro textures...');

    try {
        const [baseColor, metallicRoughness] = await Promise.all([
            textureLoader.loadAsync(ASSETS.baseColor),
            textureLoader.loadAsync(ASSETS.metallicRoughness)
        ]);

        baseColor.colorSpace = THREE.SRGBColorSpace;
        metallicRoughness.colorSpace = THREE.NoColorSpace;

        const anisotropy = Math.min(
            4,
            renderer.capabilities.getMaxAnisotropy()
        );

        baseColor.anisotropy = anisotropy;
        metallicRoughness.anisotropy = anisotropy;

        electroTextures = {
            baseColor,
            metallicRoughness
        };

        console.log('[ELECTRO] Textures loaded.');

    } catch (error) {
        console.error('[ELECTRO] Texture loading failed:', error);

        throw new Error(
            'Could not load Electro textures. Check public/textures/.'
        );
    }
}

// ------------------------------------------------------------
// APPLY MATERIALS
// ------------------------------------------------------------

function applyElectroMaterials(character) {
    if (
        !electroTextures.baseColor ||
        !electroTextures.metallicRoughness
    ) {
        throw new Error('Electro textures are not loaded.');
    }

    let materialCount = 0;

    character.traverse(object => {
        if (!object.isMesh) return;

        const originalMaterials = Array.isArray(object.material)
            ? object.material
            : [object.material];

        const updatedMaterials = originalMaterials.map(original => {
            const material = new THREE.MeshStandardMaterial({
                name: original?.name || 'Electro_Material',

                color: 0xffffff,
                map: electroTextures.baseColor,

                metalnessMap: electroTextures.metallicRoughness,
                roughnessMap: electroTextures.metallicRoughness,

                metalness: 0.35,
                roughness: 0.75,

                side: original?.side ?? THREE.FrontSide,
                transparent: original?.transparent ?? false,
                opacity: original?.opacity ?? 1,
                alphaTest: original?.alphaTest ?? 0,
                depthWrite: original?.depthWrite ?? true
            });

            material.needsUpdate = true;
            materialCount++;

            return material;
        });

        object.material = Array.isArray(object.material)
            ? updatedMaterials
            : updatedMaterials[0];
    });

    console.log('[ELECTRO] Materials applied:', materialCount);
}

// ------------------------------------------------------------
// FIND ANIMATION
// ------------------------------------------------------------

function findAnimationClip(fbx, expectedName) {
    if (!fbx.animations || fbx.animations.length === 0) {
        throw new Error(
            `No animation clips found in ${expectedName}.fbx`
        );
    }

    console.log(
        `${expectedName} clips:`,
        fbx.animations.map(clip => ({
            name: clip.name,
            duration: clip.duration,
            tracks: clip.tracks.length
        }))
    );

    const expected = fbx.animations.find(
        clip => clip.name.toLowerCase().includes(
            expectedName.toLowerCase()
        )
    );

    const clip = expected || fbx.animations[0];

    if (clip.tracks.length === 0) {
        throw new Error(
            `Animation ${expectedName} contains no tracks.`
        );
    }

    return clip;
}

// ------------------------------------------------------------
// MODEL INSPECTION
// ------------------------------------------------------------

function inspectCharacter(character) {
    const boneNames = [];
    const meshes = [];

    character.traverse(object => {
        if (object.isBone) boneNames.push(object.name);
        if (object.isSkinnedMesh) meshes.push(object.name);

        if (object.isMesh) {
            object.castShadow = false;
            object.receiveShadow = false;
            object.frustumCulled = true;

            if (object.geometry) {
                object.geometry.computeBoundingSphere();
            }
        }
    });

    console.log('========== ELECTRO MODEL ==========');
    console.log('Model root:', character.name);
    console.log('Bone count:', boneNames.length);
    console.log('Bones:', boneNames);
    console.log('Skinned meshes:', meshes);
    console.log('===================================');

    return { boneNames, meshes };
}

// ------------------------------------------------------------
// POSITION CHARACTER
// ------------------------------------------------------------

function frameCharacter(character) {
    character.updateMatrixWorld(true);

    const originalBounds = new THREE.Box3().setFromObject(character);
    const originalSize = originalBounds.getSize(new THREE.Vector3());

    if (originalSize.y < 0.001) {
        throw new Error('Invalid Electro model dimensions.');
    }

    const TARGET_HEIGHT = 2.0;
    const normalization = TARGET_HEIGHT / originalSize.y;

    character.scale.multiplyScalar(normalization);
    character.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(character);
    const center = bounds.getCenter(new THREE.Vector3());

    character.position.x -= center.x;
    character.position.z -= center.z;
    character.position.y -= bounds.min.y;

    character.updateMatrixWorld(true);

    const finalBounds = new THREE.Box3().setFromObject(character);

    characterHeight = finalBounds.getSize(
        new THREE.Vector3()
    ).y;

    const target = new THREE.Vector3(
        0,
        characterHeight * 0.48,
        0
    );

    camera.position.set(
        0,
        characterHeight * 0.75,
        characterHeight * 3.2
    );

    camera.near = 0.01;
    camera.far = 100;
    camera.updateProjectionMatrix();

    controls.target.copy(target);
    controls.minDistance = characterHeight * 1.0;
    controls.maxDistance = characterHeight * 8.0;
    controls.update();

    console.log('Electro height:', characterHeight);
    console.log('Normalization:', normalization);

    return finalBounds;
}

// ------------------------------------------------------------
// VFX MATERIAL
// ------------------------------------------------------------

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

    const material = createVFXMaterial(color, opacity);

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
    createLightning();
    createSparks();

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

function updateLightning(time, intensity) {
    if (!vfx || !electro) return;

    electro.updateMatrixWorld(true);

    const points = updateLightningEndpoints();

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
// UPDATE ALL VFX
// ------------------------------------------------------------

function updateVFX(delta) {
    if (!vfx) return;

    const targetIntensity = isCharging ? 1 : 0;

    chargeIntensity = THREE.MathUtils.damp(
        chargeIntensity,
        targetIntensity,
        4.5,
        delta
    );

    const time = clock.elapsedTime;

    updateChestCore(time, chargeIntensity);
    updateHandEnergy(time, chargeIntensity);
    updateLightning(time, chargeIntensity);
    updateSparks(delta, chargeIntensity);
}

// ------------------------------------------------------------
// LOAD ELECTRO
// ------------------------------------------------------------

async function loadElectro() {
    await loadElectroTextures();

    const model = await loadFBX(
        ASSETS.model,
        'Electro V6 model'
    );

    electro = model;
    electro.name = 'Electro_V6_Character';
    electro.scale.setScalar(1);

    scene.add(electro);

    inspectCharacter(electro);
    applyElectroMaterials(electro);
    frameCharacter(electro);

    const animationFiles = [
        {
            key: 'idle',
            path: ASSETS.idle,
            label: 'Electro Idle',
            expected: 'Idle'
        },
        {
            key: 'charge',
            path: ASSETS.charge,
            label: 'Electro Charge',
            expected: 'Charge'
        },
        {
            key: 'walk',
            path: ASSETS.walk,
            label: 'Electro Walk V2',
            expected: 'Walk'
        },
        {
            key: 'run',
            path: ASSETS.run,
            label: 'Electro Run V2',
            expected: 'Run'
        },
        {
            key: 'jump',
            path: ASSETS.jump,
            label: 'Electro Jump V2',
            expected: 'Jump'
        }
    ];

    const clips = {};

    for (const item of animationFiles) {
        const fbx = await loadFBX(item.path, item.label);

        clips[item.key] = findAnimationClip(
            fbx,
            item.expected
        );

        console.log(
            `${item.label}: ${clips[item.key].tracks.length} tracks, ${clips[item.key].duration.toFixed(2)} seconds`
        );
    }

    mixer = new THREE.AnimationMixer(electro);

    idleAction = mixer.clipAction(clips.idle);
    chargeAction = mixer.clipAction(clips.charge);
    walkAction = mixer.clipAction(clips.walk);
    runAction = mixer.clipAction(clips.run);
    jumpAction = mixer.clipAction(clips.jump);

    idleAction.setLoop(THREE.LoopRepeat, Infinity);
    walkAction.setLoop(THREE.LoopRepeat, Infinity);
    runAction.setLoop(THREE.LoopRepeat, Infinity);

    chargeAction.setLoop(THREE.LoopOnce, 1);
    chargeAction.clampWhenFinished = true;

    jumpAction.setLoop(THREE.LoopOnce, 1);
    jumpAction.clampWhenFinished = true;

    mixer.addEventListener('finished', event => {
        if (event.action === chargeAction) {
            isCharging = false;
            setStatus('Electro ready.');
            updateMovementAnimation(true);
        }

        if (event.action === jumpAction) {
            isJumping = false;
            setStatus('Electro landed.');
            updateMovementAnimation(true);
        }
    });

    playAction(idleAction, 0);

    createElectroVFX();

    chargeButton.disabled = false;

    setStatus(
        'Electro loaded. W: Walk, Shift+W: Run, S: Backward, A/D: Turn.'
    );

    console.log('Electro Movement System V1 ready!');
}

// ------------------------------------------------------------
// ANIMATION STATE CONTROLLER
// ------------------------------------------------------------

function playAction(nextAction, fadeDuration = 0.18) {
    if (!nextAction || !mixer) return;

    if (
        currentAction === nextAction &&
        nextAction.isRunning()
    ) {
        return;
    }

    if (currentAction && currentAction !== nextAction) {
        currentAction.fadeOut(fadeDuration);
    }

    nextAction.reset();
    nextAction.enabled = true;
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);
    nextAction.fadeIn(fadeDuration);
    nextAction.play();

    currentAction = nextAction;
}

function updateMovementAnimation(force = false) {
    if (!mixer || isCharging || isJumping) return;

    let nextState = 'idle';
    let nextAction = idleAction;

    const movingForward = inputState.forward;
    const movingBackward = inputState.backward;

    if (movingForward && inputState.run) {
        nextState = 'run';
        nextAction = runAction;
    } else if (movingForward || movingBackward) {
        nextState = 'walk';
        nextAction = walkAction;
    }

    if (
        !force &&
        currentMovement === nextState &&
        currentAction === nextAction
    ) {
        return;
    }

    currentMovement = nextState;

    playAction(nextAction);

    const labels = {
        idle: 'Electro idle',
        walk: movingBackward && !movingForward
            ? 'Electro moving backward'
            : 'Electro walking',
        run: 'Electro running'
    };

    setStatus(labels[nextState] + '.');
}

// ------------------------------------------------------------
// ELECTRO MOVEMENT
// ------------------------------------------------------------

function updateCharacterMovement(delta) {
    if (!electro || isCharging || isJumping) return;

    const oldX = electro.position.x;
    const oldY = electro.position.y;
    const oldZ = electro.position.z;

    let turnDirection = 0;

    if (inputState.turnLeft) {
        turnDirection += 1;
    }

    if (inputState.turnRight) {
        turnDirection -= 1;
    }

    electro.rotation.y += turnDirection * MOVEMENT.turnSpeed * delta;

    let moveSpeed = 0;

    if (inputState.forward && inputState.run) {
        moveSpeed = MOVEMENT.runSpeed;
    } else if (inputState.forward) {
        moveSpeed = MOVEMENT.walkSpeed;
    } else if (inputState.backward) {
        moveSpeed = -MOVEMENT.backwardSpeed;
    }

    if (moveSpeed !== 0) {
        electro.translateZ(
            moveSpeed * MODEL_FORWARD_SIGN * delta
        );
    }

    movementDelta.set(
        electro.position.x - oldX,
        electro.position.y - oldY,
        electro.position.z - oldZ
    );

    if (movementDelta.lengthSq() > 0) {
        camera.position.add(movementDelta);
        controls.target.add(movementDelta);
    }
}

// ------------------------------------------------------------
// PLAY JUMP
// ------------------------------------------------------------

function playJump() {
    if (!mixer || isCharging || isJumping) return;

    isJumping = true;

    playAction(jumpAction, 0.12);

    setStatus('Electro jumping!');
}

// ------------------------------------------------------------
// PLAY CHARGE
// ------------------------------------------------------------

function playCharge() {
    if (
        !mixer ||
        !chargeAction ||
        isCharging ||
        isJumping
    ) {
        return;
    }

    isCharging = true;

    playAction(chargeAction, 0.15);

    chargeAction.setLoop(THREE.LoopOnce, 1);
    chargeAction.clampWhenFinished = true;

    setStatus('Electro is charging electricity!');

    console.log('Electro Charge activated.');
}

// ------------------------------------------------------------
// INPUT HELPERS
// ------------------------------------------------------------

function resetInputState() {
    inputState.forward = false;
    inputState.backward = false;
    inputState.turnLeft = false;
    inputState.turnRight = false;
    inputState.run = false;

    updateMovementAnimation();
}

function handleMovementInput() {
    updateMovementAnimation();
}

// ------------------------------------------------------------
// KEYBOARD INPUT
// ------------------------------------------------------------

window.addEventListener('keydown', event => {
    if (
        event.code === 'Space' ||
        event.code === 'ArrowUp' ||
        event.code === 'ArrowDown' ||
        event.code === 'ArrowLeft' ||
        event.code === 'ArrowRight'
    ) {
        event.preventDefault();
    }

    if (event.code === 'KeyE' && !event.repeat) {
        playCharge();
        return;
    }

    if (event.code === 'Space') {
        if (!event.repeat) {
            playJump();
        }

        return;
    }

    switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
            inputState.forward = true;
            break;

        case 'KeyS':
        case 'ArrowDown':
            inputState.backward = true;
            break;

        case 'KeyA':
        case 'ArrowLeft':
            inputState.turnLeft = true;
            break;

        case 'KeyD':
        case 'ArrowRight':
            inputState.turnRight = true;
            break;

        case 'ShiftLeft':
        case 'ShiftRight':
            inputState.run = true;
            break;

        default:
            return;
    }

    handleMovementInput();
});

window.addEventListener('keyup', event => {
    switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
            inputState.forward = false;
            break;

        case 'KeyS':
        case 'ArrowDown':
            inputState.backward = false;
            break;

        case 'KeyA':
        case 'ArrowLeft':
            inputState.turnLeft = false;
            break;

        case 'KeyD':
        case 'ArrowRight':
            inputState.turnRight = false;
            break;

        case 'ShiftLeft':
        case 'ShiftRight':
            inputState.run = false;
            break;

        default:
            return;
    }

    handleMovementInput();
});

window.addEventListener('blur', resetInputState);

chargeButton.addEventListener('click', () => {
    playCharge();
});

// ------------------------------------------------------------
// RESIZE
// ------------------------------------------------------------

function resizeRenderer() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
}

window.addEventListener('resize', resizeRenderer);

// ------------------------------------------------------------
// GAME LOOP
// ------------------------------------------------------------

function animate() {
    const delta = Math.min(clock.getDelta(), 0.05);

    if (mixer) {
        mixer.update(delta);
    }

    updateCharacterMovement(delta);
    updateVFX(delta);

    controls.update();

    renderer.render(scene, camera);
}

// ------------------------------------------------------------
// START
// ------------------------------------------------------------

async function startGame() {
    try {
        createScene();

        resizeRenderer();

        renderer.setAnimationLoop(animate);

        await loadElectro();

    } catch (error) {
        console.error(error);

        setStatus('ERROR: ' + error.message);

        chargeButton.disabled = true;
    }
}

startGame();
