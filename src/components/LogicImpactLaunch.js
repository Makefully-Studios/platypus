/* global platypus */
import Vector from '../Vector.js';
import createComponentClass from '../factory.js';

export default (function () {
    return createComponentClass(/** @lends platypus.components.LogicImpactLaunch.prototype */{
        id: 'LogicImpactLaunch',
        
        properties: {
            /**
             * Acceleration in X entity should have in world units while being launched.
             *
             * @property accelerationX
             * @type number
             * @default -0.3
             */
            accelerationX: -0.3,

            /**
             * Acceleration in Y entity should have in world units while being launched.
             *
             * @property accelerationY
             * @type number
             * @default -0.8
             */
            accelerationY: -0.8,

            /**
             * Whether X acceleration should flip according to the direction of the collision.
             *
             * @property flipX
             * @type boolean
             * @default true
             */
            flipX: true,

            /**
             * Whether Y acceleration should flip according to the direction of the collision.
             *
             * @property flipY
             * @type boolean
             * @default false
             */
            flipY: false,

            /**
             * This sets the state of the entity while it's being launched. Defaults to "stunned".
             *
             * @property state
             * @type string
             * @default "stunned"
             */
            state: "stunned"
        },
        
        /**
         * This component will cause the entity to move in a certain direction on colliding with another entity.
         *
         * @memberof platypus.components
         * @uses platypus.Component
         * @constructs
         * @listens platypus.Entity#component-added
         * @listens platypus.Entity#handle-logic
         * @listens platypus.Entity#hit-solid
         * @listens platypus.Entity#impact-launch
         */
        initialize: function () {
            // `state` is also the entity StateMap; keep the stun flag name separately.
            this.stunState = this.state || "stunned";
            
            this.flipX = this.flipX ? -1 : 1;
            this.flipY = this.flipY ? -1 : 1;

            this.justJumped = false;
            this.stunned = false;
            this.direction = null;
            this.vector = Vector.setUp();
            
            this.state = this.owner.state;
            this.state.set('impact', false);
            this.state.set(this.stunState, false);
        },
        
        events: {
            "component-added": function (component) {
                if (this.direction) {
                    return;
                }

                // Attach when this component or Mover lands — entity order varies.
                if (component !== this && component.type !== 'Mover') {
                    return;
                }

                this.attachMover(component === this);
            },

            "handle-logic": function () {
                this.state.set('impact', this.justJumped);
                this.state.set(this.stunState, this.stunned);

                if (!this.justJumped) {
                    return;
                }

                if (this.direction) {
                    this.direction.setVector(this.vector);
                    this.stunned = true;
                }
                this.justJumped = false;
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
                if (this.stunned && this.direction && collisionInfo.y > 0) {
                    this.direction.x = 0;
                    this.direction.y = 0;
                    this.stunned = false;
                }
            }
        },
        
        methods: {
            attachMover: function (warnIfMissing) {
                if (!this.owner.addMover) {
                    if (warnIfMissing) {
                        platypus.debug.warn('The "LogicImpactLaunch" component requires a "Mover" component to function correctly.');
                    }
                    return;
                }

                this.direction = this.owner.addMover({
                    velocity: [0, 0, 0],
                    orient: false
                }).velocity;
            },

            destroy: function () {
                this.vector?.recycle();
                this.vector = null;
                this.direction = null;
                this.state = null;
            }
        }
    });
}());
