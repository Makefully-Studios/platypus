import Vector from '../Vector.js';
import createComponentClass from '../factory.js';

export default createComponentClass(/** @lends platypus.components.LogicImpactLaunch.prototype */{
    id: 'LogicImpactLaunch',
    
    properties: {
        /**
         * Velocity impulse on x while being launched.
         *
         * @property accelerationX
         * @type number
         * @default -0.3
         */
        accelerationX: -0.3,

        /**
         * Velocity impulse on y while being launched.
         *
         * @property accelerationY
         * @type number
         * @default -0.8
         */
        accelerationY: -0.8,

        /**
         * Whether X impulse should flip according to collision direction.
         *
         * @property flipX
         * @type boolean
         * @default true
         */
        flipX: true,

        /**
         * Whether Y impulse should flip according to collision direction.
         *
         * @property flipY
         * @type boolean
         * @default false
         */
        flipY: false,

        /**
         * State flag while launched. Defaults to "stunned".
         *
         * @property state
         * @type string
         * @default "stunned"
         */
        state: "stunned"
    },
    
    /**
     * Applies a knockback impulse to `owner.velocity` on `impact-launch`.
     * Pair with [Mover](platypus.components.Mover.html).
     *
     * @memberof platypus.components
     * @uses platypus.Component
     * @constructs
     */
    initialize: function (definition) {
        // Property `state` is the stun flag name; factory may already bind this.state to owner.state.
        this.stunState = typeof definition?.state === 'string' ? definition.state : 'stunned';
        
        this.flipX = this.flipX ? -1 : 1;
        this.flipY = this.flipY ? -1 : 1;

        this.justJumped = false;
        this.stunned = false;
        this.vector = Vector.setUp();
        
        Vector.assign(this.owner, 'velocity', 'dx', 'dy', 'dz');

        this.state = this.owner.state;
        this.state.set('impact', false);
        this.state.set(this.stunState, false);
    },
    
    events: {
        "handle-logic": function () {
            const
                impact = this.justJumped;

            if (this.justJumped) {
                if (typeof this.owner.impulse === 'function') {
                    this.owner.impulse(this.vector);
                } else {
                    this.owner.dx += this.vector.x;
                    this.owner.dy += this.vector.y;
                }
                this.stunned = true;
                this.justJumped = false;
            }

            this.state.set('impact', impact);
            this.state.set(this.stunState, this.stunned);
        },
        
        "impact-launch": function ({entity, x, y} = {}) {
            if (this.stunned) {
                return;
            }

            const
                {owner, vector} = this,
                dx = entity ? entity.x - owner.x : x,
                dy = entity ? entity.y - owner.y : y;

            this.justJumped = true;
            vector.x = dx < 0 ? this.accelerationX * this.flipX : this.accelerationX;
            vector.y = dy < 0 ? this.accelerationY * this.flipY : this.accelerationY;
        },
        
        "hit-solid": function (collisionInfo) {
            if (!this.stunned) {
                return;
            }

            const
                {direction} = collisionInfo,
                dy = direction ? direction.y : collisionInfo.y;

            if (dy > 0) {
                this.stunned = false;
            }
        }
    },
    
    methods: {
        destroy: function () {
            this.vector?.recycle();
            this.vector = null;
            this.state = null;
        }
    }
});
