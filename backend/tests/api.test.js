process.env.JWT_SECRET = 'test-secret';
process.env.XPOSEDORNOT_ENABLED = 'false';
process.env.HIBP_API_KEY = '';
process.env.HUDSONROCK_ENABLED = 'false';
process.env.ENZOIC_API_KEY = '';
process.env.VERIPHONE_API_KEY = '';
process.env.IPQS_API_KEY = '';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const risk = require('../utils/riskScore');
const removal = require('../services/removalService');
const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/pec_test';
let H;
before(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test('risk score rules', () => {
  const r = risk.compute([{ type: 'email', status: 'exposure_detected', findings: [{ dataClasses: ['Passwords'], date: '2010-01-01' }, { dataClasses: ['Email addresses'], date: '2011-01-01' }] }, { type: 'photo', details: { gps: true }, findings: [{ title: 'GPS location embedded' }] }]);
  assert.equal(r.score, 16 + 20 + 20); assert.equal(r.level, 'medium');
  assert.equal(risk.compute([]).score, 0);
});
test('removal transitions', () => {
  assert.ok(removal.canMove('submitted', 'awaiting_verification'));
  assert.ok(!removal.canMove('submitted', 'removal_confirmed'));
  assert.ok(!removal.canMove('removal_confirmed', 'submitted'));
});
test('full flow', async () => {
  const reg = await request(app).post('/api/auth/register').send({ name: 'Test User', email: 'T@example.com', password: 'secret123' }).expect(201);
  H = { Authorization: `Bearer ${reg.body.token}` };
  await request(app).post('/api/auth/register').send({ name: 'Test User', email: 't@example.com', password: 'secret123' }).expect(409);
  await request(app).post('/api/auth/login').send({ email: 't@example.com', password: 'wrong1234' }).expect(401);
  await request(app).post('/api/auth/login').send({ email: 't@example.com', password: 'secret123' }).expect(200);
  await request(app).get('/api/profile').expect(401);
  await request(app).put('/api/profile').set(H).send({ phone: '12345' }).expect(400);
  const p = await request(app).put('/api/profile').set(H).send({ email: 't@example.com', phone: '+91 98765 43210' }).expect(200);
  assert.equal(p.body.phone, '+919876543210');
  await request(app).post('/api/scans').set(H).field('types', '["phone"]').expect(403); // no consent
  await request(app).post('/api/consents').set(H).send({ scanType: 'phone' }).expect(201);
  await request(app).post('/api/consents').set(H).send({ scanType: 'email' }).expect(201);
  const s = await request(app).post('/api/scans').set(H).field('types', '["phone","email"]').expect(201);
  const phone = s.body.results.find(r => r.type === 'phone'), email = s.body.results.find(r => r.type === 'email');
  assert.equal(phone.status, 'unable_to_verify'); assert.match(phone.target, /\*/);
  assert.equal(email.status, 'unable_to_verify'); // no provider configured -> honest status
  assert.equal(s.body.risk.score, 5);
  await request(app).delete('/api/consents/phone').set(H).expect(200);
  await request(app).post('/api/scans').set(H).field('types', '["phone"]').expect(403);
  const rr = await request(app).post('/api/removals').set(H).send({ siteUrl: 'https://www.spokeo.com/John-Doe', dataTypes: ['Phone number'] }).expect(201);
  assert.equal(rr.body.site, 'Spokeo'); assert.equal(rr.body.status, 'request_prepared'); assert.ok(rr.body.guidance.optOutUrl);
  const id = rr.body._id;
  await request(app).post(`/api/removals/${id}/status`).set(H).send({ status: 'removal_confirmed' }).expect(400);
  await request(app).post(`/api/removals/${id}/review`).set(H).expect(200);
  const ap = await request(app).post(`/api/removals/${id}/approve`).set(H).expect(200);
  assert.equal(ap.body.status, 'needs_user_action');
  for (const st of ['submitted', 'awaiting_verification', 'removal_confirmed']) await request(app).post(`/api/removals/${id}/status`).set(H).send({ status: st }).expect(200);
  const d = await request(app).get('/api/dashboard').set(H).expect(200);
  assert.equal(d.body.removals.completed.length, 1);
  await request(app).get('/api/account/export').set(H).expect(200);
  await request(app).delete('/api/account').set(H).send({ password: 'secret123' }).expect(204);
  await request(app).get('/api/auth/me').set(H).expect(404);
  assert.equal(await mongoose.connection.db.collection('scans').countDocuments(), 0);
});

test('info-stealer finding scores separately from breaches', () => {
  const r = risk.compute([{ type: 'email', findings: [{ kind: 'infostealer', dataClasses: ['Saved passwords'], date: '2010-01-01' }] }]);
  assert.equal(r.score, 25);
});

test('approved removal is emailed, followed up, and never auto-confirmed', async () => {
  const mailer = require('../services/mailer');
  const jobs = require('../services/removalJobs');
  const RR = require('../models/RemovalRequest');
  const sent = [];
  const orig = { configured: mailer.configured, send: mailer.send, fromAddress: mailer.fromAddress };
  mailer.configured = () => true; mailer.fromAddress = () => 'me@example.com'; mailer.send = async m => { sent.push(m); return `id${sent.length}`; };
  try {
    const reg = await request(app).post('/api/auth/register').send({ name: 'Mail User', email: 'mail@example.com', password: 'secret123' }).expect(201);
    const H2 = { Authorization: `Bearer ${reg.body.token}` };
    const rr = await request(app).post('/api/removals').set(H2).send({ site: 'Example Broker', dataTypes: ['Phone number'] }).expect(201);
    assert.equal(rr.body.automationSupported, false);
    await request(app).put(`/api/removals/${rr.body._id}/contact`).set(H2).send({ contactEmail: 'privacy@broker.test' }).expect(200);
    await request(app).post(`/api/removals/${rr.body._id}/review`).set(H2).expect(200);
    const ap = await request(app).post(`/api/removals/${rr.body._id}/approve`).set(H2).expect(200);
    assert.equal(ap.body.status, 'submitted'); assert.equal(sent.length, 1); assert.equal(sent[0].to, 'privacy@broker.test');
    assert.doesNotMatch(sent[0].text, /^Subject:/);
    await RR.updateOne({ _id: rr.body._id }, { lastEmailAt: new Date(Date.now() - 40 * 864e5) });
    await jobs.runOnce();
    let doc = await RR.findById(rr.body._id);
    assert.equal(sent.length, 2); assert.equal(doc.followUps, 1); assert.equal(doc.status, 'submitted');
    await RR.updateOne({ _id: rr.body._id }, { lastEmailAt: new Date(Date.now() - 40 * 864e5), followUps: 2 });
    await jobs.runOnce();
    doc = await RR.findById(rr.body._id);
    assert.equal(doc.status, 'needs_user_action'); assert.equal(sent.length, 2);
    assert.ok(!doc.confirmedAt);
  } finally { Object.assign(mailer, orig); }
});
