const Item = require('prismarine-item')("1.8.9")
const {RaycastIterator} = require('prismarine-world').iterators
const {Vec3} = require("vec3");
let fotAvailable = true

function inject(bot) {
    function trueDistance(bot, startPos = bot.entity.position, targetPos, height = 1.8, width = 0.3) {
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

    bot.rightClick = () => {
        if (fotAvailable) {
            fotAvailable = false
            setTimeout(() => {
                fotAvailable = true
            }, 2000)
            bot._client.write('block_place', {
                location: new Vec3(-1, -1, -1),
                direction: -1,
                heldItem: Item.toNotch(bot.heldItem),
                cursorX: 0,
                cursorY: 0,
                cursorZ: 0
            })
        } else {
            bot.attackAtCursor()
        }
    }

    bot.entityAtCursor = (maxDistance = 3.8) => {
        // todo: allow configuration
        // const block = bot.blockAtCursor(maxDistance)
        // maxDistance = block?.intersect.distanceTo(bot.entity.position) ?? maxDistance

        const entities = Object.values(bot.entities)
            .filter(entity => entity.type !== 'object' && entity.username !== bot.username && entity.position.distanceTo(bot.entity.position) <= maxDistance)

        const dir = new Vec3(-Math.sin(bot.entity.yaw) * Math.cos(bot.entity.pitch), Math.sin(bot.entity.pitch), -Math.cos(bot.entity.yaw) * Math.cos(bot.entity.pitch))
        const iterator = new RaycastIterator(bot.entity.position.offset(0, bot.entity.height, 0), dir.normalize(), maxDistance)

        let targetEntity = null
        let targetDist = maxDistance

        for (let i = 0; i < entities.length; i++) {
            const entity = entities[i]
            const w = entity.width / 2

            const shapes = [[-w, 0, -w, w, entity.height + (entity.type === 'player' ? 0.18 : 0), w]]
            const intersect = iterator.intersect(shapes, entity.position)
            if (intersect) {
                const entityDir = entity.position.minus(bot.entity.position) // Can be combined into 1 line
                const sign = Math.sign(entityDir.dot(dir))
                if (sign !== -1) {
                    const dist = trueDistance(bot, bot.entity.position, entity.position, entity.height + (entity.type === 'player' ? 0.18 : 0), w)
                    if (dist < targetDist) {
                        targetEntity = entity
                        targetDist = dist
                    }
                }
            }
        }
        return targetEntity
    }

    bot.attackAtCursor = () => {
        const entityAtCursor = bot.entityAtCursor()
        if (entityAtCursor) bot.attack(entityAtCursor)
        else bot.swingArm('left')
    }

    bot.on('physicsTick', () => {
        if (bot.slayer.lobby_state !== "await_start") return
        if (bot.target) {
            switch (bot.slayer.slayer_state) {
                case "kill": {
                    // todo: swap to main weapon if it is miniboss
                    bot.setQuickBarSlot(bot.config.slayer_config.fot_slot - 1)
                    if (bot.entity.position.distanceTo(bot.target.position) <= 20 && bot.entityAtCursor(20)) {
                        bot.rightClick()
                    }
                    break;
                }
                case "boss": {
                    // todo: support right click mode
                    bot.setQuickBarSlot(bot.config.slayer_config.main_weapon - 1)
                    bot.attackAtCursor()
                    break;
                }
            }
        }
    })
}

module.exports = {
    inject
}
