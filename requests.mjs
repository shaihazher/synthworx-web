import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { formError, readWebsiteForm, takeSubmissionSlot } from './form-input.mjs';
import { saveInquiry } from './notification.mjs';

// Requests from businesses that want a problem fixed. Each one is saved on the
// Railway volume before the visitor sees a confirmation, then emailed to the team.
export function requestDirectory() {
  return process.env.REQUEST_DIR || (process.env.RAILWAY_VOLUME_MOUNT_PATH &&
    path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, 'business-requests'));
}

export const requestFields = {
  name: { limit: 100, required: true },
  email: { limit: 254, required: true },
  business: { limit: 160, required: true },
  site: { limit: 300, required: false },
  problem: { limit: 4000, required: true },
};

const emailPattern = /^[^\s@\x00-\x1f]+@[^\s@\x00-\x1f]+\.[^\s@\x00-\x1f]+$/;

export async function acceptRequest(req, res, notify) {
  res.setHeader('Cache-Control', 'no-store');
  const json = req.headers.accept?.includes('application/json');
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      throw formError(405, 'Use the form on synthworx.com to tell us about your problem.');
    }
    const fields = await readWebsiteForm(req);
    // The hidden "website" field catches most automated submissions. Browser autofill
    // or a password manager can also fill it, so a filled trap is kept and flagged,
    // never silently dropped.
    const possibleSpam = Boolean(fields.get('website')?.trim());
    const record = {};
    for (const [key, { limit, required }] of Object.entries(requestFields)) {
      const values = fields.getAll(key);
      const value = values[0]?.trim() || '';
      if (values.length > 1 || value.length > limit || value.includes('\0') || (required && !value)) {
        throw formError(422, key === 'problem'
          ? 'Please describe the problem in up to 4,000 characters.'
          : 'Please fill in your name, email and business name.');
      }
      record[key] = value;
    }
    if (!emailPattern.test(record.email)) throw formError(422, 'Please check your email address.');
    takeSubmissionSlot(req, 'request');
    const directory = requestDirectory();
    if (!directory) throw Error('Request storage unavailable');
    const id = randomUUID();
    await saveInquiry(directory, {
      id, received: new Date().toISOString(), type: 'request', ...record,
      ...(possibleSpam && { possibleSpam: true }), notification: { status: 'pending' },
    });
    if (notify) void notify();
    console.info('Business request received', id, possibleSpam ? '(possible spam)' : '');
    if (json) {
      res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, message: 'Thank you. We received your request.' }));
    } else {
      res.writeHead(303, { Location: '/received' });
      res.end();
    }
  } catch (error) {
    const status = error.status || 503;
    if (!error.status) console.error('Business request could not be saved');
    const message = error.status ? error.message
      : 'We couldn’t save your request. Please try again or email hello@synthworx.com.';
    res.writeHead(status, { 'Content-Type': (json ? 'application/json' : 'text/plain') + '; charset=utf-8' });
    res.end(json ? JSON.stringify({ ok: false, message }) : message);
  }
}
