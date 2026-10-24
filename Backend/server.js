require("dotenv").config()

const requiredEnvironment = [ "MONGO_URI", "JWT_SECRET", "GOOGLE_GENAI_API_KEY" ]
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[ name ])

if (missingEnvironment.length) {
    console.error(`Missing required environment variables: ${missingEnvironment.join(", ")}`)
    process.exit(1)
}
if (process.env.JWT_SECRET.length < 32) {
    console.error("JWT_SECRET must be at least 32 characters long")
    process.exit(1)
}

const app = require("./src/app")
const connectToDB = require("./src/config/database")
const mongoose = require("mongoose")

const port = Number(process.env.PORT) || 3000

async function start() {
    await connectToDB()
    const server = app.listen(port, () => {
        console.log(`API server listening on port ${port}`)
    })

    const shutdown = (signal) => {
        console.log(`${signal} received; shutting down`)
        server.close(async () => {
            await mongoose.disconnect()
            process.exit(0)
        })
    }

    process.on("SIGTERM", () => shutdown("SIGTERM"))
    process.on("SIGINT", () => shutdown("SIGINT"))
}

start().catch((error) => {
    console.error("API startup failed:", error.message)
    process.exit(1)
})
