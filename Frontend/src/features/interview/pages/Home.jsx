import { useState, useRef } from 'react'
import "../style/home.scss"
import { useInterview } from '../hooks/useInterview.js'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth.js'
import AuthNav from '../../auth/components/AuthNav.jsx'

const Home = () => {

    const { loading, generateReport, reports, error, getReports } = useInterview()
    const { user } = useAuth()
    const [ jobDescription, setJobDescription ] = useState("")
    const [ selfDescription, setSelfDescription ] = useState("")
    const [ submitError, setSubmitError ] = useState("")
    const [ needsLogin, setNeedsLogin ] = useState(false)
    const [ isAnalyzing, setIsAnalyzing ] = useState(false)
    const [ selectedFileName, setSelectedFileName ] = useState("")
    const resumeInputRef = useRef()

    const navigate = useNavigate()

    const handleGenerateReport = async () => {
        setSubmitError("")
        if (!user) {
            setNeedsLogin(true)
            return
        }
        setNeedsLogin(false)
        const resumeFile = resumeInputRef.current.files[ 0 ]
        if (!jobDescription.trim()) {
            setSubmitError("Enter the job description to continue.")
            return
        }
        if (!resumeFile && !selfDescription.trim()) {
            setSubmitError("Upload a PDF resume or enter a self-description.")
            return
        }
        if (resumeFile && (resumeFile.type !== "application/pdf" || resumeFile.size > 3 * 1024 * 1024)) {
            setSubmitError("Choose a PDF file that is 3 MB or smaller.")
            return
        }
        let data
        setIsAnalyzing(true)
        try {
            data = await generateReport({ jobDescription, selfDescription, resumeFile })
        } catch (error) {
            setSubmitError(error.response?.data?.message || "Could not generate the interview plan. Please try again.")
            return
        } finally {
            setIsAnalyzing(false)
        }
        if (!data) {
            setSubmitError("Could not generate the interview plan. Please try again.")
            return
        }
        navigate(`/interview/${data._id}`)
    }

    if (loading) {
        return (
            <main className='loading-screen'>
                <h1>{isAnalyzing ? "Analyzing your profile..." : "Loading your interview plans..."}</h1>
            </main>
        )
    }

    return (
        <>
        <AuthNav />
        <div className='home-page'>

            {/* Page Header */}
            <header className='page-header'>
                <h1>Create Your Custom <span className='highlight'>Interview Plan</span></h1>
                <p>Let our AI analyze the job requirements and your unique profile to build a winning strategy.</p>
            </header>

            <div className="dashboard-layout">
            <section className="dashboard-form-column" aria-label="Create an interview plan">
            {/* Main Card */}
            <div className='interview-card'>
                <div className='interview-card__body'>

                    {/* Left Panel - Job Description */}
                    <div className='panel panel--left'>
                        <div className='panel__header'>
                            <span className='panel__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>
                            </span>
                            <h2>Target Job Description</h2>
                            <span className='badge badge--required'>Required</span>
                        </div>
                        <textarea
                            onChange={(e) => { setJobDescription(e.target.value) }}
                            value={jobDescription}
                            aria-label="Target job description"
                            className='panel__textarea'
                            placeholder={`Paste the full job description here...\ne.g. 'Senior Frontend Engineer at Google requires proficiency in React, TypeScript, and large-scale system design...'`}
                            maxLength={5000}
                        />
                        <div className='char-counter'>{jobDescription.length} / 5000 chars</div>
                    </div>

                    {/* Vertical Divider */}
                    <div className='panel-divider' />

                    {/* Right Panel - Profile */}
                    <div className='panel panel--right'>
                        <div className='panel__header'>
                            <span className='panel__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                            </span>
                            <h2>Your Profile</h2>
                        </div>

                        {/* Upload Resume */}
                        <div className='upload-section'>
                            <label className='section-label'>
                                Upload Resume
                                <span className='badge badge--best'>Best Results</span>
                            </label>
                            <label className='dropzone' htmlFor='resume'>
                                <span className='dropzone__icon'>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></svg>
                                </span>
                                <p className='dropzone__title'>Click to upload or drag &amp; drop</p>
                                <p className='dropzone__subtitle'>{selectedFileName || "PDF (Max 3MB)"}</p>
                                <input ref={resumeInputRef} hidden type='file' id='resume' name='resume' accept='.pdf,application/pdf' onChange={(event) => { setSelectedFileName(event.target.files?.[0]?.name || "") }} />
                            </label>
                        </div>

                        {/* OR Divider */}
                        <div className='or-divider'><span>OR</span></div>

                        {/* Quick Self-Description */}
                        <div className='self-description'>
                            <label className='section-label' htmlFor='selfDescription'>Quick Self-Description</label>
                            <textarea
                                onChange={(e) => { setSelfDescription(e.target.value) }}
                                value={selfDescription}
                                id='selfDescription'
                                name='selfDescription'
                                className='panel__textarea panel__textarea--short'
                                placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
                                maxLength={5000}
                            />
                        </div>

                        {/* Info Box */}
                        <div className='info-box'>
                            <span className='info-box__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" stroke="#1a1f27" strokeWidth="2" /><line x1="12" y1="16" x2="12.01" y2="16" stroke="#1a1f27" strokeWidth="2" /></svg>
                            </span>
                            <p>Either a <strong>Resume</strong> or a <strong>Self Description</strong> is required to generate a personalized plan.</p>
                        </div>
                    </div>
                </div>

                {/* Card Footer */}
                <div className='interview-card__footer'>
                    <span className='footer-info'>AI profile analysis, followed by a personalized preparation plan</span>
                    <button
                        onClick={handleGenerateReport}
                        className='generate-btn'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" /></svg>
                        {loading ? "Analyzing your profile…" : "Analyze my profile"}
                    </button>
                    {submitError && <p role="alert">{submitError}</p>}
                    {needsLogin && <p className="login-prompt" role="alert">Log in or create an account to generate your interview plan. <Link to="/login">Log in</Link> · <Link to="/register">Create account</Link></p>}
                </div>
            </div>
            </section>

            {/* Recent Reports List */}
            <aside className='recent-reports'>
                    <h2>My Recent Interview Plans</h2>
                    {!user && <p className="reports-message">Sign in to view saved plans and report history.</p>}
                    {user && error && <p role="alert" className="reports-message">{error} <button type="button" onClick={getReports}>Try again</button></p>}
                    {user && !error && reports.length === 0 && <p className="reports-message">Your generated plans will appear here.</p>}
                    {user && reports.length > 0 && (
                    <ul className='reports-list'>
                        {reports.map(report => (
                            <li key={report._id} className='report-item'>
                                <h3>{report.title || 'Untitled Position'}</h3>
                                <p className='report-meta'>Generated on {new Date(report.createdAt).toLocaleDateString()}</p>
                                <p className={`match-score ${report.matchScore >= 80 ? 'score--high' : report.matchScore >= 60 ? 'score--mid' : 'score--low'}`}>Match Score: {report.matchScore}%</p>
                                <button type="button" className="report-open-button" onClick={() => navigate(`/interview/${report._id}`)}>Open plan</button>
                            </li>
                        ))}
                    </ul>
                    )}
            </aside>
            </div>

            {/* Page Footer */}
            <footer className='page-footer'>
                <span>Resume PDFs are processed for report generation and are not stored as files.</span>
            </footer>
        </div>
        </>
    )
}

export default Home
