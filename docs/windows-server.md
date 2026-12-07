# اجرای ملک‌مپ روی سرور ویندوز (پورت ۴۰۰۲، همیشه روشن، دسترسی از بیرون)

این راهنما برای این است که اپ روی یک **Windows Server** با **PM2** بالا بیاید، روی **پورت ۴۰۰۲** گوش بدهد، بعد از ری‌استارت سرور خودش بالا بیاید و از **بیرون** در دسترس باشد.

خلاصه‌ی دستورها (PowerShell با دسترسی Administrator):

```powershell
cd C:\melkmap
npm ci
npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2-startup install
```

---

## ۰) اپ در حالت production چطور اجرا می‌شود؟

ملک‌مپ یک SPA (Vite + React) به‌همراه یک **Worker** است که مسیر `/divar/*` را به `api.divar.ir` پروکسی می‌کند. با یک دستور می‌توان هر دو را سرو کرد:

```powershell
npm run build      # ساخت dist/client و dist/melkmap
npm start          # = vite preview  → هر دو را روی 4002 سرو می‌کند
```

- `npm run dev` فقط برای توسعه است (HMR، بدون build).
- `npm start` نسخه‌ی build‌شده را سرو می‌کند و Worker هم داخلش اجرا می‌شود؛ یعنی `/divar/*` کار می‌کند.
- پورت و هاست در `vite.config.ts` بخش `preview` تنظیم شده‌اند (`0.0.0.0:4002`، `strictPort`).

> اگر پورت را می‌خواهی عوض کنی: `npm start -- --port 4003`، یا مقدار `preview.port` در `vite.config.ts` و `args` در `ecosystem.config.cjs`.

## ۱) پیش‌نیازها

1. **Node.js 20 LTS یا بالاتر** (نسخه‌ی x64 از nodejs.org) — در ترمینال چک کن: `node -v`
2. **Git for Windows**
3. دسترسی Administrator روی سرور

## ۲) گرفتن کد و ساخت

```powershell
git clone https://github.com/hadishanivar/melkmap.git C:\melkmap
cd C:\melkmap
npm ci
npm run build
```

> `npm ci` را بدون `--omit=dev` بزن؛ ابزار build و اجرا (`vite`) در devDependencies است.

تست دستی قبل از PM2:

```powershell
npm start
# از خود سرور:  http://localhost:4002
```

`Ctrl+C` بزن و برو سراغ مرحله‌ی بعد.

## ۳) همیشه روشن با PM2

```powershell
npm i -g pm2
npm i -g pm2-windows-startup

cd C:\melkmap
pm2 start ecosystem.config.cjs
pm2 save
pm2-startup install
```

- `pm2 ls` → باید `melkmap` با وضعیت `online` باشد.
- `pm2 logs melkmap` → لاگ زنده. فایل لاگ‌ها: `C:\melkmap\logs\out.log` و `error.log`.
- `pm2 restart melkmap` / `pm2 stop melkmap` / `pm2 delete melkmap`.

**اگر `pm2-startup install` خطا داد** (در بعضی نسخه‌های ویندوز)، با Task Scheduler جایگزینش کن:

1. `Win + R` → `taskschd.msc`
2. Create Task → Trigger: **At startup** → Action: `pm2` با آرگومان `resurrect` (یا `cmd /c pm2 resurrect`)
3. Run whether user is logged on or not

## ۴) باز کردن پورت در فایروال ویندوز

```powershell
New-NetFirewallRule -DisplayName "MelkMap 4002" -Direction Inbound -Protocol TCP -LocalPort 4002 -Action Allow
```

- چک پورت: `netstat -ano | findstr :4002`
- اگر سرور پشت روتر/NAT است، پورت ۴۰۰۲ را در روتر هم Forward کن (یا از روش HTTPS پایین استفاده کن).

حالا از بیرون: `http://<IP-سرور>:4002`

## ۵) روش پیشنهادی برای «دسترسی از بیرون» (دامنه + HTTPS)

باز کردن مستقیم ۴۰۰۲ روی اینترنت بدون TLS توصیه نمی‌شود. دو گزینه‌ی تمیز:

### الف) Caddy روی همان ویندوز (ساده‌ترین HTTPS)

Caddy را نصب کن و `Caddyfile` بساز:

```caddyfile
melkmap.example.com {
    encode gzip
    reverse_proxy 127.0.0.1:4002
}
```

سپس `caddy run` (یا `caddy start` + سرویس ویندوز). Caddy خودش گواهی Let's Encrypt می‌گیرد. در این حالت پورت ۴۰۰۲ را لازم نیست روی اینترنت باز کنی؛ فقط ۸۰ و ۴۴۳.

### ب) Cloudflare Tunnel (بدون باز کردن هیچ پورتی)

```powershell
winget install --id Cloudflare.cloudflared
cloudflared tunnel login
cloudflared tunnel create melkmap
cloudflared tunnel route dns melkmap melkmap.example.com
cloudflared service install
```

با فایل `config.yml` که `service: http://127.0.0.1:4002` را به دامنه‌ات وصل می‌کند. مناسب وقتی IP سرور ثابت نیست یا نمی‌خواهی پورت باز کنی.

## ۶) نکته‌ی امنیتی مهم

مسیر `/divar/*` یک **پروکسی باز** به `api.divar.ir` است. اگر اپ را عمومی می‌کنی:

- روی Caddy/Nginx یک محدودیت نرخ (rate limit) یا `basic_auth` بگذار، یا
- با فایروال اپ را فقط برای IPهای خودت باز کن، یا
- در `src/server/index.ts` یک کلید دسترسی ساده (هدر یا کوکی) اضافه کن.

## ۷) آپدیت کردن نسخه

```powershell
cd C:\melkmap
git pull
npm ci
npm run build
pm2 restart melkmap
```

## ۸) عیب‌یابی سریع

| مشکل | راه‌حل |
|---|---|
| پورت مشغول است | `netstat -ano | findstr :4002` → PID را با `taskkill /PID <pid> /F` ببند، یا پورت را عوض کن |
| صفحه بالا می‌آید ولی دکمه‌ی «دریافت از دیوار» خطا می‌دهد | سرور به `api.divar.ir` دسترسی ندارد (فایروال/DNS/فیلترینگ). با `curl.exe -I https://api.divar.ir` تست کن |
| بعد از ری‌استارت بالا نمی‌آید | `pm2 resurrect` را دستی بزن؛ Task Scheduler یا `pm2-startup` را چک کن |
| هشدار `Unable to fetch the Request.cf object` | بی‌خطر است؛ فقط یعنی خارج از Cloudflare اجرا می‌شود |
| فونت/استایل لود نمی‌شود | مطمئن شو `npm run build` را بعد از هر تغییر زده‌ای و PM2 ری‌استارت شده |
