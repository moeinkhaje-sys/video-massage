const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function base64Utf8(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN;

    if (!allowedOrigin || origin !== allowedOrigin) {
      return new Response("Forbidden", { status: 403 });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(allowedOrigin)
      });
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed" }, 405, allowedOrigin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "درخواست نامعتبر است." }, 400, allowedOrigin);
    }

    const answer = typeof body.answer === "string" ? body.answer.trim() : "";
    if (!answer) return json({ error: "متن پاسخ خالی است." }, 400, allowedOrigin);
    if ([...answer].length > 5000) {
      return json({ error: "حداکثر طول پاسخ ۵۰۰۰ کاراکتر است." }, 413, allowedOrigin);
    }

    const required = ["GITHUB_TOKEN", "GITHUB_OWNER", "GITHUB_REPO", "GITHUB_BRANCH"];
    for (const key of required) {
      if (!env[key]) return json({ error: "تنظیمات سرور کامل نیست." }, 500, allowedOrigin);
    }

    const now = new Date();
    const stamp = now.toISOString().replace(/[:.]/g, "-");
    const random = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const path = `answers/answer_${stamp}_${random}.txt`;
    const content = `زمان ثبت (UTC): ${now.toISOString()}\n------------------------------\n${answer}\n`;

    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(env.GITHUB_OWNER)}/${encodeURIComponent(env.GITHUB_REPO)}/contents/${path}`;

    try {
      const githubResponse = await fetch(apiUrl, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
          "Accept": "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "video-reply-page"
        },
        body: JSON.stringify({
          message: "Add a new response",
          content: base64Utf8(content),
          branch: env.GITHUB_BRANCH
        })
      });

      if (!githubResponse.ok) {
        // جزئیات پاسخ GitHub به بازدیدکننده نمایش داده نمی‌شود.
        return json({ error: "ذخیره پاسخ در حال حاضر انجام نشد. کمی بعد دوباره تلاش کن." }, 502, allowedOrigin);
      }

      return json({ ok: true }, 201, allowedOrigin);
    } catch {
      return json({ error: "ارتباط با سرویس ذخیره‌سازی برقرار نشد." }, 502, allowedOrigin);
    }
  }
};
