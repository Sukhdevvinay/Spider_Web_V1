export class ElectroJump {
    constructor({
        character,
        camera,
        controls,
        settings,
        action,
        playAction,
        canStart,
        setStatus,
        onFinish
    }) {
        this.character = character;
        this.camera = camera;
        this.controls = controls;
        this.settings = settings;
        this.action = action;
        this.playAction = playAction;
        this.canStart = canStart;
        this.setStatus = setStatus;
        this.onFinish = onFinish;

        this.groundY = character.position.y;
        this.velocityY = 0;
        this.active = false;
    }

    play() {
        if (this.active || !this.canStart()) return;

        this.active = true;
        this.velocityY = this.settings.initialVelocity;
        this.playAction(this.action, 0.12);
        this.setStatus('Electro jumping!');
    }

    update(delta) {
        if (!this.active) return;

        this.velocityY -= this.settings.gravity * delta;
        this.character.position.y += this.velocityY * delta;

        if (this.character.position.y <= this.groundY) {
            this.character.position.y = this.groundY;
            this.velocityY = 0;
            this.finish();
        }

        const verticalDelta = this.character.position.y - this.previousY;
        if (Number.isFinite(verticalDelta) && verticalDelta !== 0) {
            this.camera.position.y += verticalDelta;
            this.controls.target.y += verticalDelta;
        }

        this.previousY = this.character.position.y;
    }

    finish() {
        if (!this.active) return;

        this.active = false;
        this.velocityY = 0;
        this.previousY = this.character.position.y;
        this.setStatus('Electro landed.');
        this.onFinish();
    }
}
