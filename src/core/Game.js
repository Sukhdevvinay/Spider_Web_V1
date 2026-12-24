import { createHUD } from '../ui/HUD.js';
import { createScene } from './Scene.js';
import { GameLoop } from './GameLoop.js';
import { Electro } from '../characters/electro/Electro.js';

export class Game {
    constructor() {
        const hud = createHUD();

        this.viewport = hud.viewport;
        this.statusElement = hud.statusElement;
        this.chargeButton = hud.chargeButton;

        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.clock = null;
        this.electro = null;
        this.gameLoop = null;

        this.handleResize = this.resize.bind(this);
        window.addEventListener('resize', this.handleResize);
    }

    setStatus(message) {
        this.statusElement.textContent = message;
        console.log('[ELECTRO]', message);
    }

    async start() {
        try {
            this.setStatus('Preparing Electro...');

            const setup = createScene(this.viewport);
            this.scene = setup.scene;
            this.camera = setup.camera;
            this.renderer = setup.renderer;
            this.controls = setup.controls;
            this.clock = setup.clock;

            this.resize();

            this.electro = new Electro({
                scene: this.scene,
                camera: this.camera,
                renderer: this.renderer,
                controls: this.controls,
                clock: this.clock,
                setStatus: message => this.setStatus(message),
                chargeButton: this.chargeButton
            });

            this.gameLoop = new GameLoop({
                clock: this.clock,
                update: delta => this.electro?.update(delta),
                render: () => {
                    this.controls.update();
                    this.renderer.render(this.scene, this.camera);
                }
            });

            this.gameLoop.start(this.renderer);
            await this.electro.load();
        } catch (error) {
            console.error(error);
            this.setStatus('ERROR: ' + error.message);
            this.chargeButton.disabled = true;
        }
    }

    resize() {
        if (!this.viewport || !this.camera || !this.renderer) return;

        const width = this.viewport.clientWidth;
        const height = this.viewport.clientHeight;

        if (!width || !height) return;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    destroy() {
        this.gameLoop?.stop();
        this.electro?.destroy();
        window.removeEventListener('resize', this.handleResize);
    }
}
