const JavaScriptObfuscator = require('javascript-obfuscator');
const fs = require("fs");

const obfuscationSettings = {
    optionsPreset: 'high-obfuscation',
    target: "node",
    disableConsoleOutput: false,
    debugProtection: false,
    debugProtectionInterval: 0,
    selfDefending: true
}

function obfuscateDirectory(path) {
    const files = fs.readdirSync(path)
    fs.mkdirSync("./obf/src", {recursive: true})
    const maindotjs = fs.readFileSync(`./main.js`).toString()
    fs.writeFileSync(`./obf/main.js`, JavaScriptObfuscator.obfuscate(maindotjs, obfuscationSettings).getObfuscatedCode())
    files.forEach((file) => {
        if (!file.includes(".")) {
            fs.mkdirSync(`./obf${path.replace(".", "")}/${file}`)
            console.log(`Directory detected: ${path}/${file}. Scanning...`)
            return obfuscateDirectory(`${path}/${file}`)
        }
        if (!file.endsWith(".js")) return
        const code = fs.readFileSync(`${path}/${file}`).toString()
        fs.writeFileSync(`./obf${path.replace(".", "")}/${file}`, JavaScriptObfuscator.obfuscate(code, obfuscationSettings).getObfuscatedCode())
    })
}

obfuscateDirectory(`./src`)
fs.copyFileSync('./version.json', './obf/version.json')
