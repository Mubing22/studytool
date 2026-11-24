# StudyTool Development Guide

## Project Overview

StudyTool is a personal AI-powered study companion built with modern web technologies. It provides an adaptive learning interface that leverages AI to help students study more effectively.

**Tech Stack:**
- React 18+ (UI framework)
- Vite (build tool)
- Tailwind CSS (styling)
- Pluggable AI Provider (OpenAI, Anthropic, or local)

## Setup Instructions

### Prerequisites

- Node.js 16+ and npm
- A code editor (VS Code recommended)
- API key for your chosen AI provider

### Initial Setup

1. Clone or download the project
2. Navigate to the project directory:
   ```bash
   cd studytool
   ```

3. Run the initialization script:
   ```bash
   chmod +x init-project.sh
   ./init-project.sh
   ```

   This script will:
   - Create the folder structure
   - Initialize a Vite + React project
   - Install all dependencies
   - Set up Tailwind CSS
   - Create initial project files

4. Configure your AI provider:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and uncomment the provider you want to use:
   - **OpenAI**: Set `VITE_AI_PROVIDER=openai` and `VITE_OPENAI_API_KEY=your_key`
   - **Anthropic**: Set `VITE_AI_PROVIDER=anthropic` and `VITE_ANTHROPIC_API_KEY=your_key`

## Folder Structure

```
studytool/
├── src/
│   ├── components/        # Reusable React components
│   ├── pages/            # Page-level components (routes)
│   ├── hooks/            # Custom React hooks
│   ├── utils/            # Utility functions and helpers
│   ├── api/              # API integration code
│   ├── styles/           # Global styles and CSS
│   ├── App.jsx           # Main App component
│   └── main.jsx          # Entry point
├── public/               # Static assets
│   └── icons/            # Icon files
├── .claude/              # Claude Code configuration
│   └── CLAUDE.md         # Claude Code project documentation
├── docs/                 # Project documentation
├── .gitignore            # Git ignore rules
├── .env.example          # Environment variables template
├── tailwind.config.js    # Tailwind CSS configuration
├── postcss.config.js     # PostCSS configuration
├── vite.config.js        # Vite configuration
└── package.json          # Project dependencies and scripts
```

### Component Organization

**components/** - Reusable UI components:
```
components/
├── Header.jsx
├── Footer.jsx
├── StudyCard.jsx
├── QuestionInput.jsx
└── ...
```

**pages/** - Full-page components:
```
pages/
├── Home.jsx
├── Study.jsx
├── Dashboard.jsx
└── Settings.jsx
```

**hooks/** - Custom React hooks:
```
hooks/
├── useAI.js           # AI provider integration hook
├── useStudySession.js # Study session state management
└── ...
```

**utils/** - Helper functions:
```
utils/
├── aiProvider.js      # AI provider abstraction
├── validators.js      # Input validation
└── formatters.js      # Data formatting utilities
```

**api/** - API integration:
```
api/
├── openai.js          # OpenAI-specific API calls
├── anthropic.js       # Anthropic-specific API calls
└── local.js           # Local provider calls
```

## Running Locally

### Development Server

Start the development server with hot module replacement:

```bash
npm run dev
```

The application will be available at `http://localhost:5173` (or the next available port if 5173 is in use).

### Build for Production

Create an optimized production build:

```bash
npm run build
```

Output will be in the `dist/` folder.

### Preview Production Build

Preview the production build locally:

```bash
npm run preview
```

## How to Add New Features

### 1. Creating a New Component

Create a new component in `src/components/`:

```jsx
// src/components/MyFeature.jsx
export default function MyFeature() {
  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <h2 className="text-xl font-bold">My Feature</h2>
      {/* Component content */}
    </div>
  );
}
```

### 2. Creating a New Page

Create a new page in `src/pages/`:

```jsx
// src/pages/MyPage.jsx
export default function MyPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page content */}
    </div>
  );
}
```

### 3. Using AI Features

Import and use the AI provider in your component:

```jsx
import { useEffect, useState } from 'react';
import aiProvider from '../utils/aiProvider';

export default function AIFeature() {
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const queryAI = async (prompt) => {
    setLoading(true);
    try {
      const result = await aiProvider.query(prompt);
      setResponse(result);
    } catch (error) {
      console.error('AI query failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button onClick={() => queryAI('What is physics?')}>
        Ask AI
      </button>
      {loading && <p>Loading...</p>}
      {response && <p>{response}</p>}
    </div>
  );
}
```

### 4. Using Custom Hooks

Create a custom hook in `src/hooks/`:

```js
// src/hooks/useStudyTimer.js
import { useState, useEffect } from 'react';

export function useStudyTimer(initialSeconds = 1500) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let interval = null;

    if (isActive && seconds > 0) {
      interval = setInterval(() => setSeconds(s => s - 1), 1000);
    }

    return () => clearInterval(interval);
  }, [isActive, seconds]);

  return { seconds, isActive, setIsActive, setSeconds };
}
```

Use it in components:

```jsx
import { useStudyTimer } from '../hooks/useStudyTimer';

export default function StudyTimer() {
  const { seconds, isActive, setIsActive } = useStudyTimer();

  return (
    <div>
      <p>Time: {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, '0')}</p>
      <button onClick={() => setIsActive(!isActive)}>
        {isActive ? 'Pause' : 'Start'}
      </button>
    </div>
  );
}
```

### 5. Adding Styles

Use Tailwind CSS classes in your components:

```jsx
<div className="max-w-2xl mx-auto p-4 bg-blue-50 rounded-lg shadow-md">
  <h1 className="text-2xl font-bold text-gray-900 mb-4">Title</h1>
  <p className="text-gray-600">Content</p>
</div>
```

For custom styles, add to `src/styles/globals.css`:

```css
/* Global custom styles */
.custom-button {
  @apply px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition;
}
```

## AI Provider Configuration

### Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```bash
# Choose one provider and configure accordingly
VITE_AI_PROVIDER=anthropic
VITE_ANTHROPIC_API_KEY=your_api_key_here
VITE_ANTHROPIC_MODEL=claude-3-sonnet-20240229
```

### Supported Providers

#### OpenAI
```bash
VITE_AI_PROVIDER=openai
VITE_OPENAI_API_KEY=sk-...
VITE_OPENAI_MODEL=gpt-4-turbo
```

#### Anthropic
```bash
VITE_AI_PROVIDER=anthropic
VITE_ANTHROPIC_API_KEY=sk-ant-...
VITE_ANTHROPIC_MODEL=claude-3-sonnet-20240229
```

#### Local Server
```bash
VITE_AI_PROVIDER=local
VITE_API_BASE_URL=http://localhost:8000
```

### Switching Providers

To switch providers, simply update the `.env` file and restart the dev server:

```bash
npm run dev
```

## Available Scripts

```bash
# Development
npm run dev          # Start dev server

# Building
npm run build        # Build for production
npm run preview      # Preview production build

# Code Quality
npm run lint         # Run linter (if configured)

# Utilities
npm install          # Install dependencies
npm update           # Update dependencies
```

## Troubleshooting

### Port Already in Use

If port 5173 is already in use, Vite will automatically use the next available port.

### Environment Variables Not Loading

1. Check that your `.env` file is in the project root
2. Restart the dev server after updating `.env`
3. Environment variables must start with `VITE_` to be accessible in the browser

### AI API Errors

1. Verify your API key is correct and active
2. Check the `.env` file is properly formatted
3. Ensure the selected AI provider is configured
4. Check network connectivity

### Module Not Found

1. Run `npm install` to ensure all dependencies are installed
2. Clear the cache: `npm run build` or delete `node_modules` and reinstall
3. Verify imports use correct file paths

## Performance Tips

1. **Code Splitting**: Vite automatically handles code splitting for routes
2. **Image Optimization**: Use next-gen image formats in `public/`
3. **Lazy Loading**: Use React.lazy() for components that aren't needed immediately
4. **Tailwind Purging**: Only used CSS classes are included in production builds

## Resources

- [React Documentation](https://react.dev)
- [Vite Documentation](https://vitejs.dev)
- [Tailwind CSS Documentation](https://tailwindcss.com)
- [OpenAI API Reference](https://platform.openai.com/docs)
- [Anthropic Claude API](https://docs.anthropic.com)

## Contributing

When adding new features:
1. Create feature branches for new work
2. Test changes locally with `npm run dev`
3. Build before committing: `npm run build`
4. Keep components small and focused
5. Document complex logic with comments

---

Happy studying! 📚
