import { useCallback, useEffect, useId, useMemo, useState } from 'react'

interface RenderCaptchaOptions {
  containerId: string
  apiKey: string
  footerOn?: boolean
  onSuccess?: (result: { token: string }) => void
  onError?: (error: unknown) => void
}

export interface AwsWafCaptchaApi {
  renderCaptcha(options: RenderCaptchaOptions): void
  resetCaptcha?: (containerId: string) => void
}

declare global {
  interface Window {
    awsWafCaptcha?: AwsWafCaptchaApi
    AWSWAF?: AwsWafCaptchaApi
  }
}

type CaptchaStatus =
  | 'idle'
  | 'rendering'
  | 'solved'
  | 'error'
  | 'missing-api-key'
  | 'missing-script'

const MAX_SCRIPT_RETRIES = 12
const SCRIPT_RETRY_DELAY_MS = 500

const resolveCaptchaApi = (): AwsWafCaptchaApi | undefined => {
  if (typeof window === 'undefined') {
    return undefined
  }

  return window.awsWafCaptcha ?? window.AWSWAF
}

export interface AwsWafCaptchaProps {
  apiKey?: string
  className?: string
  footerOn?: boolean
  onTokenChange?: (token: string | null) => void
}

const statusCopy: Record<CaptchaStatus, string> = {
  idle: 'Waiting for challenge…',
  rendering: 'Rendering challenge…',
  solved: 'Challenge solved',
  error: 'The AWS CAPTCHA reported an error',
  'missing-api-key': 'Set VITE_AWS_WAF_CAPTCHA_API_KEY and reload',
  'missing-script': 'Load the AWS WAF CAPTCHA script from the console',
}

const statusColor: Record<CaptchaStatus, string> = {
  idle: 'bg-slate-500',
  rendering: 'bg-amber-400',
  solved: 'bg-emerald-400',
  error: 'bg-rose-400',
  'missing-api-key': 'bg-rose-400',
  'missing-script': 'bg-rose-400',
}

const cx = (...classes: Array<string | false | undefined>) => classes.filter(Boolean).join(' ')

export function AwsWafCaptcha({
  apiKey,
  className,
  footerOn = true,
  onTokenChange,
}: AwsWafCaptchaProps) {
  const containerId = useId().replace(/:/g, '-')
  const [status, setStatus] = useState<CaptchaStatus>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const [renderSeed, setRenderSeed] = useState(0)

  const retryMessage = useMemo(() => {
    if (status === 'missing-script') {
      return 'Paste the AWS script tag from WAF > Application integration into index.html'
    }
    if (status === 'missing-api-key') {
      return 'Set VITE_AWS_WAF_CAPTCHA_API_KEY in an .env file (see env.example)'
    }
    if (status === 'error') {
      return errorMessage || 'AWS WAF returned an unknown error'
    }
    return ''
  }, [errorMessage, status])

  useEffect(() => {
    if (!apiKey) {
      setStatus('missing-api-key')
      onTokenChange?.(null)
      return
    }

    let cancelled = false
    let attempts = 0
    let retryHandle: number | undefined

    const renderCaptcha = () => {
      if (cancelled) {
        return
      }

      const api = resolveCaptchaApi()
      if (!api) {
        attempts += 1
        setStatus('missing-script')
        if (attempts <= MAX_SCRIPT_RETRIES) {
          retryHandle = window.setTimeout(renderCaptcha, SCRIPT_RETRY_DELAY_MS)
        }
        return
      }

      setStatus('rendering')
      setErrorMessage('')

      api.renderCaptcha({
        containerId,
        apiKey,
        footerOn,
        onSuccess: (result) => {
          if (cancelled) {
            return
          }

          setStatus('solved')
          onTokenChange?.(result?.token ?? null)
        },
        onError: (error) => {
          if (cancelled) {
            return
          }

          setStatus('error')
          setErrorMessage(error instanceof Error ? error.message : 'Unknown AWS CAPTCHA error')
          onTokenChange?.(null)
        },
      })
    }

    renderCaptcha()

    return () => {
      cancelled = true
      onTokenChange?.(null)

      if (retryHandle) {
        window.clearTimeout(retryHandle)
      }

      resolveCaptchaApi()?.resetCaptcha?.(containerId)
    }
  }, [apiKey, containerId, footerOn, onTokenChange, renderSeed])

  const handleRetry = useCallback(() => {
    setRenderSeed((seed) => seed + 1)
    setStatus('idle')
    setErrorMessage('')
  }, [])

  return (
    <section
      className={cx(
        'rounded-2xl border border-slate-800/80 bg-slate-900/50 p-5 shadow-xl shadow-slate-950/60',
        className,
      )}
    >
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
          <span className={cx('h-2.5 w-2.5 rounded-full', statusColor[status])} aria-hidden />
          AWS WAF CAPTCHA
        </div>
        <p className="text-xs text-slate-400">{statusCopy[status]}</p>
        {status === 'solved' ? (
          <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
            Token ready
          </span>
        ) : null}
      </header>

      <div
        id={containerId}
        className="mt-4 min-h-[8rem] w-full rounded-xl bg-slate-950/40 p-3 text-center text-sm text-slate-400"
      >
        <p className="pt-5">AWS renders the challenge inside this container.</p>
      </div>

      {retryMessage && (
        <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          {retryMessage}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex items-center rounded-lg border border-slate-700/60 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
        >
          Reload challenge
        </button>
        <p className="text-xs text-slate-500">
          Token expires according to your AWS WAF rule&apos;s immunity time.
        </p>
      </div>
    </section>
  )
}

