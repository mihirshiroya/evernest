module.exports = function provider(env = process.env, request = fetch) {
  const {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: key,
    SUPABASE_SERVICE_ROLE_KEY: admin,
  } = env;
  const ready = !!(key && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url));
  return {
    async verify(token) {
      if (!ready || typeof token !== "string" || !token || token.length > 12000)
        return null;
      const r = await request(url + "/auth/v1/user", {
        headers: { apikey: key, Authorization: "Bearer " + token },
        signal: AbortSignal.timeout(8000),
        redirect: "error",
      });
      if (!r.ok) return null;
      const u = await r.json();
      if (
        !/^[a-f0-9-]{36}$/.test(u.id) ||
        u.is_anonymous ||
        !["google", "apple", "phone"].includes(u.app_metadata?.provider)
      )
        return null;
      if (
        u.app_metadata.provider === "phone"
          ? !u.phone_confirmed_at
          : !u.email_confirmed_at
      )
        return null;
      return u.id;
    },
    async remove(uid) {
      if (!ready || !admin) return false;
      const r = await request(
        url + "/auth/v1/admin/users/" + encodeURIComponent(uid),
        {
          method: "DELETE",
          headers: { apikey: admin, Authorization: "Bearer " + admin },
          redirect: "error",
          signal: AbortSignal.timeout(8000),
        },
      );
      return r.ok || r.status === 404;
    },
  };
};
