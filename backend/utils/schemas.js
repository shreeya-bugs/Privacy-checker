const { z } = require('zod');
const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(8, 'At least 8 characters').max(128).regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number');
module.exports = {
  register: z.object({ name: z.string().trim().min(2).max(80), email, password }),
  login: z.object({ email, password: z.string().min(1).max(128) }),
  account: z.object({ name: z.string().trim().min(2).max(80).optional(), emailAlerts: z.boolean().optional() }),
  changePassword: z.object({ currentPassword: z.string().min(1), newPassword: password }),
  deleteAccount: z.object({ password: z.string().min(1) }),
  profile: z.object({ email: z.union([email, z.literal('')]).optional(), phone: z.string().trim().max(25).optional() }),
  consent: z.object({ scanType: z.enum(['email', 'phone', 'photo']) }),
  removalCreate: z.object({
    scanId: z.string().optional(), findingId: z.string().optional(), directoryKey: z.string().optional(),
    site: z.string().trim().max(120).optional(), siteUrl: z.union([z.string().url().max(500), z.literal('')]).optional(),
    dataTypes: z.array(z.string().max(60)).max(20).optional(), evidence: z.string().max(1000).optional(),
    contactEmail: z.union([email, z.literal('')]).optional(),
  }),
  removalContact: z.object({ contactEmail: z.union([email, z.literal('')]) }),
  removalText: z.object({ requestText: z.string().min(20).max(10000) }),
  removalStatus: z.object({ status: z.enum(['submitted', 'awaiting_verification', 'removal_confirmed', 'rejected', 'needs_user_action', 'request_prepared']), note: z.string().max(500).optional() }),
};
