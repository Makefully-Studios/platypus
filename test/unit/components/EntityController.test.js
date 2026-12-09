/**
 * @vitest-environment happy-dom
 */
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Messenger from '../../../src/Messenger.js';
import EntityController from '../../../src/components/EntityController.js';
import {clearInputMigrationWarnings} from '../../../src/utils/inputMigration.js';

beforeEach(() => {
    clearInputMigrationWarnings();
    globalThis.platypus = {
        game: {
            input: null
        }
    };
});

afterEach(() => {
    globalThis.platypus = null;
});

describe('EntityController phased controlMap', () => {
    it('routes object maps only to their configured phases', () => {
        const owner = new Messenger();
        const pressed = vi.fn();
        const released = vi.fn();

        owner.on('do-action', pressed);
        owner.on('stop-action', released);

        new EntityController(owner, {
            controlMap: {
                action: {
                    pressed: 'do-action',
                    released: 'stop-action'
                }
            }
        });

        owner.triggerEvent('action:pressed', {control: 'KeyZ'});
        owner.triggerEvent('action:held', {control: 'KeyZ'});
        owner.triggerEvent('action:released', {control: 'KeyZ'});

        expect(pressed).toHaveBeenCalledTimes(1);
        expect(released).toHaveBeenCalledTimes(1);
        expect(pressed.mock.calls[0][0]).toMatchObject({
            action: 'action',
            phase: 'pressed',
            pressed: true
        });
        expect(released.mock.calls[0][0]).toMatchObject({
            action: 'action',
            phase: 'released',
            pressed: false
        });
    });

    it('routes string maps on pressed, held, and released with pressed flag', () => {
        const owner = new Messenger();
        const movement = vi.fn();

        owner.on('go-left', movement);

        new EntityController(owner, {
            controlMap: {
                left: 'go-left'
            }
        });

        owner.triggerEvent('left:pressed', {control: 'ArrowLeft'});
        owner.triggerEvent('left:held', {control: 'ArrowLeft'});
        owner.triggerEvent('left:released', {control: 'ArrowLeft'});

        expect(movement).toHaveBeenCalledTimes(3);
        expect(movement.mock.calls.map(([event]) => event.pressed)).toEqual([
            true,
            true,
            false
        ]);
    });

    it('re-applies held continuous actions on attach', () => {
        const owner = new Messenger();
        const movement = vi.fn();

        owner.on('go-left', movement);
        globalThis.platypus.game.input = {
            actionMap: {
                held: (action) => action === 'left',
                heldEvent: () => ({control: 'ArrowLeft'})
            }
        };

        new EntityController(owner, {
            controlMap: {
                left: 'go-left',
                jump: {
                    pressed: 'jump',
                    released: 'jump'
                }
            }
        });

        expect(movement).toHaveBeenCalledTimes(1);
        expect(movement.mock.calls[0][0]).toMatchObject({
            action: 'left',
            phase: 'held',
            pressed: true,
            control: 'ArrowLeft'
        });
    });

    it('stops the entity when destroyed', () => {
        const owner = new Messenger();
        const stop = vi.fn();

        owner.on('stop', stop);

        const controller = new EntityController(owner, {
            controlMap: {left: 'go-left'}
        });

        controller.destroy();
        expect(stop).toHaveBeenCalledWith({pressed: true});
    });
});
