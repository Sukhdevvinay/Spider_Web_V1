import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { ASSETS } from '../../config/Assets.js';
import { getElectroAnimationFiles } from './animations/ElectroAnimations.js';
import { applyElectroMaterials } from './ElectroMaterials.js';

export class ElectroLoader {
    constructor({ scene, camera, renderer, controls, setStatus }) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        this.controls = controls;
        this.setStatus = setStatus;
        this.fbxLoader = new FBXLoader();
        this.textureLoader = new THREE.TextureLoader();
    }

    async loadFBX(path, label) {
        this.setStatus(`Loading ${label}...`);

        try {
            return await this.fbxLoader.loadAsync(path);
        } catch (error) {
            console.error(`Failed to load ${label}:`, error);
            throw new Error(`Could not load ${label}. Check this file:\n${path}`);
        }
    }

    async loadTextures() {
        this.setStatus('Loading Electro textures...');

        try {
            const [baseColor, metallicRoughness] = await Promise.all([
                this.textureLoader.loadAsync(ASSETS.baseColor),
                this.textureLoader.loadAsync(ASSETS.metallicRoughness)
            ]);

            baseColor.colorSpace = THREE.SRGBColorSpace;
            metallicRoughness.colorSpace = THREE.NoColorSpace;

            const anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
            baseColor.anisotropy = anisotropy;
            metallicRoughness.anisotropy = anisotropy;

            console.log('[ELECTRO] Textures loaded.');
            return { baseColor, metallicRoughness };
        } catch (error) {
            console.error('[ELECTRO] Texture loading failed:', error);
            throw new Error('Could not load Electro textures. Check public/textures/.');
        }
    }

    inspectCharacter(character) {
        const boneNames = [];
        const meshes = [];

        character.traverse(object => {
            if (object.isBone) boneNames.push(object.name);
            if (object.isSkinnedMesh) meshes.push(object.name);

            if (object.isMesh) {
                object.castShadow = false;
                object.receiveShadow = false;
                object.frustumCulled = true;
                if (object.geometry) object.geometry.computeBoundingSphere();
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

    frameCharacter(character) {
        character.updateMatrixWorld(true);

        const originalBounds = new THREE.Box3().setFromObject(character);
        const originalSize = originalBounds.getSize(new THREE.Vector3());

        if (originalSize.y < 0.001) {
            throw new Error('Invalid Electro model dimensions.');
        }

        const targetHeight = 2.0;
        const normalization = targetHeight / originalSize.y;

        character.scale.multiplyScalar(normalization);
        character.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(character);
        const center = bounds.getCenter(new THREE.Vector3());

        character.position.x -= center.x;
        character.position.z -= center.z;
        character.position.y -= bounds.min.y;
        character.updateMatrixWorld(true);

        const finalBounds = new THREE.Box3().setFromObject(character);
        const characterHeight = finalBounds.getSize(new THREE.Vector3()).y;
        const target = new THREE.Vector3(0, characterHeight * 0.48, 0);

        this.camera.position.set(0, characterHeight * 0.75, characterHeight * 3.2);
        this.camera.near = 0.01;
        this.camera.far = 100;
        this.camera.updateProjectionMatrix();

        this.controls.target.copy(target);
        this.controls.minDistance = characterHeight * 1.0;
        this.controls.maxDistance = characterHeight * 8.0;
        this.controls.update();

        console.log('Electro height:', characterHeight);
        console.log('Normalization:', normalization);
        return characterHeight;
    }

    findAnimationClip(fbx, expectedName) {
        if (!fbx.animations || fbx.animations.length === 0) {
            throw new Error(`No animation clips found in ${expectedName}.fbx`);
        }

        console.log(
            `${expectedName} clips:`,
            fbx.animations.map(clip => ({
                name: clip.name,
                duration: clip.duration,
                tracks: clip.tracks.length
            }))
        );

        const expected = fbx.animations.find(clip =>
            clip.name.toLowerCase().includes(expectedName.toLowerCase())
        );
        const clip = expected || fbx.animations[0];

        if (clip.tracks.length === 0) {
            throw new Error(`Animation ${expectedName} contains no tracks.`);
        }
        return clip;
    }

    async load() {
        const textures = await this.loadTextures();
        const character = await this.loadFBX(ASSETS.model, 'Electro V6 model');

        character.name = 'Electro_V6_Character';
        character.scale.setScalar(1);
        this.scene.add(character);

        this.inspectCharacter(character);
        applyElectroMaterials(character, textures);
        const characterHeight = this.frameCharacter(character);

        const clips = {};
        for (const item of getElectroAnimationFiles(ASSETS)) {
            const fbx = await this.loadFBX(item.path, item.label);
            clips[item.key] = this.findAnimationClip(fbx, item.expected);
            console.log(
                `${item.label}: ${clips[item.key].tracks.length} tracks, ${clips[item.key].duration.toFixed(2)} seconds`
            );
        }

        const mixer = new THREE.AnimationMixer(character);
        const actions = {
            idle: mixer.clipAction(clips.idle),
            charge: mixer.clipAction(clips.charge),
            walk: mixer.clipAction(clips.walk),
            run: mixer.clipAction(clips.run),
            jump: mixer.clipAction(clips.jump)
        };

        return { character, characterHeight, mixer, actions };
    }
}
