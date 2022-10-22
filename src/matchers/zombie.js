const {health} = require("../constants/slayerHealth");

function Matcher(bot, tier) {
    const {spawn, miniboss, boss} = health[bot.config.slayer]
    // todo: add custom weights
    const killState = [...miniboss, ...spawn]
    this.match = (entity) => {
        const {mobType, position, equipment, dead} = entity
        if ((dead !== undefined && dead) || !equipment[0] || !mobType || !entity.attributes || !bot.canSeeBlock(bot.blockAt(position.offset(0, 1.5, 0)))) return
        if (mobType !== "Zombie") return;
        if (entity.attributes[`generic.maxHealth`]) return
        switch (bot.slayer.slayer_state) {
            case "kill": {
                return killState.includes(entity.attributes[`generic.maxHealth`].value)
            }
            case "boss": {
                return boss[tier - 1] === entity.attributes[`generic.maxHealth`].value
            }
        }
        return true
    }
    this.nearest = () => {
        const target = {
            cost: Infinity,
            entity: null
        }
        Object.values(bot.entities).forEach((entity) => {
            if (!this.match(entity)) return
            const {position} = entity
            const initialCost = bot.entity.position.distanceTo(position)
            const yAxisAddition = Math.abs(bot.lastGroundY - position.y) > 4 ? Math.abs(bot.entity.position.y - position.y) * 12 : 1
            const minibossPriority = miniboss.includes(entity.attributes[`generic.maxHealth`]) ? 6 : 0
            const cost = initialCost * yAxisAddition / minibossPriority
            if (cost < target.cost) {
                target.cost = cost
                target.entity = entity
            }
        })
        return target
    }
}

module.exports = {
    Matcher
}
