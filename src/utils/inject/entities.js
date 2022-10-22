function inject(bot) {
    bot.on('entityDead', (entity) => {
        entity.dead = true
        delete bot.entities[entity.id]
    })

    bot.on('entityGone', (entity) => {
        entity.dead = true
        delete bot.entities[entity.id]
    })
}

module.exports = {
    inject
}
