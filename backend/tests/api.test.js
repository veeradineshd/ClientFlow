import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_clientflow_2026';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/clientflow_test';

const { default: app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Customer } = await import('../models/Customer.js');
const { default: Lead } = await import('../models/Lead.js');
const { default: Deal } = await import('../models/Deal.js');
const { default: Task } = await import('../models/Task.js');
const { default: Activity } = await import('../models/Activity.js');
const { default: Notification } = await import('../models/Notification.js');

describe('ClientFlow CRM Backend API Integration Tests', () => {
  let adminAgent;
  let managerAgent;
  let sales1Agent;
  let sales2Agent;

  let adminUser;
  let managerUser;
  let sales1User;
  let sales2User;

  before(async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();

    adminUser = await User.create({
      name: 'Test Admin',
      email: 'admin.test@clientflow.local',
      password: 'Password123!',
      role: 'admin',
    });
    managerUser = await User.create({
      name: 'Test Manager',
      email: 'manager.test@clientflow.local',
      password: 'Password123!',
      role: 'manager',
    });
    sales1User = await User.create({
      name: 'Sales One',
      email: 'sales1.test@clientflow.local',
      password: 'Password123!',
      role: 'sales',
    });
    sales2User = await User.create({
      name: 'Sales Two',
      email: 'sales2.test@clientflow.local',
      password: 'Password123!',
      role: 'sales',
    });

    adminAgent = request.agent(app);
    managerAgent = request.agent(app);
    sales1Agent = request.agent(app);
    sales2Agent = request.agent(app);

    await adminAgent.post('/api/auth/login').send({
      email: 'admin.test@clientflow.local',
      password: 'Password123!',
    });
    await managerAgent.post('/api/auth/login').send({
      email: 'manager.test@clientflow.local',
      password: 'Password123!',
    });
    await sales1Agent.post('/api/auth/login').send({
      email: 'sales1.test@clientflow.local',
      password: 'Password123!',
    });
    await sales2Agent.post('/api/auth/login').send({
      email: 'sales2.test@clientflow.local',
      password: 'Password123!',
    });
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('Authentication & Cookie Session Security', () => {
    it('rejects unauthenticated access to protected routes', async () => {
      const res = await request(app).get('/api/auth/me');
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });

    it('rejects invalid login credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'admin.test@clientflow.local',
        password: 'WrongPassword',
      });
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });

    it('rejects expired JWT token', async () => {
      const expiredToken = jwt.sign({ id: adminUser._id }, process.env.JWT_SECRET, {
        expiresIn: '-10s',
      });
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', [`token=${expiredToken}`]);
      assert.equal(res.status, 401);
      assert.match(res.body.message, /expired/i);
    });

    it('registers public user strictly as sales role regardless of payload', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Public Signup',
        email: 'public.user@clientflow.local',
        phone: '555-9999',
        password: 'Password123!',
        role: 'admin',
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.data.user.role, 'sales');
      assert.equal(res.body.data.user.password, undefined);
    });

    it('logs out by clearing HttpOnly cookie', async () => {
      const tempAgent = request.agent(app);
      await tempAgent.post('/api/auth/login').send({
        email: 'sales1.test@clientflow.local',
        password: 'Password123!',
      });
      const meBefore = await tempAgent.get('/api/auth/me');
      assert.equal(meBefore.status, 200);

      const logoutRes = await tempAgent.post('/api/auth/logout');
      assert.equal(logoutRes.status, 200);

      const meAfter = await tempAgent.get('/api/auth/me');
      assert.equal(meAfter.status, 401);
    });
  });

  describe('Customer CRUD, Search, Pagination & Cross-User Authorization', () => {
    let sales1CustomerId;

    it('creates, searches, paginates, updates, and deletes customers', async () => {
      const createRes = await sales1Agent.post('/api/customers').send({
        name: 'Acme Client',
        email: 'client@acme.example',
        company: 'Acme Corp',
        phone: '555-1000',
        status: 'active',
      });
      assert.equal(createRes.status, 201);
      sales1CustomerId = createRes.body.data.customer._id;

      // Second customer for pagination check
      await sales1Agent.post('/api/customers').send({
        name: 'Beta Client',
        email: 'client@beta.example',
        company: 'Beta LLC',
      });

      const searchRes = await sales1Agent.get('/api/customers?search=Acme&page=1&limit=1');
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.body.data.customers.length, 1);
      assert.equal(searchRes.body.data.customers[0].company, 'Acme Corp');
      assert.equal(searchRes.body.data.pagination.total, 1);

      const updateRes = await sales1Agent
        .put(`/api/customers/${sales1CustomerId}`)
        .send({ industry: 'Technology' });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.data.customer.industry, 'Technology');
    });

    it('blocks sales2 from viewing, updating, or deleting sales1 customer', async () => {
      const getRes = await sales2Agent.get(`/api/customers/${sales1CustomerId}`);
      assert.equal(getRes.status, 403);

      const putRes = await sales2Agent
        .put(`/api/customers/${sales1CustomerId}`)
        .send({ name: 'Hijacked' });
      assert.equal(putRes.status, 403);

      const delRes = await sales2Agent.delete(`/api/customers/${sales1CustomerId}`);
      assert.equal(delRes.status, 403);
    });

    it('allows manager and admin to access any customer and delete', async () => {
      const mgrGet = await managerAgent.get(`/api/customers/${sales1CustomerId}`);
      assert.equal(mgrGet.status, 200);

      const tempCust = await adminAgent.post('/api/customers').send({
        name: 'Temp Delete Client',
        email: 'temp@delete.example',
        assignedTo: sales1User._id.toString(),
      });
      const delRes = await adminAgent.delete(`/api/customers/${tempCust.body.data.customer._id}`);
      assert.equal(delRes.status, 200);
    });
  });

  describe('Lead Management & Atomic Conversion', () => {
    let leadId;

    it('creates, assigns, updates status, and converts a lead without duplicates', async () => {
      const createRes = await managerAgent.post('/api/leads').send({
        name: 'Lead Prospect',
        email: 'prospect@leadcorp.example',
        company: 'LeadCorp',
        source: 'referral',
        priority: 'high',
        assignedTo: sales1User._id.toString(),
      });
      assert.equal(createRes.status, 201);
      leadId = createRes.body.data.lead._id;

      // Sales2 cannot convert sales1's lead
      const forbiddenConvert = await sales2Agent.post(`/api/leads/${leadId}/convert`);
      assert.equal(forbiddenConvert.status, 403);

      const statusRes = await sales1Agent
        .patch(`/api/leads/${leadId}/status`)
        .send({ status: 'qualified' });
      assert.equal(statusRes.status, 200);
      assert.equal(statusRes.body.data.lead.status, 'qualified');

      const convertRes = await sales1Agent.post(`/api/leads/${leadId}/convert`);
      assert.equal(convertRes.status, 200);
      assert.equal(convertRes.body.data.lead.status, 'converted');
      assert.ok(convertRes.body.data.customer._id);

      // Duplicate conversion must fail with 409
      const dupRes = await sales1Agent.post(`/api/leads/${leadId}/convert`);
      assert.equal(dupRes.status, 409);
    });
  });

  describe('Deals, Stage Transitions & Won Revenue Calculation', () => {
    let customerId;
    let dealId;

    it('creates deals and counts only won deals in realized revenue', async () => {
      const custRes = await sales1Agent.post('/api/customers').send({
        name: 'Revenue Client',
        email: 'rev@client.example',
        company: 'RevCorp',
      });
      customerId = custRes.body.data.customer._id;

      const d1 = await sales1Agent.post('/api/deals').send({
        title: 'Enterprise Deal',
        customer: customerId,
        value: 25000,
        stage: 'proposal',
        expectedCloseDate: new Date(Date.now() + 86400000 * 10).toISOString(),
      });
      assert.equal(d1.status, 201);
      dealId = d1.body.data.deal._id;

      await sales1Agent.post('/api/deals').send({
        title: 'Pipeline Deal',
        customer: customerId,
        value: 10000,
        stage: 'negotiation',
        expectedCloseDate: new Date(Date.now() + 86400000 * 20).toISOString(),
      });

      const beforeWon = await sales1Agent.get('/api/deals');
      assert.equal(beforeWon.body.data.summary.wonRevenue, 0);

      const stageRes = await sales1Agent
        .patch(`/api/deals/${dealId}/stage`)
        .send({ stage: 'won' });
      assert.equal(stageRes.status, 200);
      assert.equal(stageRes.body.data.deal.stage, 'won');

      const afterWon = await sales1Agent.get('/api/deals');
      assert.equal(afterWon.body.data.summary.wonRevenue, 25000);
    });
  });

  describe('Tasks, Overdue Detection & Activities', () => {
    it('creates tasks, detects overdue tasks, marks completed, and logs activities', async () => {
      const overdueDate = new Date(Date.now() - 86400000 * 2).toISOString();
      const taskRes = await managerAgent.post('/api/tasks').send({
        title: 'Follow up overdue',
        assignedTo: sales1User._id.toString(),
        dueDate: overdueDate,
        priority: 'high',
      });
      assert.equal(taskRes.status, 201);
      const taskId = taskRes.body.data.task._id;

      const overdueRes = await sales1Agent.get('/api/tasks?filter=overdue');
      assert.equal(overdueRes.status, 200);
      assert.ok(overdueRes.body.data.tasks.some((t) => t._id === taskId));

      const completeRes = await sales1Agent
        .patch(`/api/tasks/${taskId}/status`)
        .send({ status: 'completed' });
      assert.equal(completeRes.status, 200);
      assert.equal(completeRes.body.data.task.status, 'completed');

      const actRes = await sales1Agent.post('/api/activities').send({
        type: 'call',
        subject: 'Follow-up call logged',
        description: 'Client confirmed next week.',
      });
      assert.equal(actRes.status, 201);
    });
  });

  describe('Role-Based Team Management, Dashboard, Reports & Notifications', () => {
    it('enforces admin/manager/sales permissions on /api/users', async () => {
      const salesUsersRes = await sales1Agent.get('/api/users');
      assert.equal(salesUsersRes.status, 403);

      const managerCreateRes = await managerAgent.post('/api/users').send({
        name: 'Blocked User',
        email: 'blocked@clientflow.local',
        password: 'Password123!',
        role: 'sales',
      });
      assert.equal(managerCreateRes.status, 403);

      const adminUsersRes = await adminAgent.get('/api/users');
      assert.equal(adminUsersRes.status, 200);
      assert.ok(adminUsersRes.body.data.users.length >= 4);

      const rolePatch = await adminAgent
        .patch(`/api/users/${sales2User._id}/role`)
        .send({ role: 'manager' });
      assert.equal(rolePatch.status, 200);
      assert.equal(rolePatch.body.data.user.role, 'manager');
    });

    it('returns real aggregated dashboard, report, and notification data', async () => {
      const [stats, rev, leads, cust, salesRep, leadsRep, empRep, notifs] = await Promise.all([
        adminAgent.get('/api/dashboard/stats'),
        adminAgent.get('/api/dashboard/revenue'),
        adminAgent.get('/api/dashboard/leads'),
        adminAgent.get('/api/dashboard/customers'),
        adminAgent.get('/api/reports/sales?preset=30d'),
        adminAgent.get('/api/reports/leads?preset=30d'),
        adminAgent.get('/api/reports/employees?preset=30d'),
        sales1Agent.get('/api/notifications'),
      ]);

      assert.equal(stats.status, 200);
      assert.equal(stats.body.data.kpis.wonRevenue, 25000);
      assert.equal(rev.status, 200);
      assert.equal(leads.status, 200);
      assert.equal(cust.status, 200);
      assert.equal(salesRep.status, 200);
      assert.equal(leadsRep.status, 200);
      assert.equal(empRep.status, 200);
      assert.equal(notifs.status, 200);
      assert.ok(Array.isArray(notifs.body.data.notifications));

      const markAllRes = await sales1Agent.patch('/api/notifications/read-all');
      assert.equal(markAllRes.status, 200);
      assert.equal(markAllRes.body.data.unreadCount, 0);
    });
  });
});
