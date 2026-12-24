import { createControlsMarkup } from './ControlsUI.js';

export function createHUD() {
    const app = document.querySelector('#app');

    app.innerHTML = `
        <div id="game-shell">
            <div id="viewport"></div>

            <div id="hud">
                <div class="brand">
                    <div class="brand-title">ELECTRO</div>
                    <div class="brand-subtitle">MOVEMENT SYSTEM V1</div>
                </div>

                <div id="status">Preparing Electro...</div>

                ${createControlsMarkup()}

                <button id="charge-button" disabled>
                    CHARGE ELECTRICITY
                </button>
            </div>
        </div>
    `;

    const viewport = document.querySelector('#viewport');
    const statusElement = document.querySelector('#status');
    const chargeButton = document.querySelector('#charge-button');

    return { viewport, statusElement, chargeButton };
}
