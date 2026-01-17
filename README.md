# VidGrab Server

A minimal Express.js backend API for downloading videos from multiple platforms (YouTube, TikTok, Instagram, Facebook, etc.) using yt-dlp.

## Features

- **POST /info** - Fetch video metadata (title, thumbnail, available formats, etc.)
- **GET /download** - Stream and download videos with format selection
- **GET /health** - Health check endpoint
- **CORS enabled** - Ready for integration with Vercel-hosted frontends
- **Minimal & fast** - No databases, no external services

## Requirements

- Node.js 18+
- yt-dlp (installed on server)
- ffmpeg (installed on server)

## Local Development

### 1. Install Dependencies

```bash
npm install
```

### 2. Install yt-dlp and ffmpeg

**On macOS:**
```bash
brew install yt-dlp ffmpeg
```

**On Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install yt-dlp ffmpeg
```

**On Windows:**
```bash
choco install yt-dlp ffmpeg
# or download manually from: https://github.com/yt-dlp/yt-dlp
```

### 3. Run the Server

```bash
npm start
```

Server will listen on `http://localhost:3000` (or the PORT environment variable).

---

## API Endpoints

### 1. Health Check

```
GET /health
```

**Response:**
```json
{
  "status": "ok"
}
```

---

### 2. Get Video Metadata

```
POST /info
Content-Type: application/json

{
  "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
}
```

**Response (example):**
```json
{
  "id": "dQw4w9WgXcQ",
  "title": "Rick Astley - Never Gonna Give You Up",
  "ext": "mp4",
  "format": "18 - 360p (mp4 h.264)",
  "thumbnail": "https://i.ytimg.com/...",
  "duration": 212,
  "uploader": "Rick Astley",
  "formats": [
    {
      "format_id": "18",
      "format_note": "360p",
      "height": 360,
      "ext": "mp4",
      "url": "..."
    },
    {
      "format_id": "22",
      "format_note": "720p",
      "height": 720,
      "ext": "mp4",
      "url": "..."
    }
  ]
}
```

**Error Response:**
```json
{
  "error": "Failed to fetch video information",
  "details": "..."
}
```

---

### 3. Download Video (Streaming)

```
GET /download?url=https://www.youtube.com/watch?v=dQw4w9WgXcQ&format=best
```

**Query Parameters:**
- `url` (required) - Video URL
- `format` (optional, default: "best") - Format selection:
  - `best` - Best available quality
  - `1080p` - Specific resolution
  - `720p` - Specific resolution
  - `360p` - Specific resolution
  - Format ID from /info response (e.g., "18", "22")

**Response:**
- Binary video stream with headers:
  - `Content-Type: video/mp4`
  - `Content-Disposition: attachment; filename="video.mp4"`

**Error Response:**
```json
{
  "error": "Failed to download video"
}
```

---

## Testing with curl

### Test Health Check
```bash
curl http://localhost:3000/health
```

### Test Metadata Fetch
```bash
curl -X POST http://localhost:3000/info \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"}'
```

### Test Video Download (Stream to file)
```bash
curl -o downloaded-video.mp4 \
  "http://localhost:3000/download?url=https://www.youtube.com/watch?v=dQw4w9WgXcQ&format=best"
```

### Test with Specific Format
```bash
curl -o video-720p.mp4 \
  "http://localhost:3000/download?url=https://www.youtube.com/watch?v=dQw4w9WgXcQ&format=720p"
```

---

## Deployment on Render.com

### 1. Create a New Web Service

1. Go to [render.com](https://render.com)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository (or paste the git URL)
4. Fill in the settings:

| Setting | Value |
|---------|-------|
| **Name** | `vidgrab-server` (or your choice) |
| **Runtime** | `Node` |
| **Build Command** | `npm install && pip install --user yt-dlp ffmpeg` |
| **Start Command** | `npm start` |
| **Instance Type** | `Free` (or paid for better performance) |

### 2. Set Environment Variables (if needed)

1. Click **"Environment"** in the dashboard
2. Add variable:
   - Key: `PORT`
   - Value: (leave empty - Render assigns it)

### 3. Deploy

Click **"Create Web Service"** and Render will automatically deploy on every push to your main branch.

**Your API will be available at:**
```
https://vidgrab-server.onrender.com/
```

---

## Environment Variables

- `PORT` (optional, default: 3000) - Server port

---

## Notes

- yt-dlp and ffmpeg must be installed on the server before starting the backend.
- The `/download` endpoint streams directly from yt-dlp, so large files won't be buffered in memory.
- CORS is enabled for all origins (customize in server.js if needed).
- Error responses include stderr from yt-dlp for debugging.

---

## Supported Platforms

yt-dlp supports 1000+ websites including:
- YouTube
- TikTok
- Instagram
- Facebook
- Twitter/X
- Reddit
- Twitch
- And many more...

---

## License

MIT