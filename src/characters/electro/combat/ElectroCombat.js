import * as THREE from 'three';
import { ElectroProjectiles } from './ElectroProjectiles.js';

const ATTACKS = {
    1: { type: 'blast', label: 'Electric Blast', cooldown: 0.55, speed: 13, range: 14 },
    2: { type: 'wave', label: 'Lightning Wave', cooldown: 1.4, speed: 8, range: 11 },
    3: { type: 'chain', label: 'Chain Lightning', cooldown: 1.1, speed: 10, range: 12 },
    4: { type: 'sphere', label: 'Electric Sphere', cooldown: 1.3, speed: 7, range: 15 },
    5: { type: 'beam', label: 'Electric Beam', cooldown: 1.6, speed: 0, range: 13 },
    6: { type: 'ground', label: 'Ground Shock', cooldown: 1.5, speed: 7, range: 10 },
    7: { type: 'strike', label: 'Vertical Strike', cooldown: 1.7, speed: 0, range: 12 },
    8: { type: 'storm', label: 'Electric Storm', cooldown: 2.0, speed: 5.5, range: 10 }
};

export class ElectroCombat {
    constructor({ scene, character, setStatus, onImpact }) {
        this.scene = scene;
        this.character = character;
        this.setStatus = setStatus;
        this.cooldowns = new Map();
        this.projectiles = new ElectroProjectiles(scene, onImpact);
        this.forward = new THREE.Vector3();
        this.origin = new THREE.Vector3();
        this.handBone = null;
        this.findHandBone();
    }

    findHandBone() {
        this.character.traverse(object => {
            if (!object.isBone) return;
            const name = object.name.toLowerCase();
            if (!this.handBone && (name === 'handr' || name.includes('hand_r') || name.includes('handright'))) {
                this.handBone = object;
            }
        });
    }

    getAttackOrigin() {
        if (this.handBone) {
            this.handBone.getWorldPosition(this.origin);
        } else {
            this.origin.copy(this.character.position);
            this.origin.y += 1.18;
        }

        this.character.getWorldDirection(this.forward);
        this.forward.y = 0;
        this.forward.normalize();
        this.origin.addScaledVector(this.forward, 0.22);
        this.origin.y += 0.04;
        return this.origin;
    }

    attack(number) {
        const attack = ATTACKS[number];
        if (!attack || this.cooldowns.has(number)) return false;

        const origin = this.getAttackOrigin().clone();
        const direction = this.forward.clone();

        this.projectiles.launch(attack.type, origin, direction, {
            speed: attack.speed,
            range: attack.range
        });

        this.cooldowns.set(number, attack.cooldown);
        this.setStatus(`Electro: ${attack.label}!`);
        console.log(`[ELECTRO ATTACK] ${attack.label}`);

        return true;
    }

    update(delta) {
        for (const [number, remaining] of this.cooldowns) {
            const next = remaining - delta;
            if (next <= 0) this.cooldowns.delete(number);
            else this.cooldowns.set(number, next);
        }
        this.projectiles.update(delta);
    }

    destroy() {
        this.projectiles.dispose();
        this.cooldowns.clear();
    }
}
