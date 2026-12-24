export class ElectroJump {
    constructor({ action, playAction, canStart, setStatus, onFinish }) {
        this.action = action;
        this.playAction = playAction;
        this.canStart = canStart;
        this.setStatus = setStatus;
        this.onFinish = onFinish;
        this.active = false;

        this.action.setLoop(2201, 1);
        this.action.clampWhenFinished = true;
    }

    play() {
        if (this.active || !this.canStart()) return;

        this.active = true;
        this.playAction(this.action, 0.12);
        this.setStatus('Electro jumping!');
    }

    finish() {
        if (!this.active) return;

        this.active = false;
        this.setStatus('Electro landed.');
        this.onFinish();
    }
}
