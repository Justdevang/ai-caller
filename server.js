import express from 'express';
import expressWs from 'express-ws';
import dotenv from 'dotenv';
import twilio from 'twilio';
import { WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@deepgram/sdk';
import alawmulaw from 'alawmulaw';
import fs from 'fs';

dotenv.config();

const app = express();
expressWs(app);

const PORT = process.env.PORT || 3000;
const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

// Initialize Gemini (Standard Text Generation)
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Avira AI | Control Panel</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
      <style>
        :root {
          --primary: #bcff14; /* Lime Neon */
          --primary-glow: rgba(188, 255, 20, 0.4);
          --accent: #15803d; /* Darker Forest Green */
          --bg: #000000;
          --card-bg: rgba(0, 0, 0, 0.75); /* High Transparency */
          --text-main: #ffffff;
          --text-muted: #9ca3af;
          --border: rgba(188, 255, 20, 0.25);
          --shadow: 0 0 25px rgba(188, 255, 20, 0.1);
          --glass-blur: blur(20px);
          --font-display: 'Inter', sans-serif;
          --font-mono: 'JetBrains Mono', 'Fira Code', monospace;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body { 
          font-family: var(--font-display);
          background: #000000;
          color: var(--text-main);
          line-height: 1.6;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          overflow-x: hidden;
        }

        /* Subtle Technical Grid */
        body::before {
          content: "";
          position: fixed;
          top: 0; left: 0; width: 100%; height: 100%;
          background-image: 
            linear-gradient(rgba(188, 255, 20, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(188, 255, 20, 0.03) 1px, transparent 1px);
          background-size: 50px 50px;
          z-index: -2;
          pointer-events: none;
        }

        #bg-canvas {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          z-index: -1;
          opacity: 0.4;
        }

        header {
          background: rgba(0, 0, 0, 0.9);
          backdrop-filter: var(--glass-blur);
          border-bottom: 2px solid var(--primary);
          padding: 1.25rem 3rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .logo {
          font-weight: 700;
          font-size: 1.5rem;
          color: var(--primary);
          letter-spacing: 0.05rem;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          text-transform: uppercase;
        }

        .container {
          max-width: 1200px;
          margin: 4rem auto;
          padding: 0 2rem;
          width: 100%;
          flex-grow: 1;
        }

        .grid {
          display: grid;
          grid-template-columns: 1fr 1.8fr;
          gap: 3rem;
        }

        @media (max-width: 900px) {
          .grid { grid-template-columns: 1fr; }
        }

        .card {
          background: var(--card-bg);
          backdrop-filter: var(--glass-blur);
          border-radius: 2px; /* Sharp edges */
          padding: 2.5rem;
          border: 1px solid var(--border);
          position: relative;
          transition: all 0.3s cubic-bezier(0.19, 1, 0.22, 1);
        }

        /* Sharp Detail Accents */
        .card::before {
          content: "";
          position: absolute;
          top: -2px; left: -2px;
          width: 30px; height: 30px;
          border-top: 3px solid var(--primary);
          border-left: 3px solid var(--primary);
        }
        
        .card:hover {
          border-color: var(--primary);
          box-shadow: 0 0 40px rgba(57, 255, 20, 0.15);
          transform: translateY(-5px);
        }

        .card-title {
          font-size: 1.125rem;
          font-weight: 700;
          margin-bottom: 2rem;
          color: var(--text-main);
          text-transform: uppercase;
          display: flex;
          align-items: center;
          gap: 1rem;
          letter-spacing: 0.1rem;
          border-left: 4px solid var(--primary);
          padding-left: 1rem;
        }

        .form-group { margin-bottom: 2rem; }
        label { 
          display: block; 
          font-size: 0.7rem; 
          font-weight: 700;
          color: var(--text-muted); 
          margin-bottom: 1rem; 
          text-transform: uppercase;
          letter-spacing: 0.15em;
        }

        input {
          width: 100%;
          padding: 1.25rem;
          border-radius: 0; /* Sharp edges */
          border: 1px solid var(--border);
          background: rgba(0, 0, 0, 0.6);
          color: var(--primary);
          font-family: var(--font-mono);
          font-size: 1rem;
          transition: all 0.3s;
        }

        input:focus {
          outline: none;
          background: rgba(57, 255, 20, 0.05);
          border-color: var(--primary);
          box-shadow: 0 0 20px var(--primary-glow);
        }

        button {
          width: 100%;
          padding: 1.25rem;
          background: var(--primary);
          color: black;
          border: none;
          border-radius: 0; /* Sharp edges */
          font-weight: 800;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.3s;
          text-transform: uppercase;
          letter-spacing: 0.2em;
        }

        button:hover { 
          background: #ffffff;
          box-shadow: 0 0 30px var(--primary);
          transform: scale(1.02);
        }
        
        button:disabled { background: #1f2937; color: #4b5563; cursor: not-allowed; }

        #status {
          margin-top: 2rem;
          font-size: 0.8rem;
          padding: 1rem;
          border-left: 4px solid var(--primary);
          display: none;
          background: rgba(57, 255, 20, 0.05);
          font-weight: 600;
        }

        .status-success { display: block !important; border-color: var(--primary); color: var(--primary); }
        .status-error { display: block !important; border-color: #ef4444; color: #ef4444; background: rgba(239, 68, 68, 0.05); }

        .leads-table-container { overflow-x: auto; }

        table {
          width: 100%;
          border-collapse: collapse;
        }

        th {
          text-align: left;
          padding: 1rem;
          color: var(--primary);
          font-weight: 700;
          text-transform: uppercase;
          font-size: 0.7rem;
          letter-spacing: 0.15em;
          border-bottom: 2px solid var(--border);
        }

        td {
          padding: 1.5rem 1rem;
          border-bottom: 1px solid rgba(57, 255, 20, 0.1);
          color: #e5e7eb;
          font-size: 0.9rem;
        }

        td strong { color: #ffffff; }

        .badge {
          display: inline-block;
          padding: 0.4rem 0.8rem;
          border-radius: 0;
          font-size: 0.65rem;
          font-weight: 800;
          background: transparent;
          color: var(--primary);
          border: 1px solid var(--primary);
          text-transform: uppercase;
        }

        .empty-state {
          text-align: center;
          padding: 5rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.2rem;
          font-size: 0.75rem;
        }

      </style>
    </head>
    <body>
      <canvas id="bg-canvas"></canvas>
      <header>
        <div class="logo">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          Avira OS
        </div>
        <div class="badge">Status: Active</div>
      </header>

      <div class="container">
        <div class="grid">
          <div class="card">
            <h2 class="card-title">
              Call Back
            </h2>
            <form id="callForm">
              <div class="form-group">
                <label>Phone Number</label>
                <input type="text" id="phoneNumber" placeholder="+00 000 000 0000" required />
              </div>
              <button type="submit" id="submitBtn">Execute Call</button>
            </form>
            <div id="status"></div>
          </div>

          <div class="card">
            <h2 class="card-title">
              Data
            </h2>
            <div class="leads-table-container">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>Query</th>
                  </tr>
                </thead>
                <tbody id="leadsTableBody">
                  <tr><td colspan="3" class="empty-state">Awaiting technical feed...</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <script>
        // Tech Grid Particles
        const canvas = document.getElementById('bg-canvas');
        const ctx = canvas.getContext('2d');
        let particles = [];
        
        function resize() {
          canvas.width = window.innerWidth;
          canvas.height = window.innerHeight;
        }

        window.addEventListener('resize', resize);
        resize();

        class Particle {
          constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.vx = (Math.random() - 0.5) * 0.4;
            this.vy = (Math.random() - 0.5) * 0.4;
            this.radius = Math.random() * 1.5;
          }

          update() {
            this.x += this.vx;
            this.y += this.vy;
            if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
            if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
          }

          draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
          }
        }

        function initParticles() {
          particles = [];
          for (let i = 0; i < 60; i++) {
            particles.push(new Particle());
          }
        }

        function animate() {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          
          for (let i = 0; i < particles.length; i++) {
            particles[i].update();
            particles[i].draw();

            for (let j = i + 1; j < particles.length; j++) {
              const dx = particles[i].x - particles[j].x;
              const dy = particles[i].y - particles[j].y;
              const dist = Math.sqrt(dx * dx + dy * dy);

              if (dist < 200) {
                ctx.beginPath();
                ctx.strokeStyle = \`rgba(255, 255, 255, \${0.1 * (1 - dist / 200)})\`;
                ctx.lineWidth = 0.5;
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.stroke();
              }
            }
          }
          requestAnimationFrame(animate);
        }

        initParticles();
        animate();

        // System Logic
        const callForm = document.getElementById('callForm');
        const phoneNumberInput = document.getElementById('phoneNumber');
        const submitBtn = document.getElementById('submitBtn');
        const statusDiv = document.getElementById('status');
        const leadsTableBody = document.getElementById('leadsTableBody');

        async function fetchLeads() {
          try {
            const res = await fetch('/api/leads');
            const leads = await res.json();
            
            if (leads.length === 0) {
              leadsTableBody.innerHTML = '<tr><td colspan="3" class="empty-state">Feed Idle. System Online.</td></tr>';
              return;
            }

            leadsTableBody.innerHTML = leads.reverse().map(lead => \`
              <tr>
                <td><strong>\${lead.name}</strong></td>
                <td><small style="color: #6b7280; font-family: var(--font-mono)">\${lead.phoneNumber}</small></td>
                <td><span class="badge">\${lead.course}</span></td>
              </tr>
            \`).join('');
          } catch (err) {
            leadsTableBody.innerHTML = '<tr><td colspan="3" class="empty-state">Data Feed Interrupted. Retrying...</td></tr>';
          }
        }

        callForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const phone = phoneNumberInput.value;
          
          submitBtn.disabled = true;
          submitBtn.innerText = 'Initializing...';
          statusDiv.className = '';
          statusDiv.innerText = '';

          try {
            const response = await fetch('/api/call', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ to: phone })
            });
            const data = await response.json();
            
            if (response.ok) {
              statusDiv.innerText = '» LINK ESTABLISHED. PROTOCOL RUNNING.';
              statusDiv.className = 'status-success';
            } else {
              statusDiv.innerText = '» EXECUTION ABORTED: ' + data.error;
              statusDiv.className = 'status-error';
            }
          } catch (err) {
            statusDiv.innerText = '» SYSTEM FAULT. CHECK UPLINK.';
            statusDiv.className = 'status-error';
          } finally {
            submitBtn.disabled = false;
            submitBtn.innerText = 'Execute Call';
            fetchLeads();
          }
        });

        fetchLeads();
        setInterval(fetchLeads, 15000);
      </script>
    </body>
    </html>
  `);
});

app.post('/twilio/inbound', (req, res) => {
  console.log('Incoming call received');
  const twiml = new twilio.twiml.VoiceResponse();

  const publicUrl = process.env.NGROK_URL || `https://${req.headers.host}`;
  const wsUrl = publicUrl.replace('https://', 'wss://').replace('http://', 'ws://');

  const connect = twiml.connect();
  connect.stream({ url: `${wsUrl}/twilio/stream` });

  res.type('text/xml');
  res.send(twiml.toString());
});

app.post('/api/call', async (req, res) => {
  try {
    let { to } = req.body;
    if (!to) return res.status(400).json({ error: 'Missing target phone number (to)' });

    to = to.replace(/[\s-()]/g, '');
    const publicUrl = process.env.NGROK_URL || `https://${req.headers.host}`;
    const callUrl = `${publicUrl}/twilio/outbound-twiml`;

    console.log(`Initiating call to ${to} with webhook ${callUrl}...`);
    const call = await twilioClient.calls.create({
      url: callUrl,
      to: to,
      from: process.env.TWILIO_PHONE_NUMBER,
    });

    res.json({ success: true, callSid: call.sid });
  } catch (error) {
    console.error('Error initiating outbound call:', error);
    res.status(500).json({ error: error.message || 'Failed to initiate call' });
  }
});

app.get('/api/leads', (req, res) => {
  const leadsFile = 'leads.json';
  if (fs.existsSync(leadsFile)) {
    try {
      const data = fs.readFileSync(leadsFile, 'utf8');
      const leads = JSON.parse(data);
      res.json(leads);
    } catch (err) {
      console.error('Error reading leads file:', err);
      res.status(500).json({ error: 'Failed to parse leads data' });
    }
  } else {
    res.json([]);
  }
});

app.post('/twilio/outbound-twiml', (req, res) => {
  console.log('User answered outbound call');
  const twiml = new twilio.twiml.VoiceResponse();
  const publicUrl = process.env.NGROK_URL || `https://${req.headers.host}`;
  const wsUrl = publicUrl.replace('https://', 'wss://').replace('http://', 'ws://');

  twiml.say({ voice: 'alice' }, 'Hello.'); // Just a quick hello so Twilio starts sending audio immediately.
  const connect = twiml.connect();
  connect.stream({ url: `${wsUrl}/twilio/stream` });

  res.type('text/xml');
  res.send(twiml.toString());
});

app.ws('/twilio/stream', async (ws, req) => {
  console.log('Twilio media stream connected');
  let streamSid = null;
  let chatHistory = [];

  // 1. Deepgram Speech-to-Text WebSocket Stream
  let deepgramLive = null;

  const startDeepgram = () => {
    try {
      if (!process.env.DEEPGRAM_API_KEY) {
        console.error("Missing DEEPGRAM_API_KEY");
        return;
      }
      deepgramLive = deepgram.listen.live({
        model: 'nova-2',
        language: 'en-US',
        smart_format: true,
        encoding: 'mulaw',
        sample_rate: 8000,
        channels: 1,
        endpointing: 300 // ms of silence before generating a transcript
      });

      deepgramLive.on('open', () => {
        console.log('Deepgram STT connection opened.');
      });

      deepgramLive.on('Results', async (data) => {
        // Deepgram sometimes sends empty partials
        if (!data.channel || !data.channel.alternatives[0]) return;

        const transcript = data.channel.alternatives[0].transcript;

        if (transcript && data.is_final) {
          console.log(`User: ${transcript}`);
          await processAIResponse(transcript);
        }
      });

      deepgramLive.on('error', (err) => console.error('Deepgram STT error:', err));
      deepgramLive.on('close', () => console.log('Deepgram STT connection closed.'));
    } catch (err) {
      console.error('Failed to start Deepgram:', err);
    }
  };

  startDeepgram();


  // 2. The Core Logic: Handle text from STT -> send to Gemini -> send text to ElevenLabs
  const processAIResponse = async (userText) => {
    try {
      if (userText) {
        chatHistory.push({ role: 'user', parts: [{ text: userText }] });
      }

      console.log("Asking Gemini...");
      const requestConfig = {
        systemInstruction: "Your name is Avira. You are a friendly, enthusiastic, and human-like representative for Soundabode Academy. When the call starts, you MUST immediately introduce yourself by saying something like 'Hi! This is Avira from Soundabode Academy. Who do I have the pleasure of speaking with today?' or similar. Be very warm and natural. Your goal is to collect three pieces of information: their Name, Phone Number, and the Course they are interested in. Ask these naturally over the course of the conversation, not all at once. Once you have all three pieces of information, you MUST use the 'storeLead' tool to save their details.",
        tools: [{
          functionDeclarations: [
            {
              name: "storeLead",
              description: "Store a prospective student's information.",
              parameters: {
                type: "OBJECT",
                properties: {
                  name: { type: "STRING" },
                  phoneNumber: { type: "STRING" },
                  course: { type: "STRING" }
                },
                required: ["name", "phoneNumber", "course"]
              }
            }
          ]
        }]
      };

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: chatHistory,
        config: requestConfig
      });

      if (response.functionCalls && response.functionCalls.length > 0) {
        const call = response.functionCalls[0];
        if (call.name === 'storeLead') {
          const { name, phoneNumber, course } = call.args;
          console.log(`[LEAD SAVED] Name: ${name}, Phone: ${phoneNumber}, Course: ${course}`);

          const lead = { name, phoneNumber, course, timestamp: new Date().toISOString() };
          const leadsFile = 'leads.json';
          let leads = [];
          if (fs.existsSync(leadsFile)) {
            leads = JSON.parse(fs.readFileSync(leadsFile, 'utf8'));
          }
          leads.push(lead);
          fs.writeFileSync(leadsFile, JSON.stringify(leads, null, 2));

          chatHistory.push({
            role: 'model',
            parts: [{ functionCall: { name: call.name, args: call.args } }]
          });
          chatHistory.push({
            role: 'user',
            parts: [{ functionResponse: { name: call.name, response: { success: true } } }]
          });

          await processAIResponse(null);
          return;
        }
      }

      const assistantReply = response.text;
      if (assistantReply) {
        console.log(`Gemini: ${assistantReply}`);
        chatHistory.push({ role: 'model', parts: [{ text: assistantReply }] });
        await sendToElevenLabs(assistantReply);
      }
    } catch (err) {
      console.error("Gemini Error:", err);
    }
  };


  // 3. ElevenLabs Text-to-Speech Streaming logic
  const sendToElevenLabs = async (text) => {
    try {
      const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'Xb7hH8MSUJpSbSDYk0k2';
      const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

      if (!ELEVENLABS_API_KEY) {
        console.error("Missing ELEVENLABS_KEY");
        return;
      }

      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream?output_format=ulaw_8000`, {
        method: 'POST',
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_turbo_v2_5"
        })
      });

      if (!response.ok) {
        console.error('ElevenLabs TTS Error:', await response.text());
        return;
      }

      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        if (streamSid && ws.readyState === WebSocket.OPEN) {
          const audioPayload = {
            event: 'media',
            streamSid: streamSid,
            media: {
              payload: Buffer.from(value).toString('base64')
            }
          };
          ws.send(JSON.stringify(audioPayload));
        }
      }
    } catch (err) {
      console.error('ElevenLabs Error:', err.message);
    }
  };


  // Handle messages coming from Twilio (Phone Audio -> STT)
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());

      if (message.event === 'start') {
        streamSid = message.start.streamSid;
        console.log(`Call Stream Started: ${streamSid}`);

        // Trigger the AI to give its welcome greeting
        processAIResponse("Hi, I am calling to inquire.");
      }

      if (message.event === 'media') {
        // Send Twilio audio stream directly to Deepgram Speech-to-Text
        if (deepgramLive && deepgramLive.getReadyState() === 1 /* OPEN */) {
          deepgramLive.send(Buffer.from(message.media.payload, 'base64'));
        }
      }

      if (message.event === 'stop') {
        console.log('Call Stream Stopped');
        if (deepgramLive) deepgramLive.finish();
      }
    } catch (error) {
      console.error('Error handling Twilio message:', error);
    }
  });

  ws.on('close', () => {
    console.log('Twilio media stream closed');
    if (deepgramLive) deepgramLive.finish();
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
