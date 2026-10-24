const multer = require("multer")


const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 3 * 1024 * 1024, // 3MB
        files: 1,
        fields: 2,
        fieldSize: 10 * 1024
    }
})


module.exports = upload
