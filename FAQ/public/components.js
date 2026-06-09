/**
 * Component Rendering Functions for the FAQ Crowdsourcing Platform.
 * Uses high-fidelity glassmorphic HTML structures and SVG diagrams.
 */

const Components = {
  
  /**
   * Renders a single Question Card component
   * @param {Object} q - Question object
   * @param {string} currentUserId - ID of the logged-in user
   * @param {Object} userVotes - User's current votes state { [questionId]: 'upvote' | 'downvote' | null }
   * @returns {string} HTML string
   */
  renderQuestionCard(q, currentUserId, userVotes = {}) {
    const isAuthor = q.authorId === currentUserId;
    const voteState = userVotes[q.id] || null;
    const upvotedClass = voteState === 'upvote' ? 'upvoted' : '';
    const downvotedClass = voteState === 'downvote' ? 'downvoted' : '';
    
    const categoryNames = {
      frontend: 'Frontend & CSS',
      backend: 'Backend & DB',
      devops: 'DevOps & Cloud',
      security: 'Security & Auth',
      general: 'General Prog'
    };
    
    const formattedDate = new Date(q.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const tagsHtml = q.tags.map(t => `<span class="card-tag">#${t}</span>`).join(' ');
    
    return `
      <div class="glass-panel question-card glass-panel-glow-indigo reveal-on-scroll" data-id="${q.id}">
        <div class="question-card-header">
          <div class="question-author-meta">
            <img src="${q.authorAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100'}" alt="${q.authorName}" class="author-avatar">
            <div class="author-details">
              <span class="author-name">${q.authorName}</span>
              <span class="question-timestamp">${formattedDate}</span>
            </div>
          </div>
          <div class="question-status-labels">
            <span class="badge-category">${categoryNames[q.category] || q.category}</span>
            ${q.isResolved ? '<span class="badge-resolved"><i class="fa-solid fa-circle-check"></i> Resolved</span>' : ''}
            ${q.flaggedCount > 0 ? `<span class="badge-flagged"><i class="fa-solid fa-triangle-exclamation"></i> Flagged (${q.flaggedCount})</span>` : ''}
          </div>
        </div>
        
        <h3 class="question-card-title">${escapeHtml(q.title)}</h3>
        <p class="question-card-body">${formatDescription(q.description)}</p>
        
        <div class="question-card-tags">
          ${tagsHtml}
        </div>
        
        <div class="question-card-footer">
          <div class="card-actions-group">
            <button class="card-action-btn vote-btn upvote-action ${upvotedClass}" data-type="upvote" data-id="${q.id}">
              <i class="fa-solid fa-arrow-up"></i>
              <span class="upvote-count">${q.upvotes || 0}</span>
            </button>
            
            <button class="card-action-btn vote-btn downvote-action ${downvotedClass}" data-type="downvote" data-id="${q.id}">
              <i class="fa-solid fa-arrow-down"></i>
              <span class="downvote-count">${q.downvotes || 0}</span>
            </button>
            
            <button class="card-action-btn comment-action-btn" data-id="${q.id}">
              <i class="fa-regular fa-comment"></i>
              <span>${q.answers ? q.answers.length : 0} Answers</span>
            </button>
            
            ${!isAuthor ? `
              <button class="card-action-btn flag-action-btn" data-id="${q.id}" style="color: var(--color-muted);" title="Flag this question">
                <i class="fa-regular fa-flag"></i>
              </button>
            ` : ''}
          </div>
          
          <a href="#" class="view-answers-link open-question-detail" data-id="${q.id}">
            View Solution <i class="fa-solid fa-chevron-right"></i>
          </a>
        </div>
      </div>
    `;
  },

  /**
   * Renders details view question element
   */
  renderDetailedQuestion(q, currentUserId, userVotes = {}) {
    const isAuthor = q.authorId === currentUserId;
    const voteState = userVotes[q.id] || null;
    const upvotedClass = voteState === 'upvote' ? 'upvoted' : '';
    const downvotedClass = voteState === 'downvote' ? 'downvoted' : '';

    const categoryNames = {
      frontend: 'Frontend & CSS',
      backend: 'Backend & DB',
      devops: 'DevOps & Cloud',
      security: 'Security & Auth',
      general: 'General Prog'
    };

    const formattedDate = new Date(q.createdAt).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const tagsHtml = q.tags.map(t => `<span class="card-tag">#${t}</span>`).join(' ');

    return `
      <div class="detail-view-header">
        <div class="question-card-header">
          <div class="question-author-meta">
            <img src="${q.authorAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100'}" alt="${q.authorName}" class="author-avatar" style="width: 44px; height: 44px;">
            <div class="author-details">
              <span class="author-name" style="font-size: 1rem;">${q.authorName}</span>
              <span class="question-timestamp">${formattedDate}</span>
            </div>
          </div>
          <div class="question-status-labels">
            <span class="badge-category" style="font-size: 0.8rem; padding: 0.35rem 0.8rem;">${categoryNames[q.category] || q.category}</span>
            ${q.isResolved ? '<span class="badge-resolved" style="font-size: 0.8rem; padding: 0.35rem 0.8rem;"><i class="fa-solid fa-circle-check"></i> Resolved</span>' : ''}
          </div>
        </div>
        <h1 class="detail-view-title">${escapeHtml(q.title)}</h1>
      </div>
      
      <div class="detail-view-body">${formatDescription(q.description)}</div>
      
      <div class="question-card-tags" style="margin-bottom: 1.5rem;">
        ${tagsHtml}
      </div>
      
      <div style="display: flex; gap: 1rem; border-top: 1px solid var(--glass-border); padding-top: 1rem;">
        <button class="card-action-btn vote-btn upvote-action ${upvotedClass}" data-type="upvote" data-id="${q.id}">
          <i class="fa-solid fa-arrow-up" style="font-size:1.2rem;"></i> Upvote
          <span class="upvote-count" style="margin-left: 0.25rem;">${q.upvotes || 0}</span>
        </button>
        <button class="card-action-btn vote-btn downvote-action ${downvotedClass}" data-type="downvote" data-id="${q.id}">
          <i class="fa-solid fa-arrow-down" style="font-size:1.2rem;"></i> Downvote
          <span class="downvote-count" style="margin-left: 0.25rem;">${q.downvotes || 0}</span>
        </button>
      </div>
    `;
  },

  /**
   * Renders an individual answer block
   */
  renderAnswerItem(a, question, currentUserId, currentRole, userVotes = {}) {
    const isQuestionAuthor = question.authorId === currentUserId;
    const isModeratorOrAdmin = ['moderator', 'admin'].includes(currentRole);
    const canMarkCorrect = (isQuestionAuthor || isModeratorOrAdmin) && !question.isResolved;
    const isCorrect = a.isCorrect;
    
    const voteState = userVotes[a.id] || null;
    const upvotedClass = voteState === 'upvote' ? 'upvoted' : '';
    const downvotedClass = voteState === 'downvote' ? 'downvoted' : '';

    const formattedDate = new Date(a.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    return `
      <div class="glass-panel answer-item reveal-on-scroll ${isCorrect ? 'correct-answer' : ''}" data-id="${a.id}">
        ${isCorrect ? `
          <div class="correct-indicator-banner">
            <i class="fa-solid fa-circle-check"></i> Verified Solution
          </div>
        ` : ''}
        
        <div class="question-card-header" style="margin-bottom: 0.75rem;">
          <div class="question-author-meta">
            <img src="${a.authorAvatar || 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&q=80&w=100'}" alt="${a.authorName}" class="author-avatar" style="width: 28px; height: 28px;">
            <div class="author-details">
              <span class="author-name" style="font-size: 0.8rem;">${a.authorName}</span>
              <span class="question-timestamp">${formattedDate}</span>
            </div>
          </div>
          
          <div class="answer-actions-right">
            ${canMarkCorrect ? `
              <button class="mark-correct-btn" data-answer-id="${a.id}" data-question-id="${question.id}">
                <i class="fa-solid fa-check"></i> Accept Solution
              </button>
            ` : ''}
          </div>
        </div>
        
        <div style="font-size: 0.92rem; line-height: 1.5; color: var(--color-primary); margin-bottom: 0.75rem; white-space: pre-line;">
          ${formatDescription(a.description)}
        </div>
        
        <div style="display: flex; gap: 1rem; border-top: 1px solid var(--glass-border); padding-top: 0.5rem; justify-content: space-between; align-items: center;">
          <div style="display: flex; gap: 0.75rem;">
            <button class="card-action-btn vote-btn upvote-action ${upvotedClass}" data-type="upvote" data-answer-id="${a.id}">
              <i class="fa-solid fa-arrow-up"></i>
              <span class="upvote-count">${a.upvotes || 0}</span>
            </button>
            <button class="card-action-btn vote-btn downvote-action ${downvotedClass}" data-type="downvote" data-answer-id="${a.id}">
              <i class="fa-solid fa-arrow-down"></i>
              <span class="downvote-count">${a.downvotes || 0}</span>
            </button>
          </div>
          ${a.authorId !== currentUserId ? `
            <button class="card-action-btn flag-answer-btn" data-answer-id="${a.id}" style="color: var(--color-muted); font-size:0.75rem;">
              <i class="fa-regular fa-flag"></i> Report
            </button>
          ` : ''}
        </div>
      </div>
    `;
  },

  /**
   * Renders the Leaderboard Table Content
   */
  renderLeaderboardTable(users) {
    if (!users || users.length === 0) {
      return `<tr><td colspan="6" style="text-align: center; color: var(--color-muted);">No contributors found</td></tr>`;
    }
    
    return users.map((u, i) => {
      const rank = i + 1;
      let rankClass = 'rank-other';
      if (rank === 1) rankClass = 'rank-1';
      else if (rank === 2) rankClass = 'rank-2';
      else if (rank === 3) rankClass = 'rank-3';

      return `
        <tr>
          <td>
            <span class="rank-badge ${rankClass}">${rank}</span>
          </td>
          <td>
            <div class="question-author-meta">
              <img src="${u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100'}" alt="${u.username}" class="author-avatar" style="width:32px; height:32px;">
              <div class="author-details">
                <span class="author-name" style="font-size:0.9rem;">${u.username}</span>
                <span class="profile-role-badge" style="font-size:0.65rem; color: var(--accent-violet);">${u.role}</span>
              </div>
            </div>
          </td>
          <td><strong style="color: var(--accent-teal);">${u.points || 0}</strong></td>
          <td>${u.questionsCount || 0}</td>
          <td>${u.answersCount || 0}</td>
          <td>${u.solutionsCount || 0}</td>
        </tr>
      `;
    }).join('');
  },

  /**
   * Renders Minified Sidebar Leaderboard Widget list
   */
  renderMiniLeaderboard(users) {
    const topUsers = users.slice(0, 5);
    if (topUsers.length === 0) {
      return `<p style="color:var(--color-muted); font-size:0.8rem; text-align:center;">No contributors yet</p>`;
    }
    
    return topUsers.map((u, index) => `
      <div class="widget-user-item">
        <div class="widget-user-info">
          <img src="${u.avatar}" alt="" class="widget-user-avatar">
          <div class="widget-user-details">
            <span class="widget-user-name">${u.username}</span>
            <span class="widget-user-points">${u.points} pts</span>
          </div>
        </div>
        <span class="widget-user-rank">#${index + 1}</span>
      </div>
    `).join('');
  },

  /**
   * Renders Daily Challenges Widget list
   */
  renderDailyChallenges(challenges) {
    if (!challenges || challenges.length === 0) {
      return `<p style="color:var(--color-muted); font-size:0.8rem; text-align:center;">No challenges today</p>`;
    }

    return challenges.map(c => `
      <div class="challenge-item">
        <input type="checkbox" class="challenge-checkbox" ${c.completed ? 'checked' : ''} disabled>
        <div class="challenge-details">
          <span class="challenge-title ${c.completed ? 'completed' : ''}">${escapeHtml(c.title)}</span>
          <span class="challenge-points">+${c.pointsReward} Points</span>
        </div>
      </div>
    `).join('');
  },

  /**
   * Renders recommended tags suggestions
   */
  renderTagsRecommend(tags, onTagClick) {
    if (!tags || tags.length === 0) return '';
    return tags.map(tag => `
      <span class="rec-tag-pill" data-tag="${tag}">${tag}</span>
    `).join('');
  },

  /**
   * SVG-Based Line Chart Rendering
   * Draws a beautiful activity trend chart
   */
  renderLineChart(containerElement, dataPoints) {
    if (!dataPoints || dataPoints.length === 0) {
      containerElement.innerHTML = `<p style="color:var(--color-muted); padding: 3rem 0; text-align:center;">No activity data available</p>`;
      return;
    }

    const width = containerElement.clientWidth || 400;
    const height = 230;
    const padding = 35;
    
    // Find limits
    const maxCount = Math.max(...dataPoints.map(d => d.count), 5); // Fallback to 5 to avoid flat scale
    
    // SVG Generation
    let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="overflow: visible;">`;
    
    // Gradient definitions
    svg += `
      <defs>
        <linearGradient id="chart-line-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent-violet)" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="var(--accent-violet)" stop-opacity="0.0"/>
        </linearGradient>
        <linearGradient id="glow-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="var(--accent-indigo)"/>
          <stop offset="100%" stop-color="var(--accent-violet)"/>
        </linearGradient>
      </defs>
    `;
    
    // Draw Y-axis gridlines & labels (4 steps)
    const gridSteps = 4;
    for (let i = 0; i <= gridSteps; i++) {
      const val = Math.round((maxCount / gridSteps) * i);
      const y = height - padding - (i / gridSteps) * (height - 2 * padding);
      
      // Grid line
      svg += `<line x1="${padding}" y1="${y}" x2="${width - padding}" y2="${y}" class="chart-grid-line" />`;
      // Y Label
      svg += `<text x="${padding - 8}" y="${y + 4}" class="chart-axis-text" text-anchor="end">${val}</text>`;
    }
    
    // Calculate data coordinates
    const points = dataPoints.map((d, index) => {
      const x = padding + (index / (dataPoints.length - 1)) * (width - 2 * padding);
      const y = height - padding - (d.count / maxCount) * (height - 2 * padding);
      return { x, y, label: d.date, count: d.count };
    });
    
    // Construct line path & gradient area path
    let linePath = '';
    let areaPath = '';
    
    if (points.length > 0) {
      linePath = `M ${points[0].x} ${points[0].y}`;
      areaPath = `M ${points[0].x} ${height - padding} L ${points[0].x} ${points[0].y}`;
      
      for (let i = 1; i < points.length; i++) {
        linePath += ` L ${points[i].x} ${points[i].y}`;
        areaPath += ` L ${points[i].x} ${points[i].y}`;
      }
      
      areaPath += ` L ${points[points.length - 1].x} ${height - padding} Z`;
    }
    
    // Draw paths
    if (points.length > 0) {
      svg += `<path d="${areaPath}" fill="url(#chart-line-grad)" />`;
      svg += `<path d="${linePath}" class="chart-line" stroke="url(#glow-grad)" />`;
    }
    
    // Draw dots and X labels
    points.forEach((p, i) => {
      // Draw Dot
      svg += `<circle cx="${p.x}" cy="${p.y}" r="4.5" class="chart-dot" style="fill: var(--accent-violet); stroke: var(--bg-primary); stroke-width: 2;">
                <title>${p.label}: ${p.count} FAQs</title>
              </circle>`;
              
      // Draw X Label (alternating or clean density)
      if (points.length <= 10 || i % 2 === 0 || i === points.length - 1) {
        svg += `<text x="${p.x}" y="${height - 12}" class="chart-axis-text" text-anchor="middle">${p.label}</text>`;
      }
    });
    
    svg += `</svg>`;
    containerElement.innerHTML = svg;
  },

  /**
   * SVG-Based Pie Chart Rendering
   * Draws a beautiful category breakdown chart
   */
  renderPieChart(containerElement, dataCategories) {
    const totalCount = dataCategories.reduce((sum, item) => sum + item.count, 0);
    
    if (totalCount === 0) {
      containerElement.innerHTML = `<p style="color:var(--color-muted); padding: 3rem 0; text-align:center;">No category metrics yet</p>`;
      return;
    }
    
    const width = containerElement.clientWidth || 400;
    const height = 230;
    const cx = width / 2.8;
    const cy = height / 2;
    const radius = 70;
    
    let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">`;
    
    let startAngle = 0;
    
    // Palette colors if missing
    const defaultColors = [
      '#6366f1', // Indigo
      '#8b5cf6', // Violet
      '#14b8a6', // Teal
      '#f43f5e', // Rose
      '#f59e0b'  // Amber
    ];
    
    // Process sectors
    dataCategories.forEach((slice, index) => {
      const percentage = slice.count / totalCount;
      const angle = percentage * 360;
      const color = slice.color || defaultColors[index % defaultColors.length];
      
      // Calculate trig coordinates
      const radians1 = ((startAngle - 90) * Math.PI) / 180.0;
      const x1 = cx + radius * Math.cos(radians1);
      const y1 = cy + radius * Math.sin(radians1);
      
      const endAngle = startAngle + angle;
      const radians2 = ((endAngle - 90) * Math.PI) / 180.0;
      const x2 = cx + radius * Math.cos(radians2);
      const y2 = cy + radius * Math.sin(radians2);
      
      const largeArc = angle > 180 ? 1 : 0;
      
      // Slice path
      let d = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      
      // Handle 100% case
      if (percentage === 1) {
        d = `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx - 0.01} ${cy - radius} Z`;
      }
      
      svg += `<path d="${d}" fill="${color}" class="pie-slice" style="stroke: var(--bg-primary); stroke-width: 1.5;">
                <title>${slice.category}: ${slice.count} questions (${Math.round(percentage * 100)}%)</title>
              </path>`;
              
      startAngle = endAngle;
    });
    
    svg += `</svg>`;
    
    // Render side Legend List using container HTML + SVG injection
    let legendsHtml = `<div class="chart-legend-container" style="display:flex; flex-direction:column; justify-content:center; align-items:flex-start; position:absolute; top: 15px; right: 10px; width: 140px; gap: 0.5rem; max-height: 200px; overflow-y:auto; padding-right:5px;">`;
    
    dataCategories.forEach((slice, index) => {
      const percentage = Math.round((slice.count / totalCount) * 100);
      const color = slice.color || defaultColors[index % defaultColors.length];
      legendsHtml += `
        <div class="legend-item" title="${slice.category}">
          <span class="legend-color-box" style="background-color: ${color}; flex-shrink:0;"></span>
          <span style="font-weight: 600; text-overflow:ellipsis; overflow:hidden; white-space:nowrap; max-width:80px;">${slice.category}</span>
          <span style="color:var(--color-muted); font-size:0.7rem;">(${percentage}%)</span>
        </div>
      `;
    });
    legendsHtml += `</div>`;
    
    containerElement.innerHTML = `<div style="position:relative; width:100%; height:100%;">${svg} ${legendsHtml}</div>`;
  },

  /**
   * Renders moderation audit card
   */
  renderModerationItem(item) {
    const isQuestion = item.type === 'question';
    const formattedDate = new Date(item.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    return `
      <div class="glass-panel moderation-card" data-id="${item.id}" data-type="${item.type}">
        <div class="question-card-header">
          <div class="question-author-meta">
            <span class="pulse-badge" style="background: rgba(244, 63, 94, 0.15); color: var(--accent-rose);">
              Flagged ${isQuestion ? 'Question' : 'Answer'}
            </span>
            <span class="question-timestamp">${formattedDate}</span>
          </div>
          <span class="author-name" style="font-size:0.8rem; color:var(--color-muted);">Author: ${item.authorName}</span>
        </div>
        
        <h3 class="question-card-title" style="margin-top: 0.5rem; font-size:1.05rem;">
          ${isQuestion ? escapeHtml(item.title) : 'Answer Context:'}
        </h3>
        
        <p style="font-size: 0.88rem; color: var(--color-secondary); margin-top: 0.4rem; line-height: 1.4; max-height:80px; overflow-y:auto; white-space: pre-line;">
          ${formatDescription(item.description)}
        </p>
        
        <div class="moderation-flag-reason">
          <i class="fa-solid fa-circle-exclamation"></i> Reason: Flagged by user. Pending assessment.
        </div>
        
        <div class="moderation-actions">
          <button class="mod-btn-approve" data-id="${item.id}" data-type="${item.type}" data-action="approve">
            <i class="fa-solid fa-circle-check"></i> Keep Content
          </button>
          <button class="mod-btn-delete" data-id="${item.id}" data-type="${item.type}" data-action="delete">
            <i class="fa-solid fa-trash-can"></i> Delete Content
          </button>
        </div>
      </div>
    `;
  }
};

/**
 * Escapes characters to prevent cross-site scripting (XSS)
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
 * Formats code blocks inside a description text
 */
function formatDescription(desc) {
  if (typeof desc !== 'string') return desc;
  
  let escaped = escapeHtml(desc);
  
  // Regex match triple backticks block: ```[language]\n[code]\n```
  const codeBlockRegex = /\`\`\`(?:[a-zA-Z0-9]+)?\n([\s\S]*?)\n\`\`\`/g;
  
  escaped = escaped.replace(codeBlockRegex, (match, code) => {
    const cleanCode = code
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'");
      
    const encodedCode = btoa(unescape(encodeURIComponent(cleanCode)));
    return `
      <div class="code-block-wrapper" style="position:relative; margin: 1rem 0; border-radius: 10px; overflow:hidden; border: 1px solid var(--glass-border); background: rgba(0,0,0,0.45);">
        <div class="code-block-header" style="display:flex; justify-content:space-between; align-items:center; background: rgba(0,0,0,0.3); padding:0.4rem 1rem; border-bottom:1px solid var(--glass-border);">
          <span style="font-family:monospace; font-size:0.75rem; color:var(--color-muted);">CODE SNIPPET</span>
          <button class="sandbox-trigger-btn" data-code="${encodedCode}">
            <i class="fa-solid fa-play" style="font-size:0.65rem;"></i> Open Sandbox
          </button>
        </div>
        <pre style="margin:0; padding:1rem; overflow-x:auto; font-family:monospace; font-size:0.85rem; line-height:1.45; color:#f8fafc; text-shadow:none;"><code style="font-family:inherit; color:inherit;">${escapeHtml(cleanCode)}</code></pre>
      </div>
    `;
  });
  
  // Single backticks: `code`
  escaped = escaped.replace(/\`([^\`]+)\`/g, (match, inlineCode) => {
    return `<code style="background: rgba(255,255,255,0.08); padding: 0.15rem 0.35rem; border-radius: 4px; font-family: monospace; font-size: 0.85rem; color: var(--accent-violet); text-shadow:none;">${inlineCode}</code>`;
  });
  
  return escaped;
}
