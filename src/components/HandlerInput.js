/* global platypus */
import createComponentClass from '../factory.js';
import {Controller, ActionMap, devices, focusGate} from '@makefully/engagefully';

const
    broadcastTick = function (tick) {
        if (this.actionMapInstance) {
            this.actionMapInstance.tick();
        }
        /**
         * Triggered on owner and child entities each tick for control consumers.
         *
         * @event platypus.Entity#handle-controller
         * @param tick {Object}
         */
        this.triggerOnAll('handle-controller', tick);
    };

/**
 * Platypus 5 input host: Engagefully devices + ActionMap, relayed onto the entity tree.
 *
 * @memberof platypus.components
 * @class HandlerInput
 * @uses platypus.Component
 */
export default createComponentClass(/** @lends platypus.components.HandlerInput.prototype */{
    id: 'HandlerInput',

    properties: {
        /**
         * Engagefully ActionMap bindings: logical action → physical controls (`event.code` / gamepad ids).
         *
         * @property actionMap
         * @type Object
         * @default {}
         */
        actionMap: {},

        /**
         * Whether `handle-controller` follows `handle-logic` instead of `tick`.
         *
         * @property useHandleLogic
         * @type Boolean
         * @default false
         */
        useHandleLogic: false,

        /**
         * When true (default), ActionMap captures keyboard codes for `preventDefault`.
         * Disabled automatically when `settings.debug` is true.
         *
         * @property preventDefault
         * @type Boolean
         * @default true
         */
        preventDefault: true,

        /**
         * Control id used by entity virtual joysticks via VirtualDevice.setJoystick.
         *
         * @property virtualStickControl
         * @type String
         * @default 'VirtualStick'
         */
        virtualStickControl: 'VirtualStick'
    },

    publicProperties: {
        /**
         * Proxy of Engagefully `controller.inputPrecedence` (most recent method at index 0).
         *
         * @property inputPrecedence
         * @type Array
         */
        inputPrecedence: null
    },

    initialize () {
        const
            keyboard = new devices.KeyboardDevice(),
            gamepad = new devices.GamepadDevice(),
            virtual = new devices.VirtualDevice(),
            controller = new Controller([keyboard, gamepad, virtual]),
            debug = !!(platypus.game?.settings?.debug),
            enabled = focusGate({
                // focusGate disables when extra() is true — pause should block capture.
                extra: () => !!platypus.game?.paused
            }),
            actionMap = new ActionMap(controller, this.actionMap || {}, {
                autoTick: false,
                enabled,
                preventDefault: debug ? false : this.preventDefault !== false
            });

        this.controller = controller;
        this.actionMapInstance = actionMap;
        this.virtualDevice = virtual;
        this._actionListeners = [];

        this._wireActionRelay();

        this.inputPrecedence = controller.inputPrecedence;
        this._onPrecedence = (inputs) => {
            this.inputPrecedence = inputs;
            this.triggerOnAll('input-precedence-updated', inputs);
        };
        controller.on('input-precedence-updated', this._onPrecedence);

        if (this.useHandleLogic) {
            this.addEventListener('handle-logic', broadcastTick);
        } else {
            this.addEventListener('tick', broadcastTick);
        }

        if (platypus.game) {
            platypus.game.input = {
                controller,
                actionMap,
                virtualDevice: virtual,
                virtualStickControl: this.virtualStickControl || 'VirtualStick',
                preferredInput: () => controller.preferredInput,
                rebind: (action, controls) => {
                    actionMap.rebind(action, controls);
                    this._wireActionRelay();
                },
                setBindings: (bindings) => {
                    actionMap.setBindings(bindings);
                    this._wireActionRelay();
                },
                clearHeld: () => actionMap.clearHeld()
            };
        }

        this._wireSpringrollKeyBinding(actionMap);
    },

    events: {
        'blur-control': function () {
            this.actionMapInstance?.clearHeld();
            this.virtualDevice?.clear();
        }
    },

    methods: {
        _wireActionRelay () {
            const actionMap = this.actionMapInstance;
            if (!actionMap) {
                return;
            }

            for (const {event, fn} of this._actionListeners) {
                actionMap.off(event, fn);
            }
            this._actionListeners = [];

            // Only relay phased Engagefully events (`jump:pressed`, etc.).
            // Broadcasting the bare action name collides with gameplay listeners
            // (LogicJump "jump") and AudioVO maps (nanny "jump" tip) on every
            // entity under the layer — including inactive heroes.
            const relay = (phase) => (event) => {
                this.triggerOnAll(`${event.action}:${phase}`, event);
            };

            for (const action of actionMap._bindings.keys()) {
                for (const phase of ['pressed', 'released', 'held']) {
                    const event = `${action}:${phase}`;
                    const fn = relay(phase);
                    actionMap.on(event, fn);
                    this._actionListeners.push({event, fn});
                }
            }
        },

        _wireSpringrollKeyBinding (actionMap) {
            const springroll = platypus.game?.springroll;
            if (!springroll?.state?.keyBinding || typeof springroll.container?.respond !== 'function') {
                return;
            }

            const catalog = [];
            for (const [action, list] of actionMap._bindings) {
                const first = list.find((b) => typeof b.control === 'string' && !b.sectors);
                catalog.push({
                    actionName: action,
                    defaultKey: first?.control?.replace(/^Key/, '').toLowerCase() || action
                });
            }
            if (catalog.length) {
                try {
                    springroll.container.respond('keyBinding', catalog);
                } catch (err) {
                    // no container in tests / standalone
                }
            }

            springroll.state.keyBinding.subscribe((bindings) => {
                if (!Array.isArray(bindings)) {
                    return;
                }
                actionMap.clearHeld();
                for (const entry of bindings) {
                    const action = entry.actionName || entry.action;
                    const key = entry.key || entry.defaultKey || entry.code;
                    if (!action || !key) {
                        continue;
                    }
                    actionMap.rebind(action, [normalizeKeyToCode(key)]);
                }
                this._wireActionRelay();
            });
        },

        triggerOnAll (event, ...args) {
            const owner = this.owner;
            let count = owner.triggerEvent(event, ...args) || 0;
            if (owner.triggerEventOnChildren) {
                count += owner.triggerEventOnChildren(event, ...args) || 0;
            }
            return count;
        },

        destroy () {
            if (this.controller) {
                this.controller.off('input-precedence-updated', this._onPrecedence);
                this.actionMapInstance?.dispose();
                this.controller.dispose();
            }
            if (platypus.game?.input?.controller === this.controller) {
                platypus.game.input = null;
            }
            this.controller = null;
            this.actionMapInstance = null;
            this.virtualDevice = null;
            this._actionListeners = [];
        }
    }
});

/**
 * Best-effort KeyboardEvent.key → event.code for SpringRoll Container remaps.
 * @param {string} key
 * @returns {string}
 */
function normalizeKeyToCode (key) {
    if (!key || typeof key !== 'string') {
        return key;
    }
    if (key.startsWith('Key') || key.startsWith('Arrow') || key.startsWith('Digit')) {
        return key;
    }
    if (key === ' ' || key === 'Spacebar' || key.toLowerCase() === 'space') {
        return 'Space';
    }
    if (key.length === 1) {
        const upper = key.toUpperCase();
        if (upper >= 'A' && upper <= 'Z') {
            return `Key${upper}`;
        }
        if (upper >= '0' && upper <= '9') {
            return `Digit${upper}`;
        }
    }
    const arrows = {
        arrowup: 'ArrowUp',
        arrowdown: 'ArrowDown',
        arrowleft: 'ArrowLeft',
        arrowright: 'ArrowRight',
        enter: 'Enter',
        escape: 'Escape',
        tab: 'Tab',
        backspace: 'Backspace'
    };
    return arrows[key.toLowerCase()] || key;
}
