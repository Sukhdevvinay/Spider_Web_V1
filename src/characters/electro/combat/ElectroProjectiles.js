import * as THREE from 'three';

const ELECTRIC = 0xffc928;
const HOT_CORE = 0xfff4b0;

function electricMaterial(opacity = 1) {
    return new THREE.MeshBasicMaterial({
        color: ELECTRIC,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
    });
}

function coreMaterial(opacity = 1) {
    return new THREE.MeshBasicMaterial({
        color: HOT_CORE,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
    });
}

function makeLightning(start, end, segments = 9, spread = 0.12) {
    const points = [];
    const direction = new THREE.Vector3().subVectors(end, start);
    const side = new THREE.Vector3(-direction.z, 0, direction.x).normalize();
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const point = new THREE.Vector3().lerpVectors(start, end, t);

        if (i !== 0 && i !== segments) {
            point.addScaledVector(side, (Math.random() - 0.5) * spread);
            point.addScaledVector(up, (Math.random() - 0.5) * spread);
        }
        points.push(point);
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geometry, coreMaterial(0.95));
    line.frustumCulled = false;
    return line;
}

function makeGlow(position, radius, opacity = 0.8) {
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 12, 10),
        electricMaterial(opacity)
    );
    mesh.position.copy(position);
    return mesh;
}

function makeImpact(scene, position, radius = 0.65) {
    const group = new THREE.Group();
    group.position.copy(position);

    const flash = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 10),
        coreMaterial(1)
    );
    group.add(flash);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.45, 0.018, 5, 36),
        electricMaterial(0.9)
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const light = new THREE.PointLight(0xffbd27, 3.5, radius * 5, 2);
    group.add(light);
    scene.add(group);

    return {
        group,
        update(delta) {
            group.scale.multiplyScalar(1 + delta * 2.8);
            group.children[1].material.opacity = Math.max(0, group.children[1].material.opacity - delta * 1.8);
            flash.material.opacity = Math.max(0, flash.material.opacity - delta * 2.4);
            light.intensity = Math.max(0, light.intensity - delta * 8);
            return flash.material.opacity <= 0;
        },
        dispose() {
            scene.remove(group);
            group.traverse(object => {
                object.geometry?.dispose();
                if (object.material) object.material.dispose();
            });
        }
    };
}

export class ElectroProjectiles {
    constructor(scene, onImpact = () => {}) {
        this.scene = scene;
        this.onImpact = onImpact;
        this.effects = [];
        this.clock = 0;
    }

    launch(type, origin, direction, options = {}) {
        const dir = direction.clone().normalize();
        const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
        const up = new THREE.Vector3(0, 1, 0);
        const start = origin.clone();
        const speed = options.speed || 10;
        const range = options.range || 13;
        const target = start.clone().addScaledVector(dir, range);
        const group = new THREE.Group();
        group.position.copy(start);
        this.scene.add(group);

        const effect = {
            type,
            group,
            start,
            direction: dir,
            side,
            up,
            target,
            speed,
            distance: 0,
            range,
            age: 0,
            duration: type === 'beam' ? 0.52 : 2.5,
            impacted: false,
            update: null
        };

        const addBolt = (from, to, spread = 0.18, segments = 10) => {
            const bolt = makeLightning(from, to, segments, spread);
            group.add(bolt);
            return bolt;
        };

        if (type === 'blast') {
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), coreMaterial());
            group.add(orb);
            group.add(makeGlow(new THREE.Vector3(), 0.29, 0.28));
            for (let i = 0; i < 4; i++) {
                const angle = i * Math.PI * 0.5;
                const from = new THREE.Vector3(Math.cos(angle) * 0.12, Math.sin(angle) * 0.12, 0);
                addBolt(from, new THREE.Vector3(0, 0, -0.55), 0.09, 6);
            }
        } else if (type === 'wave') {
            const wave = new THREE.Mesh(
                new THREE.TorusGeometry(0.65, 0.055, 8, 48),
                electricMaterial()
            );
            wave.rotation.y = Math.PI / 2;
            wave.scale.y = 1.8;
            group.add(wave);
            const inner = new THREE.Mesh(
                new THREE.CircleGeometry(0.62, 40),
                electricMaterial(0.12)
            );
            inner.rotation.y = Math.PI / 2;
            group.add(inner);
            for (let i = 0; i < 9; i++) {
                const y = (i - 4) * 0.16;
                addBolt(new THREE.Vector3(-0.1, y, 0), new THREE.Vector3(0.1, y * 1.4, -0.45), 0.15, 6);
            }
        } else if (type === 'chain') {
            for (let i = 0; i < 5; i++) {
                const offset = (i - 2) * 0.42;
                const from = new THREE.Vector3(offset, 0.15, 0);
                const to = new THREE.Vector3(offset * 1.25, -0.25 + Math.random() * 0.45, -0.7);
                addBolt(from, to, 0.25, 9);
                group.add(makeGlow(to, 0.12, 0.75));
            }
        } else if (type === 'sphere') {
            const orb = new THREE.Mesh(
                new THREE.SphereGeometry(0.34, 20, 16),
                coreMaterial()
            );
            group.add(orb);
            const shell = new THREE.Mesh(
                new THREE.SphereGeometry(0.48, 16, 12),
                electricMaterial(0.22)
            );
            group.add(shell);
            for (let i = 0; i < 3; i++) {
                const ring = new THREE.Mesh(
                    new THREE.TorusGeometry(0.43 + i * 0.045, 0.012, 5, 32),
                    electricMaterial(0.9)
                );
                ring.rotation.set(i * 0.8, i * 0.55, i * 0.35);
                group.add(ring);
            }
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4;
                addBolt(
                    new THREE.Vector3(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0),
                    new THREE.Vector3(Math.cos(a + 0.5) * 0.48, Math.sin(a + 0.5) * 0.48, -0.2),
                    0.1,
                    5
                );
            }
        } else if (type === 'beam') {
            const beam = new THREE.Mesh(
                new THREE.CylinderGeometry(0.075, 0.11, range, 12, 1, true),
                electricMaterial(0.75)
            );
            beam.rotation.x = Math.PI / 2;
            beam.position.z = -range * 0.5;
            group.add(beam);
            const inner = new THREE.Mesh(
                new THREE.CylinderGeometry(0.025, 0.04, range, 10, 1, true),
                coreMaterial(0.95)
            );
            inner.rotation.x = Math.PI / 2;
            inner.position.z = -range * 0.5;
            group.add(inner);
            for (let i = 0; i < 7; i++) {
                const z = -range * (i + 1) / 8;
                addBolt(new THREE.Vector3(0, 0, z), new THREE.Vector3((Math.random() - 0.5) * 0.22, (Math.random() - 0.5) * 0.22, z - 0.8), 0.12, 5);
            }
        } else if (type === 'ground') {
            const disc = new THREE.Mesh(
                new THREE.RingGeometry(0.25, 0.78, 48),
                electricMaterial(0.9)
            );
            disc.rotation.x = -Math.PI / 2;
            disc.position.y = -0.78;
            group.add(disc);
            for (let i = 0; i < 12; i++) {
                const a = i * Math.PI / 6;
                const from = new THREE.Vector3(Math.cos(a) * 0.45, -0.76, Math.sin(a) * 0.45);
                const to = new THREE.Vector3(Math.cos(a) * 0.95, -0.58, Math.sin(a) * 0.95);
                addBolt(from, to, 0.12, 5);
            }
        } else if (type === 'strike') {
            const strikePoint = new THREE.Vector3(0, -0.7, -1.0);
            addBolt(new THREE.Vector3(0.05, 3.8, -1), strikePoint, 0.32, 18);
            addBolt(new THREE.Vector3(-0.12, 2.7, -1.05), strikePoint, 0.2, 13);
            group.add(makeGlow(strikePoint, 0.28, 0.95));
        } else if (type === 'storm') {
            const core = new THREE.Mesh(
                new THREE.SphereGeometry(0.35, 16, 12),
                coreMaterial(0.8)
            );
            group.add(core);
            for (let i = 0; i < 4; i++) {
                const ring = new THREE.Mesh(
                    new THREE.TorusGeometry(0.65 + i * 0.12, 0.018, 5, 40),
                    electricMaterial(0.85)
                );
                ring.rotation.set(i * 0.65, i * 0.8, i * 0.4);
                group.add(ring);
            }
            for (let i = 0; i < 12; i++) {
                const a = i * Math.PI / 6;
                const from = new THREE.Vector3(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0);
                const to = new THREE.Vector3(Math.cos(a + 0.8) * 0.85, Math.sin(a + 0.8) * 0.85, -0.35);
                addBolt(from, to, 0.22, 7);
            }
        }

        effect.update = delta => {
            effect.age += delta;
            const moving = !['beam', 'strike'].includes(type);
            if (moving && effect.distance < range) {
                const step = Math.min(speed * delta, range - effect.distance);
                effect.distance += step;
                group.position.addScaledVector(dir, step);
            }

            if (type === 'wave' || type === 'ground') {
                const pulse = 1 + Math.sin(effect.age * 18) * 0.08;
                group.scale.set(pulse, pulse, pulse);
            }
            if (type === 'sphere' || type === 'storm') {
                group.rotation.z += delta * 2.2;
                group.rotation.x += delta * 1.1;
            }
            if (type === 'beam') {
                group.scale.x = group.scale.y = 0.85 + Math.sin(effect.age * 55) * 0.12;
            }

            const finished = effect.age >= effect.duration || (moving && effect.distance >= range);
            if (finished && !effect.impacted) {
                effect.impacted = true;
                const impactPosition = group.position.clone();
                if (type === 'strike') impactPosition.addScaledVector(dir, 1.0);
                if (type === 'beam') impactPosition.copy(target);
                impactPosition.y = Math.max(0.08, impactPosition.y);
                this.createImpact(impactPosition, type);
            }
            return finished;
        };

        this.effects.push(effect);
    }

    createImpact(position, type) {
        const radius = type === 'storm' ? 1.2 : type === 'wave' ? 1.0 : 0.65;
        const impact = makeImpact(this.scene, position, radius);
        this.effects.push({
            update: delta => impact.update(delta),
            dispose: () => impact.dispose(),
            impactOnly: true
        });
        this.onImpact({
            type,
            position: position.clone(),
            radius,
            source: 'electro'
        });
    }

    update(delta) {
        this.clock += delta;
        for (let i = this.effects.length - 1; i >= 0; i--) {
            const effect = this.effects[i];
            if (!effect.update(delta)) continue;

            if (effect.group) {
                this.scene.remove(effect.group);
                effect.group.traverse(object => {
                    object.geometry?.dispose();
                    if (object.material) object.material.dispose();
                });
            }
            effect.dispose?.();
            this.effects.splice(i, 1);
        }
    }

    dispose() {
        for (const effect of this.effects) {
            if (effect.group) {
                this.scene.remove(effect.group);
                effect.group.traverse(object => {
                    object.geometry?.dispose();
                    if (object.material) object.material.dispose();
                });
            }
            effect.dispose?.();
        }
        this.effects.length = 0;
    }
}
