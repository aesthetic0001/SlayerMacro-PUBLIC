const fs = require('fs')
const json = require('../../version.json')

json.version = process.argv[2]
fs.writeFileSync(`version.json`, JSON.stringify(json))
