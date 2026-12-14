import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authenticateCredentials } from "@/lib/credentials";
import { getPrisma } from "@/lib/prisma";

const googleConfigured = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  providers: [Credentials({
    credentials: { email: {}, password: {} },
    async authorize(credentials) {
      const email = typeof credentials.email === "string" ? credentials.email.trim().toLowerCase() : "";
      const password = typeof credentials.password === "string" ? credentials.password : "";
      if (!email || !password) return null;
      return authenticateCredentials(email, password);
    },
  }), ...(googleConfigured ? [Google({ clientId: process.env.AUTH_GOOGLE_ID!, clientSecret: process.env.AUTH_GOOGLE_SECRET! })] : [])],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      if (profile?.email_verified !== true || typeof profile.email !== "string") return false;
      const email = profile.email.trim().toLowerCase();
      const user = await getPrisma().user.findUnique({ where: { email }, select: { isActive: true } });
      return user?.isActive === true;
    },
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google") {
        const email = profile?.email_verified === true && typeof profile.email === "string" ? profile.email.trim().toLowerCase() : "";
        const existing = email ? await getPrisma().user.findUnique({ where: { email }, select: { id: true, isActive: true } }) : null;
        token.sub = existing?.isActive ? existing.id : undefined;
      } else if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
