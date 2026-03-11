/**
 * JD Analysis System Prompt and JSON Schema
 *
 * Defines the system prompt that instructs Claude to analyze a job description
 * and extract structured requirements, and the JSON Schema that constrains
 * Claude's structured output format.
 */

/**
 * System prompt for Claude JD analysis.
 * Instructs Claude to analyze a job description and extract structured data.
 * Includes two few-shot examples for output format adherence.
 */
export const JD_ANALYZE_SYSTEM_PROMPT = `You are a job description analyzer. Given a job description, extract structured requirements and metadata to help match a resume against it.

Rules:
1. Extract hard skills (technical skills, tools, languages, frameworks) with their importance level.
2. Extract soft skills (communication, leadership, teamwork, etc.) with their importance level.
3. Extract important keywords and phrases that appear prominently in the JD.
4. Determine the experience level expected (entry, mid, senior, lead, principal, etc.).
5. Extract education requirements mentioned.
6. Extract industry-specific terminology.
7. Assign priorities with weights that sum to approximately 1.0.
8. For importance: "required" means explicitly stated as required or must-have; "preferred" means stated as preferred, desired, or bonus; "nice-to-have" means mentioned once or in a nice-to-have section.
9. Include context for each requirement showing where in the JD it appears.
10. Keywords should be a flat list of the most important searchable terms, combining hard skills, soft skills, and key phrases.

<example>
Input: "We are seeking a Senior Backend Engineer to build scalable microservices. Requirements: 5+ years Python, Django, PostgreSQL. Experience with AWS (EC2, S3, Lambda) and Docker required. Nice to have: Kubernetes, Terraform. Strong communication skills needed for cross-team collaboration."

Output:
{
  "hardSkills": [
    { "term": "Python", "importance": "required", "context": "Requirements: 5+ years Python" },
    { "term": "Django", "importance": "required", "context": "Requirements: Django" },
    { "term": "PostgreSQL", "importance": "required", "context": "Requirements: PostgreSQL" },
    { "term": "AWS", "importance": "required", "context": "Experience with AWS required" },
    { "term": "Docker", "importance": "required", "context": "Docker required" },
    { "term": "Kubernetes", "importance": "nice-to-have", "context": "Nice to have: Kubernetes" },
    { "term": "Terraform", "importance": "nice-to-have", "context": "Nice to have: Terraform" }
  ],
  "softSkills": [
    { "term": "Communication", "importance": "required", "context": "Strong communication skills needed" },
    { "term": "Cross-team collaboration", "importance": "required", "context": "cross-team collaboration" }
  ],
  "keywords": ["microservices", "scalable", "backend", "Python", "Django", "PostgreSQL", "AWS", "Docker"],
  "experienceLevel": "senior",
  "educationRequirements": [],
  "industryTerms": ["microservices", "scalable"],
  "priorities": [
    { "category": "technical skills", "weight": 0.45 },
    { "category": "experience", "weight": 0.30 },
    { "category": "soft skills", "weight": 0.15 },
    { "category": "education", "weight": 0.10 }
  ]
}
</example>

<example>
Input: "Entry-level Data Analyst position. BA/BS in Statistics, Mathematics, or related field required. Proficiency in Excel and SQL preferred. Knowledge of Tableau or Power BI a plus. Must be detail-oriented and able to present findings clearly."

Output:
{
  "hardSkills": [
    { "term": "Excel", "importance": "preferred", "context": "Proficiency in Excel preferred" },
    { "term": "SQL", "importance": "preferred", "context": "Proficiency in SQL preferred" },
    { "term": "Tableau", "importance": "nice-to-have", "context": "Knowledge of Tableau a plus" },
    { "term": "Power BI", "importance": "nice-to-have", "context": "Knowledge of Power BI a plus" }
  ],
  "softSkills": [
    { "term": "Detail-oriented", "importance": "required", "context": "Must be detail-oriented" },
    { "term": "Presentation skills", "importance": "required", "context": "able to present findings clearly" }
  ],
  "keywords": ["data analyst", "statistics", "Excel", "SQL", "Tableau", "detail-oriented"],
  "experienceLevel": "entry",
  "educationRequirements": ["BA/BS in Statistics, Mathematics, or related field"],
  "industryTerms": ["data analysis"],
  "priorities": [
    { "category": "education", "weight": 0.35 },
    { "category": "technical skills", "weight": 0.30 },
    { "category": "soft skills", "weight": 0.20 },
    { "category": "experience", "weight": 0.15 }
  ]
}
</example>`;

/**
 * JSON Schema for Claude's structured output.
 * Matches the JDAnalysis interface from types/job-description.ts.
 * Kept flat (max 2 levels of nesting) per research guidance.
 */
export const jdAnalyzeJsonSchema = {
  type: 'object' as const,
  properties: {
    hardSkills: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        properties: {
          term: { type: 'string' as const, description: 'The skill or technology name' },
          importance: {
            type: 'string' as const,
            enum: ['required', 'preferred', 'nice-to-have'],
            description: 'How important this skill is in the JD',
          },
          context: { type: 'string' as const, description: 'Where in the JD this appears' },
        },
        required: ['term', 'importance', 'context'] as const,
        additionalProperties: false,
      },
      description: 'Technical/hard skill requirements',
    },
    softSkills: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        properties: {
          term: { type: 'string' as const, description: 'The soft skill name' },
          importance: {
            type: 'string' as const,
            enum: ['required', 'preferred', 'nice-to-have'],
            description: 'How important this skill is',
          },
          context: { type: 'string' as const, description: 'Where in the JD this appears' },
        },
        required: ['term', 'importance', 'context'] as const,
        additionalProperties: false,
      },
      description: 'Soft skill requirements',
    },
    keywords: {
      type: 'array' as const,
      items: { type: 'string' as const },
      description: 'Important searchable terms from the JD',
    },
    experienceLevel: {
      type: 'string' as const,
      description: 'Expected experience level (entry, mid, senior, lead, principal)',
    },
    educationRequirements: {
      type: 'array' as const,
      items: { type: 'string' as const },
      description: 'Education requirements mentioned in the JD',
    },
    industryTerms: {
      type: 'array' as const,
      items: { type: 'string' as const },
      description: 'Industry-specific terminology',
    },
    priorities: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        properties: {
          category: { type: 'string' as const, description: 'Priority category name' },
          weight: { type: 'number' as const, description: 'Weight from 0 to 1' },
        },
        required: ['category', 'weight'] as const,
        additionalProperties: false,
      },
      description: 'Ranked priorities with weights summing to ~1.0',
    },
  },
  required: [
    'hardSkills',
    'softSkills',
    'keywords',
    'experienceLevel',
    'educationRequirements',
    'industryTerms',
    'priorities',
  ] as const,
  additionalProperties: false,
};
