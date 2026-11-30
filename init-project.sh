#!/bin/bash

# StudyTool Project Initialization Script
# This script sets up the complete StudyTool project structure

set -e

echo "🚀 Initializing StudyTool project..."

# Create folder structure
echo "📁 Creating folder structure..."
mkdir -p src/{components,pages,hooks,utils,styles,api}
mkdir -p public/icons
mkdir -p .claude
mkdir -p docs

echo "✓ Folder structure created"

# Initialize Vite project if package.json doesn't exist
if [ ! -f "package.json" ]; then
  echo "📦 Initializing Vite project..."
  npm create vite@latest . -- --template react

  echo "⚙️ Installing dependencies..."
  npm install
else
  echo "✓ package.json already exists, installing dependencies..."
  npm install
fi

# Install Tailwind CSS
echo "🎨 Setting up Tailwind CSS..."
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# Configure Tailwind
cat > tailwind.config.js << 'EOF'
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#3b82f6',
        secondary: '#10b981',
      },
    },
  },
  plugins: [],
}
EOF

# Configure Tailwind input file
cat > src/styles/globals.css << 'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  @apply bg-white text-gray-900 dark:bg-gray-900 dark:text-white;
}
EOF

# Create main App component structure
cat > src/App.jsx << 'EOF'
import './styles/globals.css';
import { Squircle } from './components/Squircle';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            StudyTool
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Your personal AI-powered study companion
          </p>
        </header>

        <Squircle as="main" radius={8} className="p-8 [--sq-fill:white] dark:[--sq-fill:#1f2937] [--sq-shadow:drop-shadow(0_10px_7.5px_rgb(0_0_0_/_0.1))_drop-shadow(0_4px_3px_rgb(0_0_0_/_0.1))]">
          <p className="text-center text-gray-600 dark:text-gray-300">
            Welcome to StudyTool. Start by configuring your AI provider.
          </p>
        </Squircle>
      </div>
    </div>
  );
}
EOF

# Update main.jsx
cat > src/main.jsx << 'EOF'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
EOF

echo "✓ Tailwind CSS configured"

# Create environment template
cat > .env.example << 'EOF'
# AI Provider Configuration
# Choose one provider and configure accordingly

# OpenAI
# VITE_AI_PROVIDER=openai
# VITE_OPENAI_API_KEY=your_api_key_here
# VITE_OPENAI_MODEL=gpt-4-turbo

# Anthropic Claude
# VITE_AI_PROVIDER=anthropic
# VITE_ANTHROPIC_API_KEY=your_api_key_here
# VITE_ANTHROPIC_MODEL=claude-3-sonnet-20240229

# Local/Other
# VITE_AI_PROVIDER=local
# VITE_API_BASE_URL=http://localhost:8000
EOF

# Create utilities folder with API handler
cat > src/utils/aiProvider.js << 'EOF'
export class AIProvider {
  constructor() {
    this.provider = import.meta.env.VITE_AI_PROVIDER || 'anthropic';
    this.apiKey = import.meta.env.VITE_AI_API_KEY;
  }

  async query(prompt, options = {}) {
    if (!this.apiKey) {
      throw new Error('AI Provider API key not configured');
    }

    switch (this.provider) {
      case 'openai':
        return this.queryOpenAI(prompt, options);
      case 'anthropic':
        return this.queryAnthropic(prompt, options);
      default:
        throw new Error(`Unknown AI provider: ${this.provider}`);
    }
  }

  async queryOpenAI(prompt, options) {
    // Implementation will depend on your approach
    console.log('OpenAI query:', prompt);
  }

  async queryAnthropic(prompt, options) {
    // Implementation will depend on your approach
    console.log('Anthropic query:', prompt);
  }
}

export default new AIProvider();
EOF

# Create CLAUDE.md for Claude Code
cat > .claude/CLAUDE.md << 'EOF'
# StudyTool CLAUDE.md

## Project Overview
StudyTool is a personal AI-powered study companion built with React, Vite, and Tailwind CSS.

## Stack
- **Frontend Framework**: React 18+
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **AI Integration**: Pluggable (OpenAI, Anthropic, or local)

## Folder Structure
- `src/components/` - React components
- `src/pages/` - Page components
- `src/hooks/` - Custom React hooks
- `src/utils/` - Utility functions
- `src/api/` - API integration code
- `src/styles/` - Global styles

## Development
Run `npm run dev` to start the development server.
Run `npm run build` to build for production.

## AI Provider Configuration
See `.env.example` for configuration details.
EOF

echo "✓ Initial project files created"

# Install additional useful dependencies
echo "📚 Installing additional dependencies..."
npm install --save axios

echo "✓ Dependencies installed"

echo ""
echo "✅ StudyTool project initialized successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Configure your AI provider in .env file (copy from .env.example)"
echo "2. Run 'npm run dev' to start the development server"
echo "3. Visit http://localhost:5173 in your browser"
echo ""
echo "📖 For more information, see README-DEV.md"
