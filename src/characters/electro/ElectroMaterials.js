import * as THREE from 'three';

export function applyElectroMaterials(character, textures) {
    if (!textures.baseColor || !textures.metallicRoughness) {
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
                map: textures.baseColor,
                metalnessMap: textures.metallicRoughness,
                roughnessMap: textures.metallicRoughness,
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
