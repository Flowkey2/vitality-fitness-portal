const fs = require('fs').promises;
const path = require('path');

const DB_PATH = path.join(__dirname, 'db.json');

// Atomic write to prevent file corruption
async function writeDb(data) {
  const tempPath = DB_PATH + '.tmp';
  const dataString = JSON.stringify(data, null, 2);
  
  await fs.writeFile(tempPath, dataString, 'utf8');
  try {
    await fs.rename(tempPath, DB_PATH);
  } catch (error) {
    // Windows fallback if file locks make rename fail
    await fs.copyFile(tempPath, DB_PATH);
    await fs.unlink(tempPath);
  }
}

async function readDb() {
  try {
    const data = await fs.readFile(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    // If the file doesn't exist, return empty collections structure
    return {
      users: [],
      categories: [],
      questions: [],
      answers: [],
      comments: [],
      notifications: [],
      challenges: []
    };
  }
}

module.exports = {
  readDb,
  writeDb,

  // User Helpers
  async getUsers() {
    const db = await readDb();
    return db.users;
  },

  async getUserById(id) {
    const db = await readDb();
    return db.users.find(u => u.id === id);
  },

  async saveUser(user) {
    const db = await readDb();
    const index = db.users.findIndex(u => u.id === user.id);
    if (index !== -1) {
      db.users[index] = { ...db.users[index], ...user };
    } else {
      db.users.push(user);
    }
    await writeDb(db);
    return user;
  },

  // Category Helpers
  async getCategories() {
    const db = await readDb();
    return db.categories;
  },

  // Question Helpers
  async getQuestions() {
    const db = await readDb();
    return db.questions;
  },

  async getQuestionById(id) {
    const db = await readDb();
    return db.questions.find(q => q.id === id);
  },

  async saveQuestion(question) {
    const db = await readDb();
    const index = db.questions.findIndex(q => q.id === question.id);
    const now = new Date().toISOString();
    
    if (index !== -1) {
      db.questions[index] = { 
        ...db.questions[index], 
        ...question, 
        updatedAt: now 
      };
      await writeDb(db);
      return db.questions[index];
    } else {
      const newQuestion = {
        votes: 0,
        upvoters: [],
        downvoters: [],
        acceptedAnswerId: null,
        views: 0,
        createdAt: now,
        updatedAt: now,
        ...question
      };
      db.questions.push(newQuestion);
      await writeDb(db);
      return newQuestion;
    }
  },

  async deleteQuestion(id) {
    const db = await readDb();
    db.questions = db.questions.filter(q => q.id !== id);
    // Delete linked answers and comments too
    const answersToDelete = db.answers.filter(a => a.questionId === id).map(a => a.id);
    db.answers = db.answers.filter(a => a.questionId !== id);
    db.comments = db.comments.filter(c => 
      c.parentId !== id && !answersToDelete.includes(c.parentId)
    );
    await writeDb(db);
    return true;
  },

  // Answer Helpers
  async getAnswersByQuestionId(questionId) {
    const db = await readDb();
    return db.answers.filter(a => a.questionId === questionId);
  },

  async getAnswerById(id) {
    const db = await readDb();
    return db.answers.find(a => a.id === id);
  },

  async saveAnswer(answer) {
    const db = await readDb();
    const index = db.answers.findIndex(a => a.id === answer.id);
    const now = new Date().toISOString();

    if (index !== -1) {
      db.answers[index] = { 
        ...db.answers[index], 
        ...answer, 
        updatedAt: now 
      };
      await writeDb(db);
      return db.answers[index];
    } else {
      const newAnswer = {
        votes: 0,
        upvoters: [],
        downvoters: [],
        isAccepted: false,
        createdAt: now,
        ...answer
      };
      db.answers.push(newAnswer);
      await writeDb(db);
      return newAnswer;
    }
  },

  async deleteAnswer(id) {
    const db = await readDb();
    db.answers = db.answers.filter(a => a.id !== id);
    db.comments = db.comments.filter(c => c.parentId !== id);
    await writeDb(db);
    return true;
  },

  // Comment Helpers
  async getCommentsByParentId(parentId) {
    const db = await readDb();
    return db.comments.filter(c => c.parentId === parentId);
  },

  async saveComment(comment) {
    const db = await readDb();
    const newComment = {
      id: `c_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
      ...comment
    };
    db.comments.push(newComment);
    await writeDb(db);
    return newComment;
  },

  // Notification Helpers
  async getNotificationsByUserId(userId) {
    const db = await readDb();
    return db.notifications.filter(n => n.userId === userId);
  },

  async saveNotification(notification) {
    const db = await readDb();
    const newNotification = {
      id: `nt_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      isRead: false,
      createdAt: new Date().toISOString(),
      ...notification
    };
    db.notifications.push(newNotification);
    await writeDb(db);
    return newNotification;
  },

  async markNotificationAsRead(id) {
    const db = await readDb();
    const notif = db.notifications.find(n => n.id === id);
    if (notif) {
      notif.isRead = true;
      await writeDb(db);
      return notif;
    }
    return null;
  },

  // Challenge Helpers
  async getChallenges() {
    const db = await readDb();
    return db.challenges;
  },

  async getChallengeById(id) {
    const db = await readDb();
    return db.challenges.find(ch => ch.id === id);
  },

  async saveChallenge(challenge) {
    const db = await readDb();
    const index = db.challenges.findIndex(ch => ch.id === challenge.id);
    if (index !== -1) {
      db.challenges[index] = { ...db.challenges[index], ...challenge };
    } else {
      db.challenges.push(challenge);
    }
    await writeDb(db);
    return challenge;
  }
};
