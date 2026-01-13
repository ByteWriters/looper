# AGENTS.md - Development Guidelines for Web Audio Looper Station

This file contains development guidelines and commands for AI agents working on this Web Audio Looper Station project.

## Project Overview

This is a React 19 + TypeScript single-page application for low-latency audio looping, built with Bun as the package manager and development runtime. The project focuses on real-time audio processing using Web Audio API and AudioWorklets.

## Build & Development Commands

### Core Commands

- `bun dev` - Start development server with hot module replacement
- `bun build` - Production build with minification and sourcemaps
- `bun start` - Production server

### Testing

Currently no test framework is configured. When adding tests:

- Prefer `bun test` (Bun's built-in test runner) for unit tests
- For E2E testing, consider Playwright or Cypress
- Single test execution: `bun test --testNamePattern="specific_test_name"`

### Code Quality

- `bun run format` (if added) - Format code with Prettier
- No explicit lint command configured - consider adding ESLint for TypeScript/React rules

## Code Style Guidelines

### Formatting (Prettier Configuration)

- **Indentation**: Tabs (2 spaces width)
- **Trailing Commas**: All (ES5+)
- **Quote Style**: Not explicitly configured (default double quotes)
- **Semicolons**: Default (always)
- **Format on Save**: Enabled in VSCode

### TypeScript Configuration

- **Strict Mode**: Enabled
- **Target**: ESNext
- **Module System**: ES Modules (`"type": "module"`)
- **JSX**: React JSX transform
- **Module Resolution**: Bundler mode
- **Path Aliases**: `@/*` maps to `./src/*` (when src directory exists)

### Import Conventions

```typescript
// External library imports first
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// Local imports relative to file
import { App } from "./App";
import "./index.css";

// Type imports use 'import type' when possible
import type { AudioContext } from "web-audio-api";
```

### Component Patterns

- Use functional components with hooks
- Export components as named functions, default export the component
- Use TypeScript interfaces for props
- Follow React 19 patterns (no forwardRef needed for most cases)

```typescript
interface AppProps {
  title?: string;
}

export function App({ title = "Looper" }: AppProps) {
  return <div className="app">{title}</div>;
}

export default App;
```

### Naming Conventions

- **Components**: PascalCase (e.g., `AudioLooper`, `TransportControls`)
- **Functions**: camelCase (e.g., `startRecording`, `processAudio`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `SAMPLE_RATE`, `BUFFER_SIZE`)
- **Files**: PascalCase for components (e.g., `AudioWorklet.ts`), camelCase for utilities

### Error Handling

- Use try-catch blocks for audio operations that may fail
- Implement proper error boundaries in React components
- Log errors with context for debugging audio issues

```typescript
try {
  await audioContext.resume();
} catch (error) {
  console.error("Failed to resume AudioContext:", error);
  // Handle error appropriately
}
```

## Technical Architecture Constraints

### Audio Processing

- **MUST**: All audio processing happens in `audio.ts` (AudioWorklet)
- **MUST**: Use `SharedArrayBuffer` or `MessagePort` for communication between main thread and worklet
- **MUST**: Use `currentTime` from AudioContext for scheduling (avoid setTimeout for musical timing)
- **MUST**: Assume 44.1kHz or 48kHz mono/stereo PCM data

### Performance Considerations

- Audio processing should be real-time capable (no blocking operations)
- Use efficient data structures for audio buffers
- Minimize garbage collection in audio processing paths
- Consider Web Workers for heavy computations outside audio thread

### State Management

- Use React's built-in state management for UI state
- For audio state, use SharedArrayBuffer/MessagePort patterns
- Keep audio state synchronized between main thread and worklet

## File Structure Conventions

```
app/
├── index.ts           # Bun server entry point
├── index.html         # HTML template
├── frontend.tsx       # React app entry point
├── App.tsx            # Main React component
├── index.css          # Global styles
└── audio/             # Audio processing modules
    ├── audio.ts       # AudioWorklet processor
    └── main.ts        # Main thread audio interface
```

## Development Workflow

1. **Start Development**: `bun dev`
2. **Make Changes**: Edit files, HMR will update automatically
3. **Test Audio**: Test in Chrome with AudioWorklet support
4. **Build**: `bun build` before deployment
5. **Format**: Code is formatted on save via Prettier

## Browser Compatibility

- **Required**: Modern browsers with AudioWorklet support
- **Tested**: Chrome
- **Audio**: Assumes system audio routing via BlackHole/Loopback on Mac

## Security Considerations

- Audio capture requires user gesture/permission
- Handle microphone permissions gracefully
- Sanitize any audio data from external sources
- Use secure contexts (HTTPS) for production audio features

## Common Pitfalls to Avoid

1. **Don't**: Use setTimeout for audio timing - use AudioContext.currentTime
2. **Don't**: Perform heavy computation in audio render callback
3. **Don't**: Mix main thread and audio thread state without proper synchronization
4. **Don't**: Forget to handle audio context suspension/resume for browser autoplay policies
5. **Don't**: Use blocking operations in AudioWorklet processor

## Debugging Tips

- Use Chrome DevTools Audio Context inspector
- Log audio timing with performance.now() for debugging
- Test audio worklet messages with console.log in both directions
- Verify sample rate and channel configuration matches expectations
