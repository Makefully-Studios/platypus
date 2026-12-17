import Vector from '../Vector.js';
import createComponentClass from '../factory.js';

export default createComponentClass(/** @lends platypus.components.LogicGravity.prototype */{
    id: 'LogicGravity',

    properties: {
        /**
         * Gravitational acceleration on x in world units per millisecond.
         *
         * @property xGravity
         * @type number
         * @default 0
         */
        xGravity: 0,

        /**
         * Gravitational acceleration on y in world units per millisecond.
         *
         * @property yGravity
         * @type number
         * @default 0.01
         */
        yGravity: 0.01,

        /**
         * Alias for yGravity when x/y are not set separately.
         *
         * @property gravity
         * @type number
         * @default 0
         */
        gravity: 0,

        /**
         * Max velocity magnitude from gravity on both axes when specific caps are unset.
         *
         * @property maxVelocity
         * @type number
         * @default 3
         */
        maxVelocity: 3,

        /**
         * Max |dx| attributed to gravity. Defaults to maxVelocity.
         *
         * @property maxVelocityX
         * @type number
         * @default 0
         */
        maxVelocityX: 0,

        /**
         * Max |dy| attributed to gravity. Defaults to maxVelocity.
         *
         * @property maxVelocityY
         * @type number
         * @default 0
         */
        maxVelocityY: 0
    },

    /**
     * Applies gravity into `owner.acceleration` each logic tick. Requires a
     * [Mover](platypus.components.Mover.html) to integrate velocity into position.
     *
     * @memberof platypus.components
     * @uses platypus.Component
     * @constructs
     * @listens platypus.Entity#handle-logic
     * @listens platypus.Entity#hit-solid
     * @listens platypus.Entity#gravitate
     * @listens platypus.Entity#glide
     * @listens platypus.Entity#hover
     * @listens platypus.Entity#fall
     */
    initialize: function () {
        if (this.gravity && !this.yGravity) {
            this.yGravity = this.gravity;
        }
        if (typeof this.yGravity !== 'number') {
            this.yGravity = 0.01;
        }

        this.vX = this.xGravity || 0;
        this.vY = this.yGravity;

        this.maxVelocityX = this.maxVelocityX || this.maxVelocity || 0;
        this.maxVelocityY = this.maxVelocityY || this.maxVelocity || 0;
        this.newMaxX = this.maxVelocityX;
        this.newMaxY = this.maxVelocityY;
        this.accelerationX = 0;
        this.accelerationY = 0;
        this.durationX = 0;
        this.durationY = 0;

        Vector.assign(this.owner, 'velocity', 'dx', 'dy', 'dz');
        Vector.assign(this.owner, 'acceleration', 'ax', 'ay', 'az');

        this.state = this.owner.state;
        this.hovering = !!this.state.get('hovering');
        this.falling = !!this.state.get('falling');
        this.grounded = this.state.has('grounded') ? !!this.state.get('grounded') : !this.falling;
        this.state.set('hovering', this.hovering);
        this.state.set('falling', this.falling);
        this.state.set('grounded', this.grounded);
    },

    events: {
        "handle-logic": function ({delta}) {
            const
                {acceleration, velocity} = this.owner;

            if (!this.hovering) {
                if (this.newMaxX !== this.maxVelocityX) {
                    if (this.durationX - delta > 0) {
                        this.maxVelocityX += (this.newMaxX - this.maxVelocityX) * (delta / this.durationX);
                        this.durationX -= delta;
                    } else if (this.accelerationX) {
                        if (this.newMaxX > this.maxVelocityX) {
                            this.maxVelocityX = Math.min(this.maxVelocityX + (this.accelerationX * delta), this.newMaxX);
                        } else {
                            this.maxVelocityX = Math.max(this.maxVelocityX - (this.accelerationX * delta), this.newMaxX);
                        }
                    } else {
                        this.maxVelocityX = this.newMaxX;
                        this.durationX = 0;
                    }
                }

                if (this.newMaxY !== this.maxVelocityY) {
                    if (this.durationY - delta > 0) {
                        this.maxVelocityY += (this.newMaxY - this.maxVelocityY) * (delta / this.durationY);
                        this.durationY -= delta;
                    } else if (this.accelerationY) {
                        if (this.newMaxY > this.maxVelocityY) {
                            this.maxVelocityY = Math.min(this.maxVelocityY + (this.accelerationY * delta), this.newMaxY);
                        } else {
                            this.maxVelocityY = Math.max(this.maxVelocityY - (this.accelerationY * delta), this.newMaxY);
                        }
                    } else {
                        this.maxVelocityY = this.newMaxY;
                        this.durationY = 0;
                    }
                }

                acceleration.x += this.vX;
                acceleration.y += this.vY;

                // Soft-cap gravity-driven speed on the velocity axes we accelerate.
                if (this.vX && this.maxVelocityX) {
                    if ((this.vX > 0) && (velocity.x > this.maxVelocityX)) {
                        velocity.x = this.maxVelocityX;
                    } else if ((this.vX < 0) && (velocity.x < -this.maxVelocityX)) {
                        velocity.x = -this.maxVelocityX;
                    }
                }
                if (this.vY && this.maxVelocityY) {
                    if ((this.vY > 0) && (velocity.y > this.maxVelocityY)) {
                        velocity.y = this.maxVelocityY;
                    } else if ((this.vY < 0) && (velocity.y < -this.maxVelocityY)) {
                        velocity.y = -this.maxVelocityY;
                    }
                }
            }

            this.state.set('hovering', this.hovering);
            this.state.set('falling', this.falling);
            this.state.set('grounded', this.grounded || !!this.state.get('grounded'));
            this.grounded = false;
            this.falling = true;
        },

        "hit-solid": function (collisionInfo) {
            if (this.hovering) {
                return;
            }

            const
                {direction} = collisionInfo,
                dx = direction ? direction.x : collisionInfo.x,
                dy = direction ? direction.y : collisionInfo.y;

            if (((dy > 0) && (this.vY > 0)) || ((dy < 0) && (this.vY < 0))) {
                this.owner.dy = 0;
                this.falling = false;
                this.grounded = true;
            } else if (((dx < 0) && (this.vX < 0)) || ((dx > 0) && (this.vX > 0))) {
                this.owner.dx = 0;
                this.falling = false;
                this.grounded = true;
            }
        },

        "glide": function (resp = {}) {
            const
                max = resp.maxVelocity || this.maxVelocity,
                duration = resp.duration || 0,
                acceleration = resp.acceleration || 0;

            this.durationX = resp.durationX || duration;
            this.durationY = resp.durationY || duration;
            this.accelerationX = resp.accelerationX || acceleration;
            this.accelerationY = resp.accelerationY || acceleration;
            this.newMaxX = resp.maxVelocityX || max || this.maxVelocityX;
            this.newMaxY = resp.maxVelocityY || max || this.maxVelocityY;

            if (!this.durationX && !this.accelerationX) {
                this.maxVelocityX = this.newMaxX;
            }
            if (!this.durationY && !this.accelerationY) {
                this.maxVelocityY = this.newMaxY;
            }
        },

        "gravitate": function (value = {}) {
            this.vY = value.gravity || value.yGravity || 0;
            this.vX = value.xGravity || 0;
        },

        "hover": function (value) {
            this.owner.dx = 0;
            this.owner.dy = 0;
            this.hovering = !value || (value.pressed !== false);
        },

        "fall": function (value) {
            this.hovering = !!value && (value.pressed === false);
        }
    },

    methods: {
        destroy: function () {
            this.state = null;
        }
    }
});
