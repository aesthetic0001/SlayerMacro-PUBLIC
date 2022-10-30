const JavaScriptObfuscator = require('javascript-obfuscator');
const fs = require("fs");

function obfuscateDirectory(path) {
    const files = fs.readdirSync(path)
    files.forEach((file) => {
        if (!file.includes(".")) {
            console.log(`Directory detected: ${path}/${file}. Scanning...`)
            return obfuscateDirectory(`${path}/${file}`)
        }
        if (!file.endsWith(".js")) return
        console.log(file)
    })
}

obfuscateDirectory(`./src`)
