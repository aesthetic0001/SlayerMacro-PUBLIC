function Zombie(bot, tier) {
    this.matcher = (entity) => {
        const {mobType, position, equipment, dead} = entity
        if ((dead !== undefined && dead) || !equipment[0] || !mobType || !bot.canSeeBlock(bot.blockAt(position.offset(0, 1.5, 0)))) return
        if (mobType !== "Zombie") return;
        if (equipment[4]) {
            // todo: distinguish between the tiers
            console.log(equipment[4])
            return false
        } else if (!(equipment[0].name === "iron_sword" || equipment[0].name === "gold_sword")) {
            return false
        }
        // crypt ghoul matcher
        return true
    }
    this.nearest = () => {
        const target = {
            cost: Infinity,
            entity: null
        }
        Object.values(bot.entities).forEach((entity) => {
            if (!this.matcher(entity)) return
            const {position} = entity
            const initialCost = bot.entity.position.distanceTo(position)
            const yAxisAddition = Math.abs(bot.lastGroundY - position.y) > 4 ? Math.abs(bot.entity.position.y - position.y) * 12 : 1
            const cost = initialCost * yAxisAddition
            if (cost < target.cost) {
                target.cost = cost
                target.entity = entity
            }
        })
        return target
    }
}

module.exports = {
    Zombie
}
