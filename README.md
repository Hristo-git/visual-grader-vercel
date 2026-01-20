# 🎨 VisualGrader Pro

AI-powered инструмент за оценка на рекламни визии за мебели.

![VisualGrader Pro](https://img.shields.io/badge/version-2.5-orange)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-black)

## ✨ Функции

- 🔍 **AI Анализ** - оценка по 6 критерия с общ скор 0-100
- 📱 **Мулти-платформа** - Meta, Google, TikTok, Pinterest
- 🔄 **Авто-анализ** - автоматично преоценяване при смяна на платформа
- 💡 **Препоръки** - конкретни стъпки за подобрение
- 🎯 **Safe Zones** - визуализация на безопасните зони

## 🚀 Бърз старт с Vercel

### 1. Fork / Clone репото

```bash
git clone https://github.com/YOUR_USERNAME/visual-grader-pro.git
cd visual-grader-pro
```

### 2. Deploy в Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USERNAME/visual-grader-pro)

Или ръчно:
1. Отиди на [vercel.com](https://vercel.com)
2. Import от GitHub
3. Избери репото

### 3. Добави Environment Variables

В Vercel Dashboard:
1. Отиди в **Settings** → **Environment Variables**
2. Добави:

| Name | Value |
|------|-------|
| `CLAUDE_API_KEY` | `sk-ant-api03-...` |

### 4. Redeploy

След добавяне на API ключа, направи redeploy от Vercel Dashboard.

## 💻 Локална разработка

```bash
# Инсталирай dependencies
npm install

# Създай .env.local с твоя API ключ
cp .env.example .env.local
# Редактирай .env.local и добави CLAUDE_API_KEY

# Стартирай dev сървър
npm run dev
```

Отвори [http://localhost:3000](http://localhost:3000)

## 🔑 Как да получиш Claude API Key

1. Регистрирай се на [console.anthropic.com](https://console.anthropic.com)
2. Отиди в **Settings** → **API Keys**
3. Създай нов ключ
4. Копирай ключа (започва с `sk-ant-api03-`)

## 📋 Рубрика за оценка

| Критерий | Точки | Описание |
|----------|-------|----------|
| Product Focus | 0-30 | Продуктът заема >60% от кадъра |
| Realism & Context | 0-20 | Реалистичен интериор |
| Text & Compliance | 0-15 | Текст кратък и четим |
| Format Readiness | 0-15 | Подходящ формат за платформата |
| Function Proof | 0-10 | Показва функцията на мебелта |
| Brand Hygiene | 0-10 | Лого ненатрапчиво |

## 🛠️ Технологии

- **Framework**: Next.js 14 (App Router)
- **AI**: Claude Sonnet 4 (Anthropic)
- **Hosting**: Vercel
- **Language**: TypeScript

## 📁 Структура

```
visual-grader-pro/
├── app/
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts    # API endpoint за анализ
│   ├── layout.tsx          # Root layout
│   └── page.tsx            # Main UI component
├── package.json
├── next.config.js
├── tsconfig.json
├── .env.example
├── .gitignore
└── README.md
```

## 💰 Цена

Claude API: ~$0.003-0.005 per анализ (зависи от размера на изображението)

## 📝 License

MIT

---

Направено с ❤️ за videnov.bg
