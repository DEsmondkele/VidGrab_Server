const express = require('express');
const cors = require('cors');
const { exec, spawn } = require('child_process');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============ ENDPOINTS ============

// 1. Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// 2. Get video metadata
app.post('/info', (req, res) => {
  const { url } = req.body;

  // Validate URL
  if (!url || typeof url !== 'string') {
    console.error('Invalid or missing URL in request');
    return res.status(400).json({ error: 'URL is required and must be a string' });
  }

  console.log(`Fetching metadata for: ${url}`);

  // Run yt-dlp to get JSON metadata
  const command = `yt-dlp --dump-json --no-playlist "${url}"`;

  exec(command, { maxBuffer: 10 * 1024 * 1024 }, (error, stdout, stderr) => {
    if (error) {
      console.error(`yt-dlp error for ${url}:`, stderr || error.message);
      return res.status(500).json({ 
        error: 'Failed to fetch video information',
        details: stderr || error.message 
      });
    }

    try {
      const metadata = JSON.parse(stdout);
      console.log(`Metadata retrieved for: ${metadata.title || 'Unknown'}`);
      res.json(metadata);
    } catch (parseError) {
      console.error('Error parsing yt-dlp output:', parseError.message);
      res.status(500).json({ error: 'Failed to parse video metadata' });
    }
  });
});

// 3. Download video (streaming)
app.get('/download', (req, res) => {
  const { url, format } = req.query;

  // Validate URL
  if (!url || typeof url !== 'string') {
    console.error('Invalid or missing URL in download request');
    return res.status(400).json({ error: 'URL query parameter is required' });
  }

  const selectedFormat = format || 'best';
  console.log(`Downloading video from: ${url} with format: ${selectedFormat}`);

  // Set response headers for file download
  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Content-Disposition', 'attachment; filename="video.mp4"');

  // Spawn yt-dlp process to stream video output
  const ytdlpProcess = spawn('yt-dlp', [
    '-f', selectedFormat,
    '--no-playlist',
    '-o', '-',  // Output to stdout
    url
  ]);

  // Pipe yt-dlp output directly to response
  ytdlpProcess.stdout.pipe(res);

  // Handle errors
  ytdlpProcess.stderr.on('data', (data) => {
    console.error(`yt-dlp stderr: ${data.toString()}`);
  });

  ytdlpProcess.on('error', (error) => {
    console.error(`yt-dlp process error: ${error.message}`);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to download video' });
    }
  });

  ytdlpProcess.on('close', (code) => {
    if (code !== 0) {
      console.error(`yt-dlp exited with code ${code}`);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Video download failed' });
      }
    }
  });

  // Handle client disconnect
  req.on('close', () => {
    if (!ytdlpProcess.killed) {
      ytdlpProcess.kill();
      console.log('Download cancelled by client');
    }
  });
});

// ============ ERROR HANDLING ============

// 404 Not Found
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ============ START SERVER ============

app.listen(PORT, () => {
  console.log(`[${new Date().toISOString()}] Server running on port ${PORT}`);
  console.log('Endpoints available:');
  console.log('  GET  /health');
  console.log('  POST /info');
  console.log('  GET  /download');
});
