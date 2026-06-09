/**
 * Mock NLP AI Assistant for Tag Recommendations, Draft Answers, and Toxicity Detection
 */

// Basic word list for toxicity checking
const TOXIC_WORDS = [
  'abuse', 'idiot', 'stupid', 'hate', 'scam', 'spam', 'trash', 
  'garbage', 'loser', 'asshole', 'bastard', 'bitch'
];

// Keyword to Tag mapping
const TAG_RULES = [
  { keywords: ['react', 'component', 'hook', 'useeffect', 'usestate', 'virtual dom'], tag: 'react' },
  { keywords: ['express', 'cors', 'middleware', 'router', 'app.use'], tag: 'express' },
  { keywords: ['node', 'npm', 'backend', 'fs', 'path'], tag: 'node' },
  { keywords: ['javascript', 'js', 'es6', 'promise', 'async', 'await', 'array'], tag: 'javascript' },
  { keywords: ['css', 'flexbox', 'grid', 'style', 'html', 'center'], tag: 'css' },
  { keywords: ['docker', 'container', 'dockerfile', 'compose'], tag: 'docker' },
  { keywords: ['git', 'commit', 'branch', 'push', 'pull', 'merge'], tag: 'git' },
  { keywords: ['jwt', 'auth', 'login', 'cookie', 'session', 'token'], tag: 'auth' },
  { keywords: ['sql', 'postgres', 'mysql', 'database', 'query', 'index'], tag: 'sql' },
  { keywords: ['mongodb', 'nosql', 'mongoose', 'document'], tag: 'mongodb' },
  { keywords: ['nextjs', 'next.js', 'server components'], tag: 'nextjs' },
  { keywords: ['error', 'warning', 'fail', 'exception', 'debug', 'crash'], tag: 'troubleshooting' }
];

// Keyword to Draft Answer mapping
const DRAFT_TEMPLATES = [
  {
    trigger: ['cors', 'access-control-allow-origin'],
    draft: `It looks like you are facing a Cross-Origin Resource Sharing (CORS) issue. 
In Express, you can resolve this quickly by installing the 'cors' package and applying it as a middleware:
\`\`\`javascript
const cors = require('cors');
app.use(cors({
  origin: 'http://localhost:your-frontend-port', // Or '*' for all origins
  credentials: true
}));
\`\`\`
Make sure this middleware is loaded BEFORE defining your API endpoints.`
  },
  {
    trigger: ['how to', 'how do i', 'guide'],
    draft: `Here is a structured guideline to achieve this:
1. **Define requirements**: Clearly map the variables, configurations, or schemas required.
2. **Setup boilerplate**: Start with simple isolated logic to verify functionality before integrating it with other application layers.
3. **Handle errors**: Wrap network or database operations inside try-catch blocks to prevent server crashes.
4. **Log variables**: Use simple logging or debug breakpoints to verify states along the execution chain.`
  },
  {
    trigger: ['error', 'warning', 'exception', 'fail', 'crash', 'not working'],
    draft: `To debug this error effectively, consider the following checklist:
- **Inspect the exact error message and line number** in the server logs or browser console.
- **Verify configuration parameters** (e.g. port numbers, database credentials, environment variables).
- **Check dependency versions**: Ensure that major API updates in recently installed packages did not deprecate the methods you are calling.
- **Verify data integrity**: Log output values or database queries immediately preceding the failure to ensure they are not undefined or null.`
  },
  {
    trigger: ['reset', 'password', 'auth', 'jwt'],
    draft: `For authentication and password management systems:
- **Never store passwords in plain text**: Use a hashing algorithm like bcrypt with a salt factor of 10 or higher.
- **Use JWT or Sessions**: Sign JWTs with a secure secret key stored in your environment variables, and verify them in a middleware.
- **Implement rate limiting** on login and password reset routes to mitigate brute force attacks.
- **Provide password reset links** that expire within a short timeframe (e.g., 1 hour) and check their authenticity using single-use reset tokens.`
  },
  {
    trigger: ['docker', 'container', 'dockerfile'],
    draft: `To containerize your application:
1. Create a \`Dockerfile\` in your project root.
2. Choose a lightweight base image: \`FROM node:18-alpine\`.
3. Set your working directory: \`WORKDIR /app\`.
4. Copy \`package.json\` and run \`npm install --only=production\`.
5. Copy your application source code.
6. Expose the port your server listens on: \`EXPOSE 3000\`.
7. Define the starting command: \`CMD ["node", "server.js"]\`.`
  }
];

/**
 * Perform toxicity detection on a given string content
 * @param {string} text 
 * @returns {object} { isToxic: boolean, reason: string|null }
 */
function checkToxicity(text) {
  if (!text) return { isToxic: false, reason: null };
  const lowercaseText = text.toLowerCase();
  for (const word of TOXIC_WORDS) {
    // Check if the word exists as a standalone token or part of text
    const wordPattern = new RegExp(`\\b${word}\\b`, 'i');
    if (wordPattern.test(lowercaseText)) {
      return {
        isToxic: true,
        reason: `Potential toxic or inappropriate term detected: "${word}"`
      };
    }
  }
  return { isToxic: false, reason: null };
}

/**
 * Recommend tags based on keyword matching in the title and content
 * @param {string} title 
 * @param {string} content 
 * @returns {string[]} Suggested tags
 */
function recommendTags(title, content) {
  const text = `${title || ''} ${content || ''}`.toLowerCase();
  const suggestions = new Set();
  
  for (const rule of TAG_RULES) {
    for (const keyword of rule.keywords) {
      if (text.includes(keyword)) {
        suggestions.add(rule.tag);
        break;
      }
    }
  }
  
  return Array.from(suggestions);
}

/**
 * Generate a draft answer based on keywords inside the question
 * @param {string} title 
 * @param {string} content 
 * @returns {string|null} Generated draft answer or null if no templates match
 */
function generateDraftAnswer(title, content) {
  const text = `${title || ''} ${content || ''}`.toLowerCase();
  
  for (const template of DRAFT_TEMPLATES) {
    for (const triggerWord of template.trigger) {
      if (text.includes(triggerWord)) {
        return template.draft;
      }
    }
  }
  
  // Fallback default draft answer
  return `This is an automated helper draft. Based on your question title, make sure you double-check configuration variables, verify dependency installations in package.json, and inspect stack traces.`;
}

module.exports = {
  checkToxicity,
  recommendTags,
  generateDraftAnswer
};
