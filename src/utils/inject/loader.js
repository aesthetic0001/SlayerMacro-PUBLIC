const fs = require("fs");

async function injector(object, verified) {
    if (!verified) {
        console.log("imagine trying to crack this couldnt be me")
        process.exit(0)
    }
    const path = process.platform === "win32" ? `${__dirname}\\src\\utils\\inject\\` : `${__dirname}/src/utils/inject/`
    // return new Promise((resolve) => {
    const files = fs.readdirSync(path)
    files.forEach((file) => {
        if (!file.endsWith(".js") || file === "loader.js") return;
        const {inject} = require(`${path}${file}`);
        inject(object)
        console.log(`${file} - injected`)
        delete require.cache[require.resolve(`${path}${file}`)];
    });
}

module.exports = {
    injector
}
