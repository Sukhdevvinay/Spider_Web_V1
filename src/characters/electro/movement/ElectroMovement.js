import * as THREE from 'three';

export class ElectroMovement {
    constructor({ character, camera, controls, inputState, settings, forwardSign, isBusy }) {
        this.character = character;
        this.camera = camera;
        this.controls = controls;
        this.inputState = inputState;
        this.settings = settings;
        this.forwardSign = forwardSign;
        this.isBusy = isBusy;
        this.movementDelta = new THREE.Vector3();
    }

    update(delta) {
        if (!this.character || this.isBusy()) return;

        const oldX = this.character.position.x;
        const oldY = this.character.position.y;
        const oldZ = this.character.position.z;

        let turnDirection = 0;
        if (this.inputState.turnLeft) turnDirection += 1;
        if (this.inputState.turnRight) turnDirection -= 1;

        this.character.rotation.y += turnDirection * this.settings.turnSpeed * delta;

        let moveSpeed = 0;
        if (this.inputState.forward && this.inputState.run) {
            moveSpeed = this.settings.runSpeed;
        } else if (this.inputState.forward) {
            moveSpeed = this.settings.walkSpeed;
        } else if (this.inputState.backward) {
            moveSpeed = -this.settings.backwardSpeed;
        }

        if (moveSpeed !== 0) {
            this.character.translateZ(moveSpeed * this.forwardSign * delta);
        }

        this.movementDelta.set(
            this.character.position.x - oldX,
            this.character.position.y - oldY,
            this.character.position.z - oldZ
        );

        if (this.movementDelta.lengthSq() > 0) {
            this.camera.position.add(this.movementDelta);
            this.controls.target.add(this.movementDelta);
        }
    }
}
