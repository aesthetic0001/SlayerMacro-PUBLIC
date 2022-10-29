const fs = require('fs')

;(async () => {
    const files = fs.readdirSync(`./obf`)
    files.forEach((dir) => {
        if (dir.endsWith(".js")) {
            return fs.renameSync(`./obf/${dir}`, `./obf/${dir.replace('-obfuscated', '')}`)
        }
        const dirFiles = fs.readdirSync(`./obf/${dir}`)
        dirFiles.forEach((file) => {
            if (!file.endsWith(".js")) return;
            const debofedName = file.replace('-obfuscated', '')
            fs.renameSync(`./obf/src/${dir}/${file}`, `./obf/${dir}/${debofedName}`)
        })
    });
    fs.copyFileSync('./version.json', './obf/version.json')
})()
