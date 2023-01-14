const {heights} = require("../../constants/lookHeights");
const Item = require('prismarine-item')("1.8.9")
const {RaycastIterator} = require('prismarine-world').iterators
const {Vec3} = require("vec3");
let toggled = false
let fotAvailable = true

function inject(bot) {
    function trueDistance(bot, startPos = bot.entity.position, targetPos, height, width = 0.3) {
        const {x, y, z} = startPos.offset(0, 1.62, 0)
        const aabb = bot.getEntityAABB({
            position: targetPos,
            height: height,
            width: width
        });
        let dx = Math.max(aabb.minX - x, 0, x - aabb.maxX);
        let dy = Math.max(aabb.minY - y, 0, y - aabb.maxY);
        let dz = Math.max(aabb.minZ - z, 0, z - aabb.maxZ);
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }


    bot.fotAttack = () => {
        if (fotAvailable && bot.config.slayer_config.fot_equivalent_slot) {
            fotAvailable = false
            setTimeout(() => {
                fotAvailable = true
            }, bot.config.slayer_config.fot_delay)
            bot.silentUse(bot.config.slayer_config.fot_equivalent_slot - 1)
        } else {
            bot.attackAtCursor("left")
        }
    }

    bot.rightClick = () => {
        bot._client.write('block_place', {
            location: new Vec3(-1, -1, -1),
            direction: -1,
            heldItem: Item.toNotch(bot.heldItem),
            cursorX: 0,
            cursorY: 0,
            cursorZ: 0
        })
    }

    bot.entityAtCursor = (maxDistance = 3.8) => {
        const entities = Object.values(bot.entities)
            .filter(entity => entity.position.distanceTo(bot.entity.position) <= maxDistance ? bot.matcher.match(entity) : false)

        const dir = new Vec3(-Math.sin(bot.entity.yaw) * Math.cos(bot.entity.pitch), Math.sin(bot.entity.pitch), -Math.cos(bot.entity.yaw) * Math.cos(bot.entity.pitch))
        const iterator = new RaycastIterator(bot.entity.position.offset(0, bot.entity.height, 0), dir.normalize(), maxDistance)

        let targetEntity = null
        let targetDist = maxDistance

        for (let i = 0; i < entities.length; i++) {
            const entity = entities[i]
            const w = entity.width / 2

            const shapes = [[-w, 0, -w, w, heights[bot.config.slayer], w]]
            const intersect = iterator.intersect(shapes, entity.position)
            if (intersect) {
                const entityDir = entity.position.minus(bot.entity.position) // Can be combined into 1 line
                const sign = Math.sign(entityDir.dot(dir))
                if (sign !== -1) {
                    const dist = trueDistance(bot, bot.entity.position, entity.position, bot.config.slayer === "enderman" ? entity.height : heights[bot.config.slayer], w)
                    if (dist < targetDist) {
                        targetEntity = entity
                        targetDist = dist
                    }
                }
            }
        }
        return targetEntity
    }

    bot.attackAtCursor = (main_weapon_click) => {
        const entityAtCursor = bot.entityAtCursor()
        if (!entityAtCursor && main_weapon_click === "left") return bot.swingArm('left')
        switch (main_weapon_click) {
            case "left": {
                bot.attack(entityAtCursor)
                break;
            }
            case "right": {
                bot.lookAt(bot.entity.position.offset(0, -1, 0))
                bot.rightClick()
                break;
            }
        }
    }

    bot.aura = (toggle = !toggled) => {
        toggled = toggle
    }

    bot.on('physicsTick', () => {
        if (!toggled) return console.log(`[DEBUG] AURA DISABLED`)
        if (!bot.target) {
            if (bot.config.debug.rigorous_debug) console.log(`[DEBUG] NO MOB TO ATTACK (AURA)`)
        }
        if (bot.target) {
            if (bot.config.debug.rigorous_debug) console.log(`[DEBUG] ${bot.slayer.slayer_state} (AURA STATE)`)
            switch (bot.slayer.slayer_state) {
                case "kill": {
                    if (bot.config.debug.rigorous_debug) console.log(`[DEBUG] TRYING TO ATTACK MOB`)
                    bot.setQuickBarSlot(bot.config.slayer_config.main_weapon - 1)
                    if (bot.entity.position.distanceTo(bot.target.position) <= 20 && bot.entityAtCursor(20)) {
                        if (bot.config.debug.rigorous_debug) console.log(`[DEBUG] ATTACKING MOB`)
                        bot.fotAttack()
                    }
                    break;
                }
                case "boss": {
                    bot.setQuickBarSlot(bot.config.slayer_config.main_weapon - 1)
                    bot.attackAtCursor(bot.config.slayer_config.main_weapon_click)
                    break;
                }
            }
        }
    })
}

module.exports = {
    inject
}
