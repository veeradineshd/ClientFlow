import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import Deal from '../models/Deal.js';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';

dotenv.config();

const requireDemoCreds = (emailKey, passwordKey) => {
  const email = process.env[emailKey];
  const password = process.env[passwordKey];
  if (!email || !password) {
    throw new Error(
      `Missing ${emailKey} or ${passwordKey} in environment variables. Configure them in backend/.env before seeding.`
    );
  }
  return { email, password };
};

const upsertUser = async ({ name, email, phone, password, role }) => {
  const existing = await User.findOne({ email });
  if (existing) return existing;
  return User.create({ name, email, phone, password, role, isActive: true });
};

const monthsAgo = (n, day = 15) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() - n, day, 10, 0, 0);
};

const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

const seedDatabase = async () => {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to seed demo data in production without ALLOW_DEMO_SEED=true');
  }

  await connectDB();

  const adminCreds = requireDemoCreds('DEMO_ADMIN_EMAIL', 'DEMO_ADMIN_PASSWORD');
  const managerCreds = requireDemoCreds('DEMO_MANAGER_EMAIL', 'DEMO_MANAGER_PASSWORD');
  const sales1Creds = requireDemoCreds('DEMO_SALES1_EMAIL', 'DEMO_SALES1_PASSWORD');
  const sales2Creds = requireDemoCreds('DEMO_SALES2_EMAIL', 'DEMO_SALES2_PASSWORD');

  const [admin, manager, sales1, sales2] = await Promise.all([
    upsertUser({
      name: 'Elena Vance',
      email: adminCreds.email,
      phone: '+1-555-0100',
      password: adminCreds.password,
      role: 'admin',
    }),
    upsertUser({
      name: 'Marcus Sterling',
      email: managerCreds.email,
      phone: '+1-555-0101',
      password: managerCreds.password,
      role: 'manager',
    }),
    upsertUser({
      name: 'Alex Rivera',
      email: sales1Creds.email,
      phone: '+1-555-0102',
      password: sales1Creds.password,
      role: 'sales',
    }),
    upsertUser({
      name: 'Maya Chen',
      email: sales2Creds.email,
      phone: '+1-555-0103',
      password: sales2Creds.password,
      role: 'sales',
    }),
  ]);

  // Idempotent sample customers
  const sampleCustomersData = [
    {
      name: 'Claire Bennett',
      email: 'claire.bennett@northstarhealth.example',
      phone: '+1-555-0201',
      company: 'NorthStar Health Systems',
      industry: 'Healthcare',
      address: '420 Market St, San Francisco, CA',
      status: 'active',
      assignedTo: sales1._id,
      createdBy: manager._id,
      notes: '[Sample Data] Enterprise healthcare account evaluating multi-site rollout.',
      createdAt: monthsAgo(4, 10),
    },
    {
      name: 'David Morales',
      email: 'dmorales@apexlogistics.example',
      phone: '+1-555-0202',
      company: 'Apex Global Logistics',
      industry: 'Supply Chain',
      address: '880 Congress Ave, Austin, TX',
      status: 'active',
      assignedTo: sales1._id,
      createdBy: sales1._id,
      notes: '[Sample Data] Regional fleet tracking integration partner.',
      createdAt: monthsAgo(3, 14),
    },
    {
      name: 'Sophia Patel',
      email: 'spatel@veridianfin.example',
      phone: '+1-555-0203',
      company: 'Veridian Financial',
      industry: 'FinTech',
      address: '155 Bishopsgate, Chicago, IL',
      status: 'active',
      assignedTo: sales2._id,
      createdBy: manager._id,
      notes: '[Sample Data] Annual subscription customer with expansion opportunity.',
      createdAt: monthsAgo(2, 18),
    },
    {
      name: 'Liam OConnor',
      email: 'liam@cobaltmanufacturing.example',
      phone: '+1-555-0204',
      company: 'Cobalt Manufacturing',
      industry: 'Industrial',
      address: '710 Euclid Ave, Cleveland, OH',
      status: 'active',
      assignedTo: sales2._id,
      createdBy: sales2._id,
      notes: '[Sample Data] Operations CRM deployment completed.',
      createdAt: monthsAgo(1, 12),
    },
    {
      name: 'Hannah Kim',
      email: 'hkim@solarisretail.example',
      phone: '+1-555-0205',
      company: 'Solaris Retail Group',
      industry: 'E-Commerce',
      address: '210 Pine St, Seattle, WA',
      status: 'inactive',
      assignedTo: sales1._id,
      createdBy: admin._id,
      notes: '[Sample Data] Paused renewal pending Q3 budget review.',
      createdAt: monthsAgo(0, 4),
    },
  ];

  const customers = [];
  for (const data of sampleCustomersData) {
    let customer = await Customer.findOne({ email: data.email });
    if (!customer) {
      customer = await Customer.create(data);
    }
    customers.push(customer);
  }

  // Idempotent sample leads
  const sampleLeadsData = [
    {
      name: 'Noah Takahashi',
      email: 'noah@kineticrobotics.example',
      phone: '+1-555-0301',
      company: 'Kinetic Robotics',
      source: 'website',
      status: 'qualified',
      priority: 'high',
      assignedTo: sales1._id,
      createdBy: manager._id,
      notes: '[Sample Data] Requested enterprise pricing proposal for 120 seats.',
    },
    {
      name: 'Grace Holloway',
      email: 'grace@horizonmedia.example',
      phone: '+1-555-0302',
      company: 'Horizon Media Labs',
      source: 'referral',
      status: 'contacted',
      priority: 'medium',
      assignedTo: sales1._id,
      createdBy: sales1._id,
      notes: '[Sample Data] Discovery call scheduled after referral from Veridian.',
    },
    {
      name: 'Ethan Brooks',
      email: 'ebrooks@summitedtech.example',
      phone: '+1-555-0303',
      company: 'Summit EdTech',
      source: 'social media',
      status: 'new',
      priority: 'high',
      assignedTo: sales2._id,
      createdBy: manager._id,
      notes: '[Sample Data] Downloaded enterprise buyer guide.',
    },
    {
      name: 'Priya Nair',
      email: 'priya@lumenbio.example',
      phone: '+1-555-0304',
      company: 'Lumen BioLabs',
      source: 'advertisement',
      status: 'converted',
      priority: 'high',
      assignedTo: sales2._id,
      createdBy: sales2._id,
      convertedCustomer: customers[3]._id,
      notes: '[Sample Data] Converted to Cobalt/Lumen partner customer.',
    },
    {
      name: 'Lucas Meyer',
      email: 'lmeyer@bluewaveenergy.example',
      phone: '+1-555-0305',
      company: 'BlueWave Energy',
      source: 'other',
      status: 'lost',
      priority: 'low',
      assignedTo: sales1._id,
      createdBy: sales1._id,
      notes: '[Sample Data] Chose legacy on-prem vendor for current fiscal year.',
    },
  ];

  const leads = [];
  for (const data of sampleLeadsData) {
    let lead = await Lead.findOne({ email: data.email });
    if (!lead) {
      lead = await Lead.create({
        ...data,
        statusHistory: [{ status: data.status, changedBy: data.createdBy }],
      });
    }
    leads.push(lead);
  }

  // Idempotent sample deals
  const sampleDealsData = [
    {
      title: '[Sample] NorthStar Multi-Clinic License',
      customer: customers[0]._id,
      value: 48000,
      stage: 'won',
      expectedCloseDate: monthsAgo(3, 25),
      wonAt: monthsAgo(3, 25),
      assignedTo: sales1._id,
      createdBy: sales1._id,
      description: '[Sample Data] Signed 24-month enterprise agreement.',
    },
    {
      title: '[Sample] Apex Fleet CRM Rollout',
      customer: customers[1]._id,
      value: 32500,
      stage: 'won',
      expectedCloseDate: monthsAgo(2, 20),
      wonAt: monthsAgo(2, 20),
      assignedTo: sales1._id,
      createdBy: manager._id,
      description: '[Sample Data] Phase 1 logistics CRM license.',
    },
    {
      title: '[Sample] Veridian Wealth Advisory Suite',
      customer: customers[2]._id,
      value: 64000,
      stage: 'won',
      expectedCloseDate: monthsAgo(1, 22),
      wonAt: monthsAgo(1, 22),
      assignedTo: sales2._id,
      createdBy: sales2._id,
      description: '[Sample Data] Enterprise FinTech deployment.',
    },
    {
      title: '[Sample] Cobalt Plant Operations Expansion',
      customer: customers[3]._id,
      value: 29000,
      stage: 'negotiation',
      expectedCloseDate: daysFromNow(14),
      assignedTo: sales2._id,
      createdBy: sales2._id,
      description: '[Sample Data] Finalizing SLA and security addendum.',
    },
    {
      title: '[Sample] NorthStar Analytics Add-On',
      customer: customers[0]._id,
      value: 18500,
      stage: 'proposal',
      expectedCloseDate: daysFromNow(21),
      assignedTo: sales1._id,
      createdBy: sales1._id,
      description: '[Sample Data] Proposal sent to VP of Operations.',
    },
    {
      title: '[Sample] Veridian EMEA Subsidiary',
      customer: customers[2]._id,
      value: 41000,
      stage: 'contact',
      expectedCloseDate: daysFromNow(30),
      assignedTo: sales2._id,
      createdBy: manager._id,
      description: '[Sample Data] Initial stakeholder alignment meeting.',
    },
    {
      title: '[Sample] Solaris Re-Engagement Package',
      customer: customers[4]._id,
      value: 15000,
      stage: 'prospecting',
      expectedCloseDate: daysFromNow(45),
      assignedTo: sales1._id,
      createdBy: sales1._id,
      description: '[Sample Data] Exploring Q3 reactivation scope.',
    },
  ];

  for (const data of sampleDealsData) {
    const existing = await Deal.findOne({ title: data.title });
    if (!existing) {
      await Deal.create(data);
    }
  }

  // Idempotent sample tasks
  const sampleTasksData = [
    {
      title: '[Sample] Send revised security questionnaire to Cobalt',
      description: '[Sample Data] Legal requested SOC2 Type II summary.',
      relatedCustomer: customers[3]._id,
      assignedTo: sales2._id,
      createdBy: manager._id,
      dueDate: daysFromNow(-2), // Overdue sample task
      priority: 'high',
      status: 'pending',
    },
    {
      title: '[Sample] Follow up with Noah Takahashi on Kinetic proposal',
      description: '[Sample Data] Confirm seat count and onboarding timeline.',
      relatedLead: leads[0]._id,
      assignedTo: sales1._id,
      createdBy: sales1._id,
      dueDate: daysFromNow(0), // Today sample task
      priority: 'high',
      status: 'in-progress',
    },
    {
      title: '[Sample] Prepare QBR slide deck for NorthStar Health',
      description: '[Sample Data] Include adoption metrics from last 90 days.',
      relatedCustomer: customers[0]._id,
      assignedTo: sales1._id,
      createdBy: manager._id,
      dueDate: daysFromNow(3), // Upcoming sample task
      priority: 'medium',
      status: 'pending',
    },
    {
      title: '[Sample] Complete onboarding handoff for Veridian Financial',
      description: '[Sample Data] Transfer technical specs to customer success.',
      relatedCustomer: customers[2]._id,
      assignedTo: sales2._id,
      createdBy: sales2._id,
      dueDate: daysFromNow(-5),
      priority: 'medium',
      status: 'completed',
      completedAt: daysFromNow(-4),
    },
  ];

  for (const data of sampleTasksData) {
    const existing = await Task.findOne({ title: data.title });
    if (!existing) {
      await Task.create(data);
    }
  }

  // Idempotent sample activities
  const sampleActivitiesData = [
    {
      type: 'call',
      subject: '[Sample] Executive alignment call with NorthStar',
      description: '[Sample Data] Discussed analytics add-on pricing and Q3 rollout.',
      customer: customers[0]._id,
      createdBy: sales1._id,
      activityDate: daysFromNow(-1),
    },
    {
      type: 'meeting',
      subject: '[Sample] Product demo for Kinetic Robotics',
      description: '[Sample Data] Demonstrated pipeline automation and RBAC features.',
      lead: leads[0]._id,
      createdBy: sales1._id,
      activityDate: daysFromNow(-2),
    },
    {
      type: 'email',
      subject: '[Sample] Sent contract redlines to Cobalt Manufacturing',
      description: '[Sample Data] Shared updated DPA and SLA schedule.',
      customer: customers[3]._id,
      createdBy: sales2._id,
      activityDate: daysFromNow(-3),
    },
    {
      type: 'note',
      subject: '[Sample] Veridian expansion stakeholder notes',
      description: '[Sample Data] EMEA VP wants multi-currency reporting.',
      customer: customers[2]._id,
      createdBy: sales2._id,
      activityDate: daysFromNow(-4),
    },
  ];

  for (const data of sampleActivitiesData) {
    const existing = await Activity.findOne({ subject: data.subject });
    if (!existing) {
      await Activity.create(data);
    }
  }

  // Idempotent welcome notification for admin & sales
  const existingNotif = await Notification.findOne({
    user: admin._id,
    title: 'ClientFlow Demo Environment Ready',
  });
  if (!existingNotif) {
    await Notification.create([
      {
        user: admin._id,
        title: 'ClientFlow Demo Environment Ready',
        message: 'Sample CRM customers, leads, deals, tasks, and activities have been loaded.',
        type: 'system',
        relatedEntityType: 'system',
      },
      {
        user: sales1._id,
        title: 'Lead Assigned',
        message: 'You have been assigned high-priority lead "Noah Takahashi" (Kinetic Robotics).',
        type: 'lead_assigned',
        relatedEntityType: 'lead',
        relatedEntityId: leads[0]._id,
      },
    ]);
  }

  console.log('Seed completed successfully (idempotent).');
  console.log('Demo accounts created/verified:');
  console.log(`  Admin:   ${admin.email}`);
  console.log(`  Manager: ${manager.email}`);
  console.log(`  Sales 1: ${sales1.email}`);
  console.log(`  Sales 2: ${sales2.email}`);
};

seedDatabase()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Seed error:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  });
