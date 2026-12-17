import Vector from '../Vector.js';
import createComponentClass from '../factory.js';

export default createComponentClass(/** @lends platypus.components.AIChaser.prototype */{
    
    id: 'AIChaser',
    
    properties: {
        /**
         * When true, chase contributes to acceleration instead of setting velocity.
         *
         * @property accelerate
         * @type boolean
         * @default false
         */
        accelerate: false,
        
        /**
         * Whether the entity is in a chasing state.
         *
         * @property chasing
         * @type boolean
         * @default true
         */
        chasing: true
    },
    
    publicProperties: {
        /**
         * Chase speed in world units per millisecond (`entity.speed`).
         *
         * @property speed
         * @type number
         * @default 0.3
         */
        speed: 0.3
    },
    
    /**
     * Simple chase AI that writes `owner.velocity` (or acceleration) toward a target.
     * Pair with [Mover](platypus.components.Mover.html).
     *
     * @memberof platypus.components
     * @uses platypus.Component
     * @constructs
     */
    initialize: function () {
        this.target = this.owner.target || null;
        this.offset = Vector.setUp(0, 0);
        this.state = this.owner.state;
        this.state.set('chasing', false);

        Vector.assign(this.owner, 'velocity', 'dx', 'dy', 'dz');
        Vector.assign(this.owner, 'acceleration', 'ax', 'ay', 'az');
    },

    events: {
        "handle-ai": function () {
            let c = false;

            if (this.target && this.chasing) {
                const
                    v = Vector.setUp(this.offset).add(this.target.position).subtractVector(this.owner.position),
                    m = v.magnitude(2);

                if (m) {
                    c = true;
                    v.normalize().multiply(this.speed);
                    if (this.accelerate) {
                        this.owner.acceleration.add(v);
                    } else {
                        this.owner.velocity.x = v.x;
                        this.owner.velocity.y = v.y;
                    }
                }

                v.recycle();
            }
            
            if (c !== this.state.get('chasing')) {
                this.state.set('chasing', c);
                this.owner.triggerEvent('chase', c);
            }
        },
        
        "set-target": function (entity) {
            this.target = entity;
            this.offset.x = 0;
            this.offset.y = 0;
        },
        
        "set-target-offset": function (offset) {
            this.offset.x = offset.x;
            this.offset.y = offset.y;
        },
        
        "start-chasing": function (entity) {
            if (entity) {
                this.target = entity;
            }
            this.chasing = true;
        },
        
        "stop-chasing": function () {
            this.chasing = false;
        }
    },
    
    methods: {
        destroy: function () {
            this.target = null;
            this.offset.recycle();
            this.state = null;
        }
    }
});
