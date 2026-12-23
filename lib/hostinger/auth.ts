import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

const { auth, handlers, signIn, signOut } = NextAuth(() => ({
  providers: [Google],
  callbacks: {
    signIn({ profile }) {
      const email = profile?.email?.toLowerCase();
      const allowedEmails = (process.env.FURNECTO_TEST_EMAILS ?? "")
        .split(",")
        .map(value => value.trim().toLowerCase());
      return Boolean(email && profile?.email_verified === true && allowedEmails.includes(email));
    },
    jwt({ token, account }) {
      if (account?.provider === "google") {
        token.sub = `google:${account.providerAccountId}`;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
}));

export { auth, handlers, signIn, signOut };
