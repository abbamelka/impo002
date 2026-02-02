import session from 'express-session';

export const MemoryStore = session.MemoryStore;

export const sessionStore = new MemoryStore(); // explicitly create a store

export const sessionConfig = {
  secret: process.env.SESSION_SECRET || 'super-secret-dev',
  resave: false,
  saveUninitialized: false,
  store: sessionStore, // <-- attach the store here
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 1 day
  }
};
