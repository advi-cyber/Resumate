const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

// Lightweight in-memory store mocking Mongoose model methods so HTTP, JWT, bcrypt,
// Zod validation, ownership checks, multer PDF validation, and NLP endpoints run
// end-to-end with zero external database dependency during CI/sandbox runs.
const users = [];
const resumes = [];
const analyses = [];

const makeDoc = (collection, data) => {
  const doc = {
    _id: new mongoose.Types.ObjectId(),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...data,
    toObject() {
      const copy = { ...this };
      delete copy.toObject;
      delete copy.toJSON;
      delete copy.save;
      return copy;
    },
    toJSON() {
      const copy = this.toObject();
      delete copy.passwordHash;
      delete copy.__v;
      return copy;
    },
    async save() {
      this.updatedAt = new Date();
      if (collection === resumes) {
        const Resume = require('../models/Resume');
        this.completionPercentage = Resume.calculateCompletion(this);
      }
      const idx = collection.findIndex((d) => String(d._id) === String(this._id));
      if (idx >= 0) collection[idx] = this;
      return this;
    },
  };
  return doc;
};

const matchesFilter = (doc, filter = {}) => {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some((sub) => matchesFilter(doc, sub));
    if (key === 'userId' || key === '_id') return String(doc[key]) === String(value);
    if (value instanceof RegExp) return value.test(String(doc[key] || ''));
    return doc[key] === value;
  });
};

const makeChain = (arr) => ({
  sort() { return this; },
  skip(n) { this._skip = n; return this; },
  limit(n) { this._limit = n; return this; },
  select() { return this; },
  then(resolve) {
    const start = this._skip || 0;
    const end = this._limit ? start + this._limit : undefined;
    resolve(arr.slice(start, end));
  },
});

const User = require('../models/User');
const Resume = require('../models/Resume');
const Analysis = require('../models/Analysis');

beforeEach(() => {
  users.length = 0;
  resumes.length = 0;
  analyses.length = 0;

  jest.spyOn(User, 'findOne').mockImplementation((filter) => {
    const found = users.find((u) => matchesFilter(u, filter)) || null;
    return {
      select: async () => found,
      then: (resolve) => resolve(found),
    };
  });
  jest.spyOn(User, 'findById').mockImplementation((id) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    return {
      select: async () => found,
      then: (resolve) => resolve(found),
    };
  });
  jest.spyOn(User, 'create').mockImplementation(async (data) => {
    const doc = makeDoc(users, data);
    users.push(doc);
    return doc;
  });
  jest.spyOn(User, 'findByIdAndUpdate').mockImplementation(async (id, update) => {
    const found = users.find((u) => String(u._id) === String(id));
    if (!found) return null;
    Object.assign(found, update, { updatedAt: new Date() });
    return found;
  });

  jest.spyOn(Resume, 'find').mockImplementation((filter) => makeChain(resumes.filter((r) => matchesFilter(r, filter))));
  jest.spyOn(Resume, 'countDocuments').mockImplementation(async (filter) => resumes.filter((r) => matchesFilter(r, filter)).length);
  jest.spyOn(Resume, 'findOne').mockImplementation(async (filter) => resumes.find((r) => matchesFilter(r, filter)) || null);
  jest.spyOn(Resume, 'create').mockImplementation(async (data) => {
    const doc = makeDoc(resumes, { ...data, completionPercentage: Resume.calculateCompletion(data) });
    resumes.push(doc);
    return doc;
  });
  jest.spyOn(Resume, 'findOneAndDelete').mockImplementation(async (filter) => {
    const idx = resumes.findIndex((r) => matchesFilter(r, filter));
    if (idx === -1) return null;
    const [removed] = resumes.splice(idx, 1);
    return removed;
  });

  jest.spyOn(Analysis, 'find').mockImplementation((filter) => makeChain(analyses.filter((a) => matchesFilter(a, filter))));
  jest.spyOn(Analysis, 'countDocuments').mockImplementation(async (filter) => analyses.filter((a) => matchesFilter(a, filter)).length);
  jest.spyOn(Analysis, 'findOne').mockImplementation(async (filter) => analyses.find((a) => matchesFilter(a, filter)) || null);
  jest.spyOn(Analysis, 'create').mockImplementation(async (data) => {
    const doc = makeDoc(analyses, data);
    analyses.push(doc);
    return doc;
  });
  jest.spyOn(Analysis, 'findOneAndDelete').mockImplementation(async (filter) => {
    const idx = analyses.findIndex((a) => matchesFilter(a, filter));
    if (idx === -1) return null;
    const [removed] = analyses.splice(idx, 1);
    return removed;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

const app = require('../app');

const registerUser = async (name, email, password = 'Password123') => {
  return request(app).post('/api/auth/register').send({ name, email, password });
};

describe('Resumate REST API Integration', () => {
  test('GET /api/health returns safe service status without secrets', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('resumate-api');
    expect(res.body).not.toHaveProperty('jwtSecret');
    expect(res.body).not.toHaveProperty('mongodbUri');
  });

  test('Authentication: register, hash password, duplicate email rejection, login, /me, protected guard', async () => {
    // Protected route rejects unauthenticated access
    const unauth = await request(app).get('/api/resumes');
    expect(unauth.status).toBe(401);

    // Register
    const reg = await registerUser('Alice Demo', 'alice@example.com', 'SecurePass9');
    expect(reg.status).toBe(201);
    expect(reg.body.data.token).toBeTruthy();
    expect(reg.body.data.user).not.toHaveProperty('passwordHash');
    expect(bcrypt.compareSync('SecurePass9', users[0].passwordHash)).toBe(true);

    // Duplicate email rejected with 409
    const dup = await registerUser('Alice Clone', 'alice@example.com', 'SecurePass9');
    expect(dup.status).toBe(409);

    // Bad credentials rejected with 401
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'WrongPassword1' });
    expect(badLogin.status).toBe(401);

    // Valid login succeeds
    const goodLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'SecurePass9' });
    expect(goodLogin.status).toBe(200);
    const token = goodLogin.body.data.token;

    // /me returns current user without password hash
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('alice@example.com');
    expect(me.body.data.user).not.toHaveProperty('passwordHash');
  });

  test('Resumes CRUD, duplication, and strict cross-user ownership isolation', async () => {
    const regA = await registerUser('User A', 'usera@example.com');
    const regB = await registerUser('User B', 'userb@example.com');
    const tokenA = regA.body.data.token;
    const tokenB = regB.body.data.token;

    // Create resume as User A (even if frontend tries spoofing userId!)
    const created = await request(app)
      .post('/api/resumes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        userId: regB.body.data.user._id, // must be ignored!
        title: 'Frontend Developer Resume',
        targetRole: 'Frontend Developer',
        personalInformation: { fullName: 'User A', email: 'usera@example.com' },
        skills: [{ category: 'Frontend', items: ['React', 'JavaScript', 'CSS'] }],
        selectedTemplate: 'modern-developer',
      });

    expect(created.status).toBe(201);
    const resumeId = created.body.data.resume._id;
    expect(String(created.body.data.resume.userId)).toBe(String(regA.body.data.user._id));

    // User B CANNOT read, update, duplicate, or delete User A's resume
    expect((await request(app).get(`/api/resumes/${resumeId}`).set('Authorization', `Bearer ${tokenB}`)).status).toBe(404);
    expect((await request(app).put(`/api/resumes/${resumeId}`).set('Authorization', `Bearer ${tokenB}`).send({ title: 'Hacked' })).status).toBe(404);
    expect((await request(app).post(`/api/resumes/${resumeId}/duplicate`).set('Authorization', `Bearer ${tokenB}`)).status).toBe(404);
    expect((await request(app).delete(`/api/resumes/${resumeId}`).set('Authorization', `Bearer ${tokenB}`)).status).toBe(404);

    // User A can partially update without wiping untouched sections
    const updated = await request(app)
      .put(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Senior Frontend Resume',
        professionalSummary: 'Experienced frontend engineer building accessible React applications.',
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data.resume.title).toBe('Senior Frontend Resume');
    expect(updated.body.data.resume.skills).toHaveLength(1);
    expect(updated.body.data.resume.skills[0].items).toContain('React');
    expect(updated.body.data.resume.personalInformation.fullName).toBe('User A');
    expect(updated.body.data.resume.selectedTemplate).toBe('modern-developer');

    const duplicated = await request(app)
      .post(`/api/resumes/${resumeId}/duplicate`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(duplicated.status).toBe(201);
    expect(duplicated.body.data.resume.title).toContain('(Copy)');

    // User A can delete
    const deleted = await request(app)
      .delete(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleted.status).toBe(200);
  });

  test('Analysis endpoint scores resume against job description and enforces ownership', async () => {
    const regA = await registerUser('Analyst A', 'analysta@example.com');
    const regB = await registerUser('Analyst B', 'analystb@example.com');
    const tokenA = regA.body.data.token;
    const tokenB = regB.body.data.token;

    const resumeRes = await request(app)
      .post('/api/resumes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Full-Stack Resume',
        personalInformation: { fullName: 'Analyst A', email: 'analysta@example.com', phone: '555-123-4567' },
        professionalSummary: 'Developer experienced with React, Node.js, Express.js, and MongoDB.',
        skills: [{ category: 'Stack', items: ['JavaScript', 'React', 'Node.js', 'MongoDB'] }],
      });

    const analysisRes = await request(app)
      .post('/api/analyses')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        resumeId: resumeRes.body.data.resume._id,
        jobTitle: 'MERN Stack Developer',
        jobDescription: 'Hiring a MERN Stack Developer with JavaScript, React, Node.js, MongoDB, Docker, and Jest testing experience.',
      });

    expect(analysisRes.status).toBe(201);
    expect(analysisRes.body.data.analysis.overallScore).toBeGreaterThan(0);
    expect(analysisRes.body.data.analysis.matchedSkills).toContain('React');
    expect(analysisRes.body.data.analysis.missingSkills).toContain('Docker');

    // Cross-user isolation on analysis report
    const reportId = analysisRes.body.data.analysis._id;
    expect((await request(app).get(`/api/analyses/${reportId}`).set('Authorization', `Bearer ${tokenB}`)).status).toBe(404);
  });

  test('Upload endpoint rejects non-PDF and oversized PDF files', async () => {
    const reg = await registerUser('Uploader', 'upload@example.com');
    const token = reg.body.data.token;

    const nonPdf = await request(app)
      .post('/api/upload/resume')
      .set('Authorization', `Bearer ${token}`)
      .attach('resume', Buffer.from('plain text file'), { filename: 'notes.txt', contentType: 'text/plain' });
    expect(nonPdf.status).toBe(400);

    const oversized = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(5 * 1024 * 1024 + 64, 'a')]);
    const tooLarge = await request(app)
      .post('/api/upload/resume')
      .set('Authorization', `Bearer ${token}`)
      .attach('resume', oversized, { filename: 'huge.pdf', contentType: 'application/pdf' });
    expect(tooLarge.status).toBe(413);
  });

  test('Writing assistant validates empty input and improves valid text', async () => {
    const reg = await registerUser('Writer', 'writer@example.com');
    const token = reg.body.data.token;

    const invalid = await request(app)
      .post('/api/assistant/improve')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'hi' });
    expect(invalid.status).toBe(400);

    const valid = await request(app)
      .post('/api/assistant/improve')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'I worked on building a nodejs api and fixed bugs.', mode: 'improve', sectionType: 'project' });
    expect(valid.status).toBe(200);
    expect(valid.body.data.improved).toContain('Node.js');
    expect(valid.body.data.improved).toContain('resolved');
  });
});
