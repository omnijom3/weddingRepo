import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  Household: a
    .model({
      householdCode: a.string().required(),
      greetingName: a.string().required(),
      side: a.enum(['rosie', 'joe', 'both']),
      guests: a.json().array().required(),
      plusOneAllowed: a.boolean(),
      notes: a.string(),
    })
    .identifier(['householdCode'])
    .authorization((allow) => [
      allow.guest().to(['get']),
      allow.groups(['admins']).to(['read']),
      allow.groups(['seeder']).to(['create', 'update', 'read']),
    ]),
  RSVP: a
    .model({
      householdCode: a.string().required(),
      guestId: a.string().required(),
      guestName: a.string().required(),
      side: a.enum(['rosie', 'joe', 'both']),
      attending: a.boolean().required(),
      mealChoice: a.string().required(),
      dietaryNotes: a.string(),
    })
    .identifier(['householdCode', 'guestId'])
    .authorization((allow) => [
      allow.guest().to(['create', 'update', 'get']),
      allow.groups(['admins']).to(['read']),
    ]),
  Progress: a
    .model({
      householdCode: a.string().required(),
      step: a.string().required(),
      completedAt: a.string().required(),
    })
    .identifier(['householdCode', 'step'])
    .authorization((allow) => [
      allow.guest().to(['create', 'get']),
      allow.groups(['admins']).to(['read']),
    ]),
  NotificationSignup: a
    .model({
      signupKey: a.string().required(),
      householdCode: a.string().required(),
      email: a.string(),
      phone: a.string(),
      createdAt: a.string().required(),
    })
    .identifier(['signupKey'])
    .authorization((allow) => [
      allow.guest().to(['create', 'get']),
      allow.groups(['admins']).to(['read']),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'identityPool',
  },
});
