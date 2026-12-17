import Vector from '../Vector.js';
import createComponentClass from '../factory.js';

export default createComponentClass(/** @lends platypus.components.LogicJump.prototype */{
    id: 'LogicJump',

    properties: {
        /**
         * Initial jump velocity on x.
         *
         * @property velocityX
         * @type number
         * @default 0
         */
        velocityX: 0,

        /**
         * Initial jump velocity on y (negative is up in typical platformers).
         *
         * @property velocityY
         * @type number
         * @default -1
         */
        velocityY: -1,

        /**
         * Alias for velocityY.
         *
         * @property velocity
         * @type number
         * @default 0
         */
        velocity: 0,

        /**
         * Ratio of jump velocity kept when the jump control is released (variable jump height).
         *
         * @property velocityCapRatio
         * @type number
         * @default 0.5
         */
        velocityCapRatio: 0.5
    },

    /**
     * Applies jump impulses to `owner.velocity`. Requires a
     * [Mover](platypus.components.Mover.html) to integrate position.
     *
     * @memberof platypus.components
     * @uses platypus.Component
     * @constructs
     * @listens platypus.Entity#handle-logic
     * @listens platypus.Entity#jump
     * @listens platypus.Entity#air-jump
     * @listens platypus.Entity#hit-solid
     * @fires platypus.Entity#just-jumped
     */
    initialize: function (definition) {
        const
            x = definition.velocityX ?? this.owner.velocityX ?? this.velocityX ?? 0,
            y = definition.velocityY ?? definition.velocity ?? this.owner.velocityY ?? this.velocityY ?? -1,
            cap = definition.velocityCapRatio ?? this.velocityCapRatio;

        this.jumpVelocity = Vector.setUp(x, typeof y === 'number' ? y : -1);
        this.capMagnitude = this.jumpVelocity.magnitude() * (typeof cap === 'number' ? cap : 0.5);

        Vector.assign(this.owner, 'velocity', 'dx', 'dy', 'dz');

        this.jumping = false;
        this.justJumped = false;
        this.grounded = true;

        this.state = this.owner.state;
        this.state.set('jumping', false);
        this.state.set('justJumped', false);
    },

    events: {
        "handle-logic": function () {
            if (this.justJumped) {
                this.justJumped = false;
                this.owner.triggerEvent('just-jumped');
                // Replace velocity along jump axes (matches classic platformer jump).
                this.owner.dx = this.jumpVelocity.x;
                this.owner.dy = this.jumpVelocity.y;
            }

            if (this.state.get('jumping') !== this.jumping) {
                this.state.set('jumping', this.jumping);

                // Variable height: clamp velocity along jump direction when released.
                if (!this.jumping) {
                    const
                        v = Vector.setUp(this.owner.dx, this.owner.dy),
                        s = v.scalarProjection(this.jumpVelocity);

                    if (s > this.capMagnitude) {
                        const
                            trim = Vector.setUp(this.jumpVelocity).normalize().multiply(s - this.capMagnitude);

                        v.subtractVector(trim);
                        this.owner.dx = v.x;
                        this.owner.dy = v.y;
                        trim.recycle();
                    }
                    v.recycle();
                }
            }

            this.state.set('justJumped', this.justJumped);
            this.grounded = !!this.state.get('grounded');
        },

        "jump": function (state) {
            const
                jumping = state ? (state.pressed !== false) : true;

            if (!this.jumping && jumping && this.grounded) {
                if (state?.phase === 'held') {
                    return;
                }
                this.justJumped = true;
                this.jumping = true;
            } else if (this.jumping && !jumping) {
                this.jumping = false;
            }
        },

        "air-jump": function (state) {
            const
                jumping = state ? (state.pressed !== false) : true;

            if (!this.jumping && jumping) {
                if (state?.phase === 'held') {
                    return;
                }
                this.justJumped = true;
                this.jumping = true;
            } else if (this.jumping && !jumping) {
                this.jumping = false;
            }
        },

        "hit-solid": function (collisionInfo) {
            if (this.justJumped) {
                return;
            }

            const
                {direction} = collisionInfo,
                dx = direction ? direction.x : collisionInfo.x,
                dy = direction ? direction.y : collisionInfo.y;

            if (dy) {
                if (((dy > 0) && (this.jumpVelocity.y < 0)) || ((dy < 0) && (this.jumpVelocity.y > 0))) {
                    this.jumping = false;
                    this.grounded = true;
                }
            } else if (dx) {
                if (((dx < 0) && (this.jumpVelocity.x > 0)) || ((dx > 0) && (this.jumpVelocity.x < 0))) {
                    this.jumping = false;
                    this.grounded = true;
                }
            }
        }
    },

    methods: {
        destroy: function () {
            this.jumpVelocity.recycle();
            this.state = null;
        }
    }
});
