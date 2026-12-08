const express = require('express');
const webpush = require('web-push');
const cors = require('cors');

function loadEnvFile(loader = process.loadEnvFile) {
  try {
    loader();
  } catch {
    // .env file is optional when environment variables are provided externally
  }
}

function createApp(env = process.env, pushClient = webpush) {
  const VAPID_SUBJECT = env.VAPID_SUBJECT;
  const VAPID_PUBLIC_KEY = env.VAPID_PUBLIC_KEY;
  const VAPID_PRIVATE_KEY = env.VAPID_PRIVATE_KEY;

  if (!VAPID_SUBJECT || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    throw new Error(
      'Missing VAPID configuration. Copy .env.example to .env and set VAPID_SUBJECT, VAPID_PUBLIC_KEY, and VAPID_PRIVATE_KEY.',
    );
  }

  const app = express();
  app.use(cors());
  app.use(express.json());

  pushClient.setVapidDetails(
    VAPID_SUBJECT,
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
  );

  const subscriptions = [];

  app.post('/subscribe', (req, res) => {
    const subscription = req.body;

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Invalid push subscription' });
    }

    const alreadyExists = subscriptions.some(
      (sub) => sub.endpoint === subscription.endpoint,
    );

    if (!alreadyExists) {
      subscriptions.push(subscription);
    }

    return res.status(201).json({ message: 'Subscription saved successfully' });
  });

  app.post('/send-notification', async (req, res) => {
    const { title, body } = req.body || {};

    if (!title || !body) {
      return res.status(400).json({ error: 'Both title and body are required' });
    }

    const payload = JSON.stringify({ title, body });
    const results = await Promise.allSettled(
      subscriptions.map((subscription) =>
        pushClient.sendNotification(subscription, payload),
      ),
    );

    const failed = results.filter((result) => result.status === 'rejected');
    if (failed.length > 0) {
      console.error('Failed to send some notifications:', failed);
      return res.status(500).json({ error: 'Failed to send notification' });
    }

    return res
      .status(200)
      .json({ message: 'Notifications sent successfully!' });
  });

  return app;
}

/* node:coverage disable */
if (require.main === module) {
  loadEnvFile();
  const PORT = Number(process.env.PORT) || 3000;
  try {
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
/* node:coverage enable */

module.exports = { createApp, loadEnvFile };
