<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# ClipTest - AI Video Compliance & Risk Analyzer

This app uses **Gemini 3 Flash Preview** (FREE tier) with Google Search grounding to analyze YouTube videos for compliance issues.

View your app in AI Studio: https://ai.studio/apps/drive/1egHccZK7oOmHblvxnCnyR0dZOn8nuGMO

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- Free Gemini API Key

### 1. Get Your Free Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy your new API key

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
1. Open the `.env` file in the project root
2. Replace `your_api_key_here` with your actual Gemini API key:
   ```
   VITE_GEMINI_API_KEY=AIzaSy...your_actual_key_here
   ```

### 4. Run the App
```bash
npm run dev
```

The app will be available at `http://localhost:3001/`

## Features
- ✅ **FREE Tier**: Uses Gemini 3 Flash Preview (completely free)
- ✅ **Google Search Grounding**: Up to 500 searches/day for free
- ✅ **Video Compliance Testing**: Automated risk analysis
- ✅ **Structured JSON Output**: Detailed compliance reports

## Testing
Try with any public YouTube URL, for example:
- `https://www.youtube.com/watch?v=dQw4w9WgXcQ`

Click "Run Compliance Test" and wait for the AI analysis!
