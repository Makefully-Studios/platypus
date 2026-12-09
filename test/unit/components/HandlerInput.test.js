/**
 * @vitest-environment happy-dom
 */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Messenger from '../../../src/Messenger.js';
import HandlerInput from '../../../src/components/HandlerInput.js';
import EntityController from '../../../src/components/EntityController.js';
import HandlerController from '../../../src/components/HandlerController.js';
import {clearInputMigrationWarnings} from '../../../src/utils/inputMigration.js';

beforeEach(() => {
    clearInputMigrationWarnings();
    globalThis.platypus = {
        game: {
            settings: {debug: true},
            paused: false,
            springroll: null
        }
    };
});

afterEach(() => {
    globalThis.platypus.game?.input?.controller?.dispose?.();
    globalThis.platypus.game = null;
});

describe('HandlerInput', () => {
    it('exposes platypus.game.input and relays ActionMap phases on the owner', () => {
        const owner = new Messenger();
        const jumpPressed = vi.fn();
        const jump = vi.fn();

        owner.on('jump:pressed', jumpPressed);
        owner.on('jump', jump);

        const input = new HandlerInput(owner, {
            actionMap: {
                jump: ['Space']
            }
        });

        expect(platypus.game.input.virtualDevice).toBeTruthy();
        expect(platypus.game.input.controller).toBeTruthy();

        platypus.game.input.virtualDevice.press('Space');

        expect(jumpPressed).toHaveBeenCalledTimes(1);
        // Bare action names are not relayed — EntityController maps phases.
        expect(jump).not.toHaveBeenCalled();
        expect(jumpPressed.mock.calls[0][0].action).toBe('jump');
        expect(jumpPressed.mock.calls[0][0].control).toBe('Space');

        input.destroy();
        expect(platypus.game.input).toBeNull();
    });

    it('EntityController maps logical actions to gameplay messages', () => {
        const owner = new Messenger();
        const heroJump = vi.fn();

        owner.state = {includes: () => true};
        owner.on('hero-jump', heroJump);

        new HandlerInput(owner, {
            actionMap: {jump: ['Space']}
        });
        new EntityController(owner, {
            controlMap: {jump: 'hero-jump'}
        });

        platypus.game.input.virtualDevice.press('Space');
        expect(heroJump).toHaveBeenCalledTimes(1);

        platypus.game.input.controller.dispose();
        platypus.game.input = null;
    });

    it('clearHeld via blur-control releases virtual buttons', () => {
        const owner = new Messenger();
        const released = vi.fn();

        owner.on('jump:released', released);
        new HandlerInput(owner, {actionMap: {jump: ['Space']}});

        platypus.game.input.virtualDevice.press('Space');
        owner.triggerEvent('blur-control');

        expect(released).toHaveBeenCalled();
        platypus.game.input.controller.dispose();
        platypus.game.input = null;
    });
});

describe('HandlerController migration', () => {
    it('throws with guidance toward HandlerInput', () => {
        const owner = new Messenger();

        expect(() => new HandlerController(owner, {})).toThrow(/HandlerInput/);
    });
});
