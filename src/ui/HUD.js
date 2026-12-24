export function createHUD() {
// ------------------------------------------------------------
// DOM
// ------------------------------------------------------------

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

            <div class="controls-info">
                <div><kbd>W</kbd> Walk &nbsp; <kbd>Shift</kbd> + <kbd>W</kbd> Run</div>
                <div><kbd>S</kbd> Move backward</div>
                <div><kbd>A</kbd> Turn left &nbsp; <kbd>D</kbd> Turn right</div>
                <div><kbd>Space</kbd> Jump &nbsp; <kbd>E</kbd> Charge</div>
                <div><kbd>Mouse</kbd> Rotate camera</div>
                <div><kbd>Scroll</kbd> Zoom</div>
            </div>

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
