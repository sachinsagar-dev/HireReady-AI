const userModel = require("../models/user.model")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")
const { getAuthCookieOptions } = require("../utils/authCookie")

/**
 * @name registerUserController
 * @description register a new user, expects username, email and password in the request body
 * @access Public
 */


async function registerUserController(req, res) {

    const { username, email, password } = req.body || {}

    if (typeof username !== "string" || typeof email !== "string" || typeof password !== "string"
        || !username.trim() || username.trim().length > 40
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            message: "Provide a username, valid email, and a password between 8 and 72 bytes."
        })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const normalizedUsername = username.trim()

    const isUserAlreadyExists = await userModel.findOne({
        $or: [ { username: normalizedUsername }, { email: normalizedEmail } ]
    })

    if (isUserAlreadyExists) {
        return res.status(400).json({
            message: "Account already exists with this email address or username"
        })
    }

    const hash = await bcrypt.hash(password, 10)

    const user = await userModel.create({
        username: normalizedUsername,
        email: normalizedEmail,
        password: hash
    })

    const token = jwt.sign(
        { id: user._id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    )

    res.cookie("token", token, getAuthCookieOptions())


    res.status(201).json({
        message: "User registered successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}

/**
 * @name loginUserController
 * @description login a user, expects email and password in the request body
 * @access Public
 */
async function loginUserController(req, res) {

    const { email, password } = req.body || {}
    if (typeof email !== "string" || typeof password !== "string" || Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({ message: "Email and password are required." })
    }

    const user = await userModel.findOne({ email: email.trim().toLowerCase() })

    if (!user) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }

    const token = jwt.sign(
        { id: user._id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    )

    res.cookie("token", token, getAuthCookieOptions())
    res.status(200).json({
        message: "User loggedIn successfully.",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })
}
async function logoutUserController(req, res) {
    const token = req.cookies.token

    if (token) {
        const decodedToken = jwt.decode(token)
        const expiresAt = decodedToken?.exp
            ? new Date(decodedToken.exp * 1000)
            : new Date(Date.now() + 24 * 60 * 60 * 1000)
        await tokenBlacklistModel.create({ token, expiresAt })
    }

    res.clearCookie("token", getAuthCookieOptions())

    res.status(200).json({
        message: "User logged out successfully"
    })
}

/**
 * @name getMeController
 * @description get the current logged in user details.
 * @access private
 */
async function getMeController(req, res) {

    const user = await userModel.findById(req.user.id)
    if (!user) return res.status(401).json({ message: "User account no longer exists." })

    res.status(200).json({
        message: "User details fetched successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}
module.exports = {
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController
}
