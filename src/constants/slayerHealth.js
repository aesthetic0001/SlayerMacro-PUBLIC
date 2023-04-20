const initialHealth = {
    zombie: {
        spawn: [2000, 45000],
        miniboss: [[], [], [24000], [90000, 360000], [600000, 2400000]],
        boss: [500, 20000, 400000, 1500000, 10000000]
    },
    wolf: {
        spawn: [6000, 7000, 31150],
        miniboss: [[], [], [45000], [120000, 480000]],
        boss: [2000, 40000, 750000, 2000000]
    },
    spider: {
        spawn: [750, 800, 900, 1000, 1150, 1450, 1400, 1200, 1500],
        miniboss: [[], [], [45000], [144000, 576000]],
        boss: [750, 30000, 900000, 2400000]
    },
    enderman: {
        spawn: [750000, 8000000],
        miniboss: [[], [], [8400000], [8400000, 17500000, 52500000]],
        boss: [300000, 12000000, 50000000, 210000000]
    }
}

const health = {...initialHealth}

Object.keys(health).forEach((mob) => {
    const newHealth = new Set(health[mob].spawn)
    const newMiniboss = new Set(health[mob].miniboss)
    const newBoss = new Set(health[mob].boss)
    health[mob].spawn.forEach((originalHealth) => {
        // offset by 2x and 3x for derpy
        newHealth.add(originalHealth * 2)
        newHealth.add(originalHealth * 3)
    })
    health[mob].miniboss.forEach((originalHealth) => {
        // offset by 2x and 3x for derpy
        newMiniboss.add(originalHealth * 2)
    })
    health[mob].boss.forEach((originalHealth) => {
        // offset by 2x and 3x for derpy
        newBoss.add(originalHealth * 2)
    })
    health[mob].spawn = [...newHealth]
    health[mob].miniboss = [...newMiniboss]
    health[mob].boss = [...newBoss]
})

module.exports = {
    health
}
