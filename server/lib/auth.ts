// command: better-auth-server-config
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { username } from 'better-auth/plugins';
import { prisma } from './prisma.js';

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  secret: process.env.BETTER_AUTH_SECRET || 'dev-secret-change-in-production-min-32-chars',
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:5173',
  trustedOrigins: [
    process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    'https://survey.uisb.ac.id',
    'http://survey.uisb.ac.id',
    'http://localhost:3001',
    'http://43.133.153.185:3001',
  ],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 4,
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // Cache session 5 menit di signed cookie agar tidak query DB setiap request
    },
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'student',
        input: false,
      },
    },
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 50,
      usernameValidator: (val) => /^[a-zA-Z0-9._-]+$/.test(val),
    }),
  ],
});
