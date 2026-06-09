const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3005;
const DB_FILE = path.join(__dirname, 'db.json');

// Default initial database seed
const initialSeed = {
  users: [
    { id: 'u1', username: 'Elena Rostova', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100', points: 0, role: 'user', questionsCount: 0, answersCount: 0, solutionsCount: 0 },
    { id: 'u2', username: 'Marcus Chen', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100', points: 0, role: 'moderator', questionsCount: 0, answersCount: 0, solutionsCount: 0 },
    { id: 'u3', username: 'Sarah Jenkins', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100', points: 0, role: 'admin', questionsCount: 0, answersCount: 0, solutionsCount: 0 },
    { id: 'u4', username: 'Kenji Sato', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=100', points: 0, role: 'user', questionsCount: 0, answersCount: 0, solutionsCount: 0 }
  ],
  questions: [],
  notifications: [],
  dailyChallenges: [
    { id: 'c1', title: 'Upvote a solution card', pointsReward: 10, completed: false },
    { id: 'c2', title: 'Submit a question with categories', pointsReward: 20, completed: false },
    { id: 'c3', title: 'Write an answer to unresolved FAQ', pointsReward: 30, completed: false }
  ]
};;

// Ensure db.json exists
function loadDatabase() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialSeed, null, 2), 'utf8');
      return initialSeed;
    }
    const content = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    console.error('Error loading DB file. Re-creating template seed.', err);
    return initialSeed;
  }
}

function saveDatabase(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to write database file', err);
  }
}

// Helper: parse POST request JSON bodies
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let bodyData = '';
    req.on('data', chunk => {
      bodyData += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(bodyData ? JSON.parse(bodyData) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', err => reject(err));
  });
}

// Server logic
const server = http.createServer(async (req, res) => {
  // CORS configuration
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();

  // Load Database state
  const db = loadDatabase();

  // ================= API ENDPOINTS =================

  // GET /api/questions
  if (pathname === '/api/questions' && method === 'GET') {
    const category = parsedUrl.query.category || 'all';
    const sort = parsedUrl.query.sort || 'newest';
    const q = parsedUrl.query.q || '';

    let list = [...db.questions];

    if (category !== 'all') {
      list = list.filter(item => item.category === category);
    }
    if (q) {
      const sq = q.toLowerCase();
      list = list.filter(item => 
        item.title.toLowerCase().includes(sq) || 
        item.description.toLowerCase().includes(sq) ||
        item.tags.some(t => t.toLowerCase().includes(sq))
      );
    }

    if (sort === 'newest') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sort === 'popular') {
      list.sort((a, b) => (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes));
    } else if (sort === 'unresolved') {
      list = list.filter(item => !item.isResolved);
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(list));
    return;
  }

  // GET /api/questions/:id
  const qDetailMatch = pathname.match(/^\/api\/questions\/([a-zA-Z0-9_-]+)$/);
  if (qDetailMatch && method === 'GET') {
    const id = qDetailMatch[1];
    const question = db.questions.find(item => item.id === id);
    if (!question) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Question not found' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(question));
    return;
  }

  // POST /api/questions
  if (pathname === '/api/questions' && method === 'POST') {
    try {
      const body = await parseBody(req);
      const userId = req.headers['x-user-id'] || 'u1';
      let user = db.users.find(u => u.id === userId);
      if (!user) {
        user = { id: userId, username: userId, avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100', points: 0, role: 'user', questionsCount: 0, answersCount: 0, solutionsCount: 0 };
        db.users.push(user);
      }
      const newQuestion = {
        id: 'q_' + Math.random().toString(36).substr(2, 9),
        title: body.title,
        description: body.description,
        category: body.category,
        tags: body.tags || [],
        authorId: user.id,
        authorName: user.username,
        authorAvatar: user.avatar,
        createdAt: new Date().toISOString(),
        upvotes: 1,
        downvotes: 0,
        isResolved: false,
        flaggedCount: 0,
        answers: []
      };

      db.questions.push(newQuestion);
      
      // Update stats
      if (user) {
        user.points += 15;
        user.questionsCount += 1;
        
        // Complete challenge check
        const challenge = db.dailyChallenges.find(c => c.id === 'c2');
        if (challenge && !challenge.completed) {
          challenge.completed = true;
          user.points += challenge.pointsReward;
          db.notifications.push({
            id: 'n_' + Date.now(),
            text: `Completed Challenge: "${challenge.title}" (+${challenge.pointsReward} pts)!`,
            type: 'upvote',
            createdAt: new Date().toISOString(),
            isRead: false
          });
        }
      }

      saveDatabase(db);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(newQuestion));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON request payload' }));
    }
    return;
  }

  // POST /api/questions/:id/answers
  const answerPostMatch = pathname.match(/^\/api\/questions\/([a-zA-Z0-9_-]+)\/answers$/);
  if (answerPostMatch && method === 'POST') {
    try {
      const qid = answerPostMatch[1];
      const question = db.questions.find(item => item.id === qid);
      if (!question) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Question not found' }));
        return;
      }
      
      const body = await parseBody(req);
      const userId = req.headers['x-user-id'] || 'u1';
      let user = db.users.find(u => u.id === userId);
      if (!user) {
        user = { id: userId, username: userId, avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100', points: 0, role: 'user', questionsCount: 0, answersCount: 0, solutionsCount: 0 };
        db.users.push(user);
      }
      const newAnswer = {
        id: 'a_' + Math.random().toString(36).substr(2, 9),
        description: body.description,
        authorId: user.id,
        authorName: user.username,
        authorAvatar: user.avatar,
        createdAt: new Date().toISOString(),
        upvotes: 0,
        downvotes: 0,
        isCorrect: false,
        flaggedCount: 0
      };
      
      question.answers.push(newAnswer);
      
      if (user) {
        user.points += 10;
        user.answersCount += 1;
        const challenge = db.dailyChallenges.find(c => c.id === 'c3');
        if (challenge && !challenge.completed) {
          challenge.completed = true;
          user.points += challenge.pointsReward;
        }
      }

      // Notify question owner
      if (question.authorId !== userId) {
        db.notifications.push({
          id: 'n_' + Date.now(),
          text: `${user.username} posted an answer to your question: "${question.title.substring(0, 30)}..."`,
          type: 'answer',
          createdAt: new Date().toISOString(),
          isRead: false
        });
      }

      saveDatabase(db);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(question));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON request payload' }));
    }
    return;
  }

  // POST /api/questions/:id/vote
  const voteQMatch = pathname.match(/^\/api\/questions\/([a-zA-Z0-9_-]+)\/vote$/);
  if (voteQMatch && method === 'POST') {
    try {
      const qid = voteQMatch[1];
      const question = db.questions.find(item => item.id === qid);
      if (!question) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Question not found' }));
        return;
      }
      const body = await parseBody(req);
      const voteType = body.voteType; // upvote / downvote

      if (voteType === 'upvote') {
        question.upvotes += 1;
        const author = db.users.find(u => u.id === question.authorId);
        if (author) author.points += 5;
      } else {
        question.downvotes += 1;
      }
      
      saveDatabase(db);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(question));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid payload' }));
    }
    return;
  }

  // POST /api/answers/:id/vote
  const voteAMatch = pathname.match(/^\/api\/answers\/([a-zA-Z0-9_-]+)\/vote$/);
  if (voteAMatch && method === 'POST') {
    try {
      const aid = voteAMatch[1];
      let parentQuestion = null;
      let targetAnswer = null;
      
      for (const q of db.questions) {
        const ans = q.answers.find(a => a.id === aid);
        if (ans) {
          parentQuestion = q;
          targetAnswer = ans;
          break;
        }
      }
      
      if (!targetAnswer) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Answer not found' }));
        return;
      }
      
      const body = await parseBody(req);
      if (body.voteType === 'upvote') {
        targetAnswer.upvotes += 1;
        const author = db.users.find(u => u.id === targetAnswer.authorId);
        if (author) author.points += 5;
        
        // Challenge complete trigger (Upvoted a solution)
        const cUpvote = db.dailyChallenges.find(c => c.id === 'c1');
        if (cUpvote && !cUpvote.completed) {
          cUpvote.completed = true;
          const user = db.users.find(u => u.id === 'u1');
          if (user) user.points += cUpvote.pointsReward;
        }
      } else {
        targetAnswer.downvotes += 1;
      }

      saveDatabase(db);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(parentQuestion));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid request' }));
    }
    return;
  }

  // POST /api/questions/:id/resolve
  const resolveQMatch = pathname.match(/^\/api\/questions\/([a-zA-Z0-9_-]+)\/resolve$/);
  if (resolveQMatch && method === 'POST') {
    try {
      const qid = resolveQMatch[1];
      const question = db.questions.find(item => item.id === qid);
      if (!question) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Question not found' }));
        return;
      }
      
      const body = await parseBody(req);
      const answer = question.answers.find(a => a.id === body.answerId);
      if (!answer) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Answer not found' }));
        return;
      }
      
      question.isResolved = true;
      answer.isCorrect = true;
      
      const answerAuthor = db.users.find(u => u.id === answer.authorId);
      if (answerAuthor) {
        answerAuthor.points += 50;
        answerAuthor.solutionsCount += 1;
        const userId = req.headers['x-user-id'] || 'u1';
        const user = db.users.find(u => u.id === userId) || { username: 'Elena Rostova' };
        db.notifications.push({
          id: 'n_' + Date.now(),
          text: `Your answer was accepted as verified solution by ${user.username}! (+50 pts)`,
          type: 'upvote',
          createdAt: new Date().toISOString(),
          isRead: false
        });
      }

      saveDatabase(db);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(question));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid payload' }));
    }
    return;
  }

  // POST /api/questions/:id/flag
  const flagQMatch = pathname.match(/^\/api\/questions\/([a-zA-Z0-9_-]+)\/flag$/);
  if (flagQMatch && method === 'POST') {
    const qid = flagQMatch[1];
    const question = db.questions.find(item => item.id === qid);
    if (question) {
      question.flaggedCount = (question.flaggedCount || 0) + 1;
      saveDatabase(db);
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true }));
    return;
  }

  // POST /api/answers/:id/flag
  const flagAMatch = pathname.match(/^\/api\/answers\/([a-zA-Z0-9_-]+)\/flag$/);
  if (flagAMatch && method === 'POST') {
    const aid = flagAMatch[1];
    for (const q of db.questions) {
      const ans = q.answers.find(a => a.id === aid);
      if (ans) {
        ans.flaggedCount = (ans.flaggedCount || 0) + 1;
        saveDatabase(db);
        break;
      }
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true }));
    return;
  }

  // GET /api/questions/duplicates
  if (pathname === '/api/questions/duplicates' && method === 'GET') {
    const title = parsedUrl.query.title || '';
    const cleanTitle = title.toLowerCase();
    if (!cleanTitle || cleanTitle.length < 5) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify([]));
      return;
    }
    const matches = db.questions
      .filter(q => q.title.toLowerCase().includes(cleanTitle) || cleanTitle.includes(q.title.toLowerCase()))
      .slice(0, 3);
      
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(matches));
    return;
  }

  // GET /api/tags/recommend
  if (pathname === '/api/tags/recommend' && method === 'GET') {
    const title = parsedUrl.query.title || '';
    const cleanTitle = title.toLowerCase();
    
    const dict = {
      react: ['react', 'frontend', 'javascript'],
      docker: ['docker', 'devops', 'container'],
      webpack: ['webpack', 'bundle', 'frontend'],
      node: ['node', 'backend', 'express'],
      postgres: ['postgres', 'sql', 'database'],
      security: ['security', 'auth', 'jwt']
    };
    
    let recs = ['general'];
    for (const key in dict) {
      if (cleanTitle.includes(key)) {
        recs = recs.concat(dict[key]);
      }
    }
    const finalRecs = [...new Set(recs)].slice(0, 4);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(finalRecs));
    return;
  }

  // POST /api/ai/draft
  if (pathname === '/api/ai/draft' && method === 'POST') {
    try {
      const body = await parseBody(req);
      const title = body.title || 'General FAQ';
      const draft = `### Problem Context\nDescribe details here regarding "${title}"...\n\n### Code Fragment / Stacktrace\n\`\`\`js\n// Paste code details here\n\`\`\`\n\n### Steps taken\n1. Explain step 1\n2. Explain step 2\n\n### Expected Solution\nState what behavior was expected instead.`;
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ draft }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid template request' }));
    }
    return;
  }

  // GET /api/leaderboard
  if (pathname === '/api/leaderboard' && method === 'GET') {
    db.users.forEach(u => {
      u.questionsCount = db.questions.filter(q => q.authorId === u.id).length;
      u.answersCount = db.questions.reduce((sum, q) => sum + q.answers.filter(a => a.authorId === u.id).length, 0);
      u.solutionsCount = db.questions.reduce((sum, q) => sum + q.answers.filter(a => a.authorId === u.id && a.isCorrect).length, 0);
    });
    db.users.sort((a, b) => b.points - a.points);
    saveDatabase(db);

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(db.users));
    return;
  }

  // GET /api/analytics
  if (pathname === '/api/analytics' && method === 'GET') {
    const totalQ = db.questions.length;
    const resolvedQ = db.questions.filter(q => q.isResolved).length;
    const totalUpvotes = db.questions.reduce((sum, q) => sum + q.upvotes + q.answers.reduce((s, a) => s + a.upvotes, 0), 0);
    const totalUsers = db.users.length;

    const activityTrend = [
      { date: '06/04', count: 1 },
      { date: '06/05', count: 2 },
      { date: '06/06', count: 1 },
      { date: '06/07', count: 3 },
      { date: '06/08', count: totalQ }
    ];

    const categoriesMap = {};
    db.questions.forEach(q => {
      categoriesMap[q.category] = (categoriesMap[q.category] || 0) + 1;
    });

    const categoryDistribution = Object.keys(categoriesMap).map(cat => ({
      category: cat.toUpperCase(),
      count: categoriesMap[cat],
      color: cat === 'frontend' ? '#94a3b8' : cat === 'backend' ? '#475569' : cat === 'devops' ? '#1e293b' : cat === 'security' ? '#0f172a' : '#cbd5e1'
    }));

    if (categoryDistribution.length === 0) {
      categoryDistribution.push({ category: 'GENERAL', count: 1, color: '#f59e0b' });
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      totalQuestions: totalQ,
      resolvedSolutions: resolvedQ,
      totalUpvotes: totalUpvotes,
      engagementRate: Math.round((resolvedQ / (totalQ || 1)) * 100),
      activityTrend,
      categoryDistribution
    }));
    return;
  }

  // GET /api/notifications
  if (pathname === '/api/notifications' && method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(db.notifications));
    return;
  }

  // POST /api/notifications/:id/read
  const readNMatch = pathname.match(/^\/api\/notifications\/([a-zA-Z0-9_-]+)\/read$/);
  if (readNMatch && method === 'POST') {
    const nid = readNMatch[1];
    const n = db.notifications.find(item => item.id === nid);
    if (n) {
      n.isRead = true;
      saveDatabase(db);
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true }));
    return;
  }

  // POST /api/notifications/read-all
  if (pathname === '/api/notifications/read-all' && method === 'POST') {
    db.notifications.forEach(n => n.isRead = true);
    saveDatabase(db);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true }));
    return;
  }

  // GET /api/moderation
  if (pathname === '/api/moderation' && method === 'GET') {
    const qFlags = db.questions
      .filter(q => q.flaggedCount > 0)
      .map(q => ({ id: q.id, title: q.title, description: q.description, authorName: q.authorName, createdAt: q.createdAt, type: 'question' }));
    
    const aFlags = [];
    db.questions.forEach(q => {
      q.answers.forEach(a => {
        if (a.flaggedCount > 0) {
          aFlags.push({ id: a.id, title: `Answer context: "${q.title.substring(0,30)}..."`, description: a.description, authorName: a.authorName, createdAt: a.createdAt, type: 'answer' });
        }
      });
    });

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify([...qFlags, ...aFlags]));
    return;
  }

  // POST /api/moderation/:id/action
  const modActionMatch = pathname.match(/^\/api\/moderation\/([a-zA-Z0-9_-]+)\/action$/);
  if (modActionMatch && method === 'POST') {
    try {
      const id = modActionMatch[1];
      const body = await parseBody(req);
      const type = body.type; // question / answer
      const action = body.action; // approve / delete

      if (type === 'question') {
        const index = db.questions.findIndex(q => q.id === id);
        if (index !== -1) {
          if (action === 'delete') {
            db.questions.splice(index, 1);
          } else {
            db.questions[index].flaggedCount = 0;
          }
        }
      } else {
        for (const q of db.questions) {
          const index = q.answers.findIndex(a => a.id === id);
          if (index !== -1) {
            if (action === 'delete') {
              q.answers.splice(index, 1);
            } else {
              q.answers[index].flaggedCount = 0;
            }
            break;
          }
        }
      }

      saveDatabase(db);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid mod action payload' }));
    }
    return;
  }

  // PUT /api/users/role
  if (pathname === '/api/users/role' && method === 'PUT') {
    try {
      const body = await parseBody(req);
      const userId = req.headers['x-user-id'] || 'u1';
      const u = db.users.find(item => item.id === userId);
      if (u) {
        u.role = body.role;
        saveDatabase(db);
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(u));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Failed updating role' }));
    }
    return;
  }

  // ================= STATIC FILES SERVING =================
  let filePath = '';
  if (pathname === '/' || pathname === '/index.html') {
    filePath = path.join(__dirname, 'public', 'index.html');
  } else {
    filePath = path.join(__dirname, 'public', pathname);
  }

  const extname = String(path.extname(filePath)).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
  };

  const contentType = mimeTypes[extname] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 File Not Found', 'utf-8');
      } else {
        res.writeHead(500);
        res.end(`Server Error: ${err.code}`);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });

});

server.listen(PORT, () => {
  console.log(`Backend Server running at http://localhost:${PORT}`);
  console.log(`Open http://localhost:${PORT} in your web browser to test the platform.`);
});
