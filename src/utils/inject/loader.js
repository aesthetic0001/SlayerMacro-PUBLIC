const fs = require("fs");

async function injector(object) {
    const path = __dirname + (process.platform === "win32" ? "\\" : "/")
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
