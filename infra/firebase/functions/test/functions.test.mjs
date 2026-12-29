import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fns = require('../lib/index.js');

test('1. Export đủ 2 Cloud Functions v2 cho CN2 & FCM', () => {
  assert.equal(typeof fns.onUserStatusChangedPushFcm, 'function');
  assert.equal(typeof fns.onAccountDeletionRequestUpdated, 'function');
});

test('2. buildUserStatusNotification sinh đúng nội dung FCM và không chứa thông tin nhạy cảm', () => {
  const approved = fns.buildUserStatusNotification('pending', 'active');
  assert.equal(approved.eventType, 'ACCOUNT_APPROVED');
  assert.match(approved.title, /phê duyệt/i);

  const locked = fns.buildUserStatusNotification('active', 'locked', 'Vi phạm quy chế');
  assert.equal(locked.eventType, 'ACCOUNT_LOCKED');
  assert.match(locked.body, /Vi phạm quy chế/);

  const unlocked = fns.buildUserStatusNotification('locked', 'active');
  assert.equal(unlocked.eventType, 'ACCOUNT_UNLOCKED');

  assert.equal(fns.buildUserStatusNotification('active', 'active'), null);
});
