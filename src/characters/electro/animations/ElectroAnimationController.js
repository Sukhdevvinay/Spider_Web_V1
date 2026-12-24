import * as THREE from 'three';
import { ElectroJump } from '../movement/ElectroJump.js';

export class ElectroAnimationController {
    constructor({
        mixer,
        actions,
        inputState,
        character,
        camera,
        controls,
        jumpSettings,
        setStatus
    }) {
        this.mixer = mixer;
        this.actions = actions;
        this.inputState = inputState;
        this.setStatus = setStatus;
        this.currentAction = null;
        this.currentMovement = 'idle';
        this.isCharging = false;

        actions.idle.setLoop(THREE.LoopRepeat, Infinity);
        actions.walk.setLoop(THREE.LoopRepeat, Infinity);
        actions.run.setLoop(THREE.LoopRepeat, Infinity);

        actions.charge.setLoop(THREE.LoopOnce, 1);
        actions.charge.clampWhenFinished = true;

        actions.jump.setLoop(THREE.LoopOnce, 1);
        actions.jump.clampWhenFinished = true;

        this.jump = new ElectroJump({
            character,
            camera,
            controls,
            settings: jumpSettings,
            action: actions.jump,
            playAction: (action, fade) => this.playAction(action, fade),
            canStart: () => !!this.mixer && !this.isCharging && !this.jump.active,
            setStatus,
            onFinish: () => this.updateMovementAnimation(true)
        });

        mixer.addEventListener('finished', event => {
            if (event.action === actions.charge) {
                this.isCharging = false;
                this.setStatus('Electro ready.');
                this.updateMovementAnimation(true);
            }
        });
    }

    get isJumping() {
        return this.jump.active;
    }

    get isBusy() {
        return this.isCharging || this.isJumping;
    }

    playAction(nextAction, fadeDuration = 0.18) {
        if (!nextAction || !this.mixer) return;

        if (this.currentAction === nextAction && nextAction.isRunning()) return;
        if (this.currentAction && this.currentAction !== nextAction) {
            this.currentAction.fadeOut(fadeDuration);
        }

        nextAction.reset();
        nextAction.enabled = true;
        nextAction.setEffectiveTimeScale(1);
        nextAction.setEffectiveWeight(1);
        nextAction.fadeIn(fadeDuration);
        nextAction.play();
        this.currentAction = nextAction;
    }

    start() {
        this.playAction(this.actions.idle, 0);
    }

    updateMovementAnimation(force = false) {
        if (!this.mixer || this.isBusy) return;

        let nextState = 'idle';
        let nextAction = this.actions.idle;

        const movingForward = this.inputState.forward;
        const movingBackward = this.inputState.backward;

        if (movingForward && this.inputState.run) {
            nextState = 'run';
            nextAction = this.actions.run;
        } else if (movingForward || movingBackward) {
            nextState = 'walk';
            nextAction = this.actions.walk;
        }

        if (
            !force &&
            this.currentMovement === nextState &&
            this.currentAction === nextAction
        ) return;

        this.currentMovement = nextState;
        this.playAction(nextAction);

        const labels = {
            idle: 'Electro idle',
            walk: movingBackward && !movingForward
                ? 'Electro moving backward'
                : 'Electro walking',
            run: 'Electro running'
        };
        this.setStatus(labels[nextState] + '.');
    }

    playJump() {
        this.jump.play();
    }

    playCharge() {
        if (!this.mixer || !this.actions.charge || this.isBusy) return;

        this.isCharging = true;
        this.playAction(this.actions.charge, 0.15);
        this.actions.charge.setLoop(THREE.LoopOnce, 1);
        this.actions.charge.clampWhenFinished = true;
        this.setStatus('Electro is charging electricity!');
        console.log('Electro Charge activated.');
    }

    update(delta) {
        this.mixer.update(delta);
        this.jump.update(delta);
    }
}
