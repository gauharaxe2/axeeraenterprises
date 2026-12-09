import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

test('firebase-applet-config.json exists and contains required Firestore configuration', () => {
  const configPath = resolve(process.cwd(), 'firebase-applet-config.json');
  assert.equal(existsSync(configPath), true, 'firebase-applet-config.json should exist');

  const content = JSON.parse(readFileSync(configPath, 'utf8'));
  assert.ok(content.projectId, 'projectId must be defined');
  assert.ok(content.apiKey, 'apiKey must be defined');
  assert.ok(content.firestoreDatabaseId, 'firestoreDatabaseId must be defined');
});

test('firebase-blueprint.json defines SiteSection, ContactSubmission, NewsletterSubscriber and paths', () => {
  const blueprintPath = resolve(process.cwd(), 'firebase-blueprint.json');
  assert.equal(existsSync(blueprintPath), true, 'firebase-blueprint.json should exist');

  const blueprint = JSON.parse(readFileSync(blueprintPath, 'utf8'));
  assert.ok(blueprint.entities.SiteSection, 'SiteSection entity should exist');
  assert.ok(blueprint.entities.ContactSubmission, 'ContactSubmission entity should exist');
  assert.ok(blueprint.entities.NewsletterSubscriber, 'NewsletterSubscriber entity should exist');
  assert.ok(blueprint.entities.ReviewSubmission, 'ReviewSubmission entity should exist');
  assert.ok(blueprint.entities.ReviewSubmission.properties.service, 'ReviewSubmission should support service');
  assert.ok(blueprint.firestore['/site_content/{sectionId}'], '/site_content path must be mapped');
  assert.ok(blueprint.firestore['/submissions/{submissionId}'], '/submissions path must be mapped');
  assert.ok(blueprint.firestore['/newsletter_subscribers/{subscriberId}'], '/newsletter_subscribers path must be mapped');
  assert.ok(blueprint.firestore['/review_submissions/{reviewId}'], '/review_submissions path must be mapped');
});

test('firestore.rules is valid rules_version 2 with site_content, submissions, newsletter_subscribers, and review_submissions match blocks', () => {
  const rulesPath = resolve(process.cwd(), 'firestore.rules');
  assert.equal(existsSync(rulesPath), true, 'firestore.rules should exist');

  const rules = readFileSync(rulesPath, 'utf8');
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/site_content\/\{sectionId\}/);
  assert.match(rules, /match \/submissions\/\{submissionId\}/);
  assert.match(rules, /match \/newsletter_subscribers\/\{subscriberId\}/);
  assert.match(rules, /match \/review_submissions\/\{reviewId\}/);
  assert.match(rules, /isValidReviewCreate/);
  assert.match(rules, /data\['service'\]/);
  assert.match(rules, /data\.status == 'pending'/);
  assert.match(rules, /function isAdmin\(\)/);
  assert.match(rules, /gauhar426622@gmail\.com/);
  assert.doesNotMatch(rules, /axe426622@gmail\.com/);
  assert.doesNotMatch(rules, /gauharaxe@outlook\.com/);
  assert.match(rules, /allow create, update: if isAdmin\(\)/);
  assert.match(rules, /allow get, list: if isAdmin\(\)/);
});

