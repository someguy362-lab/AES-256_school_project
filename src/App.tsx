import { useMemo, useState } from 'react'
import { codeExamples, type CodeLanguage } from './codeExamples'

type Language = 'en' | 'ru'
type Notice = { type: 'success' | 'error'; text: string } | null

const copy = {
  en: {
    nav: ['Tool', 'How it works', 'Source code'],
    eyebrow: 'AES-256 / GCM',
    heroTitle: 'Turn readable text into protected data.',
    heroBody:
      'A practical browser demonstration of authenticated encryption. Your message and password never leave this device.',
    local: 'Runs locally',
    key: '256-bit key',
    auth: 'Tamper detection',
    encrypt: 'Encrypt',
    decrypt: 'Decrypt',
    message: 'Message',
    encrypted: 'Encrypted package',
    messagePlaceholder: 'Type the text you want to protect...',
    encryptedPlaceholder: 'Paste an encrypted package here...',
    password: 'Password',
    passwordPlaceholder: 'Enter a strong password',
    runEncrypt: 'Encrypt message',
    runDecrypt: 'Decrypt message',
    copy: 'Copy result',
    copied: 'Copied',
    result: 'Result',
    resultPlaceholder: 'The result will appear here',
    required: 'Enter both text and password.',
    encryptError: 'Could not encrypt the message.',
    decryptError: 'Decryption failed. Check the package and password.',
    encryptedOk: 'Message encrypted successfully.',
    decryptedOk: 'Package decrypted successfully.',
    explainerEyebrow: 'Under the hood',
    explainerTitle: 'Strong by design, understandable by steps.',
    explainerBody:
      'AES is a symmetric cipher: the same secret key locks and unlocks the data. This demo combines AES-256 with GCM mode and a password-based key derivation process.',
    pipeline: ['Plain text', 'Key derivation', 'AES-256-GCM', 'Protected package'],
    pipelineSub: [
      'Readable input',
      'PBKDF2 · 250,000 rounds',
      'Encryption + authentication',
      'Salt + IV + ciphertext',
    ],
    cards: [
      {
        n: '01',
        title: 'A unique key is derived',
        body: 'The password is not used directly. PBKDF2-SHA-256 combines it with a random 128-bit salt and repeats the operation 250,000 times, making password guessing deliberately expensive.',
      },
      {
        n: '02',
        title: 'Every encryption is different',
        body: 'A fresh 96-bit initialization vector is generated for each message. Encrypting the same text with the same password still produces a different result every time.',
      },
      {
        n: '03',
        title: 'Changes are detected',
        body: 'GCM creates an authentication tag alongside the ciphertext. If even one bit of the package is changed, decryption fails instead of returning corrupted data.',
      },
    ],
    glossaryTitle: 'Key terms, without the jargon',
    glossaryBody:
      'These values are stored with the encrypted text. They do not reveal the password or the original message.',
    glossary: [
      { term: 'Salt', definition: 'A random value mixed with the password before the key is created. It prevents identical passwords from producing identical keys and blocks precomputed password tables.' },
      { term: 'IV', definition: 'Initialization vector: a fresh random starting value for AES-GCM. It makes the same message encrypt differently each time. It is not secret, but it must never be reused with the same key.' },
      { term: 'Ciphertext', definition: 'The unreadable output produced after plaintext passes through the encryption algorithm. It can be safely stored or sent.' },
      { term: 'Authentication tag', definition: 'A 128-bit integrity check produced by GCM. It proves the package was not changed and that the password-derived key is correct.' },
      { term: 'PBKDF2', definition: 'A key-derivation function that turns a password into a 256-bit key by repeating SHA-256 many times, making password guessing slower.' },
      { term: 'AES-GCM', definition: 'AES is the encryption algorithm; GCM is its operating mode. Together they hide the message and detect unauthorized changes.' },
    ],
    visualTitle: 'A simplified visual example',
    before: 'BEFORE',
    after: 'AFTER',
    plainExample: 'Meet at the library at 16:00.',
    packageLabel: 'ENCRYPTED PACKAGE',
    packageExample: 'eyJ2IjoxLCJzYWx0IjoiQm...',
    onlyPassword: 'Only the correct password can reverse this transformation.',
    securityTitle: 'Why 256 bits matter',
    securityBody:
      'A 256-bit key has 2²⁵⁶ possible combinations. Brute-forcing that full key space is beyond practical reach with current computing technology. In real use, the password is usually the weakest point—make it long and unique.',
    sourceEyebrow: 'Reference implementation',
    sourceTitle: 'The complete encryptor and decryptor.',
    sourceBody:
      'Choose a language and copy a complete command-line program with both operations. Every version can encrypt new text and decrypt an existing AES-256-GCM package.',
    encryptCommand: 'Encrypt command',
    decryptCommand: 'Decrypt command',
    languageLabel: 'Choose language',
    copyCode: 'Copy code',
    codeCopied: 'Code copied',
    footer: 'Browser-based AES-256-GCM demonstration',
  },
  ru: {
    nav: ['Инструмент', 'Как это работает', 'Исходный код'],
    eyebrow: 'AES-256 / GCM',
    heroTitle: 'Превратите обычный текст в защищённые данные.',
    heroBody:
      'Практическая демонстрация аутентифицированного шифрования в браузере. Сообщение и пароль не покидают это устройство.',
    local: 'Работает локально',
    key: '256-битный ключ',
    auth: 'Защита от изменений',
    encrypt: 'Зашифровать',
    decrypt: 'Расшифровать',
    message: 'Сообщение',
    encrypted: 'Зашифрованный пакет',
    messagePlaceholder: 'Введите текст, который нужно защитить...',
    encryptedPlaceholder: 'Вставьте зашифрованный пакет...',
    password: 'Пароль',
    passwordPlaceholder: 'Введите надёжный пароль',
    runEncrypt: 'Зашифровать сообщение',
    runDecrypt: 'Расшифровать сообщение',
    copy: 'Копировать',
    copied: 'Скопировано',
    result: 'Результат',
    resultPlaceholder: 'Здесь появится результат',
    required: 'Введите текст и пароль.',
    encryptError: 'Не удалось зашифровать сообщение.',
    decryptError: 'Ошибка расшифровки. Проверьте пакет и пароль.',
    encryptedOk: 'Сообщение успешно зашифровано.',
    decryptedOk: 'Пакет успешно расшифрован.',
    explainerEyebrow: 'Внутри алгоритма',
    explainerTitle: 'Надёжная защита, понятная по шагам.',
    explainerBody:
      'AES — симметричный шифр: один секретный ключ закрывает и открывает данные. Здесь AES-256 совмещён с режимом GCM и получением ключа из пароля.',
    pipeline: ['Открытый текст', 'Создание ключа', 'AES-256-GCM', 'Защищённый пакет'],
    pipelineSub: [
      'Читаемые данные',
      'PBKDF2 · 250 000 раундов',
      'Шифрование + проверка',
      'Соль + IV + шифротекст',
    ],
    cards: [
      {
        n: '01',
        title: 'Создаётся уникальный ключ',
        body: 'Пароль не используется напрямую. PBKDF2-SHA-256 объединяет его со случайной 128-битной солью и повторяет операцию 250 000 раз, значительно усложняя перебор паролей.',
      },
      {
        n: '02',
        title: 'Каждый результат отличается',
        body: 'Для каждого сообщения создаётся новый 96-битный вектор инициализации. Даже одинаковый текст с тем же паролем всегда даёт новый результат.',
      },
      {
        n: '03',
        title: 'Изменения обнаруживаются',
        body: 'Режим GCM добавляет к шифротексту тег аутентификации. Если изменить хотя бы один бит пакета, расшифровка завершится ошибкой, а не выдаст повреждённые данные.',
      },
    ],
    glossaryTitle: 'Основные термины простыми словами',
    glossaryBody:
      'Эти значения хранятся вместе с шифротекстом. Они не раскрывают пароль или исходное сообщение.',
    glossary: [
      { term: 'Соль (Salt)', definition: 'Случайное значение, которое смешивается с паролем перед созданием ключа. Благодаря соли одинаковые пароли дают разные ключи, а готовые таблицы паролей становятся бесполезными.' },
      { term: 'IV', definition: 'Вектор инициализации — новое случайное начальное значение для AES-GCM. Поэтому одно сообщение каждый раз шифруется по-разному. IV не секретен, но его нельзя повторять с тем же ключом.' },
      { term: 'Шифротекст', definition: 'Нечитаемый результат, полученный после обработки открытого текста алгоритмом. Его можно хранить или передавать.' },
      { term: 'Тег аутентификации', definition: '128-битная проверка целостности, создаваемая GCM. Она подтверждает, что пакет не изменили, а ключ, полученный из пароля, верен.' },
      { term: 'PBKDF2', definition: 'Функция, которая превращает пароль в 256-битный ключ, многократно применяя SHA-256. Это замедляет перебор паролей.' },
      { term: 'AES-GCM', definition: 'AES — алгоритм шифрования, а GCM — режим его работы. Вместе они скрывают сообщение и обнаруживают любые изменения.' },
    ],
    visualTitle: 'Упрощённый наглядный пример',
    before: 'ДО',
    after: 'ПОСЛЕ',
    plainExample: 'Встречаемся в библиотеке в 16:00.',
    packageLabel: 'ЗАШИФРОВАННЫЙ ПАКЕТ',
    packageExample: 'eyJ2IjoxLCJzYWx0IjoiQm...',
    onlyPassword: 'Только верный пароль может обратить это преобразование.',
    securityTitle: 'Почему важны 256 бит',
    securityBody:
      'У 256-битного ключа существует 2²⁵⁶ комбинаций. Полный перебор недостижим для современных вычислительных систем. На практике слабым местом чаще всего становится пароль — используйте длинную и уникальную фразу.',
    sourceEyebrow: 'Реализация',
    sourceTitle: 'Полный код шифратора и дешифратора.',
    sourceBody:
      'Выберите язык и скопируйте готовую программу с обеими операциями. Каждая версия умеет шифровать новый текст и расшифровывать существующий пакет AES-256-GCM.',
    encryptCommand: 'Команда шифрования',
    decryptCommand: 'Команда расшифровки',
    languageLabel: 'Выберите язык',
    copyCode: 'Копировать код',
    codeCopied: 'Код скопирован',
    footer: 'Демонстрация AES-256-GCM в браузере',
  },
}

function toBase64(bytes: Uint8Array) {
  let binary = ''
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)))
  return btoa(binary)
}

function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0))
}

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250_000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function encryptText(message: string, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password, salt)
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(message),
  )
  return btoa(
    JSON.stringify({
      v: 1,
      salt: toBase64(salt),
      iv: toBase64(iv),
      data: toBase64(new Uint8Array(encrypted)),
    }),
  )
}

async function decryptText(payload: string, password: string) {
  const parsed = JSON.parse(atob(payload.trim()))
  const salt = fromBase64(parsed.salt)
  const iv = fromBase64(parsed.iv)
  const data = fromBase64(parsed.data)
  const key = await deriveKey(password, salt)
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
  return new TextDecoder().decode(decrypted)
}

export default function App() {
  const [language, setLanguage] = useState<Language>('en')
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt')
  const [input, setInput] = useState('')
  const [password, setPassword] = useState('')
  const [result, setResult] = useState('')
  const [notice, setNotice] = useState<Notice>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState<'result' | 'code' | null>(null)
  const [codeLanguage, setCodeLanguage] = useState<CodeLanguage>('cpp')
  const t = useMemo(() => copy[language], [language])
  const activeExample = codeExamples.find((example) => example.id === codeLanguage)!

  const switchMode = (nextMode: 'encrypt' | 'decrypt') => {
    setMode(nextMode)
    setInput('')
    setResult('')
    setNotice(null)
  }

  const process = async () => {
    if (!input.trim() || !password) {
      setNotice({ type: 'error', text: t.required })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      const output =
        mode === 'encrypt'
          ? await encryptText(input, password)
          : await decryptText(input, password)
      setResult(output)
      setNotice({
        type: 'success',
        text: mode === 'encrypt' ? t.encryptedOk : t.decryptedOk,
      })
    } catch {
      setResult('')
      setNotice({
        type: 'error',
        text: mode === 'encrypt' ? t.encryptError : t.decryptError,
      })
    } finally {
      setBusy(false)
    }
  }

  const copyText = async (text: string, target: 'result' | 'code') => {
    await navigator.clipboard.writeText(text)
    setCopied(target)
    window.setTimeout(() => setCopied(null), 1600)
  }

  return (
    <main>
      <header className="site-header">
        <a className="mark" href="#tool" aria-label="AES-256">
          <span className="mark-box">A</span>
          <span>AES / 256</span>
        </a>
        <nav aria-label="Primary navigation">
          {t.nav.map((item, index) => (
            <a key={item} href={`#${['tool', 'how', 'source'][index]}`}>
              <span>0{index + 1}</span> {item}
            </a>
          ))}
        </nav>
        <div className="language-switch" aria-label="Language">
          <button className={language === 'en' ? 'active' : ''} onClick={() => setLanguage('en')}>
            EN
          </button>
          <button className={language === 'ru' ? 'active' : ''} onClick={() => setLanguage('ru')}>
            RU
          </button>
        </div>
      </header>

      <section className="hero section-shell" id="tool">
        <div className="glow glow-one" />
        <div className="hero-copy">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1>{t.heroTitle}</h1>
          <p className="lead">{t.heroBody}</p>
          <div className="feature-row">
            <span><i />{t.local}</span>
            <span><i />{t.key}</span>
            <span><i />{t.auth}</span>
          </div>
        </div>

        <div className="tool-card">
          <div className="mode-tabs">
            <button className={mode === 'encrypt' ? 'active' : ''} onClick={() => switchMode('encrypt')}>
              {t.encrypt}
            </button>
            <button className={mode === 'decrypt' ? 'active' : ''} onClick={() => switchMode('decrypt')}>
              {t.decrypt}
            </button>
          </div>
          <label>
            <span>{mode === 'encrypt' ? t.message : t.encrypted}</span>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={mode === 'encrypt' ? t.messagePlaceholder : t.encryptedPlaceholder}
              spellCheck={mode === 'encrypt'}
            />
          </label>
          <label>
            <span>{t.password}</span>
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={t.passwordPlaceholder}
              type="password"
              onKeyDown={(event) => event.key === 'Enter' && process()}
            />
          </label>
          <button className="primary-button" onClick={process} disabled={busy}>
            <span>{busy ? '•••' : mode === 'encrypt' ? t.runEncrypt : t.runDecrypt}</span>
            <b>→</b>
          </button>
          <div className="result-header">
            <span>{t.result}</span>
            <button disabled={!result} onClick={() => copyText(result, 'result')}>
              {copied === 'result' ? t.copied : t.copy}
            </button>
          </div>
          <div className={`result-box ${result ? 'has-result' : ''}`}>
            {result || t.resultPlaceholder}
          </div>
          {notice && <p className={`notice ${notice.type}`}>{notice.text}</p>}
        </div>
      </section>

      <section className="explain section-shell" id="how">
        <div className="section-heading">
          <p className="eyebrow">{t.explainerEyebrow}</p>
          <h2>{t.explainerTitle}</h2>
          <p>{t.explainerBody}</p>
        </div>

        <div className="pipeline">
          {t.pipeline.map((step, index) => (
            <div className="pipeline-step" key={step}>
              <div className="pipeline-icon">{['T', 'K', 'A', '{ }'][index]}</div>
              <strong>{step}</strong>
              <span>{t.pipelineSub[index]}</span>
              {index < 3 && <b className="pipeline-arrow">→</b>}
            </div>
          ))}
        </div>

        <div className="info-grid">
          {t.cards.map((card) => (
            <article key={card.n}>
              <span className="card-number">{card.n}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>

        <div className="glossary">
          <div className="glossary-heading">
            <p className="eyebrow">AES / DICTIONARY</p>
            <h3>{t.glossaryTitle}</h3>
            <p>{t.glossaryBody}</p>
          </div>
          <div className="glossary-grid">
            {t.glossary.map((item) => (
              <article key={item.term}>
                <h4>{item.term}</h4>
                <p>{item.definition}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="visual-example">
          <div>
            <p className="example-label">{t.visualTitle}</p>
            <div className="transform">
              <div className="transform-box plain">
                <span>{t.before}</span>
                <p>{t.plainExample}</p>
              </div>
              <div className="transform-center">
                <div className="key-shape">K</div>
                <span>AES-256</span>
              </div>
              <div className="transform-box cipher">
                <span>{t.after}</span>
                <small>{t.packageLabel}</small>
                <p>{t.packageExample}</p>
              </div>
            </div>
            <p className="example-note">{t.onlyPassword}</p>
          </div>
          <aside>
            <div className="big-number">2<sup>256</sup></div>
            <h3>{t.securityTitle}</h3>
            <p>{t.securityBody}</p>
          </aside>
        </div>
      </section>

      <section className="source section-shell" id="source">
        <div className="section-heading source-heading">
          <p className="eyebrow">{t.sourceEyebrow}</p>
          <h2>{t.sourceTitle}</h2>
          <p>{t.sourceBody}</p>
        </div>
        <div className="code-language-tabs" role="tablist" aria-label={t.languageLabel}>
          {codeExamples.map((example) => (
            <button
              key={example.id}
              className={codeLanguage === example.id ? 'active' : ''}
              onClick={() => {
                setCodeLanguage(example.id)
                setCopied(null)
              }}
              role="tab"
              aria-selected={codeLanguage === example.id}
            >
              <span>{example.label}</span>
              <small>{example.file}</small>
            </button>
          ))}
        </div>
        <div className="code-meta">
          <div>
            <span>{t.encryptCommand}</span>
            <code>{activeExample.runEncrypt}</code>
          </div>
          <div>
            <span>{t.decryptCommand}</span>
            <code>{activeExample.runDecrypt}</code>
          </div>
        </div>
        <div className="code-window">
          <div className="code-topbar">
            <div><i /><i /><i /></div>
            <span>{activeExample.file}</span>
            <button onClick={() => copyText(activeExample.code, 'code')}>
              {copied === 'code' ? t.codeCopied : t.copyCode}
            </button>
          </div>
          <pre><code>{activeExample.code}</code></pre>
        </div>
      </section>

      <footer className="section-shell">
        <span>{t.footer}</span>
        <a href="#tool">↑ AES-256</a>
      </footer>
    </main>
  )
}
