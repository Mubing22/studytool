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

4. Open Settings → 模型 → 添加分组. Enter a group name and API key, choose its models and save. Use the picker next to the send button to select a group, model and thinking effort.

## Portable user data

StudyTool stores learning trees, lessons, chat history, annotations, progress, model groups (including API keys, custom endpoints and model catalogs), the current group, model and thinking effort, and appearance and tree wheel preferences in one UTF-8 file, `studytool.json`. The folder is created on first launch.

| Run mode | Default data folder |
| --- | --- |
| macOS desktop | `~/Library/Application Support/com.mubing.studytool/data` |
| Windows desktop | `%APPDATA%\com.mubing.studytool\data` |
| Local web development or preview | `data/` at the project root |

To move between computers, close StudyTool on both machines. Back up any existing destination folder, put the source folder in the destination's data location, and reopen StudyTool. The same file works across the desktop and local web versions. API keys are stored in plain text in the file. Anyone with the folder can use those keys.

To choose a different folder, set `STUDYTOOL_DATA_DIR` to its absolute path in the environment of the process launching StudyTool. For example, run `STUDYTOOL_DATA_DIR="$HOME/StudyTool/data" npm run web:dev` on macOS. On Windows, set `$env:STUDYTOOL_DATA_DIR = 'D:\StudyTool\data'` in PowerShell and launch the EXE from that shell.

An empty directory starts a fresh profile. Opening a directory that already contains `studytool.json` resumes that profile.

## Folder Structure

```
studytool/
├── src/
│   ├── components/        # Reusable React components
│   ├── assets/            # Bundled frontend assets
│   ├── pages/            # Page-level components (routes)
│   ├── hooks/            # Custom React hooks
│   ├── utils/            # Utility functions and helpers
│   ├── api/              # API integration code
│   ├── styles/           # Global styles and CSS
│   ├── App.jsx           # Main App component
│   └── main.jsx          # Entry point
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
npm run web:dev
```

The application will be available at `http://localhost:5173` (or the next available port if 5173 is in use).

### Build for Production

Create an optimized production build:

```bash
npm run build
```

Desktop packages embed the production frontend from `dist/`. Keep all user data outside each release. Reference application assets from `src/assets/`. The frontend build blocks imports from the data folder, including the folder selected through `STUDYTOOL_DATA_DIR`. For a local browser preview, build the frontend with `npm run web:build`.

### Preview Production Build

Preview the production build locally:

```bash
npm run web:preview
```

## How to Add New Features

### 1. Creating a New Component

Create a new component in `src/components/`:

```jsx
// src/components/MyFeature.jsx
import { Squircle } from "./Squircle";

export default function MyFeature() {
  return (
    <Squircle radius={8} fill="white" className="p-4" style={{ "--sq-shadow": "drop-shadow(0 1px 2px #0002)" }}>
      <h2 className="text-xl font-bold">My Feature</h2>
      {/* Component content */}
    </Squircle>
  );
}
```

Use `radius` in CSS pixels and `smoothing` from 0 to 1. Set `fill`, `stroke` and `strokeWidth` for surface colors and borders, or use the corresponding `--sq-*` CSS variables for interactive states. Pass `clipContent` to clip children, and use `SquircleControl` around a native input or select.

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
<Squircle radius={8} fill="#eff6ff" className="max-w-2xl mx-auto p-4" style={{ "--sq-shadow": "drop-shadow(0 4px 3px #0002)" }}>
  <h1 className="text-2xl font-bold text-gray-900 mb-4">Title</h1>
  <p className="text-gray-600">Content</p>
</Squircle>
```

For custom styles, add to `src/styles/globals.css`:

```css
/* Global custom styles */
.custom-button {
  @apply px-4 py-2 text-white transition;
  --sq-fill: #3b82f6;
}
.custom-button:hover { --sq-fill: #2563eb; }
```

## AI Provider Configuration

Use a separate group for each provider connection. Groups can share a protocol while using different keys, endpoints and model catalogs. A green or red dot reports the result of checking the model-list endpoint. The chat picker’s selection applies to learning trees, lesson generation and follow-up questions.

## Available Scripts

```bash
# Development
npm run dev          # Start the desktop development app
npm run web:dev      # Start local browser development

# Building
npm run build        # Build for production
npm run web:preview  # Serve a local web:build

# Code Quality
npm run lint         # Run linter (if configured)

# Utilities
npm install          # Install dependencies
npm update           # Update dependencies
```

## Troubleshooting

### Port Already in Use

If port 5173 is already in use, Vite will automatically use the next available port.

### AI API Errors

1. Verify your API key is correct and active
2. Check the saved model and optional custom API address in Settings
3. Ensure the selected AI provider is configured
4. Check network connectivity

### Module Not Found

1. Run `npm install` to ensure all dependencies are installed
2. Clear the cache: `npm run build` or delete `node_modules` and reinstall
3. Verify imports use correct file paths

## Performance Tips

1. **Code Splitting**: Vite automatically handles code splitting for routes
2. **Image Optimization**: Use next-gen image formats in `src/assets/`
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
