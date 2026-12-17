const pdfParse = require("pdf-parse")
const { generateProfileAnalysis, generatePreparationPlan } = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")
const path = require("node:path")
const { pathToFileURL } = require("node:url")




/**
 * @description Analyze a candidate profile and create the first-stage report.
 */
async function generateInterViewReportController(req, res) {

    const { selfDescription, jobDescription } = req.body
    let resume = ""

    if (!jobDescription?.trim()) {
        return res.status(400).json({ message: "Job description is required." })
    }
    if (jobDescription.length > 5000 || (selfDescription && selfDescription.length > 5000)) {
        return res.status(400).json({ message: "Descriptions must be 5,000 characters or fewer." })
    }

    if (!req.file && !selfDescription?.trim()) {
        return res.status(400).json({ message: "Upload a PDF resume or enter a self-description." })
    }

    if (req.file) {
        if (req.file.mimetype !== "application/pdf" || req.file.buffer.subarray(0, 5).toString() !== "%PDF-") {
            return res.status(400).json({ message: "Only PDF resumes are supported." })
        }

        const pdfJsPackageDir = path.dirname(require.resolve("pdfjs-dist/package.json"))
        const standardFontDataUrl = pathToFileURL(
            path.join(pdfJsPackageDir, "standard_fonts") + path.sep
        ).href
        const parser = new pdfParse.PDFParse({
            data: Uint8Array.from(req.file.buffer),
            standardFontDataUrl
        })
        try {
            const resumeContent = await parser.getText()
            resume = resumeContent.text
            if (resume.length > 30000) {
                return res.status(400).json({ message: "Extracted resume text is too long." })
            }
        } finally {
            await parser.destroy()
        }
    }

    const profile = {
        resume,
        selfDescription,
        jobDescription
    }
    const analysis = await generateProfileAnalysis(profile)

    const interviewReport = await interviewReportModel.create({
        user: req.user.id,
        ...profile,
        ...analysis,
        technicalQuestions: [],
        behavioralQuestions: [],
        preparationPlan: [],
        requestedDays: 7,
        planGenerated: false
    })

    res.status(201).json({
        message: "Candidate profile analyzed successfully.",
        interviewReport
    })

}

/**
 * @description Generate the roadmap and question sets for an analyzed report.
 */
async function generatePreparationPlanController(req, res) {
    const { days } = req.body || {}
    const requestedDays = Number(days)

    if (!Number.isInteger(requestedDays) || requestedDays < 7 || requestedDays > 30) {
        return res.status(400).json({ message: "Preparation duration must be a whole number from 7 to 30 days." })
    }

    const interviewReport = await interviewReportModel.findOne({
        _id: req.params.interviewId,
        user: req.user.id
    })

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const profile = {
        resume: interviewReport.resume || "",
        selfDescription: interviewReport.selfDescription || "",
        jobDescription: interviewReport.jobDescription
    }
    const analysis = {
        title: interviewReport.title,
        matchScore: interviewReport.matchScore,
        relevantSkills: interviewReport.relevantSkills || [],
        skillGaps: interviewReport.skillGaps || []
    }
    const preparation = await generatePreparationPlan({ profile, analysis, days: requestedDays })

    interviewReport.technicalQuestions = preparation.technicalQuestions
    interviewReport.behavioralQuestions = preparation.behavioralQuestions
    interviewReport.preparationPlan = preparation.preparationPlan
    interviewReport.requestedDays = requestedDays
    interviewReport.planGenerated = true
    await interviewReport.save()

    res.status(200).json({
        message: "Interview preparation plan generated successfully.",
        interviewReport
    })
}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {

    const { interviewId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}


/** 
 * @description Controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -relevantSkills -skillGaps -preparationPlan")

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    })
}




module.exports = { generateInterViewReportController, generatePreparationPlanController, getInterviewReportByIdController, getAllInterviewReportsController }
