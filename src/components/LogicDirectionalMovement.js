import Vector from '../Vector.js';
import createComponentClass from '../factory.js';

const
    processDirection = function (direction) {
        return function (state) {
            this[direction] = !state || (state.pressed !== false);
        };
    },
    doNothing = function () {},
    rotate = {
        x: function (heading, lastHeading) {
            if (heading !== lastHeading) {
                if (((heading > 180) && (lastHeading <= 180)) || ((heading <= 180) && (lastHeading > 180))) {
                    this.owner.triggerEvent('transform', 'vertical');
                }
            }
        },
        y: function (heading, lastHeading) {
            if (heading !== lastHeading) {
                if (((heading > 90 && heading <= 270) && (lastHeading <= 90 || lastHeading > 270)) || ((heading <= 90 || heading > 270) && (lastHeading > 90 && lastHeading <= 270))) {
                    this.owner.triggerEvent('transform', 'horizontal');
                }
            }
        },
        z: function (heading, lastHeading) {
            if (heading !== lastHeading) {
                this.owner.triggerEvent('replace-transform', 'rotate-' + heading);
            }
        }
    };

export default createComponentClass(/** @lends platypus.components.LogicDirectionalMovement.prototype */{
    id: 'LogicDirectionalMovement',
    
    properties: {
        /**
         * Axis around which the entity should be transformed. `"y"` for platforming, `"z"` for top-down.
         *
         * @property axis
         * @type String
         * @default "y"
         */
        axis: 'y',

        /**
         * Distance in world units moved per millisecond.
         *
         * @property speed
         * @type Number
         * @default 0.3
         */
        speed: 0.3,

        /**
         * State flags that suppress movement while any are true.
         *
         * @property pause
         * @type Array|null
         * @default null
         */
        pause: null
    },
    
    /**
     * Sets `owner.velocity` from the current heading and speed. Pair with
     * [Mover](platypus.components.Mover.html) so velocity is integrated into position.
     * Platformer (`axis: "y"`) writes only `dx`; top-down (`axis: "z"`) writes `dx` and `dy`.
     *
     * @memberof platypus.components
     * @uses platypus.Component
     * @constructs
     */
    initialize: function () {
        const
            state = this.state = this.owner.state;
        
        if (typeof this.speed === 'number') {
            this.speed = [this.speed, 0, 0];
        }
        this.initialVector = Vector.setUp(this.speed);
        this.reorient = rotate[this.axis] || doNothing;
        
        Vector.assign(this.owner, 'velocity', 'dx', 'dy', 'dz');

        this.moving = state.set('moving', false);
        this.left   = state.set('left', false);
        this.right  = state.set('right', false);
        this.up     = state.set('up', false);
        this.down   = state.set('down', false);

        this.upLeft = false;
        this.upRight = false;
        this.downLeft = false;
        this.downRight = false;
        
        this.heading = 0;
        this.owner.heading = this.owner.heading || 0;
        this.headingsMap = {
            up: 270,
            north: 270,
            down: 90,
            south: 90,
            left: 180,
            west: 180,
            right: 0,
            east: 0,
            "up-left": 225,
            northwest: 225,
            "up-right": 315,
            northeast: 315,
            "down-left": 135,
            southwest: 135,
            "down-right": 45,
            southeast: 45
        };
    },
    events: {
        "handle-logic": function () {
            const state = this.state,
                upLeft    = this.upLeft    || (this.up && this.left),
                downLeft  = this.downLeft  || (this.down && this.left),
                downRight = this.downRight || (this.down && this.right),
                upRight   = this.upRight   || (this.up && this.right);
            let up        = this.up        || this.upLeft || this.upRight,
                left      = this.left      || this.upLeft || this.downLeft,
                down      = this.down      || this.downLeft || this.downRight,
                right     = this.right     || this.upRight || this.downRight;
            
            if ((left && right) || (up && down)) {
                this.moving = false;
            } else if (upLeft) {
                this.moving = true;
                this.heading = 225;
            } else if (upRight) {
                this.moving = true;
                this.heading = 315;
            } else if (downLeft) {
                this.moving = true;
                this.heading = 135;
            } else if (downRight) {
                this.moving = true;
                this.heading = 45;
            } else if (left) {
                this.moving = true;
                this.heading = 180;
            } else if (right) {
                this.moving = true;
                this.heading = 0;
            } else if (up) {
                this.moving = true;
                this.heading = 270;
            } else if (down) {
                this.moving = true;
                this.heading = 90;
            } else {
                this.moving = false;
                
                switch (this.heading) {
                case 270:
                    up = true;
                    break;
                case 90:
                    down = true;
                    break;
                case 180:
                    left = true;
                    break;
                case 225:
                    up = true;
                    left = true;
                    break;
                case 315:
                    up = true;
                    right = true;
                    break;
                case 135:
                    down = true;
                    left = true;
                    break;
                case 45:
                    down = true;
                    right = true;
                    break;
                case 0:
                default:
                    right = true;
                    break;
                }
            }

            if (this.owner.heading !== this.heading) {
                this.reorient(this.heading, this.owner.heading);
                this.owner.heading = this.heading;
            }

            // Apply velocity intent for Mover.
            const
                v = this.owner.velocity,
                paused = Array.isArray(this.pause) && this.pause.some((name) => state.get(name)),
                move = Vector.setUp(this.initialVector).rotate((this.heading / 180) * Math.PI);

            if (paused) {
                if (this.axis === 'z') {
                    v.x = 0;
                    v.y = 0;
                } else {
                    v.x = 0;
                }
            } else if (this.axis === 'z') {
                if (this.moving) {
                    v.x = move.x;
                    v.y = move.y;
                } else {
                    v.x = 0;
                    v.y = 0;
                }
            } else if (this.moving) {
                // Platformer: horizontal control only so gravity/jump own dy.
                v.x = move.x;
            } else {
                v.x = 0;
            }
            move.recycle();
            
            if (state.get('moving') !== this.moving) {
                this.owner.triggerEvent('moving', this.moving);
                state.set('moving', this.moving);
            }

            state.set('up', up);
            state.set('right', right);
            state.set('down', down);
            state.set('left', left);
        },

        "go-down": processDirection('down'),
        "go-south": processDirection('down'),
        "go-down-left": processDirection('downLeft'),
        "go-southwest": processDirection('downLeft'),
        "go-left": processDirection('left'),
        "go-west": processDirection('left'),
        "go-up-left": processDirection('upLeft'),
        "go-northwest": processDirection('upLeft'),
        "go-up": processDirection('up'),
        "go-north": processDirection('up'),
        "go-up-right": processDirection('upRight'),
        "go-northeast": processDirection('upRight'),
        "go-right": processDirection('right'),
        "go-east": processDirection('right'),
        "go-down-right": processDirection('downRight'),
        "go-southeast": processDirection('downRight'),
        
        "stop": function (state) {
            if (!state || (state.pressed !== false)) {
                this.left = false;
                this.right = false;
                this.up = false;
                this.down = false;
                this.upLeft = false;
                this.upRight = false;
                this.downLeft = false;
                this.downRight = false;
            }
        },
        
        "face": function (direction) {
            this.heading = this.headingsMap[direction] || 0;
        },
        
        "accelerate": function (velocity) {
            this.initialVector.normalize().multiply(velocity);
        }
    },
    
    methods: {
        destroy: function () {
            this.initialVector.recycle();
            this.state = null;
        }
    }
});
