import {beforeEach, describe, expect, it} from 'vitest';
import {createComponentOwner, installPlatypusGlobal} from '../helpers/componentOwner.js';
import Mover from '../../../src/components/Mover.js';
import LogicDirectionalMovement from '../../../src/components/LogicDirectionalMovement.js';
import LogicGravity from '../../../src/components/LogicGravity.js';
import StateMap from '../../../src/StateMap.js';
import Vector from '../../../src/Vector.js';

describe('Mover', () => {
    beforeEach(() => {
        installPlatypusGlobal();
    });

    it('integrates velocity into position on handle-movement', () => {
        const owner = createComponentOwner({x: 0, y: 0});
        const mover = new Mover(owner, {});

        owner.dx = 0.5;
        owner.dy = 0;
        owner.triggerEvent('handle-movement', {delta: 10});

        expect(owner.x).toBe(5);
        expect(owner.y).toBe(0);
        mover.destroy();
    });

    it('applies acceleration then clears it', () => {
        const owner = createComponentOwner({x: 0, y: 0});
        const mover = new Mover(owner, {});

        owner.ax = 0;
        owner.ay = 0.01;
        owner.triggerEvent('handle-movement', {delta: 10});

        expect(owner.dy).toBeCloseTo(0.1);
        expect(owner.y).toBeCloseTo(1);
        expect(owner.ay).toBe(0);
        mover.destroy();
    });

    it('impulse adds to velocity', () => {
        const owner = createComponentOwner();
        const mover = new Mover(owner, {});

        owner.impulse(Vector.setUp(0, -1));
        expect(owner.dy).toBe(-1);
        mover.destroy();
    });

    it('composes gravity acceleration and directional dx', () => {
        const owner = createComponentOwner({x: 0, y: 0});
        const mover = new Mover(owner, {});
        const gravity = new LogicGravity(owner, {yGravity: 0.01, maxVelocityY: 3});
        const directional = new LogicDirectionalMovement(owner, {speed: 0.3, axis: 'y'});

        owner.triggerEvent('go-right', {pressed: true});
        owner.triggerEvent('handle-logic', {delta: 16});
        owner.triggerEvent('handle-movement', {delta: 16});

        expect(owner.dx).toBeCloseTo(0.3);
        expect(owner.dy).toBeCloseTo(0.16);
        expect(owner.x).toBeCloseTo(4.8);
        expect(owner.y).toBeCloseTo(2.56);

        directional.destroy();
        gravity.destroy();
        mover.destroy();
    });
});
