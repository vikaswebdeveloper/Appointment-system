import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { clientIp, LIMITS, rateLimit } from "./security";

if (process.env.NODE_ENV === "production" && !process.env.NEXTAUTH_SECRET) {
  throw new Error("NEXTAUTH_SECRET must be set in production");
}

// Compared against when the email doesn't exist, so response time doesn't reveal which emails are registered.
// Same cost (12) as real password hashes, otherwise the faster compare would reveal unknown emails.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password-0", 12);

/** How often a session re-checks the user in the database (role changes, password resets, deleted users). */
const RECHECK_MS = 60_000;

export async function verifyCredentials(emailRaw: unknown, passwordRaw: unknown, ip: string) {
  const email = typeof emailRaw === "string" ? emailRaw.toLowerCase().trim().slice(0, 254) : "";
  const password = typeof passwordRaw === "string" ? passwordRaw.slice(0, 200) : "";
  if (!email || !password) return null;

  const byIp = rateLimit(`login:ip:${ip}`, LIMITS.loginPerIp.limit, LIMITS.loginPerIp.windowMs);
  const byEmail = rateLimit(`login:email:${email}`, LIMITS.loginPerEmail.limit, LIMITS.loginPerEmail.windowMs);
  if (!byIp.ok || !byEmail.ok) throw new Error("TooManyAttempts");

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user?.passwordHash || !ok) return null;
  return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role };
}

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Email",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials, req) {
      return verifyCredentials(credentials?.email, credentials?.password, clientIp(req?.headers as Record<string, string> | undefined));
    },
  }),
];

export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

if (googleEnabled) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  );
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/login", error: "/login" },
  providers,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        const verified = (profile as { email_verified?: boolean } | undefined)?.email_verified;
        if (!user.email || verified !== true) return false;
        const email = user.email.toLowerCase();
        // The owner account must sign in with its password; Google sign-in is for customers only.
        const existing = await prisma.user.findUnique({ where: { email }, select: { role: true } });
        if (existing?.role === "OWNER") return "/login?error=OwnerPasswordOnly";
        // Google sign-in creates customer accounts only; existing users keep their role.
        await prisma.user.upsert({
          where: { email },
          update: { image: user.image ?? undefined },
          create: { email, name: (user.name || email.split("@")[0]).slice(0, 80), image: user.image, role: "CUSTOMER" },
        });
      }
      return true;
    },
    async jwt({ token, user }) {
      const now = Date.now();
      if (user?.email) {
        const dbUser = await prisma.user.findUnique({ where: { email: user.email.toLowerCase() } });
        if (!dbUser) return { ...token, id: undefined, role: undefined };
        return { ...token, id: dbUser.id, role: dbUser.role, name: dbUser.name, sv: dbUser.sessionVersion, checkedAt: now };
      }
      // Periodically re-validate: user still exists, password not changed since login, role up to date.
      if (token.id && (!token.checkedAt || now - (token.checkedAt as number) > RECHECK_MS)) {
        const dbUser = await prisma.user.findUnique({ where: { id: token.id as string }, select: { role: true, name: true, sessionVersion: true } });
        if (!dbUser || dbUser.sessionVersion !== (token.sv ?? 0)) return { ...token, id: undefined, role: undefined };
        return { ...token, role: dbUser.role, name: dbUser.name, checkedAt: now };
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.id) return { ...session, user: undefined as never };
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role ?? "CUSTOMER";
        session.user.name = (token.name as string) ?? session.user.name;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Only ever redirect within this site.
      if (url.startsWith("/") && !url.startsWith("//")) return `${baseUrl}${url}`;
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {}
      return baseUrl;
    },
  },
};
