const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY })

const analysisSchema = z.object({
    title: z.string().describe("The job title inferred from the job description"),
    matchScore: z.number().min(0).max(100).describe("A score from 0 to 100 measuring the profile's alignment with the job requirements"),
    relevantSkills: z.array(z.string()).describe("Skills clearly supported by the candidate profile and relevant to the target role"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("A required or preferred job skill not sufficiently supported by the candidate profile"),
        severity: z.enum([ "low", "medium", "high" ]).describe("Importance of this gap to the target role")
    }))
})

const questionSchema = z.object({
    question: z.string(),
    intention: z.string(),
    answer: z.string()
})

function createPreparationSchema(days) {
    return z.object({
        technicalQuestions: z.array(questionSchema).length(10),
        behavioralQuestions: z.array(questionSchema).length(10),
        preparationPlan: z.array(z.object({
            day: z.number().int().min(1).max(days),
            focus: z.string(),
            tasks: z.array(z.string()).min(1)
        })).length(days)
    })
}

function invalidModelResponseError() {
    const error = new Error("Google GenAI returned an empty or invalid interview report.")
    error.status = 503
    return error
}

async function generateStructuredResponse(schema, prompt) {
    const responseSchema = z.toJSONSchema(schema)
    delete responseSchema.$schema
    const retryableStatuses = [ 429, 500, 503, 504 ]
    const maxAttempts = 3
    let response

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
            response = await ai.models.generateContent({
                model: process.env.GEMINI_MODEL || "gemini-3-flash-preview",
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    maxOutputTokens: 12000,
                    responseJsonSchema: responseSchema
                }
            })
            break
        } catch (error) {
            if (!retryableStatuses.includes(Number(error.status)) || attempt === maxAttempts) throw error
            await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** (attempt - 1))))
        }
    }

    if (typeof response?.text !== "string" || !response.text.trim()) {
        throw invalidModelResponseError()
    }

    let result
    try {
        result = JSON.parse(response.text)
    } catch {
        throw invalidModelResponseError()
    }

    const parsed = schema.safeParse(result)
    if (!parsed.success) throw invalidModelResponseError()
    return parsed.data
}

function profileContext({ resume, selfDescription, jobDescription }) {
    return `Candidate resume text:\n${resume || "Not provided"}\n\nCandidate self-description:\n${selfDescription || "Not provided"}\n\nTarget job description:\n${jobDescription}`
}

async function generateProfileAnalysis(profile) {
    const prompt = `Analyze the candidate profile against the target job. Return only the requested structured JSON. Give a realistic match score from 0 to 100. List only relevantSkills supported by evidence in the supplied resume or self-description. List gaps by comparing requirements in the job description with that evidence; do not invent candidate experience.\n\n${profileContext(profile)}`
    return generateStructuredResponse(analysisSchema, prompt)
}

async function generatePreparationPlan({ profile, analysis, days }) {
    const schema = createPreparationSchema(days)
    const prompt = `Create the second stage of an interview preparation report for exactly ${days} days. Return exactly 10 technical questions and exactly 10 behavioral questions. Every question must include question, intention, and a concise useful answer outline. The preparation plan must have exactly ${days} entries numbered consecutively from day 1 through day ${days}; each day needs a focus and 1-3 actionable tasks. Tailor everything to the candidate, the role, relevant skills, and skill gaps below. Return only the requested structured JSON.\n\n${profileContext(profile)}\n\nFirst-stage profile analysis:\n${JSON.stringify(analysis)}`
    const result = await generateStructuredResponse(schema, prompt)

    if (result.preparationPlan.some((item, index) => item.day !== index + 1)) {
        throw invalidModelResponseError()
    }

    return result
}

module.exports = { generateProfileAnalysis, generatePreparationPlan }
