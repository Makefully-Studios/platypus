import {beforeEach, describe, expect, it} from 'vitest';
import {createComponentOwner, installPlatypusGlobal} from '../helpers/componentOwner.js';
import LogicImpactLaunch from '../../../src/components/LogicImpactLaunch.js';
import Vector from '../../../src/Vector.js';

describe('LogicImpactLaunch', () => {
    beforeEach(() => {
        installPlatypusGlobal();
    });

    it('destroys safely', () => {
        const owner = createComponentOwner({
            dx: 0,
            dy: 0,
            velocity: Vector.setUp()
        });
        const component = new LogicImpactLaunch(owner, {});

        expect(() => component.destroy()).not.toThrow();
        expect(component.vector).toBeNull();
    });

    it('impulses velocity on impact-launch', () => {
        const owner = createComponentOwner({
            x: 0,
            y: 0,
            dx: 0,
            dy: 0
        });

        Vector.assign(owner, 'velocity', 'dx', 'dy', 'dz');
        const component = new LogicImpactLaunch(owner, {
            accelerationX: -0.3,
            accelerationY: -0.8,
            flipX: true
        });

        owner.triggerEvent('impact-launch', {x: 10, y: 0});
        owner.triggerEvent('handle-logic', {delta: 16});

        expect(owner.dx).toBe(-0.3);
        expect(owner.dy).toBe(-0.8);
        expect(component.state.get('stunned')).toBe(true);

        component.destroy();
    });
});
