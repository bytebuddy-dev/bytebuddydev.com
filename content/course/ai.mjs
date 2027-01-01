// The AI course: the path (parts + lessons). Lessons with a `file` are written; the rest show as "coming soon".
// Goes live only when COURSE_LIVE in build.mjs is true. Preview: COURSE=1 node build.mjs (writes preview/, git-ignored).
export const COURSE = {
  url: '/ai-course/',
  name: 'AI from Zero to Hero',
  parts: [
    {
      id: 'start', name: 'Start here', color: '#ffd400', promise: 'Know what AI is, and what it is not.',
      lessons: [
        { n: 1, t: 'What is AI?', d: 'A guessing machine that got very, very good.', slug: 'what-is-ai' },
        { n: 2, t: 'How does AI learn?', d: 'From examples and mistakes, like a child learning what a dog is.', slug: 'how-ai-learns' },
        { n: 3, t: 'What are tokens?', d: 'Why ChatGPT never sees your words.', slug: 'what-are-tokens' },
        { n: 4, t: 'How does ChatGPT write?', d: 'One guess at a time. Every time.', slug: 'how-chatgpt-writes' },
        { n: 5, t: 'Why does AI make things up?', d: 'Confident, polite and wrong.', slug: 'why-ai-makes-things-up' },
      ],
    },
    {
      id: 'use', name: 'Use it well', color: '#4ade80', promise: 'Get better answers than most people do.',
      lessons: [
        { n: 6, t: 'How to write a good prompt', d: 'Ask like you would ask a new colleague.' },
        { n: 7, t: 'Giving AI the right context', d: 'It only knows what is on its desk.' },
        { n: 8, t: 'Which AI model should I use?', d: 'Big, small, fast, cheap: pick one without guessing.' },
        { n: 9, t: 'Privacy and safety', d: 'What never to paste, and tricks to watch for.' },
        { n: 10, t: 'AI for everyday work', d: 'Emails, spreadsheets, studying, planning.' },
      ],
    },
    {
      id: 'inside', name: 'Look inside', color: '#38bdf8', promise: 'See how the machine really works.',
      lessons: [
        { n: 11, t: 'Neural networks', d: 'Thousands of tiny volume knobs.' },
        { n: 12, t: 'Embeddings', d: 'A map where similar meanings live close together.' },
        { n: 13, t: 'Attention and transformers', d: 'How AI knows what "it" means in a sentence.' },
        { n: 14, t: 'Training and fine-tuning', d: 'From reading a library to learning one job.' },
      ],
    },
    {
      id: 'build', name: 'Build with it', color: '#c084fc', promise: 'Make things that use AI, step by step.',
      lessons: [
        { n: 15, t: 'Your first AI app', d: 'Your code asks, the AI answers.' },
        { n: 16, t: 'Chat with your own files (RAG)', d: 'Give AI an open-book exam.' },
        { n: 17, t: 'Tools and MCP', d: 'Give AI hands, not only a mouth.' },
        { n: 18, t: 'Your first AI agent', d: 'AI that plans, acts and checks its work.' },
      ],
    },
    {
      id: 'hero', name: 'Hero', color: '#fb7185', promise: 'Ship something you can show in an interview.',
      lessons: [
        { n: 19, t: 'Testing and cost', d: 'Is it good? And what will the bill be?' },
        { n: 20, t: 'Final project', d: 'One real app that uses everything.' },
      ],
    },
  ],
};
