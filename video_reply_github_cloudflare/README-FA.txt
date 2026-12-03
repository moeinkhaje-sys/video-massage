# صفحه ویدئو + دریافت پاسخ (GitHub Pages + Cloudflare Worker)

## معماری
- پوشه `site`: سایت استاتیک برای GitHub Pages.
- پوشه `worker`: API روی Cloudflare Workers.
- پاسخ‌ها به‌صورت فایل TXT در پوشه `answers/` یک مخزن **خصوصی جداگانه** در GitHub ذخیره می‌شوند.

مخزن پاسخ‌ها را خصوصی نگه دار؛ اگر مخزن عمومی باشد، پاسخ‌ها هم برای عموم قابل مشاهده خواهند بود.

## مرحله ۱ ـ آماده‌سازی دو مخزن GitHub
1. یک مخزن برای سایت بساز (می‌تواند Public باشد).
2. محتویات پوشه `site` را در ریشه مخزن سایت قرار بده.
3. ویدئو را با نام `video.mp4` در `media/` قرار بده.
4. یک مخزن دوم بساز و حتماً آن را **Private** انتخاب کن. نامش را مثلاً `video-replies-private` بگذار.
5. در مخزن خصوصی یک پوشه `answers` بساز (مثلاً با فایل `.gitkeep`).

## مرحله ۲ ـ فعال کردن GitHub Pages
در مخزن سایت:
1. Settings → Pages
2. در Build and deployment گزینه Deploy from a branch را انتخاب کن.
3. Branch را `main` و پوشه را `/ (root)` قرار بده و Save کن.
4. آدرس صفحه معمولاً شبیه `https://USERNAME.github.io/REPOSITORY/` خواهد بود.

اگر آدرس سایت شامل نام مخزن است، در تنظیمات Worker مقدار `ALLOWED_ORIGIN` را فقط تا دامنه بگذار:
`https://USERNAME.github.io`
(Origin شامل مسیر مخزن نیست.)

## مرحله ۳ ـ ساخت توکن محدود GitHub
1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens.
2. Generate new token را بزن.
3. Repository access را روی Only select repositories بگذار و فقط مخزن خصوصی پاسخ‌ها را انتخاب کن.
4. در Repository permissions، گزینه Contents را روی Read and write بگذار.
5. توکن را بساز و در جای امن نگه دار. آن را داخل فایل‌های سایت یا پیام عمومی قرار نده.

## مرحله ۴ ـ ساخت Cloudflare Worker
1. در Cloudflare حساب بساز و وارد Workers & Pages شو.
2. Create application → Create Worker را انتخاب کن.
3. نام Worker را مثلاً `video-reply-api` بگذار و Deploy کن.
4. از Quick edit کد `worker/index.js` را جایگزین کد پیش‌فرض کن و Deploy بزن.
5. در Settings → Variables and Secrets این موارد را تنظیم کن:
   - `GITHUB_TOKEN` : به‌صورت **Secret**، همان Fine-grained token
   - `GITHUB_OWNER` : نام کاربری GitHub
   - `GITHUB_REPO` : نام مخزن خصوصی پاسخ‌ها
   - `GITHUB_BRANCH` : نام شاخه (معمولاً `main`)
   - `ALLOWED_ORIGIN` : دامنه دقیق GitHub Pages، مثل `https://USERNAME.github.io`
6. در صورت تنظیم متغیرها از داشبورد، مقادیر موجود در `wrangler.toml` را هم مطابق حساب خودت قرار بده یا متغیرهای داشبورد را مرجع قرار بده.
7. آدرس Worker را کپی کن؛ شبیه `https://video-reply-api.USER.workers.dev`.

## مرحله ۵ ـ اتصال سایت به Worker
در فایل `site/index.html` این خط را پیدا کن:
`const API_URL = "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev";`
و آدرس واقعی Worker را جایگزین کن.
سپس تغییرات را در مخزن سایت Commit و Push کن.

## مرحله ۶ ـ تغییر کپشن
در `site/index.html` عبارت نمونه را پیدا کن:
`اینجا کپشن و توضیحات ویدئو را بنویسید.`
و کپشن خودت را جایگزین کن.

## تست
1. صفحه GitHub Pages را باز کن.
2. روی «پاسخ دادن» بزن و یک متن آزمایشی بفرست.
3. مخزن خصوصی پاسخ‌ها را باز کن؛ باید فایل جدیدی با نامی شبیه `answers/answer_....txt` ساخته شده باشد.

## نکات مهم
- توکن GitHub فقط باید در Secretهای Cloudflare باشد؛ هرگز در HTML/JavaScript سمت کاربر قرار نده.
- مخزن حاوی پاسخ‌ها باید Private باشد.
- این نمونه برای یک صفحه کوچک است. هر ارسال یک Commit در مخزن پاسخ‌ها ایجاد می‌کند؛ برای حجم زیاد پاسخ‌ها بهتر است از دیتابیس استفاده شود.
- برای جلوگیری از ارسال‌های رباتی/اسپم، در نسخه عمومی‌تر Cloudflare Turnstile یا محدودیت نرخ اضافه کن.
- GitHub Pages زبان‌های سمت سرور مثل PHP را اجرا نمی‌کند؛ به همین دلیل فرم با Worker ارتباط می‌گیرد.
