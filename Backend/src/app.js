const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const mongoose = require("mongoose")
const multer = require("multer")

const app = express()
app.disable("x-powered-by")
const allowedOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1)
}

app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff")
    res.setHeader("X-Frame-Options", "DENY")
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin")
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    res.setHeader("Cache-Control", "no-store")
    next()
})

app.use(express.json({ limit: "100kb" }))
app.use(cookieParser())
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
        const error = new Error("Origin is not allowed by CORS")
        error.statusCode = 403
        return callback(error)
    },
    credentials: true
}))

app.use((req, res, next) => {
    const isMutation = [ "POST", "PUT", "PATCH", "DELETE" ].includes(req.method)
    const hasSessionCookie = Boolean(req.cookies?.token)
    if (!isMutation || !hasSessionCookie) return next()

    const origin = req.get("origin")
    if (!origin || !allowedOrigins.includes(origin)) {
        return res.status(403).json({ message: "Request origin is not allowed." })
    }
    next()
})

app.get("/api/health", (req, res) => {
    const databaseReady = mongoose.connection.readyState === 1
    res.status(databaseReady ? 200 : 503).json({
        status: databaseReady ? "ok" : "unavailable",
        database: databaseReady ? "connected" : "disconnected"
    })
})

const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")

app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

app.use((req, res) => {
    res.status(404).json({ message: "Route not found." })
})

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)

    if (error instanceof multer.MulterError) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400
        const message = error.code === "LIMIT_FILE_SIZE"
            ? "Resume must be 3 MB or smaller."
            : "Invalid file upload."
        return res.status(status).json({ message })
    }

    console.error("Request failed:", error.message)
    const upstreamUnavailable = [ 429, 503, 504 ].includes(Number(error.status))
    const reportedStatus = Number(error.statusCode || error.status)
    const status = upstreamUnavailable ? 503 : reportedStatus >= 400 && reportedStatus < 500 ? reportedStatus : 500
    const message = status === 503
        ? "The AI service is temporarily unavailable. Please try again shortly."
        : status >= 500
            ? "An unexpected server error occurred."
            : error.message

    res.status(status).json({ message })
})

module.exports = app
