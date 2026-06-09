/**
 * Main Application Logic & State Controller
 * Handlers for routing, theme, API connections, mock database fallbacks, and real-time validation.
 */

// Global State
const state = {
  currentView: 'feed-view',
  currentSort: 'newest',
  currentCategory: 'all',
  searchQuery: '',
  questions: [],
  users: [],
  notifications: [],
  dailyChallenges: [],
  userVotes: {}, // { itemId: 'upvote' | 'downvote' | null }
  activeQuestionId: null,
  currentUser: {
    id: 'u1',
    username: 'Elena Rostova',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100',
    points: 420,
    role: 'user',
    questionsCount: 3,
    answersCount: 7,
    solutionsCount: 2
  },
  sandboxMode: false // set to true if backend connection fails
};

// API Base URL
const API_BASE = window.location.origin.includes('localhost') ? window.location.origin : 'http://localhost:3005';

// Mock Database Initializer (LocalStorage backup)
const MOCK_DB_KEY = 'FAQ_CROWD_MOCK_DATA';
const defaultMockData = {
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

// Initialize Mock DB in LocalStorage if missing
if (!localStorage.getItem(MOCK_DB_KEY)) {
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(defaultMockData));
}

// Helper to interact with LocalStorage
const mockDb = {
  get() {
    return JSON.parse(localStorage.getItem(MOCK_DB_KEY));
  },
  save(data) {
    localStorage.setItem(MOCK_DB_KEY, JSON.stringify(data));
  }
};

/**
 * Perform Network Request with Mock Sandbox Fallback
 */
async function apiCall(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-User-Id': (state && state.currentUser) ? state.currentUser.id : 'u1',
        ...(options.headers || {})
      }
    });
    if (!res.ok) {
      throw new Error(`API returned HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    if (!state.sandboxMode) {
      console.warn(`[API Connection Failed] Falling back to offline local storage sandbox mode. Error: ${err.message}`);
      state.sandboxMode = true;
      showToastBanner('Sandbox Mode Active (Local Database)');
    }
    return mockApiHandler(endpoint, options);
  }
}

/**
 * Mock API routes handler inside client (Sandbox mode fallback)
 */
function mockApiHandler(endpoint, options) {
  const db = mockDb.get();
  const method = options.method ? options.method.toUpperCase() : 'GET';
  const body = options.body ? JSON.parse(options.body) : null;

  // GET /api/questions
  if (endpoint.startsWith('/api/questions') && method === 'GET') {
    let list = [...db.questions];
    // Filters logic
    const urlParams = new URLSearchParams(endpoint.split('?')[1] || '');
    const category = urlParams.get('category') || 'all';
    const sort = urlParams.get('sort') || 'newest';
    const q = urlParams.get('q') || '';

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
    
    // Sort logic
    if (sort === 'newest') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sort === 'popular') {
      list.sort((a, b) => (b.upvotes - b.downvotes) - (a.upvotes - a.downvotes));
    } else if (sort === 'unresolved') {
      list = list.filter(item => !item.isResolved);
    }
    
    return list;
  }

  // GET /api/questions/:id
  const questionDetailMatch = endpoint.match(/\/api\/questions\/([a-zA-Z0-9_-]+)$/);
  if (questionDetailMatch && method === 'GET') {
    const id = questionDetailMatch[1];
    const question = db.questions.find(item => item.id === id);
    if (!question) throw new Error('Question not found');
    return question;
  }

  // POST /api/questions
  if (endpoint === '/api/questions' && method === 'POST') {
    const user = db.users.find(u => u.id === state.currentUser.id);
    const newQuestion = {
      id: 'q_' + Math.random().toString(36).substr(2, 9),
      title: body.title,
      description: body.description,
      category: body.category,
      tags: body.tags || [],
      authorId: state.currentUser.id,
      authorName: state.currentUser.username,
      authorAvatar: state.currentUser.avatar,
      createdAt: new Date().toISOString(),
      upvotes: 1,
      downvotes: 0,
      isResolved: false,
      flaggedCount: 0,
      answers: []
    };
    db.questions.push(newQuestion);
    
    // Award points
    user.points += 15;
    user.questionsCount += 1;
    // Complete challenge if needed
    const cSubmit = db.dailyChallenges.find(c => c.id === 'c2');
    if (cSubmit && !cSubmit.completed) {
      cSubmit.completed = true;
      user.points += cSubmit.pointsReward;
      db.notifications.push({
        id: 'n_' + Date.now(),
        text: `Completed Challenge: "${cSubmit.title}" (+${cSubmit.pointsReward} pts)!`,
        type: 'upvote',
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }

    mockDb.save(db);
    return newQuestion;
  }

  // POST /api/questions/:id/answers
  const answerMatch = endpoint.match(/\/api\/questions\/([a-zA-Z0-9_-]+)\/answers$/);
  if (answerMatch && method === 'POST') {
    const qid = answerMatch[1];
    const question = db.questions.find(item => item.id === qid);
    if (!question) throw new Error('Question not found');
    
    const user = db.users.find(u => u.id === state.currentUser.id);
    const newAnswer = {
      id: 'a_' + Math.random().toString(36).substr(2, 9),
      description: body.description,
      authorId: state.currentUser.id,
      authorName: state.currentUser.username,
      authorAvatar: state.currentUser.avatar,
      createdAt: new Date().toISOString(),
      upvotes: 0,
      downvotes: 0,
      isCorrect: false,
      flaggedCount: 0
    };
    
    question.answers.push(newAnswer);
    user.points += 10;
    user.answersCount += 1;

    // Challenge check
    const cAnswer = db.dailyChallenges.find(c => c.id === 'c3');
    if (cAnswer && !cAnswer.completed) {
      cAnswer.completed = true;
      user.points += cAnswer.pointsReward;
    }

    // Notify question author
    if (question.authorId !== state.currentUser.id) {
      db.notifications.push({
        id: 'n_' + Date.now(),
        text: `${state.currentUser.username} posted an answer to your question: "${question.title.substring(0, 30)}..."`,
        type: 'answer',
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }

    mockDb.save(db);
    return question;
  }

  // POST /api/questions/:id/vote
  const voteMatch = endpoint.match(/\/api\/questions\/([a-zA-Z0-9_-]+)\/vote$/);
  if (voteMatch && method === 'POST') {
    const qid = voteMatch[1];
    const question = db.questions.find(item => item.id === qid);
    if (!question) throw new Error('Question not found');
    
    const voteType = body.voteType; // 'upvote' | 'downvote' | null
    const prevVote = state.userVotes[qid];
    
    if (prevVote === voteType) {
      // Undo vote
      if (voteType === 'upvote') question.upvotes = Math.max(0, question.upvotes - 1);
      if (voteType === 'downvote') question.downvotes = Math.max(0, question.downvotes - 1);
      state.userVotes[qid] = null;
    } else {
      // Cancel previous vote if exists
      if (prevVote === 'upvote') question.upvotes = Math.max(0, question.upvotes - 1);
      if (prevVote === 'downvote') question.downvotes = Math.max(0, question.downvotes - 1);
      
      // Apply new vote
      if (voteType === 'upvote') {
        question.upvotes += 1;
        const author = db.users.find(u => u.id === question.authorId);
        if (author) author.points += 5;
        playAudioTone('upvote');
      }
      if (voteType === 'downvote') {
        question.downvotes += 1;
        playAudioTone('click');
      }
      state.userVotes[qid] = voteType;
    }
    
    mockDb.save(db);
    return question;
  }

  // POST /api/answers/:id/vote
  const ansVoteMatch = endpoint.match(/\/api\/answers\/([a-zA-Z0-9_-]+)\/vote$/);
  if (ansVoteMatch && method === 'POST') {
    const aid = ansVoteMatch[1];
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
    
    if (!targetAnswer) throw new Error('Answer not found');
    
    const voteType = body.voteType;
    const prevVote = state.userVotes[aid];
    
    if (prevVote === voteType) {
      if (voteType === 'upvote') targetAnswer.upvotes = Math.max(0, targetAnswer.upvotes - 1);
      if (voteType === 'downvote') targetAnswer.downvotes = Math.max(0, targetAnswer.downvotes - 1);
      state.userVotes[aid] = null;
    } else {
      if (prevVote === 'upvote') targetAnswer.upvotes = Math.max(0, targetAnswer.upvotes - 1);
      if (prevVote === 'downvote') targetAnswer.downvotes = Math.max(0, targetAnswer.downvotes - 1);
      
      if (voteType === 'upvote') {
        targetAnswer.upvotes += 1;
        const author = db.users.find(u => u.id === targetAnswer.authorId);
        if (author) author.points += 5;
        playAudioTone('upvote');
        
        // Challenge complete trigger (Upvoted a solution)
        const cUpvote = db.dailyChallenges.find(c => c.id === 'c1');
        if (cUpvote && !cUpvote.completed) {
          cUpvote.completed = true;
          const user = db.users.find(u => u.id === state.currentUser.id);
          user.points += cUpvote.pointsReward;
        }
      }
      if (voteType === 'downvote') {
        targetAnswer.downvotes += 1;
      }
      state.userVotes[aid] = voteType;
    }
    
    mockDb.save(db);
    return parentQuestion;
  }

  // POST /api/questions/:id/resolve
  const resolveMatch = endpoint.match(/\/api\/questions\/([a-zA-Z0-9_-]+)\/resolve$/);
  if (resolveMatch && method === 'POST') {
    const qid = resolveMatch[1];
    const question = db.questions.find(item => item.id === qid);
    if (!question) throw new Error('Question not found');
    
    const ansId = body.answerId;
    const answer = question.answers.find(a => a.id === ansId);
    if (!answer) throw new Error('Answer not found');
    
    question.isResolved = true;
    answer.isCorrect = true;
    
    // Reward answer author
    const author = db.users.find(u => u.id === answer.authorId);
    if (author) {
      author.points += 50;
      author.solutionsCount += 1;
      db.notifications.push({
        id: 'n_' + Date.now(),
        text: `Your answer was accepted as verified solution by ${state.currentUser.username}! (+50 pts)`,
        type: 'upvote',
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }
    
    mockDb.save(db);
    return question;
  }

  // POST /api/questions/:id/flag
  const flagQMatch = endpoint.match(/\/api\/questions\/([a-zA-Z0-9_-]+)\/flag$/);
  if (flagQMatch && method === 'POST') {
    const qid = flagQMatch[1];
    const question = db.questions.find(item => item.id === qid);
    if (question) {
      question.flaggedCount = (question.flaggedCount || 0) + 1;
      mockDb.save(db);
    }
    return { success: true };
  }

  // POST /api/answers/:id/flag
  const flagAMatch = endpoint.match(/\/api\/answers\/([a-zA-Z0-9_-]+)\/flag$/);
  if (flagAMatch && method === 'POST') {
    const aid = flagAMatch[1];
    for (const q of db.questions) {
      const ans = q.answers.find(a => a.id === aid);
      if (ans) {
        ans.flaggedCount = (ans.flaggedCount || 0) + 1;
        mockDb.save(db);
        break;
      }
    }
    return { success: true };
  }

  // GET /api/questions/duplicates?title=...
  if (endpoint.startsWith('/api/questions/duplicates') && method === 'GET') {
    const title = new URLSearchParams(endpoint.split('?')[1] || '').get('title') || '';
    const cleanTitle = title.toLowerCase();
    if (!cleanTitle || cleanTitle.length < 5) return [];
    
    // Simple similarity threshold match
    return db.questions
      .filter(q => q.title.toLowerCase().includes(cleanTitle) || cleanTitle.includes(q.title.toLowerCase()))
      .slice(0, 3);
  }

  // GET /api/tags/recommend?title=...
  if (endpoint.startsWith('/api/tags/recommend') && method === 'GET') {
    const title = new URLSearchParams(endpoint.split('?')[1] || '').get('title') || '';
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
    return [...new Set(recs)].slice(0, 4);
  }

  // POST /api/ai/draft
  if (endpoint === '/api/ai/draft' && method === 'POST') {
    const title = body.title || 'General';
    const draftText = `### Problem Context\nDescribe details here regarding "${title}"...\n\n### Code Fragment / Stacktrace\n\`\`\`js\n// Paste code details here\n\`\`\`\n\n### Steps taken\n1. Explain step 1\n2. Explain step 2\n\n### Expected Solution\nState what behavior was expected instead.`;
    return { draft: draftText };
  }

  // GET /api/leaderboard
  if (endpoint === '/api/leaderboard' && method === 'GET') {
    // Recalculate stats briefly
    db.users.forEach(u => {
      u.questionsCount = db.questions.filter(q => q.authorId === u.id).length;
      u.answersCount = db.questions.reduce((sum, q) => sum + q.answers.filter(a => a.authorId === u.id).length, 0);
      u.solutionsCount = db.questions.reduce((sum, q) => sum + q.answers.filter(a => a.authorId === u.id && a.isCorrect).length, 0);
    });
    // Sort
    db.users.sort((a, b) => b.points - a.points);
    mockDb.save(db);
    return db.users;
  }

  // GET /api/analytics
  if (endpoint === '/api/analytics' && method === 'GET') {
    const totalQ = db.questions.length;
    const resolvedQ = db.questions.filter(q => q.isResolved).length;
    const totalUpvotes = db.questions.reduce((sum, q) => sum + q.upvotes + q.answers.reduce((s, a) => s + a.upvotes, 0), 0);
    const totalUsers = db.users.length;
    
    // Posting activity over last 5 days
    const activityTrend = [
      { date: '06/04', count: 1 },
      { date: '06/05', count: 2 },
      { date: '06/06', count: 1 },
      { date: '06/07', count: 3 },
      { date: '06/08', count: totalQ }
    ];

    // Category distribution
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

    return {
      totalQuestions: totalQ,
      resolvedSolutions: resolvedQ,
      totalUpvotes: totalUpvotes,
      engagementRate: Math.round((resolvedQ / (totalQ || 1)) * 100),
      activityTrend,
      categoryDistribution
    };
  }

  // GET /api/notifications
  if (endpoint === '/api/notifications' && method === 'GET') {
    return db.notifications;
  }

  // POST /api/notifications/:id/read
  const readMatch = endpoint.match(/\/api\/notifications\/([a-zA-Z0-9_-]+)\/read$/);
  if (readMatch && method === 'POST') {
    const nid = readMatch[1];
    const n = db.notifications.find(item => item.id === nid);
    if (n) n.isRead = true;
    mockDb.save(db);
    return { success: true };
  }

  // POST /api/notifications/read-all
  if (endpoint === '/api/notifications/read-all' && method === 'POST') {
    db.notifications.forEach(n => n.isRead = true);
    mockDb.save(db);
    return { success: true };
  }

  // GET /api/moderation
  if (endpoint === '/api/moderation' && method === 'GET') {
    // Gather flagged questions
    const qFlags = db.questions
      .filter(q => q.flaggedCount > 0)
      .map(q => ({ id: q.id, title: q.title, description: q.description, authorName: q.authorName, createdAt: q.createdAt, type: 'question' }));
    
    // Gather flagged answers
    const aFlags = [];
    db.questions.forEach(q => {
      q.answers.forEach(a => {
        if (a.flaggedCount > 0) {
          aFlags.push({ id: a.id, title: `Answer context: "${q.title.substring(0,30)}..."`, description: a.description, authorName: a.authorName, createdAt: a.createdAt, type: 'answer' });
        }
      });
    });

    return [...qFlags, ...aFlags];
  }

  // POST /api/moderation/:id/action
  const modActionMatch = endpoint.match(/\/api\/moderation\/([a-zA-Z0-9_-]+)\/action$/);
  if (modActionMatch && method === 'POST') {
    const id = modActionMatch[1];
    const type = body.type; // 'question' | 'answer'
    const action = body.action; // 'approve' | 'delete'

    if (type === 'question') {
      const index = db.questions.findIndex(q => q.id === id);
      if (index !== -1) {
        if (action === 'delete') {
          db.questions.splice(index, 1);
        } else {
          db.questions[index].flaggedCount = 0; // reset flag
        }
      }
    } else {
      // Find the answer and remove it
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

    mockDb.save(db);
    return { success: true };
  }

  // PUT /api/users/role
  if (endpoint === '/api/users/role' && method === 'PUT') {
    const u = db.users.find(item => item.id === state.currentUser.id);
    if (u) {
      u.role = body.role;
      state.currentUser.role = body.role;
      mockDb.save(db);
    }
    return u;
  }

  throw new Error(`Unhandled mock route: ${method} ${endpoint}`);
}

/**
 * Toast notification widget logic
 */
function showToastBanner(message) {
  const existing = document.getElementById('toast-banner');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.id = 'toast-banner';
  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: linear-gradient(135deg, var(--accent-violet), var(--accent-indigo));
    color: white;
    padding: 0.85rem 1.5rem;
    border-radius: var(--border-radius-sm);
    box-shadow: var(--shadow-lg), 0 0 10px rgba(139, 92, 246, 0.4);
    font-size: 0.85rem;
    font-weight: 700;
    z-index: 10000;
    transition: all 0.4s ease;
    transform: translateY(100px);
    opacity: 0;
  `;
  toast.innerText = message;
  document.body.appendChild(toast);
  
  // slide in
  setTimeout(() => {
    toast.style.transform = 'translateY(0)';
    toast.style.opacity = '1';
  }, 100);
  
  // fade out
  setTimeout(() => {
    toast.style.transform = 'translateY(100px)';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

/**
 * Routing Controller: Handle View Panels switching
 */
function navigateTo(viewId) {
  state.currentView = viewId;
  
  // Update nav item highlighting
  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.getAttribute('data-view') === viewId) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
  
  // Hide all views and show target view
  document.querySelectorAll('.view-panel').forEach(panel => {
    if (panel.id === viewId) {
      panel.classList.remove('hide');
    } else {
      panel.classList.add('hide');
    }
  });

  // Load specific view data
  loadViewData(viewId);
}

/**
 * Fetch data relative to active viewport panel
 */
async function loadViewData(viewId) {
  try {
    if (viewId === 'feed-view') {
      const questions = await apiCall(`/api/questions?sort=${state.currentSort}&category=${state.currentCategory}&q=${state.searchQuery}`);
      state.questions = questions;
      renderFeedView();
    }
    else if (viewId === 'leaderboard-view') {
      const users = await apiCall('/api/leaderboard');
      state.users = users;
      const body = document.getElementById('leaderboard-table-body');
      if (body) body.innerHTML = Components.renderLeaderboardTable(users);
      if (typeof initLeaderboardDuel === 'function') initLeaderboardDuel();
    }
    else if (viewId === 'analytics-view') {
      const analytics = await apiCall('/api/analytics');
      // Set stats cards
      document.getElementById('stats-total-questions').innerText = analytics.totalQuestions;
      document.getElementById('stats-total-resolved').innerText = analytics.resolvedSolutions;
      document.getElementById('stats-total-upvotes').innerText = analytics.totalUpvotes;
      document.getElementById('stats-total-users').innerText = `${analytics.engagementRate}%`;
      
      // Render line and pie charts
      Components.renderLineChart(document.getElementById('line-chart-container'), analytics.activityTrend);
      Components.renderPieChart(document.getElementById('pie-chart-container'), analytics.categoryDistribution);
    }
    else if (viewId === 'moderation-view') {
      const moderationItems = await apiCall('/api/moderation');
      const container = document.getElementById('moderation-items-container');
      if (container) {
        if (moderationItems.length === 0) {
          container.innerHTML = `<p style="color:var(--color-muted); text-align:center; padding: 3rem;">No flagged items inside moderation queue.</p>`;
        } else {
          container.innerHTML = moderationItems.map(item => Components.renderModerationItem(item)).join('');
        }
      }
    }
    else if (viewId === 'profile-view') {
      // fetch current user status from leaderboard
      const users = await apiCall('/api/leaderboard');
      const me = users.find(u => u.id === state.currentUser.id) || state.currentUser;
      
      document.getElementById('profile-name-large').innerText = me.username;
      document.getElementById('profile-badge-large').innerText = me.role;
      document.getElementById('profile-stat-points').innerText = me.points;
      document.getElementById('profile-stat-questions').innerText = me.questionsCount || 0;
      document.getElementById('profile-stat-answers').innerText = me.answersCount || 0;
      
      // Badges
      const badgesContainer = document.getElementById('profile-badges-container');
      let badgesHtml = '<span class="card-tag" style="background: rgba(20, 184, 166, 0.15); color: var(--accent-teal);">Contributor</span>';
      if (me.points >= 500) {
        badgesHtml += '<span class="card-tag" style="background: rgba(245, 158, 11, 0.15); color: var(--accent-amber);"><i class="fa-solid fa-medal"></i> Elite Expert</span>';
      }
      if (me.solutionsCount > 3 || me.points >= 800) {
        badgesHtml += '<span class="card-tag" style="background: rgba(139, 92, 246, 0.15); color: var(--accent-violet);"><i class="fa-solid fa-award"></i> Master Solver</span>';
      }
      badgesContainer.innerHTML = badgesHtml;
      
      if (typeof renderContributionHeatmap === 'function') renderContributionHeatmap();
      if (typeof renderTrophies === 'function') renderTrophies();
      if (typeof updateProfileCardStyles === 'function') updateProfileCardStyles();
    }
    triggerScrollReveal();
    setupCardTilt();
  } catch (err) {
    console.error(`Error loading data for view ${viewId}`, err);
  }
}

/**
 * Render Home Feed View Content
 */
function renderFeedView() {
  const container = document.getElementById('questions-feed-container');
  if (!container) return;
  
  // Dynamically wish the user and display weather/time status
  updateHeroGreeting();
  
  if (state.questions.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding:4rem; color:var(--color-muted);">
      <i class="fa-solid fa-folder-open" style="font-size:3rem; margin-bottom:1rem;"></i>
      <p>No questions found. Be the first to ask!</p>
    </div>`;
    return;
  }
  
  container.innerHTML = state.questions.map(q => 
    Components.renderQuestionCard(q, state.currentUser.id, state.userVotes)
  ).join('');

  // Trigger animation reveals
  triggerScrollReveal();
  setupCardTilt();
}

/**
 * Render Sidebar Widgets
 */
async function loadWidgetsData() {
  try {
    const users = await apiCall('/api/leaderboard');
    // Render top users list
    const wl = document.getElementById('widget-leaderboard-list');
    if (wl) wl.innerHTML = Components.renderMiniLeaderboard(users);
    
    // Render daily checklist
    const db = state.sandboxMode ? mockDb.get() : { dailyChallenges: defaultMockData.dailyChallenges };
    const challenges = db.dailyChallenges;
    state.dailyChallenges = challenges;
    
    const prevCompleted = state.dailyChallenges.filter(c => c.completed).map(c => c.id);
    const dc = document.getElementById('daily-challenges-container');
    if (dc) dc.innerHTML = Components.renderDailyChallenges(challenges);
    
    // Check if a challenge was just completed
    challenges.forEach(c => {
      if (c.completed && !prevCompleted.includes(c.id) && prevCompleted.length > 0) {
        showAchievementUnlocked('CHALLENGE ACCOMPLISHED', c.title, `+${c.pointsReward} Rep Points`);
      }
    });
  } catch (err) {
    console.error('Error loading widget lists', err);
  }
}

/**
 * Render Question Detail View
 */
async function loadQuestionDetail(questionId) {
  try {
    state.activeQuestionId = questionId;
    const q = await apiCall(`/api/questions/${questionId}`);
    
    const questionCard = document.getElementById('detailed-question-card');
    if (questionCard) {
      questionCard.innerHTML = Components.renderDetailedQuestion(q, state.currentUser.id, state.userVotes);
    }
    
    // Render answers count header
    const countTitle = document.getElementById('answers-count-title');
    if (countTitle) {
      countTitle.innerText = `Answers (${q.answers ? q.answers.length : 0})`;
    }
    
    // Render answers list
    const list = document.getElementById('answers-list-container');
    if (list) {
      if (!q.answers || q.answers.length === 0) {
        list.innerHTML = `<p style="color:var(--color-muted); text-align:center; padding:2rem;">No answers posted yet. Help this contributor by writing yours!</p>`;
      } else {
        // Sort answers: verified correct answer on top, then by upvotes descending
        const sortedAnswers = [...q.answers].sort((a, b) => {
          if (a.isCorrect && !b.isCorrect) return -1;
          if (!a.isCorrect && b.isCorrect) return 1;
          return b.upvotes - a.upvotes;
        });
        
        list.innerHTML = sortedAnswers.map(ans => 
          Components.renderAnswerItem(ans, q, state.currentUser.id, state.currentUser.role, state.userVotes)
        ).join('');
      }
    }
    
    navigateTo('detail-view');
    // Trigger animation reveals
    triggerScrollReveal();
    setupCardTilt();
  } catch (err) {
    console.error('Error fetching question detail', err);
    showToastBanner('Error loading question detail');
  }
}

/**
 * Real-time Duplicate Checking
 */
let duplicateDebounceTimeout;
function handleDuplicateChecking(title) {
  clearTimeout(duplicateDebounceTimeout);
  if (!title || title.trim().length < 5) {
    document.getElementById('duplicates-checking-widget').classList.add('hide');
    return;
  }

  duplicateDebounceTimeout = setTimeout(async () => {
    try {
      const matches = await apiCall(`/api/questions/duplicates?title=${encodeURIComponent(title)}`);
      const widget = document.getElementById('duplicates-checking-widget');
      const list = document.getElementById('duplicate-items-list');
      
      if (matches && matches.length > 0) {
        widget.classList.remove('hide');
        list.innerHTML = matches.map(m => `
          <div class="duplicate-item">
            <a href="#" class="duplicate-item-title open-question-detail" data-id="${m.id}">${escapeHtml(m.title)}</a>
            <div class="duplicate-item-meta">
              <span>By ${m.authorName}</span> &bull; 
              <span>${m.upvotes} Upvotes</span> &bull; 
              <span>${m.isResolved ? 'Resolved' : 'Open'}</span>
            </div>
          </div>
        `).join('');
      } else {
        widget.classList.add('hide');
      }
    } catch (err) {
      console.error('Duplicate validation check failed', err);
    }
  }, 300);
}

/**
 * Real-time Tag Suggestions Recommendations
 */
let tagSuggestionDebounceTimeout;
function handleTagSuggestions(title) {
  clearTimeout(tagSuggestionDebounceTimeout);
  if (!title || title.trim().length < 4) {
    document.getElementById('recommended-tags-panel').innerHTML = '';
    return;
  }
  
  tagSuggestionDebounceTimeout = setTimeout(async () => {
    try {
      const tags = await apiCall(`/api/tags/recommend?title=${encodeURIComponent(title)}`);
      const panel = document.getElementById('recommended-tags-panel');
      if (tags && tags.length > 0) {
        panel.innerHTML = `
          <span style="font-size:0.75rem; color:var(--color-muted); align-self:center; margin-right: 0.25rem;">Suggested:</span>
          ${Components.renderTagsRecommend(tags)}
        `;
      } else {
        panel.innerHTML = '';
      }
    } catch (err) {
      console.error('Failed fetching tag suggestions', err);
    }
  }, 400);
}

/**
 * Global Search panel reactive lookup
 */
let globalSearchTimeout;
function handleGlobalSearch(query) {
  clearTimeout(globalSearchTimeout);
  const dropdown = document.getElementById('search-results-panel');
  
  if (!query || query.trim().length < 3) {
    dropdown.style.display = 'none';
    return;
  }

  globalSearchTimeout = setTimeout(async () => {
    try {
      const results = await apiCall(`/api/questions?q=${encodeURIComponent(query)}`);
      if (results && results.length > 0) {
        dropdown.style.display = 'block';
        dropdown.innerHTML = results.slice(0, 5).map(r => `
          <div class="search-result-item" data-id="${r.id}">
            <span class="search-result-title">${escapeHtml(r.title)}</span>
            <span class="search-result-snippet">${escapeHtml(r.description)}</span>
          </div>
        `).join('');
      } else {
        dropdown.style.display = 'block';
        dropdown.innerHTML = `<div style="padding:1rem; text-align:center; font-size:0.85rem; color:var(--color-muted);">No match results found</div>`;
      }
    } catch (err) {
      console.error('Global search error', err);
    }
  }, 250);
}

/**
 * AI text draft generator co-pilot
 */
async function generateAiQuestionTemplate() {
  const title = document.getElementById('question-title-input').value;
  const displayBox = document.getElementById('ai-draft-display-box');
  
  if (!title || title.trim().length < 5) {
    showToastBanner('Please specify a title first before drafting template');
    return;
  }
  
  displayBox.innerHTML = 'AI co-pilot is drafting your template...';
  displayBox.classList.add('loading');
  
  try {
    const res = await apiCall('/api/ai/draft', {
      method: 'POST',
      body: JSON.stringify({ title, type: 'question' })
    });
    
    displayBox.classList.remove('loading');
    displayBox.innerText = res.draft;
    showToastBanner('AI template generated! Click it to copy into form.');
  } catch (err) {
    displayBox.classList.remove('loading');
    displayBox.innerText = 'Failed generating draft content. Try again.';
  }
}

/**
 * Load Notifications dropdown contents
 */
async function loadNotifications() {
  try {
    const list = await apiCall('/api/notifications');
    state.notifications = list;
    
    // Count unread
    const unreadCount = list.filter(n => !n.isRead).length;
    const badge = document.getElementById('bell-alert-badge');
    
    if (unreadCount > 0) {
      badge.classList.add('pulse');
    } else {
      badge.classList.remove('pulse');
    }
    
    // Populates dropdown items list
    const container = document.getElementById('notification-items-container');
    if (!container) return;
    
    if (list.length === 0) {
      container.innerHTML = `<div class="notification-empty">No notifications yet.</div>`;
      return;
    }
    
    container.innerHTML = list.map(n => {
      const isUnread = !n.isRead ? 'unread' : '';
      const icon = n.type === 'upvote' ? 'fa-arrow-up' : n.type === 'answer' ? 'fa-comment' : 'fa-triangle-exclamation';
      const iconClass = n.type === 'upvote' ? 'upvote' : n.type === 'answer' ? 'answer' : 'moderation';
      const time = new Date(n.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      
      return `
        <div class="notification-item ${isUnread}" data-id="${n.id}">
          <div class="notification-icon-wrapper ${iconClass}">
            <i class="fa-solid ${icon}"></i>
          </div>
          <div class="notification-content">
            <span class="notification-text">${escapeHtml(n.text)}</span>
            <span class="notification-time">${time}</span>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Failed reading notifications', err);
  }
}

/**
 * Mark all notifications as read
 */
async function markAllNotificationsRead() {
  try {
    await apiCall('/api/notifications/read-all', { method: 'POST' });
    showToastBanner('Notifications cleared');
    loadNotifications();
  } catch (err) {
    console.error(err);
  }
}

/**
 * HTML Escaper helper
 */
function escapeHtml(unsafe) {
  if (typeof unsafe !== 'string') return unsafe;
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Set up category filters layout grid
 */
function setupCategoryFilterBar() {
  const bar = document.getElementById('category-filter-bar');
  if (!bar) return;
  
  const categories = [
    { key: 'all', label: 'All Categories' },
    { key: 'frontend', label: 'Frontend' },
    { key: 'backend', label: 'Backend' },
    { key: 'devops', label: 'DevOps' },
    { key: 'security', label: 'Security' }
  ];
  
  bar.innerHTML = categories.map(c => `
    <span class="filter-tag-pill ${state.currentCategory === c.key ? 'active' : ''}" data-cat="${c.key}">
      ${c.label}
    </span>
  `).join('');
}

/**
 * Theme Toggler
 */
function setupThemeToggle() {
  const body = document.body;
  const toggleBtn = document.getElementById('theme-toggle-button');
  const icon = document.getElementById('theme-icon');
  const text = document.getElementById('theme-text');
  
  // load preference
  const currentTheme = localStorage.getItem('theme-style') || 'dark';
  if (currentTheme === 'light') {
    body.classList.add('light-theme');
    icon.className = 'fa-solid fa-sun';
    text.innerText = 'Light Mode';
  }
  
  toggleBtn.addEventListener('click', () => {
    if (body.classList.contains('light-theme')) {
      body.classList.remove('light-theme');
      icon.className = 'fa-solid fa-moon';
      text.innerText = 'Dark Mode';
      localStorage.setItem('theme-style', 'dark');
    } else {
      body.classList.add('light-theme');
      icon.className = 'fa-solid fa-sun';
      text.innerText = 'Light Mode';
      localStorage.setItem('theme-style', 'light');
    }
  });
}

/**
 * Role Switcher logic
 */
function setupRoleSwitcher() {
  const select = document.getElementById('system-role-select');
  const navMod = document.getElementById('nav-mod-item');
  
  select.value = state.currentUser.role;
  
  // Visibility toggle
  const toggleModNav = (role) => {
    if (['moderator', 'admin'].includes(role)) {
      navMod.classList.remove('hide');
    } else {
      navMod.classList.add('hide');
      if (state.currentView === 'moderation-view') {
        navigateTo('feed-view');
      }
    }
  };
  
  toggleModNav(state.currentUser.role);
  
  select.addEventListener('change', async (e) => {
    const roleSelected = e.target.value;
    try {
      await apiCall('/api/users/role', {
        method: 'PUT',
        body: JSON.stringify({ role: roleSelected })
      });
      state.currentUser.role = roleSelected;
      
      // Update displays
      document.getElementById('header-role').innerText = roleSelected.toUpperCase();
      toggleModNav(roleSelected);
      showToastBanner(`User role updated to ${roleSelected}`);
      
      // refresh details if on detailed view
      if (state.currentView === 'detail-view') {
        loadQuestionDetail(state.activeQuestionId);
      }
    } catch (err) {
      console.error(err);
    }
  });
}

/**
 * Data Backup Modal logic (JSON Console)
 */
function setupBackupRestore() {
  const overlay = document.getElementById('global-modal-overlay');
  const openBtn = document.getElementById('open-export-modal-btn');
  const closeX = document.getElementById('close-modal-x-btn');
  const cancelBtn = document.getElementById('modal-cancel-btn');
  const applyBtn = document.getElementById('modal-confirm-btn');
  const textarea = document.getElementById('modal-json-textarea');
  
  openBtn.addEventListener('click', () => {
    const currentData = state.sandboxMode ? mockDb.get() : defaultMockData;
    textarea.value = JSON.stringify(currentData, null, 2);
    overlay.style.display = 'flex';
  });
  
  const closeModal = () => {
    overlay.style.display = 'none';
  };
  
  closeX.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  
  applyBtn.addEventListener('click', () => {
    try {
      const parsed = JSON.parse(textarea.value);
      if (!parsed.questions || !parsed.users || !parsed.notifications) {
        throw new Error('Missing top-level attributes: questions, users, or notifications.');
      }
      
      mockDb.save(parsed);
      state.sandboxMode = true; // force sandbox reading of restored structure
      closeModal();
      showToastBanner('Global state restored successfully!');
      
      // Refresh views
      loadWidgetsData();
      navigateTo(state.currentView);
    } catch (err) {
      alert(`Invalid JSON format structure: ${err.message}`);
    }
  });
}

/**
 * Event Bindings & Action Listeners
 */
function registerEventListeners() {
  
  // Navigation panel view items
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const view = item.getAttribute('data-view');
      navigateTo(view);
    });
  });

  // Click on FAQ logo to navigate to home feed
  const logo = document.querySelector('.logo-container');
  if (logo) {
    logo.style.cursor = 'pointer';
    logo.addEventListener('click', () => {
      navigateTo('feed-view');
    });
  }

  // Click on header profile badge to navigate to profile view
  const profileBadge = document.getElementById('header-profile-badge');
  if (profileBadge) {
    profileBadge.style.cursor = 'pointer';
    profileBadge.addEventListener('click', () => {
      navigateTo('profile-view');
    });
  }

  // Logout sign out click event listener
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }

  // Global search typing
  document.getElementById('global-search-input').addEventListener('input', (e) => {
    handleGlobalSearch(e.target.value);
  });
  
  // Close search popup if clicked outside
  document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('search-results-panel');
    if (dropdown && !e.target.closest('.search-container')) {
      dropdown.style.display = 'none';
    }
  });

  // Click handler inside search results dropdown
  document.getElementById('search-results-panel').addEventListener('click', (e) => {
    const item = e.target.closest('.search-result-item');
    if (item) {
      const qid = item.getAttribute('data-id');
      document.getElementById('global-search-input').value = '';
      document.getElementById('search-results-panel').style.display = 'none';
      loadQuestionDetail(qid);
    }
  });

  // Notification Bell trigger
  const bell = document.getElementById('notification-bell-btn');
  const panel = document.getElementById('notifications-panel');
  bell.addEventListener('click', (e) => {
    e.stopPropagation();
    if (panel.style.display === 'flex') {
      panel.style.display = 'none';
    } else {
      panel.style.display = 'flex';
      loadNotifications();
    }
  });
  
  document.addEventListener('click', (e) => {
    if (panel && !e.target.closest('.notification-wrapper')) {
      panel.style.display = 'none';
    }
  });

  document.getElementById('mark-notifications-read-btn').addEventListener('click', markAllNotificationsRead);

  // Click on a notification item to mark as read
  document.getElementById('notification-items-container').addEventListener('click', async (e) => {
    const item = e.target.closest('.notification-item');
    if (item) {
      const nid = item.getAttribute('data-id');
      try {
        await apiCall(`/api/notifications/${nid}/read`, { method: 'POST' });
        loadNotifications();
      } catch (err) {
        console.error(err);
      }
    }
  });

  // Category filter tag buttons click handler
  document.getElementById('category-filter-bar').addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-tag-pill');
    if (pill) {
      document.querySelectorAll('.filter-tag-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      state.currentCategory = pill.getAttribute('data-cat');
      loadViewData('feed-view');
    }
  });

  // Sorting feed triggers
  document.querySelectorAll('.sort-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.sort-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.currentSort = tab.getAttribute('data-sort');
      loadViewData('feed-view');
    });
  });

  // Question detail card click delegation (feed list)
  document.getElementById('questions-feed-container').addEventListener('click', async (e) => {
    const detailLink = e.target.closest('.open-question-detail');
    const titleHeader = e.target.closest('.question-card-title');
    const flagBtn = e.target.closest('.flag-action-btn');
    const voteBtn = e.target.closest('.vote-btn');
    
    if (detailLink) {
      e.preventDefault();
      loadQuestionDetail(detailLink.getAttribute('data-id'));
    }
    else if (titleHeader) {
      const card = e.target.closest('.question-card');
      if (card) loadQuestionDetail(card.getAttribute('data-id'));
    }
    else if (flagBtn) {
      e.stopPropagation();
      handleFlagContent(flagBtn.getAttribute('data-id'), 'question');
    }
    else if (voteBtn) {
      e.stopPropagation();
      const qid = voteBtn.getAttribute('data-id');
      const voteType = voteBtn.getAttribute('data-type');
      try {
        await apiCall(`/api/questions/${qid}/vote`, {
          method: 'POST',
          body: JSON.stringify({ voteType })
        });
        
        // Trigger points particles burst!
        if (voteType === 'upvote') {
          const rect = voteBtn.getBoundingClientRect();
          spawnPointsBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
        }
        
        loadViewData('feed-view');
        loadWidgetsData();
      } catch (err) {
        console.error(err);
      }
    }
  });

  // Back to feed click
  document.getElementById('back-to-feed-btn').addEventListener('click', () => {
    navigateTo('feed-view');
  });

  // Flag action trigger (from card)
  const handleFlagContent = async (itemId, type) => {
    const route = type === 'question' ? `/api/questions/${itemId}/flag` : `/api/answers/${itemId}/flag`;
    try {
      await apiCall(route, { method: 'POST' });
      showToastBanner('Content flagged for moderation safety assessment');
    } catch(err) {
      console.error(err);
    }
  };

  // Detailed view interactions (Voting, flagging, resolved, and posting comment answers)
  document.getElementById('detailed-question-card').addEventListener('click', async (e) => {
    const voteBtn = e.target.closest('.vote-btn');
    if (voteBtn) {
      const qid = voteBtn.getAttribute('data-id');
      const voteType = voteBtn.getAttribute('data-type');
      try {
        await apiCall(`/api/questions/${qid}/vote`, {
          method: 'POST',
          body: JSON.stringify({ voteType })
        });
        
        if (voteType === 'upvote') {
          const rect = voteBtn.getBoundingClientRect();
          spawnPointsBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
        }
        
        loadQuestionDetail(qid);
      } catch (err) {
        console.error(err);
      }
    }
  });

  // Answers list delegation (marking correct, voting on answer)
  document.getElementById('answers-list-container').addEventListener('click', async (e) => {
    const correctBtn = e.target.closest('.mark-correct-btn');
    const voteBtn = e.target.closest('.vote-btn');
    const flagBtn = e.target.closest('.flag-answer-btn');

    if (correctBtn) {
      const qid = correctBtn.getAttribute('data-question-id');
      const aid = correctBtn.getAttribute('data-answer-id');
      try {
        await apiCall(`/api/questions/${qid}/resolve`, {
          method: 'POST',
          body: JSON.stringify({ answerId: aid })
        });
        showToastBanner('Solution verified!');
        
        const rect = correctBtn.getBoundingClientRect();
        spawnPointsBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 35);
        
        loadQuestionDetail(qid);
        loadWidgetsData();
      } catch (err) {
        console.error(err);
      }
    }
    
    if (voteBtn) {
      const aid = voteBtn.getAttribute('data-answer-id');
      const voteType = voteBtn.getAttribute('data-type');
      try {
        await apiCall(`/api/answers/${aid}/vote`, {
          method: 'POST',
          body: JSON.stringify({ voteType })
        });
        
        if (voteType === 'upvote') {
          const rect = voteBtn.getBoundingClientRect();
          spawnPointsBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
        }
        
        loadQuestionDetail(state.activeQuestionId);
        loadWidgetsData();
      } catch (err) {
        console.error(err);
      }
    }

    if (flagBtn) {
      handleFlagContent(flagBtn.getAttribute('data-answer-id'), 'answer');
    }
  });

  // Answer posting submit
  document.getElementById('submit-answer-btn').addEventListener('click', async () => {
    const text = document.getElementById('answer-body-input').value;
    if (!text || text.trim().length < 5) {
      showToastBanner('Please write a detailed explanation before posting.');
      if (typeof triggerCrtGlitch === 'function') triggerCrtGlitch();
      return;
    }
    
    try {
      await apiCall(`/api/questions/${state.activeQuestionId}/answers`, {
        method: 'POST',
        body: JSON.stringify({ description: text })
      });
      document.getElementById('answer-body-input').value = '';
      showToastBanner('Answer posted successfully!');
      loadQuestionDetail(state.activeQuestionId);
      loadWidgetsData();
    } catch (err) {
      console.error(err);
    }
  });

  // AI draft improvement on answer
  document.getElementById('ai-draft-answer-btn').addEventListener('click', () => {
    const textarea = document.getElementById('answer-body-input');
    if (!textarea.value || textarea.value.trim().length < 5) {
      showToastBanner('Write a draft text draft first to improve.');
      return;
    }
    
    textarea.value = `### Technical explanation\n${textarea.value}\n\n### Code Example\n\`\`\`js\n// Write structured code logic here\n\`\`\`\n\n### Pitfalls & Best Practices\n* Detail critical tips here.`;
    showToastBanner('AI added formatting templates to your explanation.');
  });

  // Ask Question Form: Title duplicate check triggers
  const titleInput = document.getElementById('question-title-input');
  titleInput.addEventListener('input', (e) => {
    const val = e.target.value;
    handleDuplicateChecking(val);
    handleTagSuggestions(val);
  });

  // Suggested tags event listener clicks
  document.getElementById('recommended-tags-panel').addEventListener('click', (e) => {
    const pill = e.target.closest('.rec-tag-pill');
    if (pill) {
      const tagText = pill.getAttribute('data-tag');
      const tagInput = document.getElementById('question-tags-input');
      const existing = tagInput.value.split(',').map(s => s.trim()).filter(s => s.length > 0);
      
      if (!existing.includes(tagText)) {
        existing.push(tagText);
        tagInput.value = existing.join(', ');
      }
      pill.remove();
    }
  });

  // Click on AI drafted box to copy description
  document.getElementById('ai-draft-display-box').addEventListener('click', () => {
    const box = document.getElementById('ai-draft-display-box');
    if (box.classList.contains('loading') || box.innerText.includes('Click generate')) return;
    
    document.getElementById('question-desc-input').value = box.innerText;
    showToastBanner('AI template copied to description box!');
  });

  // Trigger AI Draft Generator Co-pilot
  document.getElementById('trigger-ai-draft-btn').addEventListener('click', generateAiQuestionTemplate);

  // Submit new FAQ Question
  document.getElementById('submit-question-btn').addEventListener('click', async () => {
    const title = document.getElementById('question-title-input').value;
    const category = document.getElementById('question-category-input').value;
    const desc = document.getElementById('question-desc-input').value;
    const tagsVal = document.getElementById('question-tags-input').value;
    
    if (!title || title.trim().length < 5) {
      showToastBanner('Title must be at least 5 characters');
      if (typeof triggerCrtGlitch === 'function') triggerCrtGlitch();
      return;
    }
    if (!desc || desc.trim().length < 15) {
      showToastBanner('Description details must be at least 15 characters');
      if (typeof triggerCrtGlitch === 'function') triggerCrtGlitch();
      return;
    }
    
    const tags = tagsVal.split(',').map(t => t.trim().toLowerCase()).filter(t => t.length > 0);
    
    try {
      await apiCall('/api/questions', {
        method: 'POST',
        body: JSON.stringify({ title, category, description: desc, tags })
      });
      
      // Reset form
      document.getElementById('question-title-input').value = '';
      document.getElementById('question-desc-input').value = '';
      document.getElementById('question-tags-input').value = '';
      document.getElementById('ai-draft-display-box').innerText = 'Click generate to view a drafted description block...';
      document.getElementById('duplicates-checking-widget').classList.add('hide');
      
      showToastBanner('FAQ Question Published!');
      navigateTo('feed-view');
      loadWidgetsData();
    } catch (err) {
      console.error(err);
    }
  });

  // Moderation Panel Approve & Reject operations
  document.getElementById('moderation-items-container').addEventListener('click', async (e) => {
    const target = e.target.closest('button');
    if (!target) return;
    
    const card = target.closest('.moderation-card');
    const mid = card.getAttribute('data-id');
    const type = card.getAttribute('data-type');
    const action = target.classList.contains('mod-btn-approve') ? 'approve' : 'delete';
    
    try {
      await apiCall(`/api/moderation/${mid}/action`, {
        method: 'POST',
        body: JSON.stringify({ type, action })
      });
      showToastBanner(`Content action: ${action.toUpperCase()}`);
      loadViewData('moderation-view');
    } catch (err) {
      console.error(err);
    }
  });

  // Handle click on duplicate links inside duplicate validation check
  document.getElementById('duplicate-items-list').addEventListener('click', (e) => {
    const item = e.target.closest('.open-question-detail');
    if (item) {
      e.preventDefault();
      loadQuestionDetail(item.getAttribute('data-id'));
    }
  });
}

/**
 * Scroll Reveal Intersection Observer trigger
 */
function triggerScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.05,
    rootMargin: '0px 0px -20px 0px'
  });

  document.querySelectorAll('.reveal-on-scroll:not(.active)').forEach(el => {
    observer.observe(el);
  });
}

/**
 * Smooth scroll helper from hero indicator to feed categories
 */
function smoothScrollToFeed() {
  const target = document.getElementById('category-filter-bar');
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
window.smoothScrollToFeed = smoothScrollToFeed;

/**
 * Initialize application lifecycle
 */
document.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add('splash-active');
  initializeWeatherState();
  setupThemeToggle();
  setupRoleSwitcher();
  setupCategoryFilterBar();
  setupBackupRestore();
  
  registerEventListeners();
  
  // Start view
  navigateTo('feed-view');
  loadWidgetsData();

  // Initial reveal trigger for static cards
  triggerScrollReveal();
  
  // Cyberpunk Particle Background
  initParticles();
  
  // Sound FX Setup
  setupSoundFX();
  
  // Command Palette Setup
  setupCommandPalette();
  
  // AI Copilot Chat Setup
  setupAICopilotChat();
  
  // Live Activity Ticker Loop
  startActivityTicker();

  // Futuristic visual enhancements setups
  setupCardTilt();
  initPointsParticles();
  initVoiceRecognition();
  initVoiceResponse();
  setupMultiplayerSim();
  setupCodeSandbox();
  setupHologramMode();
  setupLoginOverlay();
  setupSplashTimer();
  initNewFeatures();
});

/**
 * ============================================================================
 *               CYBERPUNK ENGINE - SOUND, CANVAS, & INTERACTION
 * ============================================================================
 */

// Web Audio API Synthesizer State (Disabled)
state.sfxMode = false;
let audioCtx = null;

function playAudioTone(type) {
  // Sound disabled
}

function setupSoundFX() {
  // Sound disabled
}

// Ambient canvas particles background loop
function initParticles() {
  const canvas = document.getElementById('ambient-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);
  
  window.addEventListener('resize', () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  });
  
  const particles = [];
  const count = 55;
  
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 1.5 + 1
    });
  }
  
  function animate() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    
    // Update and draw particles
    particles.forEach((p, idx) => {
      p.x += p.vx;
      p.y += p.vy;
      
      // bounce
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      
      // Draw links
      for (let j = idx + 1; j < count; j++) {
        const p2 = particles[j];
        const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
        if (dist < 100) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }
    });
    requestAnimationFrame(animate);
  }
  
  animate();
}

// Activity Ticker Logic (Simulates other crowdsourcing users live activity)
function startActivityTicker() {
  const container = document.getElementById('activity-log-items-container');
  if (!container) return;
  
  const activities = [
    { text: 'Sarah Jenkins upvoted "Webpack code splitting"', time: 'Just now' },
    { text: 'Marcus Chen resolved "Docker compose build container"', time: '1m ago' },
    { text: 'Kenji Sato is editing an answer on parameterized queries', time: '2m ago' },
    { text: 'Anonymous user flagged a suspicious post in Frontend', time: '4m ago' },
    { text: 'Elena Rostova unlocked Master Solver Badge!', time: '5m ago' }
  ];
  
  container.innerHTML = activities.map(act => `
    <div class="activity-log-item">
      <span class="activity-time">${act.time}</span>
      <span class="activity-text">${act.text}</span>
    </div>
  `).join('');
  
  // Loop simulated activity events
  setInterval(() => {
    const names = ['Kenji Sato', 'Sarah Jenkins', 'Marcus Chen', 'Alex Mercer', 'Diana Prince'];
    const topics = ['Docker variables', 'CORS routing', 'JWT authentication', 'CSS layouts', 'Postgres scaling'];
    const actions = ['resolved', 'upvoted', 'flagged', 'edited', 'replied to'];
    
    const randomName = names[Math.floor(Math.random() * names.length)];
    const randomTopic = topics[Math.floor(Math.random() * topics.length)];
    const randomAction = actions[Math.floor(Math.random() * actions.length)];
    
    const newAct = {
      text: `${randomName} ${randomAction} "${randomTopic}"`,
      time: 'Just now'
    };
    
    // Add to HTML
    const first = container.children[0];
    const div = document.createElement('div');
    div.className = 'activity-log-item reveal-on-scroll';
    div.innerHTML = `<span class="activity-time">Just now</span><span class="activity-text">${newAct.text}</span>`;
    container.insertBefore(div, first);
    
    // Remove last if length > 5
    if (container.children.length > 5) {
      container.children[container.children.length - 1].remove();
    }
    
    triggerScrollReveal();
  }, 25000);
}

// Ctrl+K Keyboard Command Palette Drawer
function setupCommandPalette() {
  const overlay = document.getElementById('command-palette-overlay');
  const searchInput = document.getElementById('command-palette-search');
  const resultsList = document.getElementById('command-palette-results-list');
  if (!overlay || !searchInput) return;
  
  // Inject new commands to results list if not already there
  if (resultsList && !resultsList.querySelector('[data-action="toggle-hologram"]')) {
    resultsList.insertAdjacentHTML('beforeend', `
      <div class="palette-item" data-action="toggle-multiplayer"><i class="fa-solid fa-users"></i><span>Toggle Multiplayer Simulation</span><span class="palette-kbd">C</span></div>
      <div class="palette-item" data-action="toggle-hologram"><i class="fa-solid fa-terminal"></i><span>Toggle CRT Hologram Mode</span><span class="palette-kbd">H</span></div>
    `);
  }
  
  // Listen keyboard combination
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      overlay.style.display = 'flex';
      searchInput.value = '';
      searchInput.focus();
      filterPalette('');
      playAudioTone('message');
    }
    
    // Close
    if (e.key === 'Escape' && overlay.style.display === 'flex') {
      overlay.style.display = 'none';
      playAudioTone('click');
    }
  });
  
  // Close clicks
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      overlay.style.display = 'none';
    }
  });
  
  // Filter actions
  searchInput.addEventListener('input', (e) => {
    filterPalette(e.target.value.toLowerCase());
  });
  
  // Click results items
  resultsList.addEventListener('click', (e) => {
    const item = e.target.closest('.palette-item');
    if (item) {
      executePaletteAction(item.getAttribute('data-action'));
      overlay.style.display = 'none';
    }
  });
  
  function filterPalette(query) {
    const items = resultsList.querySelectorAll('.palette-item');
    let firstMatch = null;
    
    items.forEach(item => {
      const text = item.innerText.toLowerCase();
      if (text.includes(query)) {
        item.style.display = 'flex';
        if (!firstMatch) {
          firstMatch = item;
          item.classList.add('active');
        } else {
          item.classList.remove('active');
        }
      } else {
        item.style.display = 'none';
        item.classList.remove('active');
      }
    });
  }
  
  function executePaletteAction(action) {
    playAudioTone('click');
    if (action === 'go-feed') navigateTo('feed-view');
    else if (action === 'go-ask') navigateTo('ask-view');
    else if (action === 'go-leaderboard') navigateTo('leaderboard-view');
    else if (action === 'go-analytics') navigateTo('analytics-view');
    else if (action === 'go-moderation') navigateTo('moderation-view');
    else if (action === 'toggle-theme') {
      document.getElementById('theme-toggle-button').click();
    }

    else if (action === 'toggle-multiplayer') {
      document.getElementById('multiplayer-toggle-button').click();
    }
    else if (action === 'toggle-hologram') {
      document.getElementById('hologram-toggle-button').click();
    }
    else if (action === 'reset-db') {
      document.getElementById('open-export-modal-btn').scrollIntoView();
      showToastBanner('Restore database seeds inside Console');
    }
  }
}

// Achievement unlocked spring overlay modal
function showAchievementUnlocked(title, name, reward) {
  const overlay = document.getElementById('achievement-unlocked-overlay');
  const titleEl = document.getElementById('achievement-title-text');
  const descEl = document.getElementById('achievement-desc-text');
  const rewardEl = document.getElementById('achievement-points-reward');
  const closeBtn = document.getElementById('achievement-close-btn');
  
  if (!overlay) return;
  
  titleEl.innerText = name;
  descEl.innerText = `Congratulations, you successfully completed the task: "${title}"`;
  rewardEl.innerText = reward;
  
  overlay.style.display = 'flex';
  playAudioTone('success');
  spawnPointsBurst(window.innerWidth / 2, window.innerHeight / 2, 40);
  setupCardTilt();
  
  const closeHandler = () => {
    overlay.style.display = 'none';
    playAudioTone('click');
    closeBtn.removeEventListener('click', closeHandler);
  };
  
  closeBtn.addEventListener('click', closeHandler);
}

// expose trigger globally
window.showAchievementUnlocked = showAchievementUnlocked;

// AI Assistant Chatbot drawer logic
function setupAICopilotChat() {
  const input = document.getElementById('chatbot-text-input');
  const sendBtn = document.getElementById('chatbot-send-btn');
  const history = document.getElementById('chatbot-msg-history');
  
  if (!input || !sendBtn || !history) return;
  
  const handleSend = () => {
    const val = input.value.trim();
    if (!val) return;
    
    // Add user message
    const uMsg = document.createElement('div');
    uMsg.className = 'user-msg reveal-on-scroll';
    uMsg.innerText = val;
    history.appendChild(uMsg);
    
    input.value = '';
    playAudioTone('click');
    triggerScrollReveal();
    history.scrollTop = history.scrollHeight;
    
    // AI processing response
    setTimeout(() => {
      playAudioTone('message');
      const botMsg = document.createElement('div');
      botMsg.className = 'bot-msg reveal-on-scroll';
      const textResponse = getAIChatBotResponse(val);
      botMsg.innerHTML = textResponse;
      history.appendChild(botMsg);
      triggerScrollReveal();
      history.scrollTop = history.scrollHeight;
      

    }, 1200);
  };
  
  sendBtn.addEventListener('click', handleSend);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSend();
  });
}

function getAIChatBotResponse(query) {
  const q = query.toLowerCase();
  
  if (q.includes('help') || q.includes('hello') || q.includes('hi')) {
    return 'Hello Elena! I can help you search the database, explain CORS settings, docker issues, explain Git commands, or show keyboard shortcuts.';
  }
  if (q.includes('webpack') || q.includes('split')) {
    return 'Webpack code splitting is set up by adding <strong>optimization.splitChunks</strong> to your configurations and loading routing modules lazily via <strong>React.lazy()</strong>.';
  }
  if (q.includes('cors') || q.includes('header')) {
    return 'CORS is solved on the backend server by serving OPTIONS requests with HTTP 204 and adding Access-Control-Allow-Origin: * headers on all API responses.';
  }
  if (q.includes('docker') || q.includes('exits')) {
    return 'Python docker containers exit immediately if no blocking daemon process runs. Add an infinite loop or run standard web framework listeners inside the entry script.';
  }
  if (q.includes('shortcuts') || q.includes('keys')) {
    return 'Press <strong>Ctrl + K</strong> (or Cmd+K) anywhere on the site to trigger the global Command Palette.';
  }
  if (q.includes('reputation') || q.includes('point')) {
    return 'Elena, you earn +15 points for asking, +10 points for answering, +5 points when upvoted, and +50 points when your answer is verified as correct!';
  }
  
  return 'Interesting question! I searched the FAQ index and found no exact match. Try typing "webpack", "CORS", "Docker", or "shortcuts" for specific insights.';
}

/* ============================================================================
   FUTURISTIC ENHANCEMENTS: 3D CARD TILT, POINTS CANVAS PHYSICS, SPEECH SUITE,
   SIMULATED MULTIPLAYER, AND SECURE IDE CODE SANDBOX drawer
   ============================================================================ */

// 1. Dynamic 3D Card Tilt & Specular Light Physics
function setupCardTilt() {
  const panels = document.querySelectorAll('.glass-panel');
  panels.forEach(panel => {
    if (panel.dataset.tiltBound) return;
    panel.dataset.tiltBound = 'true';
    
    panel.addEventListener('mousemove', (e) => {
      const rect = panel.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const xc = rect.width / 2;
      const yc = rect.height / 2;
      
      // Calculate rotation offset: max 4.5 degrees
      const tiltX = ((xc - x) / xc).toFixed(2);
      const tiltY = ((yc - y) / yc).toFixed(2);
      
      panel.style.setProperty('--tilt-x', (tiltX * 4.5).toFixed(2));
      panel.style.setProperty('--tilt-y', (tiltY * -4.5).toFixed(2));
      panel.style.setProperty('--glow-x', `${(x / rect.width * 100).toFixed(1)}%`);
      panel.style.setProperty('--glow-y', `${(y / rect.height * 100).toFixed(1)}%`);
    });
    
    panel.addEventListener('mouseleave', () => {
      panel.style.setProperty('--tilt-x', '0');
      panel.style.setProperty('--tilt-y', '0');
      panel.style.setProperty('--glow-x', '50%');
      panel.style.setProperty('--glow-y', '50%');
    });
  });
}

// 2. Physics Canvas Points Particles Engine
let particlesCanvas = null;
let particlesCtx = null;
let pointsParticles = [];
let pointsAnimationFrameId = null;

function initPointsParticles() {
  particlesCanvas = document.getElementById('global-particles-canvas');
  if (!particlesCanvas) return;
  particlesCtx = particlesCanvas.getContext('2d');
  
  const resize = () => {
    if (particlesCanvas) {
      particlesCanvas.width = window.innerWidth;
      particlesCanvas.height = window.innerHeight;
    }
  };
  window.addEventListener('resize', resize);
  resize();
  
  function tick() {
    if (!particlesCanvas || !particlesCtx) return;
    particlesCtx.clearRect(0, 0, particlesCanvas.width, particlesCanvas.height);
    
    // Header Profile badge coords
    const profileBadge = document.getElementById('header-profile-badge');
    let targetX = window.innerWidth - 120;
    let targetY = 40;
    if (profileBadge) {
      const rect = profileBadge.getBoundingClientRect();
      targetX = rect.left + rect.width / 2;
      targetY = rect.top + rect.height / 2;
    }
    
    pointsParticles = pointsParticles.filter(p => {
      // Apply gravity
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      
      // Screen bounds collision
      if (p.x < p.size || p.x > particlesCanvas.width - p.size) p.vx *= -0.7;
      if (p.y > particlesCanvas.height - p.size) {
        p.y = particlesCanvas.height - p.size;
        p.vy *= -0.55;
      }
      
      p.life -= 1;
      if (p.life <= 0) {
        // Magnetic attraction pull vector
        const dx = targetX - p.x;
        const dy = targetY - p.y;
        const dist = Math.hypot(dx, dy);
        
        if (dist < 25) {
          // Add points visually
          animateScorePop();
          return false; // delete particle
        }
        
        const force = 0.12;
        p.vx += (dx / dist) * force * 12;
        p.vy += (dy / dist) * force * 12;
        
        // Clamp speed
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 16) {
          p.vx = (p.vx / speed) * 16;
          p.vy = (p.vy / speed) * 16;
        }
      }
      
      // Draw Vector Star
      particlesCtx.save();
      particlesCtx.beginPath();
      particlesCtx.fillStyle = p.color;
      particlesCtx.shadowBlur = 8;
      particlesCtx.shadowColor = p.color;
      
      const cx = p.x;
      const cy = p.y;
      const spikes = 5;
      const outerRadius = p.size;
      const innerRadius = p.size / 2;
      let rot = Math.PI / 2 * 3;
      let sx = cx;
      let sy = cy;
      const step = Math.PI / spikes;

      particlesCtx.moveTo(cx, cy - outerRadius);
      for (let i = 0; i < spikes; i++) {
        sx = cx + Math.cos(rot) * outerRadius;
        sy = cy + Math.sin(rot) * outerRadius;
        particlesCtx.lineTo(sx, sy);
        rot += step;

        sx = cx + Math.cos(rot) * innerRadius;
        sy = cy + Math.sin(rot) * innerRadius;
        particlesCtx.lineTo(sx, sy);
        rot += step;
      }
      particlesCtx.lineTo(cx, cy - outerRadius);
      particlesCtx.closePath();
      particlesCtx.fill();
      particlesCtx.restore();
      
      return true;
    });
    
    pointsAnimationFrameId = requestAnimationFrame(tick);
  }
  tick();
}

function spawnPointsBurst(startX, startY, count = 15) {
  if (!particlesCanvas) return;
  const colors = ['#f59e0b', '#fbbf24', '#f59e0b', '#38bdf8', '#34d399', '#ec4899'];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 7 + 3;
    pointsParticles.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      gravity: 0.18,
      size: Math.random() * 5 + 4.5,
      life: Math.random() * 25 + 25
    });
  }
}

function animateScorePop() {
  const scoreEl = document.getElementById('profile-stat-points');
  const headerBadge = document.getElementById('header-profile-badge');
  const soundEl = document.getElementById('header-username');
  
  [scoreEl, headerBadge].forEach(el => {
    if (el) {
      el.style.transform = 'scale(1.15)';
      el.style.transition = 'transform 0.15s ease';
      setTimeout(() => {
        el.style.transform = '';
      }, 15000 / 100);
    }
  });
  
  // Play subtle coin pop tone
  playAudioTone('click');
}

// 3. Speech Recognition (STT) & Speech Synthesis (TTS) Voice AI Copilot
let voiceRecognition = null;
let isRecordingVoice = false;
state.voiceResponseEnabled = false;

function initVoiceRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    console.warn('Speech Recognition API not supported in this browser.');
    return;
  }
  
  voiceRecognition = new SpeechRecognition();
  voiceRecognition.continuous = false;
  voiceRecognition.lang = 'en-US';
  voiceRecognition.interimResults = false;
  voiceRecognition.maxAlternatives = 1;
  
  const micBtn = document.getElementById('chatbot-voice-btn');
  const textInput = document.getElementById('chatbot-text-input');
  if (!micBtn) return;
  
  micBtn.addEventListener('click', () => {
    if (isRecordingVoice) {
      voiceRecognition.stop();
    } else {
      isRecordingVoice = true;
      micBtn.classList.add('recording');
      const icon = document.getElementById('voice-btn-icon');
      if (icon) icon.className = 'fa-solid fa-microphone-slash';
      showToastBanner('Voice recognition listening...');
      if (textInput) textInput.placeholder = 'Speak now...';
      
      const visualizer = document.getElementById('chatbot-voice-visualizer');
      if (visualizer) {
        visualizer.style.display = 'block';
        startVoiceVisualizer(visualizer);
      }
      
      voiceRecognition.start();
    }
  });
  
  voiceRecognition.onresult = (e) => {
    const result = e.results[0][0].transcript;
    if (textInput) {
      textInput.value = result;
      textInput.focus();
    }
    playAudioTone('message');
  };
  
  voiceRecognition.onerror = (e) => {
    console.warn('Speech recognition error:', e.error);
    stopVoiceRecording();
  };
  
  voiceRecognition.onend = () => {
    stopVoiceRecording();
  };
}

function stopVoiceRecording() {
  isRecordingVoice = false;
  const micBtn = document.getElementById('chatbot-voice-btn');
  const textInput = document.getElementById('chatbot-text-input');
  const icon = document.getElementById('voice-btn-icon');
  if (micBtn) micBtn.classList.remove('recording');
  if (icon) icon.className = 'fa-solid fa-microphone';
  if (textInput) textInput.placeholder = 'Ask AI a question...';
  
  const visualizer = document.getElementById('chatbot-voice-visualizer');
  if (visualizer) {
    visualizer.style.display = 'none';
    stopVoiceVisualizer();
  }
}

function initVoiceResponse() {
  const toggleBtn = document.getElementById('chatbot-tts-toggle');
  const icon = document.getElementById('tts-toggle-icon');
  if (!toggleBtn) return;
  
  toggleBtn.addEventListener('click', () => {
    state.voiceResponseEnabled = !state.voiceResponseEnabled;
    if (state.voiceResponseEnabled) {
      toggleBtn.classList.add('active');
      if (icon) icon.className = 'fa-solid fa-volume-high';
      showToastBanner('AI speech synthesizer activated');
  
    } else {
      toggleBtn.classList.remove('active');
      if (icon) icon.className = 'fa-solid fa-volume-xmark';
      showToastBanner('AI speech synthesizer deactivated');
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    }
  });
}

function speakText(text) {
  if (!state.voiceResponseEnabled || !window.speechSynthesis) return;
  
  window.speechSynthesis.cancel();
  
  // Clean markup tags
  const clean = text.replace(/<\/?[^>]+(>|$)/g, "");
  const utterance = new SpeechSynthesisUtterance(clean);
  
  const voices = window.speechSynthesis.getVoices();
  const robotVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Zira') || v.lang.startsWith('en'));
  if (robotVoice) utterance.voice = robotVoice;
  
  utterance.pitch = 1.05;
  utterance.rate = 1.0;
  
  const visualizer = document.getElementById('chatbot-voice-visualizer');
  if (visualizer) {
    visualizer.style.display = 'block';
    startVoiceVisualizer(visualizer);
  }
  
  utterance.onend = () => {
    if (visualizer) {
      visualizer.style.display = 'none';
      stopVoiceVisualizer();
    }
  };
  
  window.speechSynthesis.speak(utterance);
}

let visualizerIntervalId = null;
function startVoiceVisualizer(canvas) {
  const ctx = canvas.getContext('2d');
  let w = (canvas.width = canvas.parentElement.clientWidth || 250);
  let h = (canvas.height = 40);
  
  let phase = 0;
  clearInterval(visualizerIntervalId);
  
  visualizerIntervalId = setInterval(() => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = isRecordingVoice ? '#f43f5e' : '#14b8a6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    
    const count = 30;
    for (let i = 0; i < count; i++) {
      const pct = i / (count - 1);
      const x = pct * w;
      const amplitude = Math.sin(pct * Math.PI) * (isRecordingVoice ? 12 : 8);
      const y = h / 2 + Math.sin(pct * 6 + phase) * amplitude * (0.35 + Math.random() * 0.65);
      
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    phase += 0.22;
  }, 45);
}

function stopVoiceVisualizer() {
  clearInterval(visualizerIntervalId);
}

// 4. Simulated Multiplayer Co-Op Cursors Overlay
state.multiplayerSim = false;
let simulatedCursors = [];
let multiplayerFrameId = null;

function setupMultiplayerSim() {
  const btn = document.getElementById('multiplayer-toggle-button');
  if (!btn) return;
  
  btn.addEventListener('click', () => {
    state.multiplayerSim = !state.multiplayerSim;
    if (state.multiplayerSim) {
      btn.classList.add('active');
      btn.style.background = 'linear-gradient(135deg, rgba(20, 184, 166, 0.15), rgba(139, 92, 246, 0.15))';
      showToastBanner('Multiplayer team simulation activated');
      startMultiplayerSim();
    } else {
      btn.classList.remove('active');
      btn.style.background = '';
      showToastBanner('Multiplayer team simulation stopped');
      stopMultiplayerSim();
    }
  });
}

function startMultiplayerSim() {
  const users = [
    { name: 'Sarah Jenkins', color: '#14b8a6', id: 'dev-sarah' },
    { name: 'Marcus Chen', color: '#8b5cf6', id: 'dev-marcus' },
    { name: 'Kenji Sato', color: '#ec4899', id: 'dev-kenji' }
  ];
  
  users.forEach((usr, idx) => {
    const el = document.createElement('div');
    el.className = 'multiplayer-cursor';
    el.id = usr.id;
    el.style.left = `${Math.random() * 70 + 15}vw`;
    el.style.top = `${Math.random() * 70 + 15}vh`;
    
    el.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 4L20 12L12.5 14.5L10 22L4 4Z" fill="${usr.color}" stroke="#000" stroke-width="1.5"/>
      </svg>
      <div class="cursor-label" style="border-color:${usr.color}; color:${usr.color};">${usr.name}</div>
    `;
    document.body.appendChild(el);
    
    simulatedCursors.push({
      id: usr.id,
      name: usr.name,
      color: usr.color,
      el: el,
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      tx: Math.random() * window.innerWidth,
      ty: Math.random() * window.innerHeight,
      speed: Math.random() * 0.02 + 0.015,
      timer: Math.random() * 150 + 100
    });
  });
  
  runMultiplayerLoop();
}

function runMultiplayerLoop() {
  if (!state.multiplayerSim) return;
  
  simulatedCursors.forEach(c => {
    const dx = c.tx - c.x;
    const dy = c.ty - c.y;
    const dist = Math.hypot(dx, dy);
    
    if (dist < 12) {
      // Pick new target coords on a card or button
      const items = document.querySelectorAll('.glass-panel, .nav-item, button, input');
      if (items.length > 0 && Math.random() < 0.6) {
        const rand = items[Math.floor(Math.random() * items.length)];
        const rect = rand.getBoundingClientRect();
        c.tx = rect.left + rect.width / 2 + (Math.random() - 0.5) * 20;
        c.ty = rect.top + rect.height / 2 + (Math.random() - 0.5) * 20;
      } else {
        c.tx = Math.random() * window.innerWidth;
        c.ty = Math.random() * window.innerHeight;
      }
      c.speed = Math.random() * 0.018 + 0.01;
    } else {
      c.x += dx * c.speed;
      c.y += dy * c.speed;
      c.el.style.left = `${c.x}px`;
      c.el.style.top = `${c.y}px`;
    }
    
    // Actions
    c.timer -= 1;
    if (c.timer <= 0) {
      c.timer = Math.random() * 350 + 200;
      performSimulatedAction(c);
    }
  });
  
  multiplayerFrameId = requestAnimationFrame(runMultiplayerLoop);
}

function stopMultiplayerSim() {
  cancelAnimationFrame(multiplayerFrameId);
  simulatedCursors.forEach(c => {
    if (c.el) c.el.remove();
  });
  simulatedCursors = [];
}

function performSimulatedAction(c) {
  const actions = ['typing', 'upvote', 'idle'];
  const action = actions[Math.floor(Math.random() * actions.length)];
  
  if (action === 'typing') {
    const bubble = document.createElement('div');
    bubble.className = 'cursor-typing-bubble';
    bubble.innerText = 'Typing...';
    c.el.appendChild(bubble);
    
    setTimeout(() => {
      bubble.remove();
      if (state.multiplayerSim) {
        simulateExternalComment(c.name);
      }
    }, 2800);
  }
  else if (action === 'upvote') {
    const btns = document.querySelectorAll('.upvote-action');
    if (btns.length > 0) {
      const btn = btns[Math.floor(Math.random() * btns.length)];
      const rect = btn.getBoundingClientRect();
      c.tx = rect.left + rect.width / 2;
      c.ty = rect.top + rect.height / 2;
      
      setTimeout(() => {
        if (!state.multiplayerSim) return;
        const countEl = btn.querySelector('.upvote-count');
        if (countEl) {
          const val = parseInt(countEl.innerText);
          countEl.innerText = val + 1;
          btn.style.color = c.color;
          spawnPointsBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);
        }
      }, 750);
    }
  }
}

function simulateExternalComment(name) {
  if (state.currentView === 'detail-view' && state.activeQuestionId) {
    const comments = [
      "I ran into this webpack error yesterday. The splitChunks settings solved it.",
      "Indeed. Running npm prune cleared the conflicts for me too.",
      "Perfect. Safe and easy guidelines. Thanks Sarah!",
      "Awesome suggestion Marcus. Let's merge it.",
      "This looks correct. Simple, clean, and highly secure."
    ];
    const text = comments[Math.floor(Math.random() * comments.length)];
    const q = state.questions.find(item => item.id === state.activeQuestionId);
    if (q) {
      const mockAns = {
        id: 'a_sim_' + Math.random().toString(36).substr(2, 5),
        description: text,
        authorId: 'sim_dev',
        authorName: name,
        authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100',
        createdAt: new Date().toISOString(),
        upvotes: 1,
        downvotes: 0,
        isCorrect: false,
        flaggedCount: 0
      };
      q.answers.push(mockAns);
      loadQuestionDetail(state.activeQuestionId);
    }
  }
}

// 5. Integrated Code Sandbox & Live Runner Drawer
function setupCodeSandbox() {
  const panel = document.getElementById('sandbox-panel');
  const closeBtn = document.getElementById('close-sandbox-btn');
  const runBtn = document.getElementById('sandbox-run-btn');
  const clearBtn = document.getElementById('sandbox-clear-btn');
  const refactorBtn = document.getElementById('sandbox-ai-refactor-btn');
  const textarea = document.getElementById('sandbox-textarea-code');
  const lineNumbers = document.getElementById('sandbox-line-numbers');
  const templateSelect = document.getElementById('sandbox-template-select');
  const iframe = document.getElementById('sandbox-live-iframe');
  
  if (!panel || !closeBtn || !runBtn || !textarea || !iframe) return;
  
  // Hook dynamic click triggers rendered in description templates
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.sandbox-trigger-btn');
    if (trigger) {
      e.preventDefault();
      const codeBase64 = trigger.getAttribute('data-code');
      try {
        const decoded = decodeURIComponent(escape(atob(codeBase64)));
        panel.classList.remove('hide');
        textarea.value = decoded;
        updateLineNumbers();
        runSandboxCode();
        playAudioTone('success');
      } catch (err) {
        console.error('Failed decoding sandbox script', err);
      }
    }
  });
  
  closeBtn.addEventListener('click', () => {
    panel.classList.add('hide');
    playAudioTone('click');
  });
  
  runBtn.addEventListener('click', () => {
    runSandboxCode();
    playAudioTone('success');
  });
  
  clearBtn.addEventListener('click', () => {
    textarea.value = '';
    updateLineNumbers();
    iframe.srcdoc = '';
    playAudioTone('click');
  });
  
  refactorBtn.addEventListener('click', () => {
    refactorSandboxCodeWithAI();
  });
  
  textarea.addEventListener('input', updateLineNumbers);
  textarea.addEventListener('scroll', () => {
    lineNumbers.scrollTop = textarea.scrollTop;
  });
  
  templateSelect.addEventListener('change', () => {
    const val = templateSelect.value;
    if (val === 'html') {
      textarea.value = `<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      background: #0b0f19;
      color: #38bdf8;
      font-family: monospace;
      padding: 30px;
      text-align: center;
    }
    button {
      background: #14b8a6;
      border: none;
      color: white;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <h2>Web Live Sandbox</h2>
  <p>Modify code on the left editor and hit Run Code.</p>
  <button onclick="alert('Hello from safe runner!')">Click Test</button>
</body>
</html>`;
    } else {
      textarea.value = `// Javascript Engine Console
console.log("Initializing algorithm...");

function fetchAverage(arr) {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

const scores = [88, 92, 79, 95];
const avg = fetchAverage(scores);
console.log("Calculated Average: " + avg);

document.body.innerHTML = "<h4>Console Log Output:</h4><pre>Average Score: " + avg + "</pre>";`;
    }
    updateLineNumbers();
    runSandboxCode();
    playAudioTone('click');
  });
  
  function updateLineNumbers() {
    const lines = textarea.value.split('\n').length;
    let html = '';
    for (let i = 1; i <= lines; i++) {
      html += i + '<br>';
    }
    lineNumbers.innerHTML = html;
  }
  
  function runSandboxCode() {
    const code = textarea.value;
    const type = templateSelect.value;
    
    if (type === 'js') {
      const consoleDoc = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #07080e; color: #a9b1d6; font-family: monospace; padding: 15px; font-size: 13px; line-height: 1.5; }
    h4 { color: #14b8a6; margin-top: 0; border-bottom: 1px solid #1f2937; padding-bottom: 5px; }
    .log { border-bottom: 1px dashed rgba(255,255,255,0.06); padding: 3px 0; }
  </style>
</head>
<body>
  <h4>Console logs</h4>
  <div id="logs"></div>
  <script>
    const box = document.getElementById('logs');
    console.log = (...args) => {
      const el = document.createElement('div');
      el.className = 'log';
      el.innerText = args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ');
      box.appendChild(el);
    };
    try {
      ${code}
    } catch(err) {
      console.log("[RUNTIME EXCEPTION] " + err.message);
    }
  </script>
</body>
</html>`;
      iframe.srcdoc = consoleDoc;
    } else {
      iframe.srcdoc = code;
    }
  }
  
  function refactorSandboxCodeWithAI() {
    const val = textarea.value;
    if (!val.trim()) return;
    
    showToastBanner('AI refactoring code...');
    refactorBtn.disabled = true;
    refactorBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Refactoring...';
    playAudioTone('message');
    
    setTimeout(() => {
      let head = '// AI REFACTOR: Cleaned syntax and optimized execution speed\n';
      let formatted = val;
      if (val.includes('var ')) {
        formatted = val.replace(/var\s+/g, 'const ');
      }
      
      let i = 0;
      const total = head + formatted;
      textarea.value = '';
      
      const timer = setInterval(() => {
        if (i < total.length) {
          textarea.value += total[i];
          i += 3;
          updateLineNumbers();
        } else {
          textarea.value = total;
          clearInterval(timer);
          refactorBtn.disabled = false;
          refactorBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> AI Optimize';
          updateLineNumbers();
          runSandboxCode();
          showToastBanner('Code optimized!');
          playAudioTone('success');
        }
      }, 8);
    }, 1300);
  }
}

// 6. Cyberpunk CRT Hologram Mode
state.hologramMode = false;

function setupHologramMode() {
  const btn = document.getElementById('hologram-toggle-button');
  if (!btn) return;
  
  btn.addEventListener('click', () => {
    toggleHologramMode();
  });
}

function toggleHologramMode() {
  state.hologramMode = !state.hologramMode;
  const body = document.body;
  const icon = document.getElementById('hologram-icon');
  
  if (state.hologramMode) {
    body.classList.add('hologram-mode');
    if (icon) icon.className = 'fa-solid fa-square-rss';
    showToastBanner('CRT Hologram Mode Activated');
    playAudioTone('success');

  } else {
    body.classList.remove('hologram-mode');
    if (icon) icon.className = 'fa-solid fa-terminal';
    showToastBanner('Hologram Theme Deactivated');
    playAudioTone('click');
  }
}


// 3D Intro Splash Timer Controller
function setupSplashTimer() {
  setTimeout(() => {
    const overlay = document.getElementById('intro-splash-overlay');
    if (overlay) {
      overlay.classList.add('exit-active');
    }
    document.body.classList.remove('splash-active');
    
    // Completely remove splash screen elements after gate transition completes
    setTimeout(() => {
      if (overlay) overlay.remove();
      showLoginOverlay();
    }, 950);
  }, 2000);
}

// Show the Premium Login Overlay
function showLoginOverlay() {
  const loginOverlay = document.getElementById('login-page-overlay');
  if (loginOverlay) {
    loginOverlay.classList.remove('hide');
    document.body.classList.add('login-active');
  }
}

// Setup login card event handlers and Quick Select Profiles
function setupLoginOverlay() {
  const overlay = document.getElementById('login-page-overlay');
  const submitBtn = document.getElementById('login-submit-btn');
  const usernameInput = document.getElementById('login-username');
  const passwordInput = document.getElementById('login-password');
  
  if (!overlay || !submitBtn || !usernameInput) return;
  
  // Quick users data lookup
  const quickUsers = {
    u1: { id: 'u1', username: 'Elena Rostova', role: 'user', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100', points: 420, questionsCount: 3, answersCount: 7, solutionsCount: 2 },
    u2: { id: 'u2', username: 'Marcus Chen', role: 'moderator', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100', points: 310, questionsCount: 1, answersCount: 12, solutionsCount: 4 },
    u3: { id: 'u3', username: 'Sarah Jenkins', role: 'admin', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100', points: 890, questionsCount: 8, answersCount: 24, solutionsCount: 9 },
    u4: { id: 'u4', username: 'Kenji Sato', role: 'user', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=100', points: 150, questionsCount: 0, answersCount: 3, solutionsCount: 0 }
  };

  // Handle Login Method Tabs toggling
  const tabs = overlay.querySelectorAll('.login-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => {
        t.classList.remove('active');
        t.style.color = 'var(--color-muted)';
      });
      tab.classList.add('active');
      tab.style.color = 'inherit';
      
      const tabType = tab.getAttribute('data-tab');
      overlay.querySelectorAll('.login-pane').forEach(pane => {
        pane.classList.add('hide');
      });
      document.getElementById(`${tabType}-login-pane`).classList.remove('hide');
    });
  });

  // Mobile OTP Sign In logic
  const sendOtpBtn = document.getElementById('send-otp-btn');
  const verifyOtpBtn = document.getElementById('verify-otp-btn');
  const phoneNumberInput = document.getElementById('login-phone-number');
  const phoneCodeSelect = document.getElementById('login-phone-code');
  const otpSection = document.getElementById('otp-verification-section');
  const otpTimerEl = document.getElementById('otp-timer');
  const resendLink = document.getElementById('resend-otp-link');
  const otpDigits = overlay.querySelectorAll('.otp-digit');
  
  let otpCountdown;
  
  sendOtpBtn.addEventListener('click', () => {
    const rawNum = phoneNumberInput.value.trim();
    if (!rawNum || rawNum.length < 7) {
      showToastBanner('Please enter a valid phone number');
      return;
    }
    
    sendOtpBtn.disabled = true;
    sendOtpBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending OTP...';
    
    setTimeout(() => {
      showToastBanner(`SMS OTP code sent to ${phoneCodeSelect.value} ${rawNum}`);
      sendOtpBtn.innerHTML = '<i class="fa-solid fa-check"></i> OTP Code Sent';
      otpSection.classList.remove('hide');
      
      // Auto focus first OTP box
      if (otpDigits.length > 0) otpDigits[0].focus();
      
      // Timer setup
      let timeLeft = 30;
      otpTimerEl.innerText = timeLeft;
      resendLink.style.pointerEvents = 'none';
      resendLink.style.opacity = '0.5';
      
      clearInterval(otpCountdown);
      otpCountdown = setInterval(() => {
        timeLeft--;
        otpTimerEl.innerText = timeLeft;
        if (timeLeft <= 0) {
          clearInterval(otpCountdown);
          resendLink.style.pointerEvents = 'auto';
          resendLink.style.opacity = '1';
        }
      }, 1000);
    }, 1000);
  });
  
  // Resend OTP link click
  resendLink.addEventListener('click', (e) => {
    e.preventDefault();
    sendOtpBtn.disabled = false;
    sendOtpBtn.click();
  });
  
  // Shift focus on typing OTP
  otpDigits.forEach((digitInput, idx) => {
    digitInput.addEventListener('input', (e) => {
      const val = e.target.value;
      if (val && idx < otpDigits.length - 1) {
        otpDigits[idx + 1].focus();
      }
    });
    
    digitInput.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !digitInput.value && idx > 0) {
        otpDigits[idx - 1].focus();
      }
    });
  });
  
  // Verify OTP verify click
  verifyOtpBtn.addEventListener('click', () => {
    let enteredCode = "";
    otpDigits.forEach(d => enteredCode += d.value);
    
    if (enteredCode.length < 4) {
      showToastBanner('Please fill in the 4-digit code');
      if (typeof triggerCrtGlitch === 'function') triggerCrtGlitch();
      return;
    }
    
    if (enteredCode !== "1234") {
      showToastBanner('Invalid verification code. Use passcode 1234.');
      if (typeof triggerCrtGlitch === 'function') triggerCrtGlitch();
      return;
    }
    
    const customUser = {
      id: 'u_sms_' + Date.now(),
      username: `SMS Contributor (${phoneCodeSelect.value} ${phoneNumberInput.value.slice(-4)})`,
      role: 'user',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100',
      points: 25,
      questionsCount: 0,
      answersCount: 0,
      solutionsCount: 0
    };
    
    clearInterval(otpCountdown);
    performLogin(customUser, 'mobile');
  });
  
  // Click delegation on quick login cards
  const quickLoginSection = document.querySelector('.quick-login-section');
  if (quickLoginSection) {
    quickLoginSection.addEventListener('click', (e) => {
      const card = e.target.closest('.quick-user-card');
      if (card) {
        const uid = card.getAttribute('data-uid');
        const userDetails = quickUsers[uid];
        if (userDetails) {
          usernameInput.value = userDetails.username;
          passwordInput.value = 'password123';
          
          // Visual feedback
          document.querySelectorAll('.quick-user-card').forEach(c => {
            c.style.borderColor = '';
            c.style.boxShadow = '';
          });
          card.style.borderColor = 'var(--accent-teal)';
          card.style.boxShadow = '0 0 10px rgba(20, 184, 166, 0.3)';
          
          // Trigger sign in after a brief visual delay to make it feel smooth
          setTimeout(() => {
            performLogin(userDetails, 'console');
          }, 350);
        }
      }
    });
  }
  
  // Submit button listener
  submitBtn.addEventListener('click', () => {
    const enteredUsername = usernameInput.value.trim();
    
    if (!enteredUsername) {
      showToastBanner('Please enter a username');
      return;
    }
    
    // Find if it matches any quick user
    const matchedUser = Object.values(quickUsers).find(
      u => u.username.toLowerCase() === enteredUsername.toLowerCase()
    );
    
    if (matchedUser) {
      performLogin(matchedUser, 'console');
    } else {
      // Fallback logic for custom user credentials
      const customUser = {
        id: 'u_custom_' + Date.now(),
        username: enteredUsername,
        role: 'user',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100',
        points: 0,
        questionsCount: 0,
        answersCount: 0,
        solutionsCount: 0
      };
      performLogin(customUser, 'console');
    }
  });
  
  // Trigger on Enter key in inputs
  [usernameInput, passwordInput].forEach(el => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        submitBtn.click();
      }
    });
  });

  // Social Logins handlers
  const googleBtn = overlay.querySelector('.google-login-btn');
  const appleBtn = overlay.querySelector('.apple-login-btn');
  const githubBtn = overlay.querySelector('.github-login-btn');
  
  const handleSocialLogin = (provider, defaultName, defaultAvatar) => {
    showToastBanner(`Connecting credentials to ${provider}...`);
    
    // If provider matches quick select users, login as them for realistic database sync
    let targetUser;
    if (provider === 'Google') {
      targetUser = quickUsers.u1; // Elena Rostova
    } else if (provider === 'GitHub') {
      targetUser = quickUsers.u3; // Sarah Jenkins (Admin)
    } else if (provider === 'Apple') {
      targetUser = quickUsers.u4; // Kenji Sato
    } else {
      targetUser = {
        id: 'u_' + provider.toLowerCase() + '_' + Date.now(),
        username: defaultName,
        role: 'user',
        avatar: defaultAvatar,
        points: 50,
        questionsCount: 0,
        answersCount: 0,
        solutionsCount: 0
      };
    }
    
    performLogin(targetUser, 'social');
  };
  
  if (googleBtn) googleBtn.addEventListener('click', () => handleSocialLogin('Google', 'Google User', ''));
  if (appleBtn) appleBtn.addEventListener('click', () => handleSocialLogin('Apple', 'Apple User', ''));
  if (githubBtn) githubBtn.addEventListener('click', () => handleSocialLogin('GitHub', 'GitHub Developer', ''));
}

// Perform credentials validation and visual transitions
function performLogin(user, loginMethod = 'console') {
  const submitBtn = document.getElementById('login-submit-btn');
  const verifyOtpBtn = document.getElementById('verify-otp-btn');
  const socialBtns = document.querySelectorAll('.social-login-btn');
  
  if (loginMethod === 'console' && submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Initializing Session...';
  } else if (loginMethod === 'mobile' && verifyOtpBtn) {
    verifyOtpBtn.disabled = true;
    verifyOtpBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying SMS OTP...';
  } else {
    socialBtns.forEach(btn => {
      btn.disabled = true;
      btn.style.opacity = '0.5';
    });
  }
  
  setTimeout(async () => {
    // Sync to state
    state.currentUser = user;
    
    // Sync points and attributes if user already exists in db
    try {
      const users = await apiCall('/api/leaderboard');
      const found = users.find(u => u.id === user.id);
      if (found) {
        state.currentUser = found;
      }
    } catch (err) {
      console.warn('Could not fetch latest user stats from leaderboard, using defaults', err);
    }
    
    const dbUser = state.currentUser;
    
    // Update header profile widget
    const headerAvatar = document.getElementById('header-avatar');
    const headerUsername = document.getElementById('header-username');
    const headerRole = document.getElementById('header-role');
    const profileAvatarLarge = document.getElementById('profile-avatar-large');
    
    if (headerAvatar) headerAvatar.src = dbUser.avatar;
    if (headerUsername) headerUsername.innerText = dbUser.username;
    if (headerRole) headerRole.innerText = dbUser.role.toUpperCase();
    if (profileAvatarLarge) profileAvatarLarge.src = dbUser.avatar;
    
    // Update system role select dropdown switcher state
    const systemRoleSelect = document.getElementById('system-role-select');
    if (systemRoleSelect) {
      systemRoleSelect.value = dbUser.role;
      
      const navMod = document.getElementById('nav-mod-item');
      if (navMod) {
        if (['moderator', 'admin'].includes(dbUser.role)) {
          navMod.classList.remove('hide');
        } else {
          navMod.classList.add('hide');
          if (state.currentView === 'moderation-view') {
            navigateTo('feed-view');
          }
        }
      }
    }
    
    // Sync profile page values
    const profileNameLarge = document.getElementById('profile-name-large');
    const profileBadgeLarge = document.getElementById('profile-badge-large');
    const profileStatPoints = document.getElementById('profile-stat-points');
    const profileStatQuestions = document.getElementById('profile-stat-questions');
    const profileStatAnswers = document.getElementById('profile-stat-answers');
    
    if (profileNameLarge) profileNameLarge.innerText = dbUser.username;
    if (profileBadgeLarge) profileBadgeLarge.innerText = dbUser.role;
    if (profileStatPoints) profileStatPoints.innerText = dbUser.points;
    if (profileStatQuestions) profileStatQuestions.innerText = dbUser.questionsCount || 0;
    if (profileStatAnswers) profileStatAnswers.innerText = dbUser.answersCount || 0;
    
    // Reset chatbot greeting
    const chatbotHistory = document.getElementById('chatbot-msg-history');
    if (chatbotHistory) {
      chatbotHistory.innerHTML = `<div class="bot-msg">Hi ${dbUser.username.split(' ')[0]}! I am your AI Copilot. Ask me anything about this FAQ platform, or type search keywords.</div>`;
    }
    
    // Refresh feeds and widgets
    await loadViewData('feed-view');
    await loadWidgetsData();
    
    // Exit transitions
    const loginOverlay = document.getElementById('login-page-overlay');
    if (loginOverlay) {
      loginOverlay.classList.add('hide');
    }
    document.body.classList.remove('login-active');
    
    // Points burst particle celebration!
    spawnPointsBurst(window.innerWidth / 2, window.innerHeight / 2, 25);
    
    showToastBanner(`Welcome back, ${dbUser.username}! Access Granted.`);
  }, 900);
}

// Weather & Date Greeting States
const logoutMessages = [
  "Session terminated. Access console locked. Stay secure, developer!",
  "Connection closed. Safe coding, Agent! See you in the next patch.",
  "Successfully signed out. Remember, the best code is no code at all!",
  "Hologram console offline. Go grab a coffee, compile complete.",
  "Auth token invalidated. Database secure. Until next time, coder!",
  "Session scrubbed. Remember to commit before shutting down!",
  "Logout successful. The FAQ matrix is locked. Have a fantastic day!"
];

function initializeWeatherState() {
  const weatherStates = [
    { weather: "Sunny & Warm", temp: "78°F", icon: "fa-sun", comment: "A bright day to solve bugs! Go grab an iced latte and start scripting." },
    { weather: "Overcast & Rainy", temp: "62°F", icon: "fa-cloud-showers-heavy", comment: "Perfect rainy day for nested loops and deep debugging. Let the rain boost focus." },
    { weather: "Thunderstorm", temp: "68°F", icon: "fa-cloud-bolt", comment: "Electric storm outside! Safeguard your power lines and compile some lightning-fast queries." },
    { weather: "Foggy & Mist", temp: "54°F", icon: "fa-smog", comment: "Mist rolling in. Keep your imports clear and your scopes visible today." },
    { weather: "Chilly & Clear", temp: "45°F", icon: "fa-snowflake", comment: "Cold weather makes CPU cores happy. Warm up with some hot refactoring cycles!" }
  ];
  state.greetingInfo = weatherStates[Math.floor(Math.random() * weatherStates.length)];
}

function updateHeroGreeting() {
  const heroMain = document.getElementById('hero-banner-main');
  if (!heroMain || !state.currentUser) return;
  
  if (!state.greetingInfo || !state.greetingInfo.weather) {
    initializeWeatherState();
  }
  
  const hour = new Date().getHours();
  let timeGreeting = "Welcome back";
  let greetingEmoji = "👋";
  
  if (hour >= 5 && hour < 12) {
    timeGreeting = "Good Morning";
    greetingEmoji = "☀️";
  } else if (hour >= 12 && hour < 17) {
    timeGreeting = "Good Afternoon";
    greetingEmoji = "🌤️";
  } else if (hour >= 17 && hour < 22) {
    timeGreeting = "Good Evening";
    greetingEmoji = "🌙";
  } else {
    timeGreeting = "Happy Late-Night Coding";
    greetingEmoji = "🦉";
  }
  
  const weather = state.greetingInfo;
  
  heroMain.innerHTML = `
    <span class="hero-subtitle" style="display:flex; align-items:center; gap:0.55rem; font-weight:700; letter-spacing:0.8px;">
      <i class="fa-solid ${weather.icon}" style="color:var(--accent-teal);"></i> ${weather.weather} &bull; ${weather.temp} &bull; CROWDSOURCED FAQ ENGINE
    </span>
    <h1 class="hero-title">${timeGreeting}, ${state.currentUser.username.split(' ')[0]}! ${greetingEmoji}</h1>
    <p class="hero-description">${weather.comment} Welcome back to your developer console dashboard. You have <strong>${state.currentUser.points}</strong> reputation points ready.</p>
    <button class="hero-cta-btn" onclick="document.getElementById('global-search-input').focus();"><i class="fa-solid fa-magnifying-glass"></i> Try Search Now</button>
  `;
}

function handleLogout() {
  // Select a random exit message
  const randomMsg = logoutMessages[Math.floor(Math.random() * logoutMessages.length)];
  
  // Set the subtitle on the login screen overlay to show the exit message
  const loginHeaderDesc = document.querySelector('#login-page-overlay .login-header p');
  if (loginHeaderDesc) {
    loginHeaderDesc.innerText = randomMsg;
    loginHeaderDesc.style.color = 'var(--accent-rose, #f43f5e)';
    loginHeaderDesc.style.fontWeight = '700';
    // reset it back to normal styling after 4.5 seconds
    setTimeout(() => {
      loginHeaderDesc.style.color = '';
      loginHeaderDesc.style.fontWeight = '';
      loginHeaderDesc.innerText = 'Access the developer knowledge base console';
    }, 4500);
  }
  
  // Clear input fields
  const usernameInput = document.getElementById('login-username');
  const passwordInput = document.getElementById('login-password');
  const phoneInput = document.getElementById('login-phone-number');
  const otpDigits = document.querySelectorAll('.otp-digit');
  
  if (usernameInput) usernameInput.value = '';
  if (passwordInput) passwordInput.value = 'password123';
  if (phoneInput) phoneInput.value = '';
  otpDigits.forEach(d => d.value = '');
  
  // Reset buttons
  const submitBtn = document.getElementById('login-submit-btn');
  const verifyOtpBtn = document.getElementById('verify-otp-btn');
  const sendOtpBtn = document.getElementById('send-otp-btn');
  const socialBtns = document.querySelectorAll('.social-login-btn');
  
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Access Console';
  }
  if (verifyOtpBtn) {
    verifyOtpBtn.disabled = false;
    verifyOtpBtn.innerHTML = '<i class="fa-solid fa-shield-halved"></i> Verify & Access';
  }
  if (sendOtpBtn) {
    sendOtpBtn.disabled = false;
    sendOtpBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Send OTP Key';
  }
  socialBtns.forEach(btn => {
    btn.disabled = false;
    btn.style.opacity = '';
  });
  
  // Hide OTP verification section
  const otpSection = document.getElementById('otp-verification-section');
  if (otpSection) otpSection.classList.add('hide');
  
  // Reset active quick-select borders
  document.querySelectorAll('.quick-user-card').forEach(c => {
    c.style.borderColor = '';
    c.style.boxShadow = '';
  });
  
  // Bring overlay back
  const loginOverlay = document.getElementById('login-page-overlay');
  if (loginOverlay) {
    loginOverlay.classList.remove('hide');
  }
  document.body.classList.add('login-active');
  
  // Play exit click tone
  playAudioTone('click');
  
  showToastBanner('Logged out successfully');
}

/**
 * ----------------------------------------------------
 * Interactive Modern Cyberpunk FAQ Extensions (20 New Features)
 * ----------------------------------------------------
 */

function initNewFeatures() {
  initTagCloud3D();
  initCliConsole();
  initSandboxEnhancements();
  initProfileCustomizer();
  initAvatarHoverTooltips();
  initAskFormValidator();
  initMarqueeScroller();
  initExportLogs();
  initNotificationFilters();
  initWhiteboardDrawingPad();
}

// 1. 3D Canvas Interactive Orbit Tag Cloud drawing tag texts in a sphere
function initTagCloud3D() {
  const rightPanel = document.getElementById('right-side-panel');
  if (!rightPanel || document.getElementById('tag-cloud-3d-card')) return;

  const tagCloudCard = document.createElement('div');
  tagCloudCard.id = 'tag-cloud-3d-card';
  tagCloudCard.className = 'glass-panel widget-card';
  tagCloudCard.style.marginBottom = '1rem';
  tagCloudCard.innerHTML = `
    <div class="widget-title"><i class="fa-solid fa-globe" style="color:var(--accent-teal);"></i><span>3D Orbit Tag Cloud</span></div>
    <div style="display:flex; justify-content:center; align-items:center; position:relative; overflow:hidden; padding: 0.5rem 0;">
      <canvas id="tag-cloud-3d-canvas" width="220" height="220" style="cursor: pointer; display:block;"></canvas>
    </div>
  `;
  
  rightPanel.insertBefore(tagCloudCard, rightPanel.firstChild);

  const canvas = document.getElementById('tag-cloud-3d-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  const tags = ['react', 'node', 'docker', 'webpack', 'postgres', 'security', 'frontend', 'backend', 'devops', 'auth', 'jwt', 'javascript', 'css', 'html', 'cloud', 'git', 'npm'];
  const tagObjects = [];
  const numTags = tags.length;
  
  for (let i = 0; i < numTags; i++) {
    const phi = Math.acos(-1 + (2 * i) / numTags);
    const theta = Math.sqrt(numTags * Math.PI) * phi;
    const radius = 80;
    tagObjects.push({
      text: tags[i],
      cx: radius * Math.cos(theta) * Math.sin(phi),
      cy: radius * Math.sin(theta) * Math.sin(phi),
      cz: radius * Math.cos(phi)
    });
  }

  let rx = 0.005;
  let ry = 0.005;

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left - rect.width / 2;
    const my = e.clientY - rect.top - rect.height / 2;
    ry = mx * 0.0001;
    rx = -my * 0.0001;
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let clickedTag = null;
    let minDist = 25;
    
    tagObjects.forEach(tag => {
      const scale = 160 / (160 + tag.cz);
      const px = tag.cx * scale + canvas.width / 2;
      const py = tag.cy * scale + canvas.height / 2;
      const dist = Math.hypot(mx - px, my - py);
      if (dist < minDist) {
        minDist = dist;
        clickedTag = tag;
      }
    });
    
    if (clickedTag) {
      state.searchQuery = clickedTag.text;
      const globalSearchInput = document.getElementById('global-search-input');
      if (globalSearchInput) {
        globalSearchInput.value = clickedTag.text;
      }
      loadViewData('feed-view');
      showToastBanner(`Filtering feed by tag: #${clickedTag.text}`);
    }
  });

  function animate() {
    if (!document.getElementById('tag-cloud-3d-canvas')) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    
    tagObjects.forEach(tag => {
      let y1 = tag.cy * cosX - tag.cz * sinX;
      let z1 = tag.cy * sinX + tag.cz * cosX;
      let x2 = tag.cx * cosY + z1 * sinY;
      let z2 = -tag.cx * sinY + z1 * cosY;
      
      tag.cx = x2;
      tag.cy = y1;
      tag.cz = z2;
      
      const scale = 160 / (160 + tag.cz);
      const px = tag.cx * scale + canvas.width / 2;
      const py = tag.cy * scale + canvas.height / 2;
      
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.max(9, Math.floor(11 * scale))}px monospace`;
      
      const alpha = 0.3 + 0.7 * scale;
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
      ctx.fillText(`#${tag.text}`, px, py);
    });
    
    requestAnimationFrame(animate);
  }
  
  animate();
}

// 3. Collapsible CLI Console parser
function initCliConsole() {
  if (document.getElementById('cli-console')) return;
  
  const cliContainer = document.createElement('div');
  cliContainer.id = 'cli-console';
  cliContainer.style.cssText = `
    position: fixed;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    width: 600px;
    max-width: 90%;
    background: rgba(10, 15, 30, 0.95);
    border: 1px solid var(--accent-violet);
    border-bottom: none;
    border-top-left-radius: 12px;
    border-top-right-radius: 12px;
    box-shadow: 0 -5px 25px rgba(139, 92, 246, 0.3);
    z-index: 9999;
    font-family: monospace;
    color: #10b981;
    transition: height 0.3s ease;
    height: 40px;
    overflow: hidden;
  `;
  
  cliContainer.innerHTML = `
    <div id="cli-header" style="height: 40px; background: rgba(20, 30, 50, 0.9); padding: 0 1rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none; border-bottom: 1px solid rgba(139, 92, 246, 0.3);">
      <div style="display: flex; align-items: center; gap: 0.5rem;">
        <i class="fa-solid fa-terminal" style="color: var(--accent-violet);"></i>
        <span style="font-weight: bold; font-size: 0.85rem; color: #e2e8f0;">CLI CONSOLE</span>
      </div>
      <div id="cli-toggle-icon" style="color: #e2e8f0; font-size: 0.8rem;"><i class="fa-solid fa-chevron-up"></i></div>
    </div>
    <div id="cli-body" style="height: 260px; padding: 1rem; display: flex; flex-direction: column; justify-content: space-between; background: #020617;">
      <div id="cli-output" style="flex: 1; overflow-y: auto; font-size: 0.8rem; margin-bottom: 0.5rem; line-height: 1.4; color: #38bdf8;">
        <div>FAQCrowd OS [Version 1.0.0]</div>
        <div>Type <strong style="color: var(--accent-violet);">help</strong> to see list of available commands.</div>
      </div>
      <div style="display: flex; align-items: center; gap: 0.5rem; border-top: 1px dashed rgba(255,255,255,0.1); padding-top: 0.5rem;">
        <span style="color: var(--accent-violet); font-weight: bold; font-size: 0.8rem;">FAQ&gt;</span>
        <input type="text" id="cli-input" style="flex: 1; background: transparent; border: none; outline: none; color: #10b981; font-family: monospace; font-size: 0.8rem;" placeholder="Enter command..." autocomplete="off">
      </div>
    </div>
  `;
  document.body.appendChild(cliContainer);
  
  let cliExpanded = false;
  cliContainer.querySelector('#cli-header').addEventListener('click', () => {
    cliExpanded = !cliExpanded;
    if (cliExpanded) {
      cliContainer.style.height = '300px';
      cliContainer.querySelector('#cli-toggle-icon').innerHTML = '<i class="fa-solid fa-chevron-down"></i>';
      cliContainer.querySelector('#cli-input').focus();
    } else {
      cliContainer.style.height = '40px';
      cliContainer.querySelector('#cli-toggle-icon').innerHTML = '<i class="fa-solid fa-chevron-up"></i>';
    }
  });

  const cliInput = cliContainer.querySelector('#cli-input');
  const cliOutput = cliContainer.querySelector('#cli-output');
  
  cliInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = cliInput.value.trim();
      cliInput.value = '';
      if (!val) return;
      
      const cmdDiv = document.createElement('div');
      cmdDiv.style.color = '#a7f3d0';
      cmdDiv.innerHTML = `FAQ&gt; ${escapeHtml(val)}`;
      cliOutput.appendChild(cmdDiv);
      
      const args = val.split(' ');
      const cmd = args[0].toLowerCase();
      const rest = args.slice(1).join(' ');
      
      const printLine = (text, color = '#38bdf8') => {
        const line = document.createElement('div');
        line.style.color = color;
        line.innerHTML = text;
        cliOutput.appendChild(line);
        cliOutput.scrollTop = cliOutput.scrollHeight;
      };
      
      if (cmd === 'help') {
        printLine('Available Commands:', 'var(--accent-teal)');
        printLine('  help                     - Show this help list');
        printLine('  view &lt;view-id&gt;           - Navigate view (feed-view, ask-view, leaderboard-view, analytics-view, moderation-view, profile-view)');
        printLine('  ask &lt;question-title&gt;     - Start asking a question with a pre-filled title');
        printLine('  theme &lt;dark|light&gt;       - Toggle system UI theme mode');
        printLine('  logout                   - Sign out from active session');
        printLine('  clear                    - Clear terminal console screen');
      } else if (cmd === 'view') {
        const targetView = rest.trim();
        const validViews = ['feed-view', 'ask-view', 'leaderboard-view', 'analytics-view', 'moderation-view', 'profile-view'];
        if (validViews.includes(targetView)) {
          navigateTo(targetView);
          printLine(`Navigated to view: ${targetView}`, '#34d399');
        } else {
          printLine(`Error: Invalid view ID "${targetView}". Use one of: ${validViews.join(', ')}`, '#f43f5e');
          triggerCrtGlitch();
        }
      } else if (cmd === 'ask') {
        const questionTitle = rest.trim();
        if (questionTitle) {
          navigateTo('ask-view');
          const tIn = document.getElementById('question-title-input');
          if (tIn) {
            tIn.value = questionTitle;
            updateAskFormGauge();
          }
          printLine(`Redirected to Ask View. Pre-filled title: "${questionTitle}"`, '#34d399');
        } else {
          printLine('Error: Please specify a question title. e.g. ask How to configure webpack?', '#f43f5e');
          triggerCrtGlitch();
        }
      } else if (cmd === 'theme') {
        const mode = rest.trim().toLowerCase();
        if (mode === 'dark') {
          document.body.classList.remove('light-theme');
          localStorage.setItem('theme-style', 'dark');
          printLine('Theme set to Dark Mode', '#34d399');
        } else if (mode === 'light') {
          document.body.classList.add('light-theme');
          localStorage.setItem('theme-style', 'light');
          printLine('Theme set to Light Mode', '#34d399');
        } else {
          printLine('Error: Invalid theme mode. Use "theme dark" or "theme light"', '#f43f5e');
          triggerCrtGlitch();
        }
      } else if (cmd === 'logout') {
        handleLogout();
        printLine('Logged out from active session', '#f43f5e');
      } else if (cmd === 'clear') {
        cliOutput.innerHTML = '';
      } else {
        printLine(`Error: Command not recognized: "${cmd}". Type "help" for a list of commands.`, '#f43f5e');
        triggerCrtGlitch();
      }
    }
  });
}

// 14. CRT screen glitches shaking triggers
function triggerCrtGlitch() {
  document.body.classList.add('glitch-active');
  playAudioTone('click');
  setTimeout(() => {
    document.body.classList.remove('glitch-active');
  }, 450);
}

// Code Sandbox extensions (4, 5, 6, 7, 18)
let sandboxDiffActive = false;
function initSandboxEnhancements() {
  const panel = document.getElementById('sandbox-panel');
  if (!panel) return;
  
  const textarea = document.getElementById('sandbox-textarea-code');
  const iframe = document.getElementById('sandbox-live-iframe');
  const templateSelect = document.getElementById('sandbox-template-select');
  const lineNumbers = document.querySelector('.sandbox-line-numbers');
  const editorWrapper = document.querySelector('.editor-wrapper');
  
  if (!textarea || !iframe || !templateSelect) return;
  
  state.originalSandboxCode = textarea.value;
  
  // Diff button
  const previewHeader = document.querySelector('.preview-header-bar');
  if (previewHeader && !document.getElementById('sandbox-diff-btn')) {
    previewHeader.insertAdjacentHTML('beforeend', `
      <button class="theme-toggle-btn" id="sandbox-diff-btn" style="padding:0.35rem 0.8rem; font-size:0.8rem; border-radius:8px; width:auto; border:1px solid var(--glass-border); margin-left: 0.5rem;"><i class="fa-solid fa-code-compare"></i> Diff View</button>
    `);
  }
  
  const iframeWrapper = document.querySelector('.iframe-wrapper');
  if (iframeWrapper && !document.getElementById('sandbox-diff-container')) {
    const diffDiv = document.createElement('div');
    diffDiv.id = 'sandbox-diff-container';
    diffDiv.className = 'hide';
    diffDiv.style.cssText = `
      width: 100%;
      height: 100%;
      background: #020617;
      color: #e2e8f0;
      font-family: monospace;
      font-size: 0.8rem;
      padding: 1rem;
      overflow-y: auto;
      white-space: pre-wrap;
      line-height: 1.4;
    `;
    iframeWrapper.appendChild(diffDiv);
  }
  
  const diffBtn = document.getElementById('sandbox-diff-btn');
  const diffContainer = document.getElementById('sandbox-diff-container');
  
  if (diffBtn && diffContainer) {
    diffBtn.addEventListener('click', () => {
      sandboxDiffActive = !sandboxDiffActive;
      if (sandboxDiffActive) {
        diffBtn.classList.add('active');
        diffBtn.style.background = 'var(--accent-rose)';
        iframe.classList.add('hide');
        diffContainer.classList.remove('hide');
        renderSandboxDiff();
      } else {
        diffBtn.classList.remove('active');
        diffBtn.style.background = '';
        iframe.classList.remove('hide');
        diffContainer.classList.add('hide');
      }
    });
  }
  
  // Simulated Peer Coding (Sarah typing)
  const actionGroup = document.querySelector('.sandbox-header div[style*="display:flex"]');
  if (actionGroup && !document.getElementById('sandbox-peer-code-btn')) {
    actionGroup.insertAdjacentHTML('afterbegin', `
      <button class="ai-action-btn" id="sandbox-peer-code-btn" style="padding:0.3rem 0.6rem; font-size:0.75rem; border-radius:8px; background: linear-gradient(135deg, var(--accent-indigo), var(--accent-violet)); margin-right: 0.5rem;"><i class="fa-solid fa-user-pen"></i> Peer Sim (Sarah)</button>
    `);
  }
  
  const peerCodeBtn = document.getElementById('sandbox-peer-code-btn');
  if (peerCodeBtn) {
    const sarahCodeSnippet = `// Simulated live coding session by Sarah Jenkins
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/api/answers', (req, res) => {
  res.json({
    status: "success",
    author: "Sarah Jenkins",
    role: "Administrator",
    verifiedSolutionsCount: 9,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log('Sarah server running on port ' + PORT);
});
`;
    
    peerCodeBtn.addEventListener('click', () => {
      state.originalSandboxCode = textarea.value;
      textarea.value = "";
      updateLineNumbers();
      
      peerCodeBtn.disabled = true;
      peerCodeBtn.innerHTML = '<i class="fa-solid fa-keyboard fa-spin"></i> Sarah typing...';
      showToastBanner("Sarah Jenkins has joined the sandbox and is coding...");
      
      let i = 0;
      const interval = setInterval(() => {
        if (i < sarahCodeSnippet.length) {
          textarea.value += sarahCodeSnippet[i];
          i++;
          updateLineNumbers();
          textarea.scrollTop = textarea.scrollHeight;
          if (sandboxDiffActive) renderSandboxDiff();
        } else {
          clearInterval(interval);
          peerCodeBtn.disabled = false;
          peerCodeBtn.innerHTML = '<i class="fa-solid fa-user-pen"></i> Peer Sim (Sarah)';
          showToastBanner("Sarah completed writing Express server module!");
          
          const runBtn = document.getElementById('sandbox-run-btn');
          if (runBtn) runBtn.click();
        }
      }, 35);
    });
  }
  
  // Snippets Boilerplate dropdown additions
  if (templateSelect) {
    if (!templateSelect.querySelector('option[value="css-flex"]')) {
      templateSelect.insertAdjacentHTML('beforeend', `
        <option value="css-flex">Snippet: CSS Flexbox</option>
        <option value="express-route">Snippet: Express Route</option>
        <option value="fetch-api">Snippet: Fetch API</option>
        <option value="html5">Snippet: HTML5 Boilerplate</option>
      `);
    }
  }
  
  templateSelect.addEventListener('change', () => {
    const val = templateSelect.value;
    state.originalSandboxCode = textarea.value;
    
    if (val === 'css-flex') {
      textarea.value = `/* CSS Flexbox Layout Boilerplate */
.container {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  padding: 1.5rem;
  background: #0f172a;
  border-radius: 8px;
}

.item {
  flex: 1 1 200px;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  padding: 2rem;
  text-align: center;
  color: white;
  border-radius: 6px;
  font-family: sans-serif;
}`;
    } else if (val === 'express-route') {
      textarea.value = `// Node/Express API Routing Boilerplate
const express = require('express');
const router = express.Router();

router.post('/api/questions/solve', (req, res) => {
  const { questionId, answerId } = req.body;
  if (!questionId || !answerId) {
    return res.status(400).json({ error: "Missing parameters" });
  }
  res.status(200).json({
    message: "Verified solution saved",
    questionId,
    answerId,
    timestamp: new Date().toISOString()
  });
});`;
    } else if (val === 'fetch-api') {
      textarea.value = `// Fetch API Async Request Boilerplate
async function postSolution(qid, aid) {
  const url = 'https://api.example.com/questions/resolve';
  const payload = { questionId: qid, answerId: aid };
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN'
      },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error("HTTP request failed: " + response.status);
    const data = await response.json();
    console.log("Success:", data);
  } catch (error) {
    console.error("Fetch Error:", error.message);
  }
}`;
    } else if (val === 'html5') {
      textarea.value = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HTML5 Starter Boilerplate</title>
  <style>
    body {
      background: #090d16;
      color: #f8fafc;
      font-family: system-ui, sans-serif;
      padding: 2rem;
      text-align: center;
    }
  </style>
</head>
<body>
  <h1>HTML5 Boilerplate</h1>
  <p>Ready to build modern layouts!</p>
</body>
</html>`;
    }
    
    updateLineNumbers();
    const runBtn = document.getElementById('sandbox-run-btn');
    if (runBtn) runBtn.click();
    if (sandboxDiffActive) renderSandboxDiff();
  });
  
  textarea.addEventListener('input', () => {
    if (sandboxDiffActive) renderSandboxDiff();
    updateLineNumbers();
  });
  
  // Theme Overrides Dropdown
  const editorHeaderBar = document.querySelector('.editor-header-bar');
  if (editorHeaderBar && !document.getElementById('sandbox-editor-theme')) {
    editorHeaderBar.insertAdjacentHTML('beforeend', `
      <select id="sandbox-editor-theme" class="role-select" style="width:auto; padding:0.3rem 0.5rem; font-size:0.8rem; margin:0 0.5rem 0 0;">
        <option value="tokyonight">Tokyonight Dark</option>
        <option value="monokai">Monokai Retro</option>
        <option value="github-light">GitHub Light</option>
        <option value="one-dark">One Dark</option>
      </select>
    `);
    
    const themeSel = document.getElementById('sandbox-editor-theme');
    themeSel.addEventListener('change', () => {
      const theme = themeSel.value;
      if (theme === 'tokyonight') {
        textarea.style.background = 'transparent';
        textarea.style.color = '#f8fafc';
        editorWrapper.style.background = 'rgba(0,0,0,0.3)';
      } else if (theme === 'monokai') {
        textarea.style.background = '#272822';
        textarea.style.color = '#f8f8f2';
        editorWrapper.style.background = '#272822';
      } else if (theme === 'github-light') {
        textarea.style.background = '#ffffff';
        textarea.style.color = '#24292e';
        editorWrapper.style.background = '#ffffff';
      } else if (theme === 'one-dark') {
        textarea.style.background = '#282c34';
        textarea.style.color = '#abb2bf';
        editorWrapper.style.background = '#282c34';
      }
    });
  }
  
  // Stats Calculator Bar
  if (editorWrapper && !document.getElementById('sandbox-counter-bar')) {
    const counterBar = document.createElement('div');
    counterBar.id = 'sandbox-counter-bar';
    counterBar.style.cssText = `
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      background: rgba(10, 15, 30, 0.9);
      border-top: 1px solid var(--glass-border);
      color: var(--color-muted);
      font-size: 0.7rem;
      padding: 0.25rem 0.75rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      pointer-events: none;
      z-index: 10;
    `;
    counterBar.innerHTML = `
      <span>Lines: <strong id="editor-lines-count">1</strong></span>
      <span>Words: <strong id="editor-words-count">0</strong></span>
      <span>Chars: <strong id="editor-chars-count">0</strong></span>
    `;
    editorWrapper.appendChild(counterBar);
    textarea.style.paddingBottom = '1.75rem';
  }
  
  // Mock folder explorer panel
  const sandboxBody = document.querySelector('.sandbox-body');
  if (sandboxBody && !document.getElementById('sandbox-folder-explorer')) {
    sandboxBody.style.gridTemplateColumns = '160px 1fr 1fr';
    
    const explorerDiv = document.createElement('div');
    explorerDiv.id = 'sandbox-folder-explorer';
    explorerDiv.style.cssText = `
      background: rgba(0,0,0,0.4);
      border-radius: 10px;
      border: 1px solid var(--glass-border);
      padding: 0.75rem;
      font-family: monospace;
      font-size: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      overflow-y: auto;
      transition: width 0.3s ease, padding 0.3s ease, border-width 0.3s ease;
      width: 160px;
    `;
    explorerDiv.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom:0.25rem; margin-bottom:0.25rem;">
        <strong style="color:var(--color-secondary);">PROJECT</strong>
        <button id="toggle-explorer-btn" style="background:transparent; border:none; color:var(--color-muted); cursor:pointer;"><i class="fa-solid fa-angle-left"></i></button>
      </div>
      <div class="folder-tree" style="display:flex; flex-direction:column; gap:0.25rem;">
        <div style="color:var(--accent-violet);"><i class="fa-regular fa-folder-open"></i> src</div>
        <div class="explorer-file" data-file="index" style="padding-left:1rem; cursor:pointer; color:#38bdf8;"><i class="fa-regular fa-file-code"></i> index.html</div>
        <div class="explorer-file" data-file="app" style="padding-left:1rem; cursor:pointer; color:#38bdf8;"><i class="fa-regular fa-file-code"></i> app.js</div>
        <div class="explorer-file" data-file="styles" style="padding-left:1rem; cursor:pointer; color:#38bdf8;"><i class="fa-regular fa-file-lines"></i> styles.css</div>
        <div class="explorer-file" data-file="package" style="cursor:pointer; color:#94a3b8;"><i class="fa-regular fa-file-zipper"></i> package.json</div>
      </div>
    `;
    sandboxBody.insertBefore(explorerDiv, sandboxBody.firstChild);
    
    const explorerPanel = document.getElementById('sandbox-folder-explorer');
    const toggleExpBtn = document.getElementById('toggle-explorer-btn');
    let explorerExpanded = true;
    
    toggleExpBtn.addEventListener('click', () => {
      explorerExpanded = !explorerExpanded;
      if (explorerExpanded) {
        explorerPanel.style.width = '160px';
        explorerPanel.style.padding = '0.75rem';
        explorerPanel.style.borderWidth = '1px';
        sandboxBody.style.gridTemplateColumns = '160px 1fr 1fr';
        toggleExpBtn.innerHTML = '<i class="fa-solid fa-angle-left"></i>';
        explorerPanel.querySelector('.folder-tree').style.display = 'flex';
      } else {
        explorerPanel.style.width = '40px';
        explorerPanel.style.padding = '0.75rem 0.25rem';
        sandboxBody.style.gridTemplateColumns = '40px 1fr 1fr';
        toggleExpBtn.innerHTML = '<i class="fa-solid fa-angle-right"></i>';
        explorerPanel.querySelector('.folder-tree').style.display = 'none';
      }
    });
    
    const mockFiles = {
      index: `<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <h2>Web Layout Starter</h2>
  <div class="card">Hello Coder!</div>
  <script src="app.js"></script>
</body>
</html>`,
      app: `console.log("App script running!");
const card = document.querySelector('.card');
if (card) {
  card.style.background = '#8b5cf6';
  card.style.color = '#fff';
}`,
      styles: `body {
  background: #020617;
  color: #fff;
  font-family: sans-serif;
  text-align: center;
  padding: 2rem;
}
.card {
  padding: 1.5rem;
  border-radius: 8px;
  background: #1e293b;
  display: inline-block;
  margin-top: 1rem;
}`,
      package: `{
  "name": "mock-sandbox",
  "version": "1.0.0",
  "dependencies": {
    "express": "^4.18.2"
  }
}`
    };
    
    explorerPanel.addEventListener('click', (e) => {
      const fileEl = e.target.closest('.explorer-file');
      if (fileEl) {
        const fileName = fileEl.getAttribute('data-file');
        const content = mockFiles[fileName];
        if (content !== undefined) {
          state.originalSandboxCode = textarea.value;
          textarea.value = content;
          updateLineNumbers();
          
          if (fileName === 'index') templateSelect.value = 'html';
          else if (fileName === 'app') templateSelect.value = 'js';
          
          const runBtn = document.getElementById('sandbox-run-btn');
          if (runBtn) runBtn.click();
          
          if (sandboxDiffActive) renderSandboxDiff();
          showToastBanner(`Loaded ${fileEl.innerText.trim()} into code editor`);
        }
      }
    });
  }
  
  function updateLineNumbers() {
    const codeVal = textarea.value;
    const lines = codeVal.split('\n').length;
    let html = '';
    for (let i = 1; i <= lines; i++) {
      html += i + '<br>';
    }
    lineNumbers.innerHTML = html;
    
    const charCount = codeVal.length;
    const wordCount = codeVal.trim() === "" ? 0 : codeVal.trim().split(/\s+/).length;
    
    const linesEl = document.getElementById('editor-lines-count');
    const wordsEl = document.getElementById('editor-words-count');
    const charsEl = document.getElementById('editor-chars-count');
    
    if (linesEl) linesEl.innerText = lines;
    if (wordsEl) wordsEl.innerText = wordCount;
    if (charsEl) charsEl.innerText = charCount;
  }
}

function renderSandboxDiff() {
  const orig = state.originalSandboxCode || "";
  const textarea = document.getElementById('sandbox-textarea-code');
  if (!textarea) return;
  const curr = textarea.value || "";
  
  const origLines = orig.split('\n');
  const currLines = curr.split('\n');
  
  const diffContainer = document.getElementById('sandbox-diff-container');
  if (!diffContainer) return;
  
  let html = '<div style="font-weight:bold; color:var(--accent-teal); border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:0.5rem; margin-bottom:0.5rem;">Comparative Diff (Original vs Edited)</div>';
  
  const maxLength = Math.max(origLines.length, currLines.length);
  for (let i = 0; i < maxLength; i++) {
    const oLine = origLines[i];
    const cLine = currLines[i];
    
    if (oLine === cLine) {
      if (oLine !== undefined) {
        html += `<div style="padding: 2px 4px; color: #94a3b8;">  ${escapeHtml(oLine)}</div>`;
      }
    } else {
      if (oLine !== undefined) {
        html += `<div style="background: rgba(239, 68, 68, 0.2); color: #f87171; padding: 2px 4px;">- ${escapeHtml(oLine)}</div>`;
      }
      if (cLine !== undefined) {
        html += `<div style="background: rgba(16, 185, 129, 0.2); color: #34d399; padding: 2px 4px;">+ ${escapeHtml(cLine)}</div>`;
      }
    }
  }
  diffContainer.innerHTML = html;
}

// 10. Dynamic title/borders card customizer on the profile page
function initProfileCustomizer() {
  const profileRightCol = document.querySelector('#profile-view > div > div:nth-child(2)');
  if (!profileRightCol || document.getElementById('profile-customizer-card')) return;
  
  const customizerCard = document.createElement('div');
  customizerCard.id = 'profile-customizer-card';
  customizerCard.className = 'glass-panel';
  customizerCard.style.padding = '1.75rem';
  customizerCard.style.marginBottom = '1.5rem';
  customizerCard.innerHTML = `
    <h3 style="font-weight:700; margin-bottom:0.5rem;"><i class="fa-solid fa-wand-magic-sparkles" style="color:var(--accent-violet);"></i> Profile Card Customizer</h3>
    <p style="font-size:0.85rem; color:var(--color-secondary); margin-bottom:1.25rem;">Personalize your profile identity card style.</p>
    <div style="display:flex; flex-direction:column; gap:0.75rem;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.8rem; font-weight:600;">Title Prefix:</span>
        <select id="custom-title-select" class="role-select" style="width:140px; margin:0;">
          <option value="Developer">Developer</option>
          <option value="Ninja">Code Ninja</option>
          <option value="Wizard">Web Wizard</option>
          <option value="Architect">Architect</option>
        </select>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.8rem; font-weight:600;">Border Glow Color:</span>
        <select id="custom-border-color" class="role-select" style="width:140px; margin:0;">
          <option value="var(--glass-border)">Default Glass</option>
          <option value="var(--accent-teal)">Aqua Teal</option>
          <option value="var(--accent-violet)">Mystic Violet</option>
          <option value="var(--accent-rose)">Neon Rose</option>
          <option value="var(--accent-amber)">Cyber Gold</option>
        </select>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.8rem; font-weight:600;">Border Style:</span>
        <select id="custom-border-style" class="role-select" style="width:140px; margin:0;">
          <option value="solid">Solid</option>
          <option value="dashed">Dashed</option>
          <option value="double">Double</option>
          <option value="groove">Groove</option>
        </select>
      </div>
    </div>
  `;
  profileRightCol.appendChild(customizerCard);

  // 8. SVG Heatmap Card
  const heatmapCard = document.createElement('div');
  heatmapCard.id = 'profile-heatmap-card';
  heatmapCard.className = 'glass-panel';
  heatmapCard.style.padding = '1.75rem';
  heatmapCard.style.marginBottom = '1.5rem';
  heatmapCard.innerHTML = `
    <h3 style="font-weight:700; margin-bottom:0.5rem;"><i class="fa-solid fa-calendar-days" style="color:var(--accent-teal);"></i> Contribution Activity</h3>
    <p style="font-size: 0.85rem; color: var(--color-secondary); margin-bottom: 1rem;">Visualizing your daily crowdsourced contributions over the past year.</p>
    <div id="profile-heatmap-container" style="overflow-x: auto; padding: 0.5rem 0;"></div>
  `;
  profileRightCol.insertBefore(heatmapCard, profileRightCol.firstChild);

  // 9. Trophy Room (Achievements Container)
  const profileCard = document.querySelector('.profile-card');
  if (profileCard && !document.getElementById('profile-trophy-room')) {
    const trophyDiv = document.createElement('div');
    trophyDiv.id = 'profile-trophy-room';
    trophyDiv.style.cssText = `
      width: 100%;
      text-align: left;
      margin-top: 1.5rem;
      border-top: 1px solid var(--glass-border);
      padding-top: 1rem;
    `;
    trophyDiv.innerHTML = `
      <h3 style="font-size:0.95rem; font-weight:700; margin-bottom:0.75rem;"><i class="fa-solid fa-trophy" style="color:var(--accent-amber);"></i> Trophy Room Achievements</h3>
      <div id="trophies-grid" style="display:grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; text-align: center;"></div>
    `;
    profileCard.appendChild(trophyDiv);
  }

  const titleSelect = document.getElementById('custom-title-select');
  const borderColorSelect = document.getElementById('custom-border-color');
  const borderStyleSelect = document.getElementById('custom-border-style');

  titleSelect.addEventListener('change', updateProfileCardStyles);
  borderColorSelect.addEventListener('change', updateProfileCardStyles);
  borderStyleSelect.addEventListener('change', updateProfileCardStyles);
}

function updateProfileCardStyles() {
  const titleSelect = document.getElementById('custom-title-select');
  const borderColorSelect = document.getElementById('custom-border-color');
  const borderStyleSelect = document.getElementById('custom-border-style');
  
  if (!titleSelect || !borderColorSelect || !borderStyleSelect) return;
  
  const profileCard = document.querySelector('.profile-card');
  if (profileCard) {
    profileCard.style.borderColor = borderColorSelect.value;
    profileCard.style.borderStyle = borderStyleSelect.value;
    if (borderColorSelect.value !== 'var(--glass-border)') {
      profileCard.style.boxShadow = `0 0 15px ${borderColorSelect.value}60`;
    } else {
      profileCard.style.boxShadow = '';
    }
  }
  
  const titlePrefix = titleSelect.value;
  const profileBadgeLarge = document.getElementById('profile-badge-large');
  if (profileBadgeLarge) {
    profileBadgeLarge.innerText = `${titlePrefix} [${state.currentUser.role}]`;
  }
}

function renderContributionHeatmap() {
  const container = document.getElementById('profile-heatmap-container');
  if (!container) return;
  
  const today = new Date();
  let html = `<svg viewBox="0 0 450 70" width="100%" height="70" xmlns="http://www.w3.org/2000/svg" style="overflow: visible;">`;
  
  const rectSize = 10;
  const rectGap = 3;
  const colors = ['#1e293b', '#0f766e', '#0d9488', '#0f766e', '#14b8a6', '#2dd4bf', '#5eead4'];
  
  for (let w = 0; w < 32; w++) {
    for (let d = 0; d < 7; d++) {
      const idx = w * 7 + d;
      let level = 0;
      if (idx % 13 === 0) level = 4;
      else if (idx % 7 === 0) level = 2;
      else if (idx % 5 === 0) level = 1;
      else if (idx % 19 === 0) level = 3;
      
      const color = colors[level];
      const x = w * (rectSize + rectGap) + 15;
      const y = d * (rectSize + rectGap);
      
      const dateOffset = (32 * 7) - idx;
      const date = new Date(today);
      date.setDate(today.getDate() - dateOffset);
      const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      
      html += `<rect x="${x}" y="${y}" width="${rectSize}" height="${rectSize}" rx="2" fill="${color}">
        <title>${dateStr}: ${level ? level * 2 + ' contributions' : 'No activity'}</title>
      </rect>`;
    }
  }
  
  html += `</svg>`;
  container.innerHTML = html;
}

function renderTrophies() {
  const me = state.currentUser || {};
  const points = me.points || 0;
  const qCount = me.questionsCount || 0;
  const aCount = me.answersCount || 0;
  const sCount = me.solutionsCount || 0;
  
  const achievements = [
    { id: 't1', name: 'First Question', desc: 'Ask 1 question', unlocked: qCount >= 1, icon: 'fa-clipboard-question', color: '#38bdf8' },
    { id: 't2', name: 'Answer Sage', desc: 'Post 3 answers', unlocked: aCount >= 3, icon: 'fa-comment-dots', color: '#10b981' },
    { id: 't3', name: 'Double Solver', desc: 'Get 2 answers accepted', unlocked: sCount >= 2, icon: 'fa-square-check', color: '#8b5cf6' },
    { id: 't4', name: 'Elite Member', desc: 'Earn 500 points', unlocked: points >= 500, icon: 'fa-medal', color: '#f59e0b' },
    { id: 't5', name: 'Rep Billionaire', desc: 'Earn 800 points', unlocked: points >= 800, icon: 'fa-crown', color: '#ec4899' },
    { id: 't6', name: 'Platform Admin', desc: 'System Admin role', unlocked: me.role === 'admin', icon: 'fa-user-shield', color: '#f43f5e' }
  ];
  
  const grid = document.getElementById('trophies-grid');
  if (grid) {
    grid.innerHTML = achievements.map(ach => {
      const filter = ach.unlocked ? '' : 'filter: grayscale(1); opacity: 0.3;';
      const glow = ach.unlocked ? `box-shadow: 0 0 10px ${ach.color}40;` : '';
      return `
        <div class="trophy-item" style="background:rgba(0,0,0,0.2); border: 1px solid var(--glass-border); border-radius: 8px; padding: 0.5rem; display: flex; flex-direction: column; align-items: center; justify-content: center; ${filter} ${glow}" title="${ach.desc}">
          <i class="fa-solid ${ach.icon}" style="font-size: 1.5rem; color: ${ach.color}; margin-bottom: 0.25rem;"></i>
          <span style="font-size: 0.65rem; font-weight: 700; color: #fff; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; width:100%;">${ach.name}</span>
        </div>
      `;
    }).join('');
  }
}

// 11. Preview hover card tooltip showing metrics on avatar mouseovers
function initAvatarHoverTooltips() {
  const hoverCard = document.createElement('div');
  hoverCard.id = 'avatar-hover-card';
  hoverCard.style.cssText = `
    position: fixed;
    width: 220px;
    background: rgba(10, 15, 30, 0.95);
    border: 1px solid var(--accent-violet);
    border-radius: 10px;
    box-shadow: 0 5px 20px rgba(139, 92, 246, 0.4);
    padding: 0.75rem;
    z-index: 99999;
    display: none;
    font-family: sans-serif;
    color: #fff;
    pointer-events: none;
    transition: opacity 0.2s ease;
    opacity: 0;
  `;
  document.body.appendChild(hoverCard);

  document.body.addEventListener('mouseover', (e) => {
    const avatar = e.target.closest('img.author-avatar, img.widget-user-avatar, img.profile-avatar-img, img.profile-large-avatar');
    if (avatar) {
      const src = avatar.src;
      let user = null;
      const db = mockDb.get() || defaultMockData;
      
      if (src.includes('photo-1534528741775')) user = db.users.find(u => u.id === 'u1');
      else if (src.includes('photo-150700321116')) user = db.users.find(u => u.id === 'u2');
      else if (src.includes('photo-1494790108')) user = db.users.find(u => u.id === 'u3');
      else if (src.includes('photo-1500648767')) user = db.users.find(u => u.id === 'u4');
      else user = db.users.find(u => src.includes(u.avatar)) || state.currentUser;
      
      if (user) {
        hoverCard.innerHTML = `
          <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.5rem;">
            <img src="${user.avatar}" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--accent-teal);">
            <div style="display:flex; flex-direction:column;">
              <strong style="font-size:0.8rem; color:#fff;">${user.username}</strong>
              <span style="font-size:0.65rem; color:var(--accent-teal); text-transform:uppercase;">${user.role}</span>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.25rem; font-size:0.7rem; border-top:1px dashed rgba(255,255,255,0.1); padding-top:0.5rem;">
            <div>Points: <strong style="color:var(--accent-amber);">${user.points || 0}</strong></div>
            <div>Questions: <strong>${user.questionsCount || 0}</strong></div>
            <div>Answers: <strong>${user.answersCount || 0}</strong></div>
            <div>Solutions: <strong>${user.solutionsCount || 0}</strong></div>
          </div>
        `;
        
        const rect = avatar.getBoundingClientRect();
        hoverCard.style.left = `${rect.left + window.scrollX + rect.width / 2 - 110}px`;
        hoverCard.style.top = `${rect.top + window.scrollY - 100}px`;
        hoverCard.style.display = 'block';
        setTimeout(() => {
          hoverCard.style.opacity = '1';
        }, 50);
      }
    }
  });

  document.body.addEventListener('mouseout', (e) => {
    const avatar = e.target.closest('img.author-avatar, img.widget-user-avatar, img.profile-avatar-img, img.profile-large-avatar');
    if (avatar) {
      hoverCard.style.opacity = '0';
      setTimeout(() => {
        if (hoverCard.style.opacity === '0') hoverCard.style.display = 'none';
      }, 200);
    }
  });
}

// 12. Ask Form validator updating circular gauge progress values
function initAskFormValidator() {
  const aiHelperSide = document.querySelector('#ask-view .ai-helper-side');
  if (!aiHelperSide || document.getElementById('ask-form-gauge-card')) return;

  const gaugeCard = document.createElement('div');
  gaugeCard.id = 'ask-form-gauge-card';
  gaugeCard.className = 'glass-panel';
  gaugeCard.style.cssText = `
    padding: 1.5rem;
    margin-bottom: 1rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.75rem;
  `;
  gaugeCard.innerHTML = `
    <h3 style="font-weight:700; font-size:0.95rem; display:flex; align-items:center; gap:0.5rem; margin: 0;">
      <i class="fa-solid fa-circle-check" style="color:var(--accent-teal);"></i> Form Completion Strength
    </h3>
    <p style="font-size:0.75rem; color:var(--color-muted); margin:0;">Complete title, description, category, and tags to satisfy requirements.</p>
    <div style="position:relative; width:90px; height:90px; margin: 0.5rem 0;">
      <svg width="90" height="90" viewBox="0 0 90 90">
        <circle cx="45" cy="45" r="38" stroke="rgba(255,255,255,0.08)" stroke-width="6" fill="transparent"/>
        <circle id="ask-gauge-circle" cx="45" cy="45" r="38" stroke="var(--accent-teal)" stroke-width="6" fill="transparent"
                stroke-dasharray="238.76" stroke-dashoffset="238.76" style="transition: stroke-dashoffset 0.35s ease; stroke-linecap: round;"/>
      </svg>
      <div id="ask-gauge-percentage" style="position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); font-size:1.1rem; font-weight:800; color:#fff;">0%</div>
    </div>
    <div id="validation-checklist" style="text-align:left; font-size:0.75rem; width:100%; display:flex; flex-direction:column; gap:0.35rem; color:var(--color-secondary);">
      <div id="check-title"><i class="fa-regular fa-circle"></i> Title (min 5 chars)</div>
      <div id="check-desc"><i class="fa-regular fa-circle"></i> Description (min 15 chars)</div>
      <div id="check-tags"><i class="fa-regular fa-circle"></i> Tags (min 1 tag)</div>
    </div>
  `;
  aiHelperSide.insertBefore(gaugeCard, aiHelperSide.firstChild);

  const titleIn = document.getElementById('question-title-input');
  const descIn = document.getElementById('question-desc-input');
  const tagsIn = document.getElementById('question-tags-input');

  if (titleIn) titleIn.addEventListener('input', updateAskFormGauge);
  if (descIn) descIn.addEventListener('input', updateAskFormGauge);
  if (tagsIn) tagsIn.addEventListener('input', updateAskFormGauge);
  
  updateAskFormGauge();
}

function updateAskFormGauge() {
  const titleIn = document.getElementById('question-title-input');
  const descIn = document.getElementById('question-desc-input');
  const tagsIn = document.getElementById('question-tags-input');
  
  if (!titleIn || !descIn || !tagsIn) return;
  
  const title = titleIn.value.trim();
  const desc = descIn.value.trim();
  const tagsVal = tagsIn.value.trim();
  
  const titleValid = title.length >= 5;
  const descValid = desc.length >= 15;
  const tags = tagsVal.split(',').map(t => t.trim()).filter(t => t.length > 0);
  const tagsValid = tags.length >= 1;
  
  const updateCheck = (id, valid) => {
    const el = document.getElementById(id);
    if (el) {
      const label = id === 'check-title' ? 'Title (min 5 chars)' : id === 'check-desc' ? 'Description (min 15 chars)' : 'Tags (min 1 tag)';
      if (valid) {
        el.style.color = 'var(--accent-teal)';
        el.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${label}`;
      } else {
        el.style.color = 'var(--color-secondary)';
        el.innerHTML = `<i class="fa-regular fa-circle"></i> ${label}`;
      }
    }
  };
  
  updateCheck('check-title', titleValid);
  updateCheck('check-desc', descValid);
  updateCheck('check-tags', tagsValid);
  
  let score = 0;
  if (titleValid) score += 35;
  if (descValid) score += 45;
  if (tagsValid) score += 20;
  
  const circle = document.getElementById('ask-gauge-circle');
  const percentEl = document.getElementById('ask-gauge-percentage');
  
  if (circle && percentEl) {
    percentEl.innerText = `${score}%`;
    const circumference = 2 * Math.PI * 38;
    const offset = circumference - (score / 100) * circumference;
    circle.style.strokeDashoffset = offset;
  }
}

// 13. Leaderboard duel lobby progress gauges
function initLeaderboardDuel() {
  const lbContainer = document.querySelector('#leaderboard-view');
  if (lbContainer && !document.getElementById('leaderboard-duel-lobby')) {
    const duelCard = document.createElement('div');
    duelCard.id = 'leaderboard-duel-lobby';
    duelCard.className = 'glass-panel';
    duelCard.style.cssText = `
      padding: 1.5rem;
      margin-bottom: 1.5rem;
    `;
    duelCard.innerHTML = `
      <h3 style="font-weight:700; margin-bottom:0.5rem; display:flex; align-items:center; gap:0.5rem;">
        <i class="fa-solid fa-swords" style="color:var(--accent-rose);"></i> <i class="fa-solid fa-fire-flame-curved" style="color:var(--accent-rose);"></i> Coder Duel Face-Off Lobby
      </h3>
      <p style="font-size:0.85rem; color:var(--color-secondary); margin-bottom:1.25rem;">Compare stats and see who is dominating the crowd board.</p>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap;">
        <div style="display:flex; flex-direction:column; gap:0.5rem; flex:1; min-width:200px;">
          <label style="font-size:0.75rem; color:var(--color-muted);">Select Challenger A</label>
          <select id="duel-coder-a" class="role-select" style="margin:0; width:100%;"></select>
        </div>
        <div style="font-size:1.5rem; font-weight:800; color:var(--accent-rose); text-align:center; padding: 0.5rem;">VS</div>
        <div style="display:flex; flex-direction:column; gap:0.5rem; flex:1; min-width:200px;">
          <label style="font-size:0.75rem; color:var(--color-muted);">Select Challenger B</label>
          <select id="duel-coder-b" class="role-select" style="margin:0; width:100%;"></select>
        </div>
      </div>
      
      <div id="duel-comparison-gauges" style="margin-top:1.5rem; display:flex; flex-direction:column; gap:1rem;">
        <div>
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:0.25rem;">
            <span id="duel-points-a">Challenger A: 0 pts</span>
            <strong style="color:var(--accent-rose);">Reputation Duel</strong>
            <span id="duel-points-b" style="text-align:right;">Challenger B: 0 pts</span>
          </div>
          <div style="height:10px; background:rgba(255,255,255,0.08); border-radius:5px; overflow:hidden; display:flex;">
            <div id="duel-bar-points-a" style="width:50%; background:var(--accent-teal); transition:width 0.4s ease;"></div>
            <div id="duel-bar-points-b" style="width:50%; background:var(--accent-violet); transition:width 0.4s ease;"></div>
          </div>
        </div>
        <div>
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; margin-bottom:0.25rem;">
            <span id="duel-solutions-a">Challenger A: 0 solutions</span>
            <strong style="color:var(--accent-rose);">Verified Solutions Duel</strong>
            <span id="duel-solutions-b" style="text-align:right;">Challenger B: 0 solutions</span>
          </div>
          <div style="height:10px; background:rgba(255,255,255,0.08); border-radius:5px; overflow:hidden; display:flex;">
            <div id="duel-bar-solutions-a" style="width:50%; background:var(--accent-teal); transition:width 0.4s ease;"></div>
            <div id="duel-bar-solutions-b" style="width:50%; background:var(--accent-violet); transition:width 0.4s ease;"></div>
          </div>
        </div>
      </div>
    `;
    lbContainer.insertBefore(duelCard, lbContainer.children[1]);
  }

  const selA = document.getElementById('duel-coder-a');
  const selB = document.getElementById('duel-coder-b');
  if (!selA || !selB) return;
  
  const db = mockDb.get() || defaultMockData;
  const users = db.users;
  
  const optionsHtml = users.map(u => `<option value="${u.id}">${u.username}</option>`).join('');
  selA.innerHTML = optionsHtml;
  selB.innerHTML = optionsHtml;
  
  if (users.length > 0) selA.value = 'u1';
  if (users.length > 1) selB.value = 'u3';
  
  const updateDuelGauges = () => {
    const idA = selA.value;
    const idB = selB.value;
    
    const coderA = users.find(u => u.id === idA) || users[0];
    const coderB = users.find(u => u.id === idB) || users[1];
    
    if (!coderA || !coderB) return;
    
    const ptsA = coderA.points || 0;
    const ptsB = coderB.points || 0;
    const totalPts = (ptsA + ptsB) || 1;
    const pctPtsA = (ptsA / totalPts) * 100;
    const pctPtsB = (ptsB / totalPts) * 100;
    
    const pa = document.getElementById('duel-points-a');
    const pb = document.getElementById('duel-points-b');
    const bpa = document.getElementById('duel-bar-points-a');
    const bpb = document.getElementById('duel-bar-points-b');
    
    if (pa) pa.innerText = `${coderA.username.split(' ')[0]}: ${ptsA} pts`;
    if (pb) pb.innerText = `${coderB.username.split(' ')[0]}: ${ptsB} pts`;
    if (bpa) bpa.style.width = `${pctPtsA}%`;
    if (bpb) bpb.style.width = `${pctPtsB}%`;
    
    const solA = coderA.solutionsCount || 0;
    const solB = coderB.solutionsCount || 0;
    const totalSol = (solA + solB) || 1;
    const pctSolA = (solA / totalSol) * 100;
    const pctSolB = (solB / totalSol) * 100;
    
    const sa = document.getElementById('duel-solutions-a');
    const sb = document.getElementById('duel-solutions-b');
    const bsa = document.getElementById('duel-bar-solutions-a');
    const bsb = document.getElementById('duel-bar-solutions-b');
    
    if (sa) sa.innerText = `${coderA.username.split(' ')[0]}: ${solA} solutions`;
    if (sb) sb.innerText = `${coderB.username.split(' ')[0]}: ${solB} solutions`;
    if (bsa) bsa.style.width = `${pctSolA}%`;
    if (bsb) bsb.style.width = `${pctSolB}%`;
  };
  
  selA.addEventListener('change', updateDuelGauges);
  selB.addEventListener('change', updateDuelGauges);
  updateDuelGauges();
}

// 15. Marquee marquee announcement news tickers and speed controllers
function initMarqueeScroller() {
  const appContainer = document.getElementById('app-container');
  if (!appContainer || document.getElementById('announcement-marquee-bar')) return;
  
  const marqueeBar = document.createElement('div');
  marqueeBar.id = 'announcement-marquee-bar';
  marqueeBar.style.cssText = `
    width: 100%;
    background: rgba(10, 15, 30, 0.9);
    border-bottom: 1px solid var(--accent-indigo);
    padding: 0.35rem 1rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem;
    z-index: 1000;
    overflow: hidden;
  `;
  marqueeBar.innerHTML = `
    <div style="display:flex; align-items:center; gap:0.5rem; white-space:nowrap; background:rgba(0,0,0,0.4); padding:0.15rem 0.6rem; border-radius:4px; font-size:0.7rem; font-weight:700; color:var(--accent-rose); border: 1px solid rgba(244, 63, 94, 0.3);">
      <i class="fa-solid fa-bullhorn fa-bounce"></i> ANNOUNCEMENT
    </div>
    <div style="flex:1; overflow:hidden; position:relative; height:20px; display:flex; align-items:center;">
      <div id="marquee-text-scroller" style="position:absolute; white-space:nowrap; font-size:0.75rem; font-weight:600; color:#38bdf8; display:inline-block; animation: marquee-scroll 25s linear infinite;">
        📢 Welcome to FAQCrowd! 🚀 Code sandbox now supports Fetch API snippets! 🔥 Sarah Jenkins resolved pg-sql-injection 📢 Dynamic profiles unlocked in dashboard!
      </div>
    </div>
    <div style="display:flex; align-items:center; gap:0.5rem; font-size:0.68rem; color:var(--color-muted);">
      <label for="marquee-speed-slider">Speed:</label>
      <input type="range" id="marquee-speed-slider" min="5" max="50" value="25" style="width:70px; height:4px; accent-color:var(--accent-indigo);">
    </div>
  `;
  appContainer.insertBefore(marqueeBar, appContainer.firstChild);
  
  if (!document.getElementById('marquee-keyframes-style')) {
    const scrollStyle = document.createElement('style');
    scrollStyle.id = 'marquee-keyframes-style';
    scrollStyle.innerHTML = `
      @keyframes marquee-scroll {
        0% { transform: translateX(100%); }
        100% { transform: translateX(-100%); }
      }
    `;
    document.head.appendChild(scrollStyle);
  }
  
  const speedSlider = document.getElementById('marquee-speed-slider');
  const scroller = document.getElementById('marquee-text-scroller');
  if (speedSlider && scroller) {
    speedSlider.addEventListener('input', () => {
      const val = speedSlider.value;
      const duration = (60 - val);
      scroller.style.animationDuration = `${duration}s`;
    });
  }
}




// 17. Export Activity Logs download simulation showing progress loader bars
function initExportLogs() {
  const backupConsoleDiv = document.querySelector('#profile-view .glass-panel[style*="padding: 1.75rem"]');
  if (!backupConsoleDiv || document.getElementById('export-logs-section')) return;
  
  const logsDiv = document.createElement('div');
  logsDiv.id = 'export-logs-section';
  logsDiv.style.cssText = `
    margin-top: 1rem;
    border-top: 1px dashed var(--glass-border);
    padding-top: 1rem;
  `;
  logsDiv.innerHTML = `
    <h4 style="font-size:0.85rem; font-weight:700; margin-bottom:0.5rem; color:#fff;">Export Activity Logs</h4>
    <div style="display:flex; gap:0.5rem; margin-bottom: 0.75rem;">
      <button class="ai-action-btn" id="export-logs-json" style="flex:1; font-size:0.75rem; padding:0.4rem;"><i class="fa-solid fa-file-code"></i> JSON Log</button>
      <button class="ai-action-btn" id="export-logs-csv" style="flex:1; font-size:0.75rem; padding:0.4rem;"><i class="fa-solid fa-file-csv"></i> CSV Log</button>
    </div>
    <div id="export-progress-container" class="hide" style="width:100%; height:6px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden; position:relative; margin-top:0.5rem;">
      <div id="export-progress-bar" style="width:0%; height:100%; background:var(--accent-teal); transition:width 0.1s linear;"></div>
    </div>
  `;
  backupConsoleDiv.appendChild(logsDiv);

  const exportJsonBtn = document.getElementById('export-logs-json');
  const exportCsvBtn = document.getElementById('export-logs-csv');
  const exportProgContainer = document.getElementById('export-progress-container');
  const exportProgBar = document.getElementById('export-progress-bar');

  const startSimulatedExport = (format) => {
    exportJsonBtn.disabled = true;
    exportCsvBtn.disabled = true;
    exportProgContainer.classList.remove('hide');
    exportProgBar.style.width = '0%';
    
    let percent = 0;
    const interval = setInterval(() => {
      percent += 10;
      exportProgBar.style.width = `${percent}%`;
      if (percent >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          exportProgContainer.classList.add('hide');
          exportJsonBtn.disabled = false;
          exportCsvBtn.disabled = false;
          
          let content = "";
          let filename = `activity_log_${Date.now()}.${format}`;
          const db = mockDb.get() || defaultMockData;
          
          if (format === 'json') {
            content = JSON.stringify(db.notifications, null, 2);
          } else {
            content = "ID,Text,Type,CreatedAt,IsRead\n";
            db.notifications.forEach(n => {
              content += `"${n.id}","${n.text.replace(/"/g, '""')}","${n.type}","${n.createdAt}",${n.isRead}\n`;
            });
          }
          
          const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          
          showToastBanner(`Export completed: ${filename} downloaded successfully`);
        }, 200);
      }
    }, 100);
  };

  if (exportJsonBtn) exportJsonBtn.addEventListener('click', () => startSimulatedExport('json'));
  if (exportCsvBtn) exportCsvBtn.addEventListener('click', () => startSimulatedExport('csv'));
}

// 19. Notification bell filter categorizations
function initNotificationFilters() {
  const notifHeader = document.querySelector('.notification-header');
  if (!notifHeader || document.getElementById('notif-filter-bar')) return;
  
  const filterRow = document.createElement('div');
  filterRow.id = 'notif-filter-bar';
  filterRow.style.cssText = `
    display: flex;
    gap: 0.35rem;
    padding: 0.4rem 1rem;
    border-bottom: 1px solid var(--glass-border);
    background: rgba(0,0,0,0.2);
  `;
  filterRow.innerHTML = `
    <span class="filter-tab active" data-filter="all" style="font-size:0.68rem; padding:0.15rem 0.4rem; border-radius:4px; cursor:pointer;">All</span>
    <span class="filter-tab" data-filter="upvote" style="font-size:0.68rem; padding:0.15rem 0.4rem; border-radius:4px; cursor:pointer;">Upvotes</span>
    <span class="filter-tab" data-filter="answer" style="font-size:0.68rem; padding:0.15rem 0.4rem; border-radius:4px; cursor:pointer;">Answers</span>
  `;
  
  const panel = document.getElementById('notifications-panel');
  if (panel) {
    panel.insertBefore(filterRow, panel.children[1]);
  }
  
  filterRow.addEventListener('click', (e) => {
    const tab = e.target.closest('.filter-tab');
    if (tab) {
      filterRow.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const filterType = tab.getAttribute('data-filter');
      
      const items = document.querySelectorAll('.notification-list .notification-item');
      items.forEach(item => {
        const iconWrapper = item.querySelector('.notification-icon-wrapper');
        if (!iconWrapper) return;
        const isUpvote = iconWrapper.classList.contains('upvote') || iconWrapper.querySelector('.fa-arrow-up');
        const isAnswer = iconWrapper.classList.contains('answer') || iconWrapper.querySelector('.fa-comment') || iconWrapper.querySelector('.fa-reply');
        
        if (filterType === 'all') {
          item.style.display = 'flex';
        } else if (filterType === 'upvote') {
          item.style.display = isUpvote ? 'flex' : 'none';
        } else if (filterType === 'answer') {
          item.style.display = isAnswer ? 'flex' : 'none';
        }
      });
    }
  });
}

// 20. Drawing pad whiteboard triggers, drawing brush paths, clearing canvas, and copy-embed triggers
function initWhiteboardDrawingPad() {
  const notifBell = document.getElementById('notification-bell-btn');
  if (!notifBell || document.getElementById('whiteboard-toggle-btn')) return;
  
  const wbBtn = document.createElement('button');
  wbBtn.id = 'whiteboard-toggle-btn';
  wbBtn.className = 'notification-trigger';
  wbBtn.title = 'Open Whiteboard Drawing Pad';
  wbBtn.style.marginRight = '0.5rem';
  wbBtn.innerHTML = `<i class="fa-solid fa-chalkboard-user"></i>`;
  notifBell.parentNode.insertBefore(wbBtn, notifBell);
  
  const whiteboardModal = document.createElement('div');
  whiteboardModal.id = 'whiteboard-modal-overlay';
  whiteboardModal.className = 'modal-overlay';
  whiteboardModal.style.cssText = `
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 20000;
    background: rgba(0,0,0,0.85);
  `;
  whiteboardModal.innerHTML = `
    <div class="glass-panel" style="width: 500px; padding: 1.5rem; border-radius: 12px; border: 1px solid var(--accent-teal);">
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 0.5rem; margin-bottom: 1rem;">
        <h3 style="font-weight:700; display:flex; align-items:center; gap:0.5rem; margin:0;"><i class="fa-solid fa-palette" style="color:var(--accent-teal);"></i> Whiteboard Drawing Pad</h3>
        <button id="close-whiteboard-btn" style="background:transparent; border:none; color:#fff; font-size:1.2rem; cursor:pointer;">&times;</button>
      </div>
      
      <div style="display:flex; gap:0.5rem; align-items:center; margin-bottom:0.75rem;">
        <label style="font-size:0.75rem; color:var(--color-muted);">Color:</label>
        <input type="color" id="wb-brush-color" value="#14b8a6" style="border:none; background:transparent; width:30px; height:24px; cursor:pointer;">
        
        <label style="font-size:0.75rem; color:var(--color-muted); margin-left:0.5rem;">Size:</label>
        <select id="wb-brush-size" class="role-select" style="width:60px; margin:0; padding:0.2rem;">
          <option value="2">2px</option>
          <option value="5" selected>5px</option>
          <option value="10">10px</option>
        </select>
        
        <button id="wb-clear-btn" class="theme-toggle-btn" style="font-size:0.75rem; padding:0.3rem 0.6rem; border-radius:6px; margin-left:auto;"><i class="fa-solid fa-trash"></i> Clear</button>
      </div>
      
      <canvas id="whiteboard-canvas" width="460" height="280" style="background:#fff; border-radius:8px; cursor:crosshair; display:block; touch-action:none;"></canvas>
      
      <div style="margin-top:1rem; display:flex; gap:0.5rem;">
        <button id="wb-copy-embed-btn" class="submit-btn" style="flex:1; padding:0.6rem; font-size:0.8rem; background:linear-gradient(135deg, var(--accent-teal), var(--accent-indigo));"><i class="fa-solid fa-copy"></i> Copy & Embed Coordinates</button>
      </div>
    </div>
  `;
  document.body.appendChild(whiteboardModal);

  const wbToggle = document.getElementById('whiteboard-toggle-btn');
  const wbClose = document.getElementById('close-whiteboard-btn');
  const wbCanvas = document.getElementById('whiteboard-canvas');
  const wbCtx = wbCanvas.getContext('2d');
  const wbColor = document.getElementById('wb-brush-color');
  const wbSize = document.getElementById('wb-brush-size');
  const wbClear = document.getElementById('wb-clear-btn');
  const wbCopyEmbed = document.getElementById('wb-copy-embed-btn');

  let drawing = false;
  let brushPaths = [];

  wbToggle.addEventListener('click', () => {
    whiteboardModal.style.display = 'flex';
    wbCtx.lineCap = 'round';
    wbCtx.lineJoin = 'round';
  });

  wbClose.addEventListener('click', () => {
    whiteboardModal.style.display = 'none';
  });

  const getCoordinates = (e) => {
    const rect = wbCanvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const startDrawing = (e) => {
    drawing = true;
    const coords = getCoordinates(e);
    wbCtx.beginPath();
    wbCtx.moveTo(coords.x, coords.y);
    brushPaths.push({ type: 'start', x: coords.x, y: coords.y, color: wbColor.value, size: wbSize.value });
  };

  const draw = (e) => {
    if (!drawing) return;
    const coords = getCoordinates(e);
    wbCtx.lineWidth = wbSize.value;
    wbCtx.strokeStyle = wbColor.value;
    wbCtx.lineTo(coords.x, coords.y);
    wbCtx.stroke();
    brushPaths.push({ type: 'draw', x: coords.x, y: coords.y });
  };

  const stopDrawing = () => {
    drawing = false;
  };

  wbCanvas.addEventListener('mousedown', startDrawing);
  wbCanvas.addEventListener('mousemove', draw);
  window.addEventListener('mouseup', stopDrawing);

  wbClear.addEventListener('click', () => {
    wbCtx.clearRect(0, 0, wbCanvas.width, wbCanvas.height);
    brushPaths = [];
    showToastBanner('Whiteboard cleared');
  });

  wbCopyEmbed.addEventListener('click', () => {
    if (brushPaths.length === 0) {
      showToastBanner('Draw something on the whiteboard first!');
      return;
    }
    
    const jsonCoords = JSON.stringify(brushPaths.slice(0, 100));
    const embedMarkup = `\`\`\`whiteboard\n${jsonCoords}\n\`\`\``;
    
    navigator.clipboard.writeText(embedMarkup).then(() => {
      showToastBanner('Whiteboard coordinates copied to clipboard!');
      const descInput = document.getElementById('question-desc-input');
      if (descInput && state.currentView === 'ask-view') {
        descInput.value += `\n\n${embedMarkup}`;
        updateAskFormGauge();
      }
    }).catch(err => {
      console.error('Clipboard copy failed:', err);
    });
  });
}
