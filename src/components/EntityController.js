/* global platypus */
import Data from '../Data.js';
import StateMap from '../StateMap.js';
import createComponentClass from '../factory.js';
import {
    warnLegacyInputEvent,
    warnPhysicalControlMap,
    warnLegacyActionStatePayload
} from '../utils/inputMigration.js';

const
    distance = function (origin, destination) {
        const
            x = destination.x - origin.x,
            y = destination.y - origin.y;

        return Math.sqrt((x * x) + (y * y));
    },
    angle = function (origin, destination, distance) {
        const
            x = destination.x - origin.x,
            y = destination.y - origin.y,
            circle = Math.PI * 2;
        let a = 0;

        if (!distance) {
            return a;
        }

        a = Math.acos(x / distance);
        if (y < 0) {
            a = circle - a;
        }
        return a;
    },
    directions = [null, null, null, null,
        ['east', 'south', 'west', 'north'], null, null, null,
        ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'], null, null, null, null, null, null, null,
        ['east', 'east-southeast', 'southeast', 'south-southeast', 'south', 'south-southwest', 'southwest', 'west-southwest', 'west', 'west-northwest', 'northwest', 'north-northwest', 'north', 'north-northeast', 'northeast', 'east-northeast']
    ];

/**
 * Maps logical Engagefully actions (relayed by HandlerInput) onto entity gameplay messages.
 *
 * @memberof platypus.components
 * @class EntityController
 * @uses platypus.Component
 */
export default createComponentClass(/** @lends platypus.components.EntityController.prototype */{
    id: 'EntityController',

    properties: {
        /**
         * Map logical action names → entity message name(s).
         * Physical keys belong on HandlerInput.actionMap in Platypus 5.
         *
         * @property controlMap
         * @type Object
         * @default {}
         */
        controlMap: {},

        /**
         * Soft joystick on this entity. Pointer math stays here; vectors go to
         * Engagefully via `platypus.game.input.virtualDevice.setJoystick`.
         *
         * @property joystick
         * @type Object
         * @default null
         */
        joystick: null,

        /**
         * State-filtered control maps (StateMap keys).
         *
         * @property stateMaps
         * @type Object
         * @default {}
         */
        stateMaps: {},

        /**
         * VirtualDevice joystick control id (defaults to HandlerInput / game.input setting).
         *
         * @property virtualStickControl
         * @type String
         * @default null
         */
        virtualStickControl: null
    },

    publicProperties: {
        /**
         * Whether input controls should be deactivated.
         *
         * @property paused
         * @type Boolean
         * @default false
         */
        paused: false
    },

    initialize () {
        warnPhysicalControlMap(this.controlMap);
        if (this.stateMaps) {
            for (const key of Object.keys(this.stateMaps)) {
                warnPhysicalControlMap(this.stateMaps[key], `EntityController.stateMaps[${key}]`);
            }
        }

        this._bindings = [];
        this._stateFilters = [];
        this._addMap(this.controlMap, null);

        if (this.stateMaps) {
            for (const key of Object.keys(this.stateMaps)) {
                const filter = StateMap.setUp(key);
                this._stateFilters.push(filter);
                this._addMap(this.stateMaps[key], filter);
            }
        }

        if (this.joystick) {
            const joy = this.joystick;
            this.joystick = Data.setUp(
                'directions', joy.directions || 4,
                'handleEdge', joy.handleEdge || false,
                'innerRadius', joy.innerRadius || 0,
                'outerRadius', joy.outerRadius || Infinity,
                'stickControl', joy.stickControl || this.virtualStickControl || null
            );
        }
    },

    events: {
        'pointerdown': function (value) {
            if (this.joystick) {
                this.owner.triggerEvent('joystick:down', value.event);
                this.handleJoy(value);
            }
        },

        'pressup': function (value) {
            if (this.joystick) {
                this.owner.triggerEvent('joystick:up', value.event);
                this.owner.triggerEvent('stop');
                const input = platypus.game?.input;
                const control = this.joystick.stickControl || input?.virtualStickControl || 'VirtualStick';
                input?.virtualDevice?.setJoystick(control, 0, 0);
            }
        },

        'pressmove': function (value) {
            if (this.joystick) {
                this.handleJoy(value);
            }
        },

        'pause-controls': function () {
            this.paused = true;
        },

        'unpause-controls': function () {
            this.paused = false;
        }
    },

    methods: {
        _addMap (map, stateFilter) {
            if (!map) {
                return;
            }
            for (const action of Object.keys(map)) {
                warnLegacyInputEvent(action);
                const outputs = map[action];
                const messages = typeof outputs === 'string'
                    ? [outputs]
                    : Array.isArray(outputs)
                        ? outputs
                        : [];

                for (const phase of ['pressed', 'released', 'held']) {
                    const eventName = `${action}:${phase}`;
                    const handler = (event) => {
                        if (this.paused) {
                            return;
                        }
                        if (stateFilter && !this.owner.state.includes(stateFilter)) {
                            return;
                        }
                        warnLegacyActionStatePayload(event, eventName);
                        for (const message of messages) {
                            warnLegacyInputEvent(message);
                            this.owner.trigger(message, event);
                        }
                    };
                    this.addEventListener(eventName, handler);
                    this._bindings.push({eventName, handler, stateFilter});
                }
            }
        },

        handleJoy (event) {
            const owner = this.owner;
            const joystick = this.joystick;
            if (!joystick || this.paused) {
                return;
            }

            const dist = distance(owner, event);
            if ((dist > joystick.outerRadius) || (dist < joystick.innerRadius)) {
                return;
            }

            const orientation = angle(owner, event, dist);
            const divisions = Math.PI / (joystick.directions / 2);
            const direction = directions[joystick.directions][
                Math.floor(((orientation + divisions / 2) % (Math.PI * 2)) / divisions)
            ];

            // Normalize to unit stick for Engagefully (-1..1), using outerRadius as full deflection.
            const radius = Number.isFinite(joystick.outerRadius) && joystick.outerRadius > 0
                ? joystick.outerRadius
                : 60;
            const x = Math.max(-1, Math.min(1, (event.x - owner.x) / radius));
            const y = Math.max(-1, Math.min(1, (event.y - owner.y) / radius));
            const input = platypus.game?.input;
            const control = joystick.stickControl || input?.virtualStickControl || 'VirtualStick';
            input?.virtualDevice?.setJoystick(control, x, y);

            if (joystick.handleEdge) {
                const segment = Math.PI / joystick.directions;
                const accuracy = directions[joystick.directions * 2][
                    Math.floor(((orientation + segment / 2) % (Math.PI * 2)) / segment)
                ];
                if (accuracy !== direction) {
                    owner.triggerEvent(accuracy.replace(direction, '').replace('-', ''), event);
                }
            }

            owner.triggerEvent('stop');
            owner.triggerEvent(direction, event);
            owner.triggerEvent('joystick-orientation', orientation);
        },

        destroy () {
            if (this.joystick) {
                this.joystick.recycle();
            }
            for (const filter of this._stateFilters) {
                filter.recycle();
            }
            this._stateFilters = [];
            this._bindings = [];
        }
    }
});
