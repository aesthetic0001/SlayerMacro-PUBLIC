const {readJSON} = require("./src/utils/readJSON");
const config = readJSON(`config.json`)
const detectionMessages = readJSON(`detectionMessages.json`)
const readline = require('readline-sync');
const mineflayer = require('mineflayer')
const {initRPC} = require("./src/utils/rpc");
const {commands} = require("./src/constants/islands");
const {names} = require("./src/constants/islands");
const {sleep} = require("./src/utils/time");
const {locraw} = require("./src/constants/regex");
const {injector} = require("./src/utils/inject/loader");
const {Matcher} = require(`./src/matchers/${config.slayer}`)
const {GoalNear, GoalNearXZ} = require('mineflayer-pathfinder').goals
const {speed_multiplier, slayer, antikb, logger, p_viewer} = config
const axios = require('axios')
const crypto = require('crypto')
const {initHook} = require("./src/utils/webhook");
const {Worker} = require("worker_threads");
const path = require("path");
const {configureLogger, LogData} = require("./src/utils/log");
const mineflayerViewer = require('prismarine-viewer').mineflayer
let funnyInterval = null

if (!process.pkg?.entrypoint) {
    require('dotenv').config()
    const {AUTH_KEY, WEBHOOK, NICKED_IGN} = process.env
    config.auth_key = AUTH_KEY
    config.webhook_url = WEBHOOK
    config.nicked_ign = NICKED_IGN
}

const utilityWorker = new Worker(path.join(__dirname, 'src/threads/utilityThread.js'))

async function main() {
    initRPC()
    const key = config.auth_key
    const public_key = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCzf9AtTOSQmXq9Tj4L2wAYBKAr
Wr7JhM0CZzqaV5sAv0TpInWQIwkXMf4xyz3oXT0wnogpRrWzODsEToaAYNOmkm+r
8GfwR+N2noCZhv7fmL4cT6cM6jY8oN0jLuK0RGH434X4QYyZB6gccIEFlNxc/Txg
x8YIykDT/X5IMYffIwIDAQAB
-----END PUBLIC KEY-----`

    console.log(`Checking if you have an ign set...`)

    const hwidReq = await axios.post('https://aesthetic-apis.herokuapp.com/hwid/', {
        key,
        service: `slayer`
    }).catch((e) => {
        console.log(`request failed`)
        console.log(e.response.data)
        process.exit(0)
    })
    if (!hwidReq.data.data) {
        const ign = readline.question("no ign detected, please type yours!\n");
        await axios.post('https://aesthetic-apis.herokuapp.com/setign/', {key, hwid: ign}).catch((e) => {
            console.log(`request failed`)
            console.log(e.response.data)
            process.exit(0)
        })
    }

    console.log(`Logging into minecraft...`)

    const bot = mineflayer.createBot({
        username: "aesthetic0001",
        auth: 'microsoft',
        version: "1.8.9",
        host: 'mc.hypixel.net',
        viewDistance: "far",
        profilesFolder: "./cache"
    })

    if (p_viewer.enabled) {
        mineflayerViewer(bot, { port: p_viewer.port, firstPerson: p_viewer.firstPerson, viewDistance: p_viewer.viewDistance })
        bot.on('path_update', (r) => {
            const path = [bot.entity.position.offset(0, 0.5, 0)]
            for (const node of r.path) {
                path.push({ x: node.x, y: node.y + 0.5, z: node.z })
            }
            bot.viewer.drawLine('path', path, 0xff00ff)
        })
        let queuedTicks = 0
        bot.on('physicTick', () => {
            queuedTicks++
            if (queuedTicks < 3) return
            queuedTicks = 0
            if (bot.target) {
                bot.viewer.drawLine('target', [bot.target.position, bot.target.position.offset(0, 5, 0)], 0xff0000)
            } else {
                bot.viewer.erase('target')
            }
        })
    } else {
        bot.viewer = {}
        bot.viewer.drawLine = () => {}
        bot.viewer.erase = () => {}
        bot.viewer.close = () => {}
    }

    bot.webhook = initHook(config.webhook_url, bot._client.uuid)

    process.on("uncaughtException", async (exception) => {
        if (exception.toString().includes("GoalChanged")) return
        if (exception.toString().includes("profile")) {
            console.log(`XBOX Login Error. Restarting process`)
            return main()
        }
        console.log(exception.stack)
    })

    bot.detectionMessages = detectionMessages

    bot.addChatPattern('locraw', locraw, {parse: true})

    bot.slayer = {
        lobby_state: "not_in_skyblock",
        slayer_state: "kill",
        last_slayer_complete: Date.now(),
        last_boss: Date.now()
    }

    bot.authSuccessful = false

    const configClone = Object.assign({}, config)
    delete configClone.slayer_configs
    bot.config = {
        ...configClone, slayer_config: config.slayer_configs[slayer]
    }

    bot.matcher = new Matcher(bot)
    if (antikb) {
        bot.customHorizontalVelocity = 0
    }

    bot.on('spawn', async () => {
        bot.slayer.lobby_state = `await_locraw`
        await sleep(2500)
        bot.chat('/locraw')
    })

    bot.once('login', async () => {
        console.log(`Logged in!`)
        const {accessToken} = bot._client.session
        const selectedProfile = bot._client.session.selectedProfile.id

        const authReq = await axios.post('https://aesthetic-apis.herokuapp.com/auth/v2', {
            key,
            service: `slayer`,
            accessToken,
            selectedProfile,
            username: bot._client.username.toLowerCase()
        }).catch((e) => {
            console.log(`auth failed`)
            console.log(e.response.data)
            process.exit(0)
        })
        const {success, assertion} = authReq.data
        if (!success) return console.log(`failed to auth - servers off or ratelimit`)
        const verifier = crypto.createVerify('sha256');
        verifier.update(`success-${bot._client.username.toLowerCase()}-slayer-${key}-${Math.floor(Date.now() / 30000)}`);
        verifier.end();
        const verified = verifier.verify(public_key, Buffer.from(assertion, 'hex'))
        bot.authSuccessful = verified
        if (!verified) {
            console.log(`Auth unsuccessful`)
            return process.exit(0)
        }
        if (!funnyInterval) {
            funnyInterval = setInterval(async () => {
                const authReq = await axios.post('https://aesthetic-apis.herokuapp.com/auth/v2', {
                    key,
                    service: `slayer`,
                    accessToken,
                    selectedProfile,
                    username: bot._client.username.toLowerCase()
                }).catch((e) => {
                    console.log(`auth failed`)
                    console.log(e.response.data)
                    process.exit(0)
                })
                const {success, assertion} = authReq.data
                if (!success) return console.log(`failed to auth - servers off or ratelimit`)
                const verifier = crypto.createVerify('sha256');
                verifier.update(`success-${bot._client.username.toLowerCase()}-slayer-${key}-${Math.floor(Date.now() / 30000)}`);
                verifier.end();
                const verified = verifier.verify(public_key, Buffer.from(assertion, 'hex'))
                bot.authSuccessful = verified
                if (!verified) {
                    return process.exit(0)
                }
            }, 600000)
        }
        bot.on("physicsTick", () => {
            if (!bot.authSuccessful) {
                return process.exit(0)
            }
        })
    })

    bot.once('login', async () => {
        await injector(bot)
        logger.prefix = `\x1b[36m${logger.prefix.replaceAll("%USERNAME%", bot._client.username)}\x1b[0m`
        logger.thread = utilityWorker
        configureLogger(logger)
        bot.webhook.send(`Logged in as ${bot._client.username}`)
    })

    bot.on('message', (msg, position) => {
        if (position === "game_info") return
        if (msg.toString().startsWith("✆") && msg.toString().endsWith("[OPEN MENU]")) {
            console.log(`Detected Maddox callback: ${msg.extra[msg.extra.length - 1].clickEvent.value}`)
            bot.chat(msg.extra[msg.extra.length - 1].clickEvent.value)
        }
        console.log(new LogData(msg.toAnsi(), "info", 'chat'))
    })

    bot.on('messagestr', async (message) => {
        if (message.trim() === "SLAYER QUEST COMPLETE!") {
            bot.webhook.send(`Boss Complete`, `The boss has been spawned and killed in \`${((Date.now() - bot.slayer.last_slayer_complete) / 1000).toFixed(2)}\`s`, "", "#38e1c6")
            console.log(`${((Date.now() - bot.slayer.last_slayer_complete) / 1000).toFixed(2)}s to complete this boss. Picking up drops`)
            bot.slayer.last_slayer_complete = Date.now()
            bot.slayer.slayer_state = "picking_up"
            bot.slayer.lobby_state = "await_pickup"
            bot.pickingUp = true
            if (!bot.lastTargetPosition) return console.log("No last target position... weird!")
            console.log(`Going to ${bot.lastTargetPosition}`)
            await bot.pathfinder.goto(new GoalNearXZ(bot.lastTargetPosition.x, bot.lastTargetPosition.z, 1))
            await sleep(1000)
            console.log(`Pickup complete`)
            bot.slayer.lobby_state = "await_start"
            bot.pickingUp = false
            setTimeout(() => {
                if (!bot.pickingUp) return
                console.log(`Pickup timeout`)
                bot.slayer.lobby_state = "await_start"
                bot.pickingUp = false
            }, 10000)
        }
        if (message.trim() === "SLAYER QUEST FAILED!") {
            bot.webhook.send(`Boss Failed`, `The quest was incomplete`, "", "#e13857")
        }
        if (message.trim() === "SLAYER QUEST FAILED!" || message.trim().startsWith("☠ You")) {
            bot.clearControlStates()
            bot.pathfinder.setGoal(null)
            bot.slayer.last_slayer_complete = Date.now()
            bot.slayer.slayer_state = "await_further_action"
            await sleep(2500)
            bot.pathfinder.setGoal(null)
            bot.clearControlStates()
            bot.slayer.lobby_state = "await_warp_back"
        }
    })

    bot.pickingUp = false

    bot.on('kicked', async (reason) => {
        const ChatMessage = require('prismarine-chat')('1.8.9')
        const kickmsg = new ChatMessage(JSON.parse(reason))
        bot.webhook.send(`Bot Disconnected`, `The bot was kicked for ${kickmsg.toString()}`, "", "#e8ca1d")
        console.log(`Kicked for ${kickmsg.toAnsi()}`)
    })

    bot.on('end', async () => {
        console.log(`Bot disconnected`)
        bot.webhook.send(`Bot Died`, `The bot process has terminated`, "", "#e8ca1d")
        process.exit(0)
        // bot.viewer.close()
        // bot.end()
        // bot.removeAllListeners()
        // bot._client.removeAllListeners()
        // clearInterval(bot.deadInterval)
        // await sleep(5000)
        // main()
    })

    bot.on('physicsTick', async () => {
        bot.entity.effects['1'] = {}
        bot.entity.effects['1'].amplifier = speed_multiplier
        bot.entity.effects['1'].duration = Infinity
        bot.entity.effects['1'].id = 1
        if (bot.slayer.lobby_state === "await_warp_back") {
            bot.slayer.lobby_state = "warping_back"
            bot.chat(commands[slayer])
            await sleep(5000)
            if (slayer === "spider") {
                await bot.pathfinder.goto(new GoalNear(-323, 78, -238, 3))
            }
            bot.slayer.lobby_state = `await_start`
        }
    })

    if (config.debug.rigorous_debug) {
        setInterval(() => {
            console.log(`[Debug] Lobby State: ${bot.slayer.lobby_state} | Slayer State: ${bot.slayer.slayer_state} | Closest Target Position: ${bot.target ? bot.target.position : "None"} | Last Target Position: ${bot.lastTargetPosition ? bot.lastTargetPosition : "None"}`)
        }, 100)
    }

    bot.on('chat:locraw', async (match) => {
        const server = match[0][0]
        console.log(`In server ${server}`)
        switch (server) {
            case "limbo": {
                bot.webhook.send(`Bot Limboed`, `The bot process was limboed`, "", "#e8ca1d")
                bot.emit(`restart`)
                break;
            }
            // where we aren't in skyblock
            default: {
                const gametype = match[0][2]
                console.log(`Currently in ${gametype} lobby`)
                switch (gametype) {
                    case "SKYBLOCK": {
                        const mode = match[0][4]
                        console.log(`In mode ${mode}`)
                        console.log(`Warping to ${commands[slayer]}`)
                        bot.chat(commands[slayer])
                        if (mode !== names[slayer]) {
                            bot.slayer.lobby_state = `in_skyblock`
                        } else {
                            console.log(`Starting macro`)
                            await sleep(5000)
                            if (!process.pkg?.entrypoint || bot.config.debug.party_ign) bot.chat('/p warp')
                            if (slayer === "spider") {
                                await bot.pathfinder.goto(new GoalNear(-323, 78, -238, 3))
                            }
                            bot.slayer.lobby_state = `await_start`
                        }
                        break;
                    }
                    default: {
                        bot.slayer.lobby_state = `not_in_skyblock`
                        console.log(`Going to skyblock`)
                        await sleep(5000)
                        bot.chat('/play sb')
                        if (!process.pkg?.entrypoint || bot.config.debug.party_ign) bot.chat(`/p ${bot.config.debug.party_ign ?? "t3rn"}`)
                        break;
                    }
                }
                break;
            }
        }
    })

    bot.once('restart', async () => {
        console.log(`bot restarting`)
        process.exit(0)
        // bot.viewer.close()
        // bot.end()
        // bot.removeAllListeners()
        // bot._client.removeAllListeners()
        // clearInterval(bot.deadInterval)
        // await sleep(5000)
        // main()
    })
}

main()
