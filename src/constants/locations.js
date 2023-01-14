const {Vec3} = require("vec3");

const locations = {
    "zombie": [new Vec3(-144, 56, -98),
        new Vec3(-113, 53, -121), new Vec3(-125, 42, -141),
        new Vec3(-92, 47, -103), new Vec3(-45, 57, -141), new Vec3(-99, 39, -87)],
    "wolf": [new Vec3(-383, 61, -56), new Vec3(-384, 55, -95), new Vec3(-349, 63, -9), new Vec3(-375, 62, 20)],
    "spider": [],
    "enderman": []
}

module.exports = {
    locations
}
