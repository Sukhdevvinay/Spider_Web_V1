// ------------------------------------------------------------
// MOVEMENT SETTINGS
// ------------------------------------------------------------

export const MOVEMENT = {
    walkSpeed: 1.35,
    runSpeed: 2.65,
    backwardSpeed: 1.0,
    turnSpeed: 2.4
};

// Electro is assumed to face local +Z.
// If W makes him move backward, change this to -1.
export const MODEL_FORWARD_SIGN = 1;

// ------------------------------------------------------------
// ELECTRO JUMP PHYSICS
// ------------------------------------------------------------

export const JUMP_PHYSICS = {
    initialVelocity: 5.2,
    gravity: 13.5
};
