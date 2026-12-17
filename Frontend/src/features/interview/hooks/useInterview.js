import { getAllInterviewReports, generateInterviewReport, generatePreparationPlan as requestPreparationPlan, getInterviewReportById } from "../services/interview.api"
import { useCallback, useContext, useEffect } from "react"
import { InterviewContext } from "../InterviewContext.js"
import { useParams } from "react-router"
import { useAuth } from "../../auth/hooks/useAuth.js"


export const useInterview = () => {

    const context = useContext(InterviewContext)
    const { interviewId } = useParams()
    const { user, loading: authLoading } = useAuth()

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const { loading, setLoading, report, setReport, reports, setReports, error, setError } = context

    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        setError("")
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            setReport(response.interviewReport)
            return response.interviewReport
        } finally {
            setLoading(false)
        }
    }

    const generatePlan = async ({ interviewId, days }) => {
        setLoading(true)
        setError("")
        try {
            const response = await requestPreparationPlan(interviewId, days)
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (error) {
            setError(error.response?.data?.message || "Could not generate the preparation plan.")
            throw error
        } finally {
            setLoading(false)
        }
    }

    const getReportById = useCallback(async (interviewId) => {
        setLoading(true)
        setError("")
        setReport(null)
        try {
            const response = await getInterviewReportById(interviewId)
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (error) {
            setError(error.response?.data?.message || "Could not load this interview plan.")
            return null
        } finally {
            setLoading(false)
        }
    }, [ setError, setLoading, setReport ])

    const getReports = useCallback(async () => {
        setLoading(true)
        setError("")
        try {
            const response = await getAllInterviewReports()
            setReports(response.interviewReports)
            return response.interviewReports
        } catch (error) {
            setError(error.response?.data?.message || "Could not load your interview plans.")
            return []
        } finally {
            setLoading(false)
        }
    }, [ setError, setLoading, setReports ])

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        } else if (!authLoading && user) {
            getReports()
        } else if (!authLoading) {
            setReports([])
            setError("")
        }
    }, [ interviewId, getReportById, getReports, user, authLoading, setReports, setError ])

    return { loading, report, reports, error, generateReport, generatePlan, getReportById, getReports }

}
