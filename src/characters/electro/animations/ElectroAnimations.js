export function getElectroAnimationFiles(ASSETS) {
    return [
        { key: 'idle', path: ASSETS.idle, label: 'Electro Idle', expected: 'Idle' },
        { key: 'charge', path: ASSETS.charge, label: 'Electro Charge', expected: 'Charge' },
        { key: 'walk', path: ASSETS.walk, label: 'Electro Walk V2', expected: 'Walk' },
        { key: 'run', path: ASSETS.run, label: 'Electro Run V2', expected: 'Run' },
        { key: 'jump', path: ASSETS.jump, label: 'Electro Jump V2', expected: 'Jump' }
    ];
}
