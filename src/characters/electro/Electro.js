import { ElectroLoader } from './ElectroLoader.js';
import { ElectroAnimationController } from './animations/ElectroAnimationController.js';
import { ElectroMovement } from './movement/ElectroMovement.js';
import { createElectroVFXSystem } from './effects/ElectroVFX.js';
import { InputManager } from '../../input/InputManager.js';
import {
    MOVEMENT,
    MODEL_FORWARD_SIGN,
    JUMP_PHYSICS
} from '../../config/Settings.js';

export class Electro {
    constructor({ scene, camera, renderer, controls, clock, setStatus, chargeButton }) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = renderer;
        this.controls = controls;
        this.clock = clock;
        this.setStatus = setStatus;
        this.chargeButton = chargeButton;

        this.character = null;
        this.animation = null;
        this.movement = null;

        this.inputState = {
            forward: false,
            backward: false,
            turnLeft: false,
            turnRight: false,
            run: false
        };

        this.loader = new ElectroLoader({
            scene,
            camera,
            renderer,
            controls,
            setStatus
        });

        this.vfx = createElectroVFXSystem({ scene, camera });

        this.input = new InputManager({
            inputState: this.inputState,
            onMovementInput: () => this.updateMovementAnimation(),
            onCharge: () => this.playCharge(),
            onJump: () => this.playJump(),
            chargeButton
        });
    }

    async load() {
        const loaded = await this.loader.load();

        this.character = loaded.character;
        this.animation = new ElectroAnimationController({
            mixer: loaded.mixer,
            actions: loaded.actions,
            inputState: this.inputState,
            character: this.character,
            camera: this.camera,
            controls: this.controls,
            jumpSettings: JUMP_PHYSICS,
            setStatus: this.setStatus
        });

        this.movement = new ElectroMovement({
            character: this.character,
            camera: this.camera,
            controls: this.controls,
            inputState: this.inputState,
            settings: MOVEMENT,
            forwardSign: MODEL_FORWARD_SIGN,
            isBusy: () => this.animation.isBusy
        });

        this.vfx.initialize(this.character, loaded.characterHeight);
        this.animation.start();

        this.chargeButton.disabled = false;
        this.setStatus(
            'Electro loaded. W: Walk, Shift+W: Run, S: Backward, A/D: Turn.'
        );
        console.log('Electro Movement System V1 ready!');
    }

    updateMovementAnimation(force = false) {
        this.animation?.updateMovementAnimation(force);
    }

    playJump() {
        this.animation?.playJump();
    }

    playCharge() {
        this.animation?.playCharge();
    }

    update(delta) {
        if (this.animation) {
            this.animation.update(delta);
            this.movement.update(delta);
            this.vfx.update(
                delta,
                this.animation.isCharging,
                this.clock.elapsedTime
            );
        }
    }

    destroy() {
        this.input.destroy();
    }
}
