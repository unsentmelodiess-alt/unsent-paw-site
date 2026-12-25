import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { hasSupabaseConfig, supabase } from "@/lib/supabase";

type TableName = "social_links" | "products" | "stories" | "journal_posts" | "listening_tracks" | "tributes" | "community_stories";
type RecordRow = Record<string, unknown>;

type Module = {
  table: TableName;
  label: string;
  fields: Array<{ key: string; label: string; type?: "url" | "email" | "number" | "textarea"; required?: boolean }>;
};

const modules: Module[] = [
  { table: "social_links", label: "Platform links", fields: [
    { key: "platform", label: "Platform", required: true }, { key: "label", label: "Label", required: true },
    { key: "url", label: "URL", type: "url", required: true }, { key: "sort_order", label: "Order", type: "number" },
  ]},
  { table: "products", label: "Products", fields: [
    { key: "slug", label: "Slug", required: true }, { key: "title", label: "Title", required: true },
    { key: "subtitle", label: "Subtitle" }, { key: "description", label: "Description", type: "textarea" },
    { key: "product_url", label: "Legacy Store URL", type: "url" }, { key: "etsy_url", label: "Etsy product URL", type: "url" },
    { key: "gumroad_url", label: "Gumroad product URL", type: "url" }, { key: "platform", label: "Primary platform" },
    { key: "price", label: "Internal price", type: "number" }, { key: "status", label: "Status" },
  ]},
  { table: "stories", label: "Stories", fields: [
    { key: "slug", label: "Slug", required: true }, { key: "title", label: "Title", required: true },
    { key: "eyebrow", label: "Eyebrow" }, { key: "excerpt", label: "Excerpt", type: "textarea" },
    { key: "youtube_url", label: "YouTube URL", type: "url" }, { key: "status", label: "Status" },
    { key: "body", label: "Body paragraphs (one per line)", type: "textarea", required: true },
  ]},
  { table: "listening_tracks", label: "Listening tracks", fields: [
    { key: "slug", label: "Slug", required: true }, { key: "title", label: "Title", required: true },
    { key: "category", label: "Category: remembrance / relaxation / sleep", required: true }, { key: "description", label: "Description", type: "textarea" },
    { key: "youtube_url", label: "YouTube video or playlist URL", type: "url", required: true }, { key: "sort_order", label: "Order", type: "number" }, { key: "status", label: "Status" },
  ]},
  { table: "journal_posts", label: "Journal", fields: [
    { key: "slug", label: "Slug", required: true }, { key: "title", label: "Title", required: true },
    { key: "description", label: "Description", type: "textarea" }, { key: "category", label: "Category" },
    { key: "seo_title", label: "SEO title" }, { key: "seo_description", label: "SEO description", type: "textarea" },
    { key: "status", label: "Status" }, { key: "body", label: "Body paragraphs (one per line)", type: "textarea", required: true },
  ]},
  { table: "tributes", label: "Memory Wall moderation", fields: [
    { key: "pet_name", label: "Pet name", required: true }, { key: "dates", label: "Dates or note" },
    { key: "note", label: "Tribute", type: "textarea", required: true }, { key: "photo_path", label: "Photo path" },
    { key: "status", label: "Status: pending / approved / rejected", required: true },
  ]},
  { table: "community_stories", label: "Community stories", fields: [
    { key: "title", label: "Story title", required: true }, { key: "pet_name", label: "Pet name", required: true },
    { key: "story_body", label: "Story text", type: "textarea", required: true }, { key: "story_type", label: "Type: loss / rescue / adoption / recovery / life_together / other", required: true }, { key: "author_display", label: "Public author name" },
    { key: "private_email", label: "Private email", type: "email" }, { key: "consent_publish", label: "Publish consent: true / false", required: true },
    { key: "consent_media", label: "Media consent: true / false", required: true }, { key: "status", label: "Status: pending / approved / rejected", required: true },
  ]},
];

function toFormValue(value: unknown, key: string) {
  if (key === "body" && Array.isArray(value)) return value.join("\n\n");
  return value == null ? "" : String(value);
}

function toPayload(values: Record<string, string>, module: Module) {
  const payload: Record<string, unknown> = {};
  for (const field of module.fields) {
    const raw = values[field.key] ?? "";
    if (field.key === "body") payload.body = raw.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
    else if (field.key === "price" || field.key === "sort_order") payload[field.key] = raw === "" ? null : Number(raw);
    else payload[field.key] = raw || null;
  }
  if ("status" in payload && !payload.status) payload.status = "draft";
  if ((module.table === "tributes" || module.table === "community_stories") && (payload.status === "approved" || payload.status === "rejected")) payload.moderated_at = new Date().toISOString();
  if (payload.status === "published" && module.table !== "listening_tracks" && !payload.published_at) payload.published_at = new Date().toISOString();
  return payload;
}

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetPasswordConfirmation, setResetPasswordConfirmation] = useState("");
  const [resetMode, setResetMode] = useState(false);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [activeTable, setActiveTable] = useState<TableName>("social_links");
  const [rows, setRows] = useState<RecordRow[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [moderationFilter, setModerationFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");

  const activeModule = useMemo(() => modules.find((item) => item.table === activeTable)!, [activeTable]);
  const visibleRows = useMemo(() => activeTable === "community_stories" || activeTable === "tributes"
    ? rows.filter((row) => moderationFilter === "all" || row.status === moderationFilter)
    : rows, [activeTable, moderationFilter, rows]);

  async function verify(userId: string) {
    if (!supabase) return false;
    const { data, error } = await supabase.from("admin_users").select("user_id").eq("user_id", userId).maybeSingle();
    if (error) setMessage("تعذر التحقق من admin_users: " + error.message);
    const allowed = Boolean(data) && !error;
    setIsAdmin(allowed);
    return allowed;
  }

  async function loadSession() {
    if (!supabase) { setLoading(false); return; }
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    setSessionEmail(user?.email ?? null);
    if (user) await verify(user.id);
    setLoading(false);
  }

  useEffect(() => {
    if (!supabase) { void loadSession(); return; }
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setResetMode(true);
    });
    void loadSession();
    return () => authListener.subscription.unsubscribe();
  }, []);

  async function loadRows() {
    if (!supabase || !isAdmin) return;
    setBusy(true);
    const { data, error } = await supabase.from(activeTable).select("*").order("updated_at", { ascending: false }).limit(100);
    setRows((data as RecordRow[] | null) ?? []);
    setMessage(error ? error.message : "");
    setBusy(false);
  }

  useEffect(() => { void loadRows(); }, [activeTable, isAdmin]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setMessage(error.message); setBusy(false); return; }
    setSessionEmail(data.user?.email ?? null);
    if (data.user && await verify(data.user.id)) setMessage("تم التحقق من صلاحية المدير.");
    setBusy(false);
  }

  async function handleResetRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
      redirectTo: "https://www.unsentmelodies.com/admin",
    });
    setMessage(error ? error.message : "تم إرسال رابط إعادة ضبط كلمة المرور إلى بريدك الإلكتروني.");
    setBusy(false);
  }

  async function handlePasswordUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    if (newPassword.length < 8) { setMessage("يجب أن تتكون كلمة المرور من 8 أحرف على الأقل."); return; }
    if (newPassword !== resetPasswordConfirmation) { setMessage("كلمتا المرور غير متطابقتين."); return; }
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setMessage(error ? error.message : "تم تحديث كلمة المرور بنجاح. يمكنك الآن استخدام لوحة الإدارة.");
    if (!error) { setNewPassword(""); setResetPasswordConfirmation(""); setResetMode(false); }
    setBusy(false);
  }

  async function saveRow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    const payload = toPayload(values, activeModule);
    if (activeTable === "tributes" && payload.status === "approved" && typeof payload.photo_path === "string" && payload.photo_path.startsWith("pending/")) {
      const sourcePath = payload.photo_path;
      const approvedPath = sourcePath.replace(/^pending\//, "approved/");
      const download = await supabase.storage.from("tribute-photos").download(sourcePath);
      if (download.error || !download.data) { setMessage(download.error?.message ?? "Could not prepare the photo for publication."); setBusy(false); return; }
      const upload = await supabase.storage.from("tribute-approved").upload(approvedPath, download.data, { contentType: download.data.type, upsert: true });
      if (upload.error) { setMessage(upload.error.message); setBusy(false); return; }
      payload.photo_path = approvedPath;
      await supabase.storage.from("tribute-photos").remove([sourcePath]);
    }
    if (activeTable === "tributes" && payload.status === "rejected" && typeof payload.photo_path === "string" && payload.photo_path) {
      const bucket = payload.photo_path.startsWith("approved/") ? "tribute-approved" : "tribute-photos";
      await supabase.storage.from(bucket).remove([payload.photo_path]);
      payload.photo_path = null;
    }
    const result = editingId
      ? await supabase.from(activeTable).update(payload).eq("id", editingId)
      : await supabase.from(activeTable).insert(payload);
    if (result.error) setMessage(result.error.message);
    else { setMessage(editingId ? "تم تحديث العنصر بنجاح." : "تم حفظ العنصر بنجاح."); setValues({}); setEditingId(null); await loadRows(); }
    setBusy(false);
  }

  async function removeRow(id: string) {
    if (!supabase || !window.confirm("حذف هذا العنصر؟")) return;
    setBusy(true);
    if (activeTable === "tributes") {
      const row = rows.find((item) => String(item.id) === id);
      if (typeof row?.photo_path === "string") {
        const bucket = row.photo_path.startsWith("approved/") ? "tribute-approved" : "tribute-photos";
        await supabase.storage.from(bucket).remove([row.photo_path]);
      }
    }
    const { error } = await supabase.from(activeTable).delete().eq("id", id);
    setMessage(error ? error.message : "تم الحذف.");
    await loadRows(); setBusy(false);
  }

  async function logout() {
    await supabase?.auth.signOut();
    setSessionEmail(null); setIsAdmin(false); setRows([]);
  }

  if (loading) return <main className="min-h-screen bg-[#f5f0e8] p-20 text-[#302d27]">Checking session…</main>;
  return (
    <main className="min-h-screen bg-[#f5f0e8] px-5 py-10 text-[#302d27] dark:bg-[#20231f] dark:text-[#f5f0e8]">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><Link href="/" className="text-xs font-bold uppercase tracking-[.18em] text-[#75836D]">← Back to site</Link><p className="mt-8 text-xs font-bold uppercase tracking-[.18em] text-[#a65f46]">Private workspace</p><h1 className="mt-2 font-display text-4xl tracking-[-.05em]">Unsent Melodies Admin</h1></div>
          {sessionEmail && <button onClick={logout} className="rounded-full border border-[#75836D] px-5 py-2 text-sm font-bold">Sign out</button>}
        </div>
        {!hasSupabaseConfig && <div className="mt-8 rounded-2xl bg-[#f1dfcf] p-5">Supabase environment variables are not configured.</div>}
        {resetMode && hasSupabaseConfig && <form onSubmit={handlePasswordUpdate} className="mx-auto mt-12 max-w-lg space-y-5 rounded-3xl bg-white/70 p-7 shadow-sm dark:bg-white/5"><h2 className="font-display text-3xl">Set a new password</h2><p className="text-sm text-[#665e53]">Choose a new password for your admin account.</p><input required minLength={8} type="password" placeholder="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-xl border border-[#d9d0c3] bg-transparent px-4 py-3" /><input required minLength={8} type="password" placeholder="Confirm new password" value={resetPasswordConfirmation} onChange={(e) => setResetPasswordConfirmation(e.target.value)} className="w-full rounded-xl border border-[#d9d0c3] bg-transparent px-4 py-3" /><button disabled={busy} className="rounded-full bg-[#75836D] px-6 py-3 font-bold text-white">{busy ? "Updating…" : "Update password"}</button></form>}
        {!resetMode && !sessionEmail && hasSupabaseConfig && <form onSubmit={handleLogin} className="mx-auto mt-12 max-w-lg space-y-5 rounded-3xl bg-white/70 p-7 shadow-sm dark:bg-white/5"><h2 className="font-display text-3xl">Sign in</h2><input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-[#d9d0c3] bg-transparent px-4 py-3" /><input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-[#d9d0c3] bg-transparent px-4 py-3" /><button disabled={busy} className="rounded-full bg-[#75836D] px-6 py-3 font-bold text-white">{busy ? "Signing in…" : "Sign in"}</button><button type="button" onClick={() => { setResetEmail(email); setMessage(""); }} className="block text-sm font-semibold text-[#75836D] underline">Forgot password?</button></form>}
        {!resetMode && !sessionEmail && hasSupabaseConfig && resetEmail && <form onSubmit={handleResetRequest} className="mx-auto mt-5 max-w-lg space-y-4 rounded-3xl bg-white/70 p-7 shadow-sm dark:bg-white/5"><h2 className="font-display text-2xl">Reset your password</h2><p className="text-sm text-[#665e53]">We will send a secure reset link to this email address.</p><input required type="email" placeholder="Email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} className="w-full rounded-xl border border-[#d9d0c3] bg-transparent px-4 py-3" /><button disabled={busy} className="rounded-full border border-[#75836D] px-6 py-3 font-bold text-[#5e6d57]">{busy ? "Sending…" : "Send reset link"}</button></form>}
        {!resetMode && sessionEmail && !isAdmin && <div className="mx-auto mt-12 max-w-lg rounded-3xl bg-white/70 p-7">Signed in as <strong>{sessionEmail}</strong><p className="mt-3">This account is not listed in admin_users.</p></div>}
        {isAdmin && <section className="mt-10 grid gap-8 lg:grid-cols-[220px_1fr]">
          <aside className="rounded-3xl bg-white/70 p-4 shadow-sm dark:bg-white/5"><p className="px-3 pb-3 text-xs font-bold uppercase tracking-[.16em] text-[#a65f46]">Manage</p>{modules.map((item) => <button key={item.table} onClick={() => { setActiveTable(item.table); setValues({}); setEditingId(null); }} className={`mb-1 w-full rounded-xl px-3 py-3 text-left text-sm font-semibold ${activeTable === item.table ? "bg-[#75836D] text-white" : "hover:bg-[#75836D]/10"}`}>{item.label}</button>)}</aside>
          <div className="space-y-8"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a65f46]">{activeModule.label}</p><h2 className="mt-2 font-display text-4xl">Content control</h2><p className="mt-2 text-sm text-[#665e53]">Add and remove published content. RLS only allows this for verified admins.</p></div>
            <form onSubmit={saveRow} className="grid gap-4 rounded-3xl bg-white/70 p-6 shadow-sm dark:bg-white/5 md:grid-cols-2">{activeModule.fields.map((field) => <label key={field.key} className={`text-sm font-semibold ${field.type === "textarea" ? "md:col-span-2" : ""}`}>{field.label}{field.type === "textarea" ? <textarea required={field.required} value={values[field.key] ?? ""} onChange={(e) => setValues({ ...values, [field.key]: e.target.value })} className="mt-2 min-h-28 w-full rounded-xl border border-[#d9d0c3] bg-transparent p-3 font-normal" /> : <input required={field.required} type={field.type === "number" ? "number" : field.type === "url" ? "url" : field.type === "email" ? "email" : "text"} value={values[field.key] ?? ""} onChange={(e) => setValues({ ...values, [field.key]: e.target.value })} className="mt-2 w-full rounded-xl border border-[#d9d0c3] bg-transparent px-3 py-3 font-normal" />}</label>)}<div className="flex flex-wrap gap-3 md:col-span-2"><button disabled={busy} className="rounded-full bg-[#75836D] px-6 py-3 font-bold text-white">{busy ? "Saving…" : editingId ? "Save changes" : "Add item"}</button>{editingId && <button type="button" onClick={() => { setValues({}); setEditingId(null); }} className="rounded-full border border-[#75836D] px-6 py-3 font-bold">Cancel edit</button>}</div></form>
            <div className="space-y-3">{(activeTable === "community_stories" || activeTable === "tributes") && <label className="block max-w-xs text-sm font-semibold">Moderation view<select value={moderationFilter} onChange={(e) => setModerationFilter(e.target.value as typeof moderationFilter)} className="mt-2 w-full rounded-xl border border-[#d9d0c3] bg-transparent px-3 py-3 font-normal"><option value="all">All statuses</option><option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>}{visibleRows.map((row) => <article key={String(row.id)} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-white/70 p-5 dark:bg-white/5"><div><p className="font-semibold">{String(row.title ?? row.label ?? row.slug ?? row.platform ?? row.pet_name ?? "Untitled")}</p><p className="mt-1 text-xs text-[#665e53]">{String(row.status ?? row.url ?? "")}{row.private_email ? " · private contact saved" : ""}{row.consent_media ? " · media consent" : ""}{row.photo_path ? " · photo attached" : ""}</p></div><div className="flex gap-2"><button onClick={() => { setEditingId(String(row.id)); setValues(Object.fromEntries(activeModule.fields.map((field) => [field.key, toFormValue(row[field.key], field.key)]))); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="rounded-full border border-[#75836D] px-4 py-2 text-xs font-bold text-[#5e6d57]">Edit</button><button onClick={() => void removeRow(String(row.id))} className="rounded-full border border-[#a65f46] px-4 py-2 text-xs font-bold text-[#a65f46]">Delete</button></div></article>)}{!busy && visibleRows.length === 0 && <p className="rounded-2xl bg-white/50 p-5 text-sm">No items match this view. Add the first one above.</p>}</div>
          </div>
        </section>}
        {message && <p className="mt-6 rounded-xl bg-[#e5b17c]/30 p-4 text-sm">{message}</p>}
      </div>
    </main>
  );
}
