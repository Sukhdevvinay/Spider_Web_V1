export class InputManager {
    constructor({ inputState, onMovementInput, onCharge, onJump, onAttack, chargeButton }) {
        this.inputState = inputState;
        this.onMovementInput = onMovementInput;
        this.onCharge = onCharge;
        this.onJump = onJump;
        this.onAttack = onAttack;
        this.chargeButton = chargeButton;

        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleKeyUp = this.handleKeyUp.bind(this);
        this.reset = this.reset.bind(this);
        this.handleChargeClick = () => this.onCharge();

        window.addEventListener('keydown', this.handleKeyDown);
        window.addEventListener('keyup', this.handleKeyUp);
        window.addEventListener('blur', this.reset);
        this.chargeButton.addEventListener('click', this.handleChargeClick);
    }

    handleKeyDown(event) {
        if (
            event.code === 'Space' ||
            event.code === 'ArrowUp' ||
            event.code === 'ArrowDown' ||
            event.code === 'ArrowLeft' ||
            event.code === 'ArrowRight'
        ) {
            event.preventDefault();
        }

        if (event.repeat) return;

        if (event.code === 'KeyE') {
            this.onCharge();
            return;
        }

        if (event.code === 'Space') {
            this.onJump();
            return;
        }

        if (event.code === 'KeyF') {
            this.onAttack(1);
            return;
        }

        const attackNumber = Number(event.code.replace('Digit', ''));
        if (attackNumber >= 1 && attackNumber <= 8 && event.code.startsWith('Digit')) {
            this.onAttack(attackNumber);
            return;
        }

        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.inputState.forward = true;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.inputState.backward = true;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.inputState.turnLeft = true;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.inputState.turnRight = true;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.inputState.run = true;
                break;
            default:
                return;
        }

        this.onMovementInput();
    }

    handleKeyUp(event) {
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.inputState.forward = false;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.inputState.backward = false;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.inputState.turnLeft = false;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.inputState.turnRight = false;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.inputState.run = false;
                break;
            default:
                return;
        }

        this.onMovementInput();
    }

    reset() {
        this.inputState.forward = false;
        this.inputState.backward = false;
        this.inputState.turnLeft = false;
        this.inputState.turnRight = false;
        this.inputState.run = false;
        this.onMovementInput();
    }

    destroy() {
        window.removeEventListener('keydown', this.handleKeyDown);
        window.removeEventListener('keyup', this.handleKeyUp);
        window.removeEventListener('blur', this.reset);
        this.chargeButton.removeEventListener('click', this.handleChargeClick);
    }
}
