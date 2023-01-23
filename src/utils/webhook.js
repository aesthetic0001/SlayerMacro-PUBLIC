const axios = require('axios')
const version = require("../../version.json").version

function initHook(url, uuid) {
    let hook = {
        send: () => {return}
    }
    if (url) {
        hook.send = async (title, description, img = `https://mc-heads.net/head/${uuid.replace(/-/g, '').trim()}.png`, color = `#53b2ff`) => {
            axios.post(url, {
                username: `BinMaster`,
                avatar_url: `https://cataas.com/cat?dc=${Math.floor(Date.now() / 300000)}`,
                embeds: [
                    {
                        title,
                        color: parseInt(color.replace("#", ""), 16),
                        timestamp: new Date(),
                        thumbnail: {
                            url: img
                        },
                        description,
                        footer: {
                            text: `BinMaster Slayer v${version} ${process.pkg?.entrypoint ? "public" : "dev"}`,
                            icon_url: `https://cataas.com/cat/says/binmaster-bot.sellix.io?dc=${Math.floor(Date.now() / 300000)}`
                        }
                    }
                ]
            }).catch((e) => {
                console.log(e.stack)
                console.log(`Exception while posting to webhook!`)
            })
        }
    }
    return hook
}

module.exports = {
    initHook
}
