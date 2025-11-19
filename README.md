# AWS WAF reCAPTCHA + React + Tailwind 4

This Vite starter shows how to embed the **AWS WAF CAPTCHA (a.k.a. AWS reCAPTCHA)** widget inside a React + TypeScript SPA that ships with Tailwind CSS 4. The UI renders a simple contact form, displays the CAPTCHA token preview, and walks through the AWS console steps you need to complete.

## 1. Install dependencies

```bash
npm install
```

## 2. Connect your AWS WAF CAPTCHA resources

1. In the AWS WAF console, open **Application integration → CAPTCHA**.
2. Generate an **API key** for the domain where this Vite app will run.
3. Copy the **script tag** shown in the console and paste it into `index.html` (look for the comment that calls it out). This script registers `window.awsWafCaptcha`.
4. Create an `.env` file next to `package.json` and expose your API key:

   ```env
   VITE_AWS_WAF_CAPTCHA_API_KEY=replace-with-your-key
   ```

   There is an `env.example` you can copy.

5. Restart the dev server any time you change `.env`.

## 3. Run the dev server

```bash
npm run dev
```

Open the printed URL. When you solve the CAPTCHA, the component captures the token so you can forward it with your API requests.

## 4. Forward the token to your backend

When the CAPTCHA challenge is solved AWS injects an `x-amzn-waf-captcha-token` header into the next request your SPA makes to the protected origin. This starter also keeps the token in React state so you can send it with `fetch` or in a custom header. On the server side, make sure the target (API Gateway, ALB, CloudFront, etc.) is associated with the Web ACL that contains your CAPTCHA rule.

## Tailwind CSS 4 setup

Tailwind is enabled via the official `@tailwindcss/vite` plugin plus a single `@import 'tailwindcss';` in `src/index.css`. Customize tokens in a `tailwind.config.{js,ts}` file if you need more than the defaults.
