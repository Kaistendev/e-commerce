const Queue = require('bull');
const config = require('../config');
const { sendEmail } = require('./email');

const emailQueue = new Queue('email', config.redis.url);

emailQueue.process(async (job) => {
  const { to, subject, html } = job.data;
  await sendEmail({ to, subject, html });
});

function queueEmail(mailData) {
  return emailQueue.add(mailData, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
  });
}

module.exports = { emailQueue, queueEmail };
