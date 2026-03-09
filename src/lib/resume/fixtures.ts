/**
 * Sample ResumeDocument fixtures for testing.
 *
 * Uses static IDs (not nanoid-generated) for test stability.
 * Represents a realistic software engineer resume.
 */

import type { ResumeDocument } from '@/types/resume';

export const sampleResume: ResumeDocument = {
  id: 'resume-1',
  metadata: {
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane.doe@example.com',
    phone: '(555) 123-4567',
    location: 'San Francisco, CA',
    linkedin: 'https://linkedin.com/in/janedoe',
    github: 'https://github.com/janedoe',
    website: 'https://janedoe.dev',
    summary:
      'Senior software engineer with 7+ years of experience building scalable web applications. Passionate about developer tools, distributed systems, and mentoring junior engineers.',
  },
  sections: [
    {
      id: 'sec-exp',
      type: 'experience',
      title: 'Professional Experience',
      order: 0,
      visible: true,
      entries: [
        {
          id: 'exp-1',
          title: 'Senior Software Engineer',
          organization: 'Acme Corp',
          location: 'San Francisco, CA',
          startDate: '2021-03',
          endDate: undefined,
          url: undefined,
          bullets: [
            {
              id: 'bullet-1',
              text: 'Led migration of monolithic Node.js application to microservices architecture, reducing deployment time by 60% and improving system reliability to 99.95% uptime.',
              visible: true,
            },
            {
              id: 'bullet-2',
              text: 'Designed and implemented real-time data pipeline processing 2M+ events per day using Apache Kafka and PostgreSQL, enabling sub-second analytics dashboards.',
              visible: true,
            },
            {
              id: 'bullet-3',
              text: 'Mentored 4 junior engineers through code reviews, pair programming sessions, and weekly 1:1s, resulting in 2 promotions within 12 months.',
              visible: true,
            },
            {
              id: 'bullet-4',
              text: 'Introduced TypeScript across the frontend codebase, reducing production bugs by 35% and improving developer onboarding time from 2 weeks to 3 days.',
              visible: true,
            },
          ],
          skills: ['Node.js', 'TypeScript', 'Kafka', 'PostgreSQL', 'Microservices'],
          visible: true,
        },
        {
          id: 'exp-2',
          title: 'Software Engineer',
          organization: 'StartupXYZ',
          location: 'Remote',
          startDate: '2018-06',
          endDate: '2021-02',
          url: undefined,
          bullets: [
            {
              id: 'bullet-5',
              text: 'Built full-stack features for a SaaS platform serving 50K+ monthly active users using React, Node.js, and MongoDB.',
              visible: true,
            },
            {
              id: 'bullet-6',
              text: 'Implemented OAuth 2.0 authentication system with SSO support for enterprise clients, handling 100K+ daily auth requests.',
              visible: true,
            },
            {
              id: 'bullet-7',
              text: 'Optimized database queries and added Redis caching layer, reducing API response times from 800ms to under 100ms for critical endpoints.',
              visible: true,
            },
          ],
          skills: ['React', 'Node.js', 'MongoDB', 'Redis', 'OAuth'],
          visible: true,
        },
      ],
    },
    {
      id: 'sec-edu',
      type: 'education',
      title: 'Education',
      order: 1,
      visible: true,
      entries: [
        {
          id: 'edu-1',
          title: 'Bachelor of Science in Computer Science',
          organization: 'University of California, Berkeley',
          location: 'Berkeley, CA',
          startDate: '2014-08',
          endDate: '2018-05',
          url: undefined,
          bullets: [
            {
              id: 'bullet-8',
              text: 'GPA: 3.8/4.0, Dean\'s List all semesters.',
              visible: true,
            },
          ],
          skills: [],
          visible: true,
        },
      ],
    },
    {
      id: 'sec-skills',
      type: 'skills',
      title: 'Technical Skills',
      order: 2,
      visible: true,
      entries: [
        {
          id: 'skill-1',
          title: 'Languages & Frameworks',
          bullets: [],
          skills: [
            'TypeScript',
            'JavaScript',
            'Python',
            'React',
            'Next.js',
            'Node.js',
            'Express',
            'GraphQL',
          ],
          visible: true,
        },
        {
          id: 'skill-2',
          title: 'Infrastructure & Tools',
          bullets: [],
          skills: [
            'AWS',
            'Docker',
            'Kubernetes',
            'PostgreSQL',
            'MongoDB',
            'Redis',
            'Kafka',
            'Git',
          ],
          visible: true,
        },
      ],
    },
  ],
  templateId: 'classic',
  createdAt: '2025-01-15T10:00:00Z',
  updatedAt: '2025-01-15T14:30:00Z',
};
