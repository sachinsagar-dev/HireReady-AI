function getAuthCookieOptions() {
    const sameSite = process.env.COOKIE_SAME_SITE || (process.env.NODE_ENV === "production" ? "none" : "lax")
    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite,
        maxAge: 24 * 60 * 60 * 1000,
        path: "/"
    }

    if (process.env.COOKIE_DOMAIN) options.domain = process.env.COOKIE_DOMAIN
    return options
}

module.exports = { getAuthCookieOptions }
