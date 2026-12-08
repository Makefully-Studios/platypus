import {beforeEach, describe, expect, it, vi} from 'vitest';
import Messenger from '../../../src/Messenger.js';
import ControllerInput from '../../../src/components/ControllerInput.js';

const
    createOwner = (overrides = {}) => {
        const owner = new Messenger();

        owner.type = 'jump-button';
        Object.assign(owner, overrides);

        return owner;
    },
    createControllerInput = (owner, definition = {}) => new ControllerInput(owner, definition);

let virtualDevice;

beforeEach(() => {
    virtualDevice = {
        press: vi.fn(),
        release: vi.fn()
    };
    globalThis.platypus = {
        debug: {
            warn: vi.fn(),
            log: vi.fn()
        },
        game: {
            input: {
                virtualDevice
            }
        }
    };
});

describe('ControllerInput', () => {
    it('presses VirtualDevice on pointerdown with an explicit code', () => {
        const owner = createOwner();

        createControllerInput(owner, {code: 'jump'});
        owner.triggerEvent('pointerdown');

        expect(virtualDevice.press).toHaveBeenCalledTimes(1);
        expect(virtualDevice.press).toHaveBeenCalledWith('jump');
    });

    it('releases VirtualDevice on pointerup with an explicit code', () => {
        const owner = createOwner();

        createControllerInput(owner, {code: 'menu'});
        owner.triggerEvent('pointerup');

        expect(virtualDevice.release).toHaveBeenCalledTimes(1);
        expect(virtualDevice.release).toHaveBeenCalledWith('menu');
    });

    it('defaults code to the owner type when code is unset', () => {
        const owner = createOwner({type: 'pause-btn'});

        createControllerInput(owner);
        owner.triggerEvent('pointerdown');
        owner.triggerEvent('pointerup');

        expect(virtualDevice.press).toHaveBeenCalledWith('pause-btn');
        expect(virtualDevice.release).toHaveBeenCalledWith('pause-btn');
    });

    it('treats pointerupoutside and pointercancel as release', () => {
        const owner = createOwner();

        createControllerInput(owner, {code: 'action'});
        owner.triggerEvent('pointerupoutside');
        owner.triggerEvent('pointercancel');

        expect(virtualDevice.release).toHaveBeenCalledTimes(2);
        expect(virtualDevice.release).toHaveBeenNthCalledWith(1, 'action');
        expect(virtualDevice.release).toHaveBeenNthCalledWith(2, 'action');
    });

    it('stops forwarding pointer events after unattachControls', () => {
        const owner = createOwner();
        const component = createControllerInput(owner, {code: 'detach-me'});

        owner.triggerEvent('pointerdown');
        expect(virtualDevice.press).toHaveBeenCalledTimes(1);

        component.unattachControls();
        virtualDevice.press.mockClear();
        virtualDevice.release.mockClear();

        owner.triggerEvent('pointerdown');
        owner.triggerEvent('pointerup');
        owner.triggerEvent('pointerupoutside');
        owner.triggerEvent('pointercancel');

        expect(virtualDevice.press).not.toHaveBeenCalled();
        // unattachControls releases once; further events should not release again
        expect(virtualDevice.release).not.toHaveBeenCalled();
    });

    it('uses the button controller mapping for the default controllerType', () => {
        const owner = createOwner();

        createControllerInput(owner, {code: 'default-type', controllerType: 'button'});
        owner.triggerEvent('pointerdown');

        expect(virtualDevice.press).toHaveBeenCalledWith('default-type');
    });

    it('warns when HandlerInput / virtualDevice is missing', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        platypus.game.input = null;
        const owner = createOwner();

        createControllerInput(owner, {code: 'orphan'});
        owner.triggerEvent('pointerdown');

        expect(warn).toHaveBeenCalled();
        warn.mockRestore();
    });
});
