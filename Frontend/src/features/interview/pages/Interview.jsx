import { useState } from 'react'
import '../style/interview.scss'
import { useInterview } from '../hooks/useInterview.js'
import { useNavigate } from 'react-router'



const NAV_ITEMS = [
    { id: 'analysis', label: 'Profile Analysis', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>) },
    { id: 'technical', label: 'Technical Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>) },
    { id: 'behavioral', label: 'Behavioral Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>) },
    { id: 'roadmap', label: 'Road Map', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>) },
]

// ── Sub-components ────────────────────────────────────────────────────────────
const QuestionCard = ({ item, index }) => {
    const [ open, setOpen ] = useState(false)
    return (
        <div className='q-card'>
            <button type="button" className='q-card__header' aria-expanded={open} onClick={() => setOpen(o => !o)}>
                <span className='q-card__index'>Q{index + 1}</span>
                <p className='q-card__question'>{item.question}</p>
                <span className={`q-card__chevron ${open ? 'q-card__chevron--open' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                </span>
            </button>
            {open && (
                <div className='q-card__body'>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--intention'>Intention</span>
                        <p>{item.intention}</p>
                    </div>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--answer'>Model Answer</span>
                        <p>{item.answer}</p>
                    </div>
                </div>
            )}
        </div>
    )
}

const RoadMapDay = ({ day }) => (
    <div className='roadmap-day'>
        <div className='roadmap-day__header'>
            <span className='roadmap-day__badge'>Day {day.day}</span>
            <h3 className='roadmap-day__focus'>{day.focus}</h3>
        </div>
        <ul className='roadmap-day__tasks'>
            {day.tasks.map((task, i) => (
                <li key={i}>
                    <span className='roadmap-day__bullet' />
                    {task}
                </li>
            ))}
        </ul>
    </div>
)

// ── Main Component ────────────────────────────────────────────────────────────
const Interview = () => {
    const [ activeNav, setActiveNav ] = useState('analysis')
    const [ days, setDays ] = useState(7)
    const [ planError, setPlanError ] = useState("")
    const [ isGeneratingPlan, setIsGeneratingPlan ] = useState(false)
    const { report, loading, error, generatePlan } = useInterview()
    const navigate = useNavigate()



    if (loading) {
        return (
            <main className='loading-screen'>
                <h1>{isGeneratingPlan ? "Generating your roadmap and interview questions..." : "Loading your interview plan..."}</h1>
            </main>
        )
    }

    if (!report) {
        return <main className='loading-screen'><h1>{error || 'Interview plan not found.'}</h1></main>
    }

    const planGenerated = Boolean(
        report.planGenerated || report.technicalQuestions?.length || report.behavioralQuestions?.length || report.preparationPlan?.length
    )

    const handleGeneratePlan = async () => {
        const requestedDays = Number(days)
        if (!Number.isInteger(requestedDays) || requestedDays < 7 || requestedDays > 30) {
            setPlanError("Choose a whole number of days from 7 to 30.")
            return
        }

        setPlanError("")
        setIsGeneratingPlan(true)
        try {
            await generatePlan({ interviewId: report._id, days: requestedDays })
        } catch (requestError) {
            setPlanError(requestError.response?.data?.message || "Could not generate the preparation plan. Please try again.")
        } finally {
            setIsGeneratingPlan(false)
        }
    }

    const visibleNavItems = NAV_ITEMS.filter((item) => item.id === 'analysis' || planGenerated)

    const scoreColor =
        report.matchScore >= 80 ? 'score--high' :
            report.matchScore >= 60 ? 'score--mid' : 'score--low'
    const scoreSummary = report.matchScore >= 80
        ? 'Strong alignment with this role'
        : report.matchScore >= 60
            ? 'Some areas need more preparation'
            : 'Focus on the skill gaps below'


    return (
        <div className='interview-page'>
            <header className="report-heading">
                <button type="button" className="back-button" onClick={() => navigate('/')}>← All plans</button>
                <div>
                    <h1>{report.title || 'Interview plan'}</h1>
                    <p>Generated {new Date(report.createdAt).toLocaleDateString()}</p>
                </div>
            </header>
            <div className='interview-layout'>

                {/* ── Left Nav ── */}
                <nav className='interview-nav'>
                    <div className="nav-content">
                        <p className='interview-nav__label'>Sections</p>
                        {visibleNavItems.map(item => (
                            <button
                                key={item.id}
                                className={`interview-nav__item ${activeNav === item.id ? 'interview-nav__item--active' : ''}`}
                                onClick={() => setActiveNav(item.id)}
                            >
                                <span className='interview-nav__icon'>{item.icon}</span>
                                {item.label}
                            </button>
                        ))}
                    </div>
                </nav>

                <div className='interview-divider' />

                {/* ── Center Content ── */}
                <main className='interview-content'>
                    {activeNav === 'analysis' && (
                        <section>
                            <div className='content-header'>
                                <h2>Profile Analysis</h2>
                                <span className='content-header__count'>Step 1 of 2</span>
                            </div>
                            <p className="analysis-intro">We compared the experience in your profile with the target role. Review your match score, relevant skills, and skill gaps, then choose how many days you have to prepare.</p>
                            {!planGenerated ? (
                                <div className="plan-request">
                                    <label htmlFor="preparation-days">Days available to prepare</label>
                                    <div className="plan-request__controls">
                                        <input
                                            id="preparation-days"
                                            type="number"
                                            min="7"
                                            max="30"
                                            step="1"
                                            value={days}
                                            onChange={(event) => setDays(event.target.value)}
                                        />
                                        <span>Choose 7–30 days; default is 7.</span>
                                    </div>
                                    <button type="button" className="generate-plan-button" onClick={handleGeneratePlan} disabled={loading}>
                                        {isGeneratingPlan ? "Generating…" : "Generate roadmap and 20 questions"}
                                    </button>
                                    {planError && <p className="plan-error" role="alert">{planError}</p>}
                                </div>
                            ) : (
                                <p className="plan-ready-message">Your {report.preparationPlan.length}-day roadmap and 20 interview questions are ready. Use the sections on the left to review them.</p>
                            )}
                        </section>
                    )}
                    {activeNav === 'technical' && (
                        <section>
                            <div className='content-header'>
                                <h2>Technical Questions</h2>
                                <span className='content-header__count'>{report.technicalQuestions.length} questions</span>
                            </div>
                            <div className='q-list'>
                                {report.technicalQuestions.map((q, i) => (
                                    <QuestionCard key={i} item={q} index={i} />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === 'behavioral' && (
                        <section>
                            <div className='content-header'>
                                <h2>Behavioral Questions</h2>
                                <span className='content-header__count'>{report.behavioralQuestions.length} questions</span>
                            </div>
                            <div className='q-list'>
                                {report.behavioralQuestions.map((q, i) => (
                                    <QuestionCard key={i} item={q} index={i} />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === 'roadmap' && (
                        <section>
                            <div className='content-header'>
                                <h2>Preparation Road Map</h2>
                                <span className='content-header__count'>{report.preparationPlan.length}-day plan</span>
                            </div>
                            <div className='roadmap-list'>
                                {report.preparationPlan.map((day) => (
                                    <RoadMapDay key={day.day} day={day} />
                                ))}
                            </div>
                        </section>
                    )}
                </main>

                <div className='interview-divider' />

                {/* ── Right Sidebar ── */}
                <aside className='interview-sidebar'>

                    {/* Match Score */}
                    <div className='match-score'>
                        <p className='match-score__label'>Match Score</p>
                        <div className={`match-score__ring ${scoreColor}`}>
                            <span className='match-score__value'>{report.matchScore}</span>
                            <span className='match-score__pct'>%</span>
                        </div>
                        <p className='match-score__sub'>{scoreSummary}</p>
                        <p className='match-score__explanation'>Estimated profile alignment with the job description</p>
                    </div>

                    <div className='sidebar-divider' />

                    <div className='skill-gaps'>
                        <p className='skill-gaps__label'>Relevant Skills</p>
                        <div className='skill-gaps__list'>
                            {(report.relevantSkills || []).map((skill, i) => (
                                <span key={i} className="skill-tag skill-tag--relevant">{skill}</span>
                            ))}
                            {(report.relevantSkills || []).length === 0 && <span className="skill-empty">No relevant skills were identified.</span>}
                        </div>
                    </div>

                    <div className='sidebar-divider' />

                    {/* Skill Gaps */}
                    <div className='skill-gaps'>
                        <p className='skill-gaps__label'>Skill Gaps</p>
                        <div className='skill-gaps__list'>
                            {report.skillGaps.map((gap, i) => (
                                <span key={i} className={`skill-tag skill-tag--${gap.severity}`}>
                                    {gap.skill}
                                </span>
                            ))}
                        </div>
                    </div>

                </aside>
            </div>
        </div>
    )
}

export default Interview
