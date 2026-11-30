import {beforeEach, describe, expect, it, vi} from 'vitest';
import {createComponentOwner, installPlatypusGlobal} from '../helpers/componentOwner.js';
import LogicImpactLaunch from '../../../src/components/LogicImpactLaunch.js';
import Vector from '../../../src/Vector.js';

describe('LogicImpactLaunch', () => {
    beforeEach(() => {
        installPlatypusGlobal();
    });

    it('destroys safely when Mover was never available', () => {
        const owner = createComponentOwner();
        const component = new LogicImpactLaunch(owner, {});

        owner.triggerEvent('component-added', component);

        expect(platypus.debug.warn).toHaveBeenCalled();
        expect(() => component.destroy()).not.toThrow();
        expect(component.vector).toBeNull();
    });

    it('attaches to Mover and clears vector on destroy', () => {
        const owner = createComponentOwner({
            addMover: vi.fn(() => ({
                velocity: Vector.setUp()
            }))
        });
        const component = new LogicImpactLaunch(owner, {});

        owner.triggerEvent('component-added', component);

        expect(owner.addMover).toHaveBeenCalled();
        expect(component.direction).toBeTruthy();
        component.destroy();
        expect(component.vector).toBeNull();
        expect(component.direction).toBeNull();
    });
});
