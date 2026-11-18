import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { db } from '../server/db';
import { deleteUserData } from '../server/db/delete-user-data';
import { provisionUser } from '../server/db/provision-user';
import * as schema from '../server/db/schema';

// Для E2E: лимит можно отключить флагом, но никогда в production
const rateLimitEnabled = !(
  process.env.DISABLE_RATE_LIMIT === '1' && process.env.NODE_ENV !== 'production'
);
const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
      }
    : {},
  user: {
    deleteUser: {
      enabled: true,
      // Вызывается после проверки пароля/свежести сессии, но до удаления пользователя
      beforeDelete: async (user) => {
        await deleteUserData(db, user.id);
      },
    },
  },
  account: {
    accountLinking: { enabled: true, trustedProviders: ['google'] },
  },
  rateLimit: {
    enabled: rateLimitEnabled,
    storage: 'database',
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 5 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Срабатывает и при регистрации по email, и при первом входе через Google
        after: async (user) => {
          await provisionUser(db, user.id);
        },
      },
    },
  },
  plugins: [nextCookies()],
});
