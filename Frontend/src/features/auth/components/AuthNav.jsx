import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { useAuth } from "../hooks/useAuth"
import "../auth-nav.scss"

const AuthNav = () => {
    const { user, loading, handleLogout } = useAuth()
    const [ error, setError ] = useState("")
    const navigate = useNavigate()

    const onLogout = async () => {
        setError("")
        try {
            await handleLogout()
            navigate("/login", { replace: true })
        } catch {
            setError("Could not log out. Please try again.")
        }
    }

    return (
        <header className="auth-nav">
            <Link to="/" className="auth-nav__brand">HireReady</Link>
            <div className="auth-nav__actions">
                {error && <span className="auth-nav__error" role="alert">{error}</span>}
                {user ? (
                    <>
                        <span className="auth-nav__user">Signed in as {user.username}</span>
                        <button type="button" onClick={onLogout} disabled={loading}>
                            {loading ? "Logging out…" : "Log out"}
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="auth-nav__link">Log in</Link>
                        <Link to="/register" className="auth-nav__link auth-nav__link--primary">Create account</Link>
                    </>
                )}
            </div>
        </header>
    )
}

export default AuthNav
