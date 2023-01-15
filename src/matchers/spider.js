const {weights} = require("../constants/weights");
const {health} = require("../constants/slayerHealth");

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
        return false
    }
    this.locate_phase = () => {
        return "damage"
    }
    this.match = (entity) => {
        const {mobType, dead} = entity
        if ((dead !== undefined && dead) || !mobType || !entity.attributes) return
        if (mobType !== slayerMobtype) return;
        if (!entity.attributes[`generic.maxHealth`]) return
        switch (bot.slayer.slayer_state) {
            case "kill": {
                return killState.includes(entity.attributes[`generic.maxHealth`].value)
            }
            case "boss": {
                return boss[tier - 1] === entity.attributes[`generic.maxHealth`].value
            }
        }
    }
    this.nearest = () => {
        const target = {
            cost: Infinity,
            entity: null
        }
        Object.values(bot.entities).forEach((entity) => {
            if (!this.match(entity)) return
            const {position} = entity
            entity.isVisible = bot.canSeeBlock(bot.blockAt(position.offset(0, 1, 0)))
            const initialCost = bot.entity.position.distanceTo(position)
            const yAxisAddition = Math.abs(bot.lastGroundY - position.y) > yAxisDelta ? Math.abs(bot.entity.position.y - position.y) * yAxisMultiplier : 1
            const minibossPriority = miniboss[tier - 1].includes(entity.attributes[`generic.maxHealth`]) ? minibossMultiplier : 1
            const viewMultiplier = entity.isVisible ? 1 : targetNotInViewMultiplier
            const cost = initialCost * yAxisAddition * viewMultiplier / minibossPriority
            if (cost < target.cost) {
                target.cost = cost
                target.entity = entity
            }
        })
        return target.entity
    }
}

module.exports = {
    Matcher
}
