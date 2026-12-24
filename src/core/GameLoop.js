export class GameLoop {
    constructor({ clock, update, render, maxDelta = 0.05 }) {
        this.clock = clock;
        this.updateCallback = update;
        this.renderCallback = render;
        this.maxDelta = maxDelta;
        this.renderer = null;
        this.handleFrame = this.handleFrame.bind(this);
    }

    start(renderer) {
        this.renderer = renderer;
        this.renderer.setAnimationLoop(this.handleFrame);
    }

    handleFrame() {
        const delta = Math.min(this.clock.getDelta(), this.maxDelta);
        this.updateCallback(delta);
        this.renderCallback();
    }

    stop() {
        this.renderer?.setAnimationLoop(null);
        this.renderer = null;
    }
}
