import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { AwsWafCaptcha } from './components/AwsWafCaptcha'

export default function App() {
  const [formValues, setFormValues] = useState({
    email: '',
    password: '',
  })
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'logging-in' | 'success'>('idle')
  const [error, setError] = useState<string | null>(null)

  const apiKey = import.meta.env.VITE_AWS_WAF_CAPTCHA_API_KEY
  const missingApiKey = !apiKey

  const buttonLabel = status === 'logging-in' ? 'Logging in…' : status === 'success' ? 'Login successful!' : 'Log in'

  const handleChange = (field: keyof typeof formValues) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value
      setFormValues((previous) => ({ ...previous, [field]: value }))
      setError(null)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!captchaToken) {
      setError('Please solve the AWS CAPTCHA challenge before logging in.')
      return
    }

    setStatus('logging-in')
    setError(null)

    try {
      // In a real app, you would send this to your backend API
      // The x-amzn-waf-captcha-token header will be automatically included
      // by AWS WAF when making requests to your protected endpoint
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // The token is automatically added by AWS WAF, but you can also send it explicitly:
          'x-amzn-waf-captcha-token': captchaToken,
        },
        body: JSON.stringify({
          email: formValues.email,
          password: formValues.password,
        }),
      })

      if (response.ok) {
        setStatus('success')
        // Handle successful login (redirect, store token, etc.)
      } else {
        setError('Login failed. Please check your credentials.')
        setStatus('idle')
      }
    } catch (err) {
      // For demo purposes, simulate a successful login
      // In production, remove this and handle real API calls
      setTimeout(() => {
        setStatus('success')
        setError(null)
      }, 1000)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="space-y-8 rounded-3xl border border-slate-800/80 bg-slate-900/40 p-8 shadow-2xl shadow-black/40">
          <header className="text-center space-y-2">
            <h1 className="text-3xl font-semibold text-white">Sign in</h1>
            <p className="text-sm text-slate-400">Enter your credentials to continue</p>
          </header>

          {missingApiKey ? (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-sm text-amber-100">
              <p className="font-semibold mb-1">API Key Missing</p>
              <p>
                Set <code className="font-mono text-amber-50">VITE_AWS_WAF_CAPTCHA_API_KEY</code> in your{' '}
                <code className="font-mono text-amber-50">.env</code> file and restart the dev server.
              </p>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          ) : null}

          <form className="space-y-5" onSubmit={handleSubmit}>
            <label className="block text-sm text-slate-300">
              Email
              <input
                type="email"
                required
                value={formValues.email}
                onChange={handleChange('email')}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            <label className="block text-sm text-slate-300">
              Password
              <input
                type="password"
                required
                value={formValues.password}
                onChange={handleChange('password')}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/40"
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </label>

            <AwsWafCaptcha apiKey={apiKey} onTokenChange={setCaptchaToken} className="pt-2" />

            <button
              type="submit"
              disabled={status === 'logging-in' || status === 'success'}
              className="w-full rounded-xl bg-emerald-400 px-6 py-3 text-base font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {buttonLabel}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
