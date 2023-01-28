const {weights} = require("../constants/weights");
const {health} = require("../constants/slayerHealth");
const {Vec3} = require("vec3");

function Matcher(bot) {
    // console.log(bot.config)
    const {slayer, tier} = bot.config
    const {spawn, miniboss, boss} = health[slayer]
    const {yAxisDelta, yAxisMultiplier, targetNotInViewMultiplier} = weights[slayer]
    const {minibossMultiplier} = weights.global
    const slayerMobtype = slayer.charAt(0).toUpperCase() + slayer.slice(1)
    if (!bot.config.only_kill_own_boss) miniboss[tier - 1].push(boss[tier - 1])
    const killState = [...miniboss[tier - 1], ...spawn]
    this.locate_boss_nametag = () => {
        for (const entity of Object.values(bot.entities)) {
            if (entity.name === "ArmorStand") {
                if (!entity.metadata[2]) continue
                if (entity.metadata[2].startsWith(`§eSpawned by:`) && entity.metadata[2].endsWith(bot.config.carrier_mode.enabled ? bot.config.carrier_mode.carry_ign : (bot.config.nicked_ign ? bot.config.nicked_ign : bot._client.username))) return entity.position
            }
        }
    }
    this.locate_phase = () => {
        const nametag = this.locate_boss_nametag()
        if (!nametag) return "damage"
        if (bot.target.vehicle) {
            return "laser"
        }
        for (const entity of Object.values(bot.entities)) {
            if (nametag.distanceTo(entity.position) >= 3) continue
            if (entity.name === "ArmorStand") {
                if (!entity.metadata[2]) continue
                if (entity.metadata[2].includes(`Hits`)) return "hits"
            }
        }
        return "damage"
    }

    this.match = (entity) => {
        const {mobType, dead} = entity
        if ((dead !== undefined && dead) || !mobType || !entity.attributes) return
        if (mobType !== slayerMobtype) return;
        if (!entity.attributes[`generic.maxHealth`]) return
        switch (bot.slayer.slayer_state) {
            case "kill": {
                if (entity.position.distanceTo(new Vec3(-587, 12, -309)) <= 25 && Math.abs(entity.position.y - 12) <= 5) return false;
                return killState.includes(entity.attributes[`generic.maxHealth`].value)
            }
            case "boss": {
                return boss[tier - 1] === entity.attributes[`generic.maxHealth`].value
            }
        }
    }
    this.nearest = () => {
        let startPos = new Vec3(bot.entity.position.x, bot.lastGroundY, bot.entity.position.z)
        const target = {
            cost: Infinity,
            entity: null
        }
        if (bot.slayer.slayer_state === "boss") {
            startPos = this.locate_boss_nametag()
            if (!startPos) startPos = new Vec3(bot.entity.position.x, bot.lastGroundY, bot.entity.position.z)
        }
        Object.values(bot.entities).forEach((entity) => {
                if (!this.match(entity)) return
                const {position} = entity
                if (bot.slayer.slayer_state === "boss") {
                    if (startPos.equals(new Vec3(bot.entity.position.x, bot.lastGroundY, bot.entity.position.z))) {
                        if (position.distanceTo(startPos) > 20) return
                    }
                    entity.isVisible = bot.canSeeBlock(bot.blockAt(position.offset(0, 1, 0))) || bot.canSeeBlock(bot.blockAt(position.offset(0, 2, 0)))
                    const cost = startPos.distanceTo(position)
                    if (cost < target.cost) {
                        target.cost = cost
                        target.entity = entity
                    }
                } else {
                    entity.isVisible = bot.canSeeBlock(bot.blockAt(position.offset(0, 1, 0))) || bot.canSeeBlock(bot.blockAt(position.offset(0, 2, 0)))
                    const initialCost = startPos.distanceTo(position)
                    const yAxisAddition = Math.abs(bot.lastGroundY - position.y) > yAxisDelta ? Math.abs(startPos.y - position.y) * yAxisMultiplier : 1
                    const minibossPriority = miniboss[tier - 1].includes(entity.attributes[`generic.maxHealth`]) ? minibossMultiplier : 1
                    const viewMultiplier = entity.isVisible ? 1 : targetNotInViewMultiplier
                    const cost = initialCost * yAxisAddition * viewMultiplier / minibossPriority
                    console.log(`cost for position ${position} is ${cost}, initial cost is ${initialCost}, yAxisAddition is ${yAxisAddition}, viewMultiplier is ${viewMultiplier}, minibossPriority is ${minibossPriority}`)
                    if (cost < target.cost) {
                        target.cost = cost
                        target.entity = entity
                    }
                }
            }
        )
        return target.entity
    }
}

module.exports = {
    Matcher
}
