/* global platypus, window */
import {arrayCache, greenSplice} from '../utils/array.js';
import Gamepad from '../Gamepad.js';
import createComponentClass from '../factory.js';

const
    /**
     * Whether the event target is (or is inside) an editable field. Used so
     * capture-phase game key handlers do not call preventDefault / emit game
     * input while the user types in HTML overlays (forms, Notefully, etc.).
     *
     * @param {Event} event
     * @return {Boolean}
     */
    isEditableKeyboardTarget = function (event) {
        const target = event?.target;

        if (!target || typeof target.closest !== 'function') {
            return false;
        }

        if (target.isContentEditable) {
            return true;
        }

        const tag = target.tagName;

        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
            return true;
        }

        return !!target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
    },
    /**
     * When the game is paused or focus is in an editable field, let the browser
     * handle keys (no game events, no preventDefault).
     *
     * @param {Event} event
     * @return {Boolean}
     */
    shouldPassThroughKeyboard = function (event) {
        return !!(platypus.game?.paused || isEditableKeyboardTarget(event));
    },
    broadcastHandleController = function (tick) {
        if (hasGamepads) {
            const
                gamepads = [...window.navigator.getGamepads()],
                standards = this.gamepads;

            for (let i = 0; i < gamepads.length; i++) {
                const gamepad = gamepads[i];

                if (gamepad) {
                    const standard = standards[gamepad.index];

                    if (!standard) { // set up initial values so events can be triggered later
                        standards[gamepad.index] = Gamepad.setUp(gamepad, onDown.bind(this, 'gamepad'), onUp.bind(this, 'gamepad'), onChange.bind(this, 'gamepad'));
                    } else {
                        standard.update(gamepad);
                    }
                }
            }
        }

        /**
         * Triggered on owner and child entities on each tick to handle whatever they need to regarding controls.
         *
         * @event platypus.Entity#handle-controller
         * @param tick {Object} An object containing tick data.
         */
        this.triggerOnAll('handle-controller', tick);
    },
    onDown = function (type, event) {
        /**
         *  Triggered on owner and child entities when a key goes from up to down.
         *
         * @event platypus.Entity#[event.code]:down
         * @param event {DOMEvent} The DOM event that triggered the keydown event.
         */
        this.triggerControlAction(event.code, 'down', event);

        updatePrecedence(type);

        if (this.upOnBlur) {
            this.upsToBlur.add(event.code);
        }
    },
    onUp = function (type, event) {
        /**
         * Triggered on owner and child entities when a key goes from down to up.
         *
         * @event platypus.Entity#[event.code]:up
         * @param event {DOMEvent} The DOM event that triggered the keyup event.
         */
        this.triggerControlAction(event.code, 'up', event);

        updatePrecedence(type);

        if (this.upOnBlur) {
            this.upsToBlur.delete(event.code);
        }
    },
    /**
     * Broadcast a synthetic release for every held control. Used when the
     * window/tab loses focus or a context menu opens so keyup never arrives
     * (iframe click-away, tab switch, mobile backgrounding, right-click).
     */
    releaseHeldControls = function () {
        if (platypus.game) {
            platypus.game.triggerOnChildren('blur-control');
        }
    },
    onChange = function (type, event) {
        /**
         * Triggered on owner and child entities when an axis changes.
         *
         * @event platypus.Entity#[event.code]:change
         * @param event {DOMEvent} The event that triggered the change event.
         */
        this.triggerControlAction(event.code, 'change', event);

        updatePrecedence(type);
    },
    updatePrecedence = (type) => {
        if (type !== inputs[0]) {
            const was = inputs.indexOf(type);

            if (was > 0) {
                greenSplice(inputs, was);
            }

            inputs.unshift(type);

            for (let i = 0; i < notifies.length; i++) {
                notifies[i](inputs);
            }
        }
    },
    inputs = [],
    notifies = [],
    detectInvalids = {},
    detectProcessing = {};
let hasGamepads = false,
    gameWideReady = false;

window.addEventListener("gamepadconnected", () => {
    hasGamepads = true;
    updatePrecedence('gamepad');
});

window.addEventListener('touchstart', () => {
    updatePrecedence('touch');
});

window.addEventListener('mousedown', () => {
    updatePrecedence('mouse');
});

  
//window.addEventListener("gamepaddisconnected", (event) => {});

export default createComponentClass(/** @lends platypus.components.HandlerController.prototype */{
    
    id: 'HandlerController',
    properties: {
        /**
         * Whether 'handle-controller' event should fire based on the 'handle-logic' event instead of the 'tick' event.
         *
         * @property useHandleLogic
         * @type Boolean
         * @default false
         */
        useHandleLogic: false,

        /**
         * Whether blur events should cause key release.
         * 
         * @property upOnBlur
         * @type Boolean
         * @default true
         */
        upOnBlur: true,

        /**
         * Which default key events should be allowed. Defaults to 'none'. May be 'none', 'all', or an array of allowed keys.
         * 
         * @property enableDefaultEvents
         * @type String|Array
         * @default 'none'
         */
        enableDefaultEvents: 'none'
    },

    publicProperties: {
        inputPrecedence: inputs
    },
    
    /**
     * This component handles capturing and relaying input information to the entities that care about it. It takes mouse, keyboard, and custom input messages. State messages are sent immediately to the entities when they are received, the 'HandlerController' message is sent to demarcate ticks.
     *
     * @memberof platypus.components
     * @uses platypus.Component
     * @constructs
     * @listens platypus.Entity#handle-logic
     * @listens platypus.Entity#tick
     * @listens platypus.Game#tick
     * @fires platypus.Entity#handle-controller
     * @fires platypus.Entity#[event.code]:down
     * @fires platypus.Entity#[event.code]:up
     * @fires platypus.Entity#[event.code]:change
     * @fires platypus.Entity#input-precedence-updated
     */
    initialize: function () {
        const
            {enableDefaultEvents} = this,
            wrapKeyboard = (handler) => (event) => {
                if (shouldPassThroughKeyboard(event)) {
                    return;
                }

                handler(event);
            };

        this.upsToBlur = new Set();

        if (platypus.game.settings.debug || enableDefaultEvents === 'all') { // If this is a test build, leave in the browser key combinations so debug tools can be opened as expected.
            this.callbackKeyDown = wrapKeyboard(onDown.bind(this, 'keyboard'));
            this.callbackKeyUp = wrapKeyboard(onUp.bind(this, 'keyboard'));
        } else { // Otherwise remove default browser behavior for key inputs so that they do not interfere with game-play.
            const
                preventDefault = Array.isArray(enableDefaultEvents) ? (event) => enableDefaultEvents.indexOf(event.code) === -1 ? event.preventDefault() : null : (event) => event.preventDefault();

            this.callbackKeyDown = wrapKeyboard((event) => {
                onDown.call(this, 'keyboard', event);
                // Still aggressive for gameplay keys, but not while paused or typing in HTML.
                preventDefault(event);
            });
            this.callbackKeyUp = wrapKeyboard((event) => {
                onUp.call(this, 'keyboard', event);
                preventDefault(event);
            });
        }

        window.addEventListener('keydown', this.callbackKeyDown, true);
        window.addEventListener('keyup',   this.callbackKeyUp,   true);

        this.addEventListener('controller-input-down', (event) => this.triggerControlAction(event.code, 'down', event));
        this.addEventListener('controller-input-up', (event) => this.triggerControlAction(event.code, 'up', event));

        if (this.useHandleLogic) {
            this.addEventListener('handle-logic', broadcastHandleController);
        } else {
            this.addEventListener('tick', broadcastHandleController);
        }

        this.gamepads = arrayCache.setUp();

        this.notifier = (inputs) => {
            /**
             * Triggered on owner and child entities when player uses a new imput method. (For example, going from mouse to keyboard or keyboard to gamepad.)
             *
             * @event platypus.Entity#input-precedence-updated
             * @param inputs {Array} A list of input methods, ordered by precedence with index 0 being the most recent input method.
             */
            this.triggerOnAll('input-precedence-updated', inputs);
        };
        notifies.push(this.notifier);

        if (!gameWideReady) { // Need info at the game level to handle missed control input across layers
            gameWideReady = true;
            platypus.game.on('tick', function () {
                const
                    keys = Object.keys(detectInvalids),
                    {length} = keys;

                for (let i = 0; i < length; i++) {
                    const
                        key = keys[i];

                    if (detectInvalids[key] === 0) {
                        this.triggerOnChildren('invalid-input', key);
                    } else {
                        this.triggerOnChildren('valid-input', key);
                    }
                    delete detectInvalids[key];
                }
            }.bind(platypus.game));
            // window.blur alone is flaky for iframe focus loss / mobile backgrounding.
            // Also release on pagehide and when the tab becomes hidden.
            // contextmenu often swallows keyup while the game stays focused/unpaused
            // (e.g. right-click on page chrome / Notefully launcher).
            window.addEventListener('blur', releaseHeldControls);
            window.addEventListener('pagehide', releaseHeldControls);
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') {
                    releaseHeldControls();
                }
            });
            document.addEventListener('contextmenu', releaseHeldControls);
        }
    },
    events: {
        'blur-control': function (event) {
            if (this.upOnBlur && this.upsToBlur.size) {
                this.upsToBlur.forEach((upToBlur) => this.triggerControlAction(upToBlur, 'up', event));
                this.upsToBlur.clear();
            }
        },
        'invalid-input': function (input) {
            this.owner.triggerEventOnChildren('invalid-input', input);
        },
        'valid-input': function (input) {
            this.owner.triggerEventOnChildren('valid-input', input);
        }
    },
    methods: {
        destroy: function () {
            window.removeEventListener('keydown', this.callbackKeyDown, true);
            window.removeEventListener('keyup',   this.callbackKeyUp,   true);
            for (let i = 0; i < this.gamepads.length; i++) {
                if (this.gamepads[i]) {
                    this.gamepads[i].recycle();
                }
            }
            arrayCache.recycle(this.gamepads);
            greenSplice(notifies, notifies.indexOf(this.notifier));
        },
        triggerControlAction: function (control, action, ...args) {
            const
                event = `${control}:${action}`;

            detectProcessing[control] = (detectProcessing[control] || 0) + this.triggerOnAll(event, ...args);
            if (action === 'up') {
                detectInvalids[control] = (detectInvalids[control] || 0) + detectProcessing[control];
                detectProcessing[control] = 0;
            }
        },
        triggerOnAll: function (event, ...args) {
            const
                owner = this.owner;
            let count = owner.triggerEvent(event, ...args);

            if (owner.triggerEventOnChildren) {
                count += owner.triggerEventOnChildren(event, ...args);
            }
            
            return count;
        }
    }
});
