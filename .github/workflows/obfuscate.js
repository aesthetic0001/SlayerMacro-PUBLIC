const JavaScriptObfuscator = require('javascript-obfuscator');
const fs = require("fs");

const strongObf = {
    compact: true,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 1,
    deadCodeInjection: true,
    deadCodeInjectionThreshold: 1,
    debugProtection: false,
    debugProtectionInterval: 0,
    disableConsoleOutput: false,
    identifierNamesGenerator: 'hexadecimal',
    log: false,
    numbersToExpressions: false,
    renameGlobals: false,
    selfDefending: true,
    simplify: true,
    splitStrings: false,
    stringArray: true,
    stringArrayCallsTransform: true,
    stringArrayCallsTransformThreshold: 1,
    stringArrayIndexShift: true,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayWrappersCount: 5,
    stringArrayWrappersChainedCalls: true,
    stringArrayWrappersParametersMaxCount: 5,
    stringArrayWrappersType: 'function',
    stringArrayThreshold: 1,
    unicodeEscapeSequence: false,
    transformObjectKeys: true
}

const weakerObf = {
    compact: true,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 0.75,
    deadCodeInjection: true,
    deadCodeInjectionThreshold: 0.2,
    debugProtection: false,
    debugProtectionInterval: 0,
    disableConsoleOutput: true,
    identifierNamesGenerator: 'hexadecimal',
    log: false,
    numbersToExpressions: true,
    renameGlobals: false,
    selfDefending: true,
    simplify: true,
    splitStrings: true,
    splitStringsChunkLength: 10,
    stringArray: true,
    stringArrayCallsTransform: true,
    stringArrayCallsTransformThreshold: 0.75,
    stringArrayIndexShift: true,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    stringArrayWrappersCount: 2,
    stringArrayWrappersChainedCalls: true,
    stringArrayWrappersParametersMaxCount: 4,
    stringArrayWrappersType: 'function',
    stringArrayThreshold: 0.75,
    transformObjectKeys: true,
    unicodeEscapeSequence: false
}

function obfuscateDirectory(path) {
    const files = fs.readdirSync(path)
    fs.mkdirSync("./obf/src", {recursive: true})
    const maindotjs = fs.readFileSync(`./main.js`).toString()
    fs.writeFileSync(`./obf/main.js`, JavaScriptObfuscator.obfuscate(maindotjs, strongObf).getObfuscatedCode())
    files.forEach((file) => {
        if (!file.includes(".")) {
            fs.mkdirSync(`./obf${path.replace(".", "")}/${file}`)
            console.log(`Directory detected: ${path}/${file}. Scanning...`)
            return obfuscateDirectory(`${path}/${file}`)
        }
        if (!file.endsWith(".js")) return
        const code = fs.readFileSync(`${path}/${file}`).toString()
        // const obf = path.includes("utils") || path.includes("modules") || path.includes("inject") ? JavaScriptObfuscator.obfuscate(code, strongObf).getObfuscatedCode() : JavaScriptObfuscator.obfuscate(code, weakerObf).getObfuscatedCode()
        // if (path.includes("utils") || path.includes("modules") || path.includes("inject")) {
        //     console.log(`Using strong obfuscation for ${path}/${file}`)
        // }
        fs.writeFileSync(`./obf${path.replace(".", "")}/${file}`, JavaScriptObfuscator.obfuscate(code, strongObf).getObfuscatedCode())
    })
}

obfuscateDirectory(`./src`)
fs.copyFileSync('./version.json', './obf/version.json')
