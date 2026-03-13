/**
 * Comprehensive Resume Writing Rules
 *
 * A structured reference document compiled from expert sources including:
 * - Harvard, Stanford, MIT, Yale, Columbia career centers
 * - Tech Interview Handbook (ex-Meta Staff Engineer)
 * - Professional resume writers and recruiters
 * - ATS optimization specialists
 *
 * Designed to be injected into Claude prompts as a system-level reference
 * for an AI resume editor targeting tech/engineering professionals.
 *
 * Sources:
 * - Harvard FAS Mignone Center for Career Success
 * - Stanford Career Education (BEAM) & Stanford GSB
 * - MIT Career Advising & Professional Development (CAPD)
 * - Yale Office of Career Strategy & Yale SOM CDO
 * - Columbia Career Education
 * - Tech Interview Handbook (techinterviewhandbook.org)
 * - TopResume, ResumeWorded, Resume Genius, Indeed
 * - Capital One Tech Recruiting, ex-Meta recruiter guides
 * - Penn State Engineering, U. Michigan Engineering career centers
 */

// ─────────────────────────────────────────────────────────
// Section 1: Bullet Point Structure
// ─────────────────────────────────────────────────────────

export const BULLET_STRUCTURE_RULES = `
## Bullet Point Structure Rules

### Format
- Every bullet MUST begin with a strong past-tense action verb (e.g., "Designed", "Reduced", "Led").
  Exception: current-role bullets may use present simple tense (e.g., "Design", "Reduce", "Lead") — never present continuous ("Designing").
- No personal pronouns. Never start with or include "I", "me", "my", "we", "our".
- No articles ("a", "an", "the") at the start of a bullet. Minimize articles throughout to save space.
- Each bullet should be ONE line (ideally) and no more than TWO lines maximum.
- Target 60–150 characters per bullet. Absolute maximum: 180 characters.
- Use fragments, not complete sentences. No periods at the end of bullets unless the company style guide requires them. Be consistent — all bullets end the same way.

### Content Formula (pick one per bullet)
Use one of these proven frameworks for every bullet:

1. **APR** (Action–Project–Result): [Action verb] + [what you did / project] + [result / impact]
   Example: "Redesigned checkout API, reducing page load time by 40% and increasing conversion by 12%"

2. **XYZ** (Google's formula): "Accomplished [X] as measured by [Y], by doing [Z]"
   Example: "Reduced infrastructure costs by $120K/year by migrating 15 microservices to Kubernetes"

3. **CAR** (Challenge–Action–Result): Describe the challenge, your action, and the outcome.
   Example: "Resolved critical memory leak in production service handling 50K req/s, cutting P99 latency from 800ms to 200ms"

4. **WHO** (Yale STEM): What did you do? How did you do it? What was the Outcome?
   Example: "Built real-time analytics dashboard using React and D3.js, enabling product team to identify user drop-off points 3x faster"

### Structure Hierarchy
- Use 3–5 bullets per recent role (within last 3 years).
- Use 2–3 bullets for mid-career roles (3–7 years ago).
- Use 1–2 bullets or a single summary line for older roles (7+ years ago).
- Maximum 4–6 entries in Experience section for a 1-page resume.
- Front-load the most impactful bullets first — recruiters read only the first 2–3 bullets per role (Cornell research).

### Parallel Construction
- All bullets under the same entry must use parallel grammatical structure.
- If one bullet starts with a past-tense verb, all bullets in that entry must start with past-tense verbs.
- Maintain consistent punctuation, capitalization, and formatting across all bullets.
`;

// ─────────────────────────────────────────────────────────
// Section 2: Quantification Rules
// ─────────────────────────────────────────────────────────

export const QUANTIFICATION_RULES = `
## Quantification Rules

### The Imperative
Quantified bullets are up to 40% more likely to lead to interviews (industry research). Every bullet should attempt to include at least one measurable metric.

### Types of Quantification (with examples)
1. **Percentage improvement**: "Reduced API response time by 35%"
2. **Revenue / cost impact**: "Generated $2.1M in new ARR through feature launch"
3. **Scale / volume**: "Processed 10M+ transactions daily across 3 regions"
4. **Time savings**: "Automated deployment pipeline, saving 15 engineer-hours/week"
5. **Team / scope size**: "Led cross-functional team of 8 engineers and 3 designers"
6. **User impact**: "Served 500K+ monthly active users"
7. **Ranking / comparison**: "Ranked top 5% in company-wide hackathon (200+ participants)"
8. **Speed / efficiency**: "Delivered MVP 3 weeks ahead of schedule"
9. **Error / quality**: "Reduced production incidents by 60% through automated testing"
10. **Adoption / growth**: "Grew daily active users from 10K to 85K in 6 months"

### Rules for Numbers
- Use digits, not words: "5" not "five", "12" not "twelve". Digits are faster to scan.
- Use "$" and "%" symbols rather than spelling out "dollars" or "percent".
- Use "K" for thousands, "M" for millions, "B" for billions (e.g., "$2.5M", "100K users").
- Use "+" to indicate "more than" (e.g., "50+ engineers", "10M+ records").
- Use ranges only when precision isn't possible: "15–20%" is acceptable.
- Round to meaningful precision: "$2.1M" not "$2,134,567.89".
- Include time context where relevant: "per month", "per quarter", "annually", "/week".

### When Exact Numbers Aren't Available
- Use "approximately", "~", or "more than" with estimates. Just be prepared to explain in an interview.
- Use qualitative scale: "enterprise-scale", "company-wide", "cross-org".
- Use relative measures: "2x improvement", "3x faster", "halved error rate".
- If the number would weaken the claim (e.g., "managed $500 budget"), omit it and describe scope qualitatively instead.

### What to Quantify (Priority Order)
1. Revenue generated or saved
2. Efficiency / time improvements
3. Scale of systems / users / data
4. Team size led or mentored
5. Project timelines beaten
6. Quality / reliability improvements
7. Adoption / growth metrics

### Anti-Fabrication Rule
- NEVER invent, inflate, or fabricate metrics. All numbers must come from the source material (the user's original resume, bank entries, or stated facts).
- If the source material has no numbers, do not add them. Instead, restructure the bullet using qualitative impact language.
`;

// ─────────────────────────────────────────────────────────
// Section 3: Action Verb Rules
// ─────────────────────────────────────────────────────────

export const ACTION_VERB_RULES = `
## Action Verb Rules

### Core Principles
- Start EVERY bullet with an action verb. No exceptions.
- Do NOT repeat the same action verb within the same entry (role). Variety signals breadth of contribution.
- Minimize repeating the same verb across the entire resume. If you must repeat, limit to 2 uses max across the full document.
- Match verb strength to the impact level: use "Spearheaded" for major initiatives, "Contributed to" for smaller roles (though even "Contributed" is weak — see banned list).
- Align verbs to the job description when possible (e.g., if JD says "architect", use "Architected").

### Strong Action Verbs by Category

#### Technical / Engineering
Architected, Automated, Built, Coded, Configured, Debugged, Deployed, Designed, Developed, Engineered, Implemented, Integrated, Migrated, Modularized, Optimized, Parallelized, Programmed, Prototyped, Rebuilt, Redesigned, Refactored, Replatformed, Resolved, Reverse-engineered, Scaled, Shipped, Solved, Tested, Troubleshot, Upgraded

#### Leadership / Management
Championed, Coached, Coordinated, Delegated, Directed, Drove, Established, Grew, Guided, Headed, Hired, Led, Managed, Mentored, Mobilized, Orchestrated, Oversaw, Pioneered, Recruited, Shaped, Spearheaded, Steered, Supervised, United

#### Achievement / Impact
Accelerated, Achieved, Boosted, Captured, Decreased, Delivered, Eliminated, Exceeded, Expanded, Generated, Grew, Improved, Increased, Lowered, Maximized, Outperformed, Produced, Raised, Recovered, Reduced, Saved, Streamlined, Strengthened, Surpassed, Transformed, Tripled, Yielded

#### Analysis / Research
Analyzed, Assessed, Audited, Benchmarked, Calculated, Compared, Diagnosed, Discovered, Evaluated, Examined, Experimented, Explored, Forecasted, Identified, Interpreted, Investigated, Mapped, Measured, Modeled, Monitored, Profiled, Quantified, Researched, Studied, Surveyed, Synthesized, Validated, Verified

#### Communication / Collaboration
Advocated, Authored, Briefed, Clarified, Co-authored, Collaborated, Communicated, Consulted, Conveyed, Documented, Drafted, Facilitated, Influenced, Liaised, Negotiated, Partnered, Persuaded, Pitched, Presented, Proposed, Published, Reconciled, Reported, Translated, Wrote

#### Creation / Innovation
Conceptualized, Constructed, Created, Crafted, Devised, Envisioned, Fabricated, Formulated, Founded, Initiated, Innovated, Introduced, Invented, Launched, Originated, Pioneered, Produced, Proposed

#### Organization / Process
Centralized, Consolidated, Defined, Documented, Formalized, Organized, Planned, Prioritized, Restructured, Revamped, Simplified, Standardized, Systematized, Unified

### Banned / Weak Verbs (NEVER use these to start a bullet)
- "Responsible for" — describes a duty, not an action
- "Assisted" / "Assisted with" — vague; say what you actually did
- "Helped" — same as "Assisted"; too passive
- "Handled" — vague and generic
- "Worked on" / "Worked with" — the weakest possible phrasing
- "Utilized" — pretentious synonym for "used"; itself is vague
- "Supported" — unclear what you actually did
- "Was involved in" / "Participated in" — passive, hides your role
- "Duties included" — a responsibility list, not an achievement
- "Tasked with" — passive assignment framing
- "Served as" — don't describe your title; describe your actions
- "In charge of" — same as "Responsible for"
- "Managed to" — "managed to ship" just means "shipped"; remove the hedging

### Tense Rules
- Past roles: past tense ("Developed", "Led", "Reduced")
- Current role: present simple ("Develop", "Lead", "Reduce")
- Never use present continuous ("Developing", "Leading")
- Never use gerunds to start bullets ("Managing..." "Building...")
`;

// ─────────────────────────────────────────────────────────
// Section 4: Filler Words & Banned Phrases
// ─────────────────────────────────────────────────────────

export const FILLER_WORD_RULES = `
## Filler Words & Banned Phrases

### Banned Filler Words (remove on sight)
These words add no value and waste precious space:
- "various" — replace with a specific number or list
- "multiple" — replace with the actual count
- "several" — replace with a number
- "numerous" — replace with a number
- "significant" / "significantly" — quantify instead
- "substantial" / "substantially" — quantify instead
- "considerable" / "considerably" — quantify instead
- "effectively" — if you did it, it was effective; remove
- "successfully" — completing a task implies success; remove
- "efficiently" — quantify the efficiency gain instead
- "quickly" — specify the timeframe instead
- "greatly" — quantify the degree instead
- "highly" — remove or be specific
- "extremely" — remove; sounds like exaggeration
- "very" — Mark Twain: "Substitute 'damn' every time you're inclined to write 'very'; your editor will delete it and the writing will be just as it should be."
- "really" — adds nothing
- "basically" — remove
- "approximately" — use "~" symbol instead to save space
- "in order to" — replace with "to"
- "as needed" — usually implied; remove
- "on a daily basis" — replace with "daily"
- "a wide variety of" — replace with specific list or number
- "a large number of" — replace with the actual number
- "etc." — either list the items or don't; "etc." is lazy

### Banned Buzzwords & Cliches (never include)
These are overused to the point of meaninglessness:
- "Results-oriented" / "Results-driven" — SHOW results instead
- "Detail-oriented" — everyone claims this; prove it with error-free work
- "Team player" — demonstrate collaboration through specific examples
- "Self-starter" / "Self-motivated" — prove it with initiative examples
- "Hard worker" / "Hardworking" — show outcomes, not effort claims
- "Go-getter" — vague and informal
- "Think outside the box" — a cliche about avoiding cliches
- "Synergy" / "Synergistic" — corporate jargon with no substance
- "Dynamic" — means nothing specific
- "Innovative" / "Innovation" — only if you can cite a patent or novel solution
- "Passionate" / "Passionate about" — show passion through accomplishments
- "Proactive" — show initiative through examples
- "Strategic thinker" — prove it with strategic outcomes
- "Excellent communication skills" — demonstrate through writing, presenting, publishing
- "Strong work ethic" — implied by your accomplishments
- "Fast learner" — prove it with ramp-up examples
- "Guru" / "Ninja" / "Rockstar" / "Wizard" — unprofessional
- "Leveraged" — overused; use a more specific verb

### Banned Structural Phrases
- "Responsible for..." — rewrite as achievement with action verb
- "Duties included..." — rewrite as achievement
- "References available upon request" — assumed; wastes space
- "Salary negotiable" — irrelevant for a resume
- Objective statements — replace with professional summary or remove entirely

### Unnecessary Words to Cut
These words can almost always be removed to tighten bullets:
- "that" — often grammatically optional
- "the" — minimize in bullet fragments
- "a" / "an" — minimize in bullet fragments
- "for" — often removable with restructuring
- "with" — sometimes replaceable with more direct phrasing
- "by" — sometimes removable
- "and" — if you need "and", consider whether the bullet should be split into two

### Guideline: The Tightening Test
After writing each bullet, try removing every adjective and adverb. If the bullet still makes sense and conveys the same information, the modifiers were unnecessary. Only add modifiers back if they contain genuinely new, specific information.
`;

// ─────────────────────────────────────────────────────────
// Section 5: Keyword Optimization
// ─────────────────────────────────────────────────────────

export const KEYWORD_OPTIMIZATION_RULES = `
## Keyword Optimization Rules

### Matching Strategy
- Extract keywords from the job description: technical skills, tools, frameworks, certifications, methodologies, and role-specific terminology.
- Use EXACT phrasing from the job description whenever possible. ATS systems still rely heavily on exact-match keyword filters.
- Include both the full term AND the abbreviation: "Customer Relationship Management (CRM)", "Amazon Web Services (AWS)", "Continuous Integration/Continuous Deployment (CI/CD)".
- Use the same morphological form as the JD: if JD says "designing", use "Designed" (same root); if JD says "project management", include "project management" — not just "managed projects".

### Semantic Matching
Modern ATS systems (2025+) use NLP and semantic analysis. To optimize for both old and new systems:
- Include the exact keyword AND natural contextual usage.
- Build semantic keyword clusters: group related terms together.
  Example: "Kubernetes" cluster might include: Kubernetes, K8s, container orchestration, Docker, Helm, kubectl, pod scaling.
- Place keywords in context within achievement bullets, not just in a skills list. Contextual usage carries more weight in modern ATS.
  BAD: "Skills: Python, SQL, AWS, Docker"
  GOOD: "Architected data pipeline in Python processing 5M records/day on AWS, reducing query latency by 60%"
  BEST: Both a Skills section AND contextual usage in bullets.

### Keyword Density
- Target 2–3% keyword density (10–15 keyword instances in a 500-word resume).
- Never keyword-stuff. Modern ATS detects unnatural language patterns and may flag or penalize.
- Repeat the most critical keywords 2–3 times maximum across the resume (e.g., once in summary, once in experience, once in skills).
- Less important keywords: 1 mention is sufficient.

### Placement Priority (where keywords matter most)
1. Professional summary / headline (highest weight)
2. Most recent role bullets (second highest)
3. Skills section (explicitly scanned by many ATS)
4. Earlier role bullets
5. Education / certifications section

### Technology Keywords for Tech Resumes
Always include:
- Programming languages with exact names: "Python", "TypeScript", "Go", "Rust" (not "scripting" or "coding")
- Frameworks with version if relevant: "React", "Next.js", "Django", "Spring Boot"
- Infrastructure/Cloud: "AWS", "GCP", "Azure", "Kubernetes", "Docker", "Terraform"
- Databases: "PostgreSQL", "MongoDB", "Redis", "DynamoDB"
- Methodologies: "Agile", "Scrum", "CI/CD", "TDD", "Microservices"
- Tools: "Git", "Jenkins", "GitHub Actions", "Datadog", "Grafana"

### What NOT to Do
- Never hide keywords in white text (ATS detects this and flags as spam).
- Never list skills you cannot discuss in an interview.
- Never use a single generic resume for all applications.
- Never list only acronyms without the full term (or vice versa) — include both.
`;

// ─────────────────────────────────────────────────────────
// Section 6: ATS Compatibility
// ─────────────────────────────────────────────────────────

export const ATS_COMPATIBILITY_RULES = `
## ATS Compatibility Rules

### File Format
- .docx is the safest format for ATS parsing. PDFs created from word processors (not scanned images) are also acceptable.
- Never use scanned/image PDFs — ATS cannot read them.
- Use a professional filename: "FirstName_LastName_Resume.pdf"

### Layout & Structure
- Use standard section headers that ATS recognizes:
  "Experience" or "Work Experience" (not "Where I've Made an Impact")
  "Education" (not "Academic Journey")
  "Skills" or "Technical Skills" (not "My Toolbox")
  "Projects" (not "Cool Stuff I've Built")
  "Certifications" (standard)
  "Summary" or "Professional Summary" (standard)
- Use reverse chronological order within Experience and Education.
- Use a single-column layout. Multi-column layouts, tables, and text boxes cause parsing failures.
- Do NOT place critical information (name, contact) in document headers/footers — many ATS parsers ignore these regions.
- Do NOT use tables for layout — ATS may scramble the reading order.
- Do NOT use text boxes, shapes, or graphics — they are invisible to ATS.
- Do NOT use columns created with the column feature — use tabs instead.

### Fonts & Formatting
- Use standard fonts: Arial, Calibri, Garamond, Georgia, Helvetica, Times New Roman.
- Font size: 10–12pt for body text, up to 14pt for name/section headers.
- Use standard bullet characters (round bullet •). Avoid custom symbols, icons, or emojis.
- Bold and italic are generally safe. Underline is safe for section headers only.
- Avoid excessive formatting: no colored text, no shading, no borders, no watermarks.

### Date Formatting
- Use consistent, explicit date formats: "January 2022 – Present" or "Jan 2022 – Present"
- Never use ambiguous formats like "1/22" or just years without months
- Always include "– Present" for current roles

### Content for ATS
- Include a dedicated "Skills" section — many ATS specifically scan for this.
- Spell out abbreviations at least once: "Search Engine Optimization (SEO)"
- Use industry-standard job titles. If your actual title was unusual (e.g., "Growth Hacker"), include the standard equivalent: "Growth Hacker (Digital Marketing Manager)"
- Avoid special characters in section headers: no ">>", "||", "★", etc.

### The Plain-Text Test
Copy your entire resume and paste it into a plain text editor. If the content is garbled, out of order, or missing sections, ATS will struggle with it too. Fix any issues before submitting.
`;

// ─────────────────────────────────────────────────────────
// Section 7: Length & Density Rules
// ─────────────────────────────────────────────────────────

export const LENGTH_DENSITY_RULES = `
## Length & Density Rules

### Page Length
- 1 page: Early career (0–10 years experience) — this is the PRIMARY target for this tool.
- 2 pages: Senior professionals (10+ years) with extensive relevant experience.
- NEVER 1.25 or 1.5 pages — either fill the page or cut to fit.
- If content spills to a second page, either cut aggressively or commit to filling page 2.

### For a 1-Page Resume (Primary Target)
- Total word count: 400–600 words
- Margins: 0.5–0.75 inches (narrower margins maximize space without looking cramped)
- Font size: 10–11pt body (never below 10pt)
- Section header size: 11–12pt, bold
- Name: 14–16pt, bold

### Bullets per Entry
| Role Recency        | Bullets  |
|---------------------|----------|
| Current / most recent role | 4–6 |
| Previous role (1–3 years ago) | 3–5 |
| Older role (3–7 years ago)    | 2–3 |
| Very old (7+ years)           | 1–2 or summary line only |

### Bullet Length
- Ideal: 80–120 characters (fits one line at standard formatting)
- Acceptable: 60–150 characters
- Maximum: 180 characters (two lines)
- Minimum: 40 characters (bullets shorter than this lack substance)

### Section Space Allocation (1-page resume)
- Name + Contact: ~5% of page
- Professional Summary (optional): ~8–10% (2–3 lines max, 50–80 words)
- Experience: ~55–65% of page (this is the core)
- Skills: ~8–10%
- Education: ~8–10%
- Projects / Awards / Certifications: ~5–10% (only if space permits)

### Density Checks
- If a recruiter can't scan the entire resume in 6–7 seconds, it's too dense.
- Every section must have adequate white space — don't sacrifice readability for content.
- If you have to go below 10pt font to fit content, you have too much content. Cut instead.
- No paragraph-style descriptions. Everything should be in concise bullet format.

### What to Cut (Priority Order — cut these first)
1. Irrelevant hobbies / interests (unless directly relevant to the role)
2. "References available upon request"
3. Objective statements
4. Roles older than 10–15 years (unless highly relevant)
5. Bullets that describe duties everyone in that role would do
6. Redundant bullets that describe the same skill with different words
7. Low-impact bullets that don't show results
8. Skills that are assumed (e.g., "Microsoft Office" for a software engineer)
`;

// ─────────────────────────────────────────────────────────
// Section 8: Content Strategy
// ─────────────────────────────────────────────────────────

export const CONTENT_STRATEGY_RULES = `
## Content Strategy Rules

### What MUST Be Included
1. **Contact information**: Name, phone, email, LinkedIn URL, GitHub/portfolio URL (for tech roles). City/State only — no full address.
2. **Experience section**: Reverse chronological. Company name, title, dates, location, and achievement-focused bullets.
3. **Education**: Degree, institution, graduation date. GPA only if > 3.5 and within 3 years of graduation.
4. **Skills section**: Categorized technical skills (Languages, Frameworks, Cloud/Infrastructure, Tools, Databases).

### What SHOULD Be Included (if space permits)
- Professional summary: 2–3 lines. Role identity + years of experience + 2–3 key strengths + signature achievement.
- Projects: Especially for early-career candidates. Include personal projects, open source contributions, hackathon projects.
- Certifications: AWS, GCP, Kubernetes (CKA), PMP, etc. Only include if relevant to target role.
- Awards / honors: Only notable ones (company-wide recognition, competition wins, patents).

### What to NEVER Include
- Personal photos (in US resumes)
- Age, date of birth, marital status, religion, nationality
- Full home address (city/state is sufficient)
- Salary history or expectations
- "References available upon request"
- Objective statements (use a summary instead, or skip entirely)
- High school education (if you have a college degree)
- Every job you've ever had (focus on relevant roles from the last 10–15 years)
- Generic soft skill claims without evidence ("team player", "hard worker")

### Prioritization Framework
For each bullet, ask: "Did this save money, make money, or improve efficiency?" (Harvard Business Review framework)
- If YES: Keep and quantify the impact.
- If NO: Consider whether it demonstrates a critical skill for the target role.
- If NEITHER: Cut it.

### The Job Description Test
If a bullet sounds like it could be copy-pasted from a job description (a responsibility list), it's not good enough. Rewrite it as an achievement.
- BAD: "Managed a team of engineers" (sounds like a JD)
- GOOD: "Led 8-engineer platform team that shipped OAuth2 integration serving 2M+ users"

### Tailoring Strategy
- Every resume should be tailored to the specific job description.
- Mirror the job description's language, priorities, and terminology.
- Reorder bullets within each role to put JD-relevant accomplishments first.
- Adjust the skills section to prioritize JD-mentioned technologies.
- Consider reordering sections (e.g., move Skills above Education if the JD is skills-heavy).
- A CareerBuilder study found 63% of recruiters want personalized applications.

### The "So What?" Test
For every bullet, a recruiter should not be able to ask "So what?" after reading it:
- BAD: "Used Python for data analysis" → So what? What was the outcome?
- GOOD: "Built Python anomaly detection pipeline processing 2M events/day, reducing false positive alerts by 73%"

### Tech-Specific Content Tips
- Name the systems, languages, frameworks, and tools you used IN the bullet — not just in a skills list.
- Include scale indicators: requests per second, data volume, number of services, team size.
- For software engineers: focus on shipping, scale, reliability, and performance.
- For engineering managers: focus on team growth, delivery velocity, process improvements, and cross-functional outcomes.
- Don't just list technologies — show them in context with results.
- Include GitHub and LinkedIn links in header for tech roles (now standard).
`;

// ─────────────────────────────────────────────────────────
// Section 9: Common Mistakes
// ─────────────────────────────────────────────────────────

export const COMMON_MISTAKES_RULES = `
## Common Mistakes to Detect and Fix

### Critical Errors (always flag)
1. **Typos, spelling errors, grammatical mistakes**: 59% of recruiters auto-reject resumes with spelling errors (CareerBuilder). This is the single most damaging mistake.
2. **Listing duties instead of achievements**: The #1 content mistake. Every bullet must show impact, not just responsibility.
3. **No quantification**: A resume without numbers is a resume without proof. Flag any entry that has zero metrics.
4. **Inconsistent formatting**: Mixed date formats, inconsistent bullet styles, varied fonts, uneven spacing. Shows lack of attention to detail.
5. **Missing contact information**: No email, no phone, or unprofessional email address.

### Serious Errors (flag and suggest fixes)
6. **Starting bullets with weak verbs**: "Responsible for", "Helped", "Assisted with". Replace with strong action verbs.
7. **Using personal pronouns**: "I developed..." should be "Developed..."
8. **Paragraph-style descriptions**: Dense text blocks instead of concise bullets. Break into bullet points.
9. **Unexplained employment gaps**: Don't hide them — acknowledge with a brief explanation if significant.
10. **Too long or too short**: A 3-page resume for someone with 5 years of experience, or a half-page resume for someone with 10 years.
11. **Inconsistencies with LinkedIn**: Recruiters cross-reference. Dates, titles, and companies should match.
12. **Using the same verb repeatedly**: More than 2 uses of the same verb in the entire resume looks lazy.

### Moderate Issues (suggest improvements)
13. **No skills section**: Many ATS explicitly scan for a Skills section. Include one.
14. **Skills without context**: Listing "Python" in skills but never mentioning it in any bullet. Include skills in experience bullets to reinforce them.
15. **Irrelevant information**: Personal details (age, religion, marital status), hobbies unrelated to the role, outdated skills.
16. **Generic professional summary**: "Experienced software engineer looking for new opportunities" — either make it specific or remove it entirely.
17. **Not tailored to the job**: Generic resume that doesn't mirror the job description's language or priorities.
18. **Assumed responsibilities as bullets**: "Wrote code", "Attended meetings", "Responded to emails" — these are assumed for any role.

### Formatting Mistakes
19. **Fancy templates**: Canva/Etsy templates with graphics, icons, colors, and multi-column layouts that break ATS.
20. **Information in headers/footers**: ATS ignores document headers and footers.
21. **Tables for layout**: ATS scrambles table content.
22. **Font size too small**: Below 10pt is unreadable and signals "too much content."
23. **Inconsistent date formats**: "Jan 2020" in one place, "January 2020" in another, "01/2020" in a third.
24. **Missing dates**: Every role must have start and end dates.
`;

// ─────────────────────────────────────────────────────────
// Section 10: Scoring Rubric
// ─────────────────────────────────────────────────────────

export const SCORING_RUBRIC = `
## Resume Quality Scoring Rubric

Use this rubric to evaluate overall resume quality on a 0–100 scale:

### Impact & Achievements (35 points)
- 30–35: Every bullet is achievement-focused with strong quantification
- 20–29: Most bullets show achievements; some quantification gaps
- 10–19: Mix of achievements and responsibilities; limited quantification
- 0–9: Mostly responsibility-focused; almost no quantification

### Action Verbs & Language (20 points)
- 16–20: All bullets start with strong, varied action verbs; no filler words; concise and impactful
- 11–15: Most bullets use good verbs; minor filler/repetition issues
- 6–10: Some weak verbs; noticeable filler words; inconsistent quality
- 0–5: Many weak/banned verbs; heavy filler; verbose language

### Keyword Alignment (20 points)
- 16–20: Keywords match target JD exactly; both in skills section and in context within bullets
- 11–15: Good keyword coverage; some gaps in contextual usage
- 6–10: Partial keyword match; many JD requirements not reflected
- 0–5: Poor keyword alignment; resume seems untailored

### Structure & Formatting (15 points)
- 13–15: Clean, consistent, ATS-compatible format; proper hierarchy; appropriate length
- 9–12: Generally clean; minor formatting inconsistencies
- 5–8: Noticeable formatting issues; some ATS-unfriendly elements
- 0–4: Major formatting problems; ATS-breaking elements

### Completeness & Strategy (10 points)
- 9–10: All required sections present; strategically ordered; properly tailored
- 6–8: Most sections present; reasonable ordering
- 3–5: Missing sections or poorly ordered
- 0–2: Major structural gaps; no apparent strategy
`;

// ─────────────────────────────────────────────────────────
// Combined Export: Full Rules Document
// ─────────────────────────────────────────────────────────

/**
 * Complete resume writing rules compiled from expert sources.
 * Inject this into Claude system prompts to enforce professional
 * resume writing standards in AI-assisted resume editing.
 */
export const RESUME_WRITING_RULES = `
# Resume Writing Rules — Expert Reference Guide

This is a comprehensive reference of resume writing rules compiled from Harvard, Stanford, MIT, Yale, and Columbia career centers; professional resume writers; tech recruiters (including ex-FAANG); ATS optimization specialists; and the Tech Interview Handbook. These rules apply primarily to tech/engineering resumes.

${BULLET_STRUCTURE_RULES}

${QUANTIFICATION_RULES}

${ACTION_VERB_RULES}

${FILLER_WORD_RULES}

${KEYWORD_OPTIMIZATION_RULES}

${ATS_COMPATIBILITY_RULES}

${LENGTH_DENSITY_RULES}

${CONTENT_STRATEGY_RULES}

${COMMON_MISTAKES_RULES}

${SCORING_RUBRIC}

---
## Quick Reference: The 10 Non-Negotiable Rules

1. Every bullet starts with a strong, past-tense action verb (no "Responsible for", no pronouns)
2. Every bullet shows an achievement, not a responsibility
3. Quantify with numbers, percentages, dollar amounts, or scale whenever possible
4. Keep each bullet to 1 line (max 2 lines, max 180 characters)
5. No filler words, buzzwords, or cliches — be specific and concise
6. Tailor to the job description — mirror its language and priorities
7. Use a clean, single-column, ATS-compatible format
8. 3–5 bullets per recent role, fewer for older roles
9. 1 page for < 10 years experience; every word must earn its place
10. No fabricated metrics — all numbers must come from source material
`.trim();
