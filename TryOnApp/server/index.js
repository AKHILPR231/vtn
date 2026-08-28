/**
 * Minimal backend proxy for Vertex AI Virtual Try-On.
 *
 * Why this exists: the Virtual Try-On REST API requires a Google Cloud
 * OAuth2 access token tied to a service account. That credential must
 * never be embedded in a mobile app binary. This tiny server holds the
 * credential, and the RN app only ever talks to this server.
 *
 * Run:
 *   npm install express google-auth-library cors
 *   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json \
 *   GCP_PROJECT_ID=your-project \
 *   GCP_LOCATION=us-central1 \
 *   node index.js
 */
const express = require('express');
const cors = require('cors');
const { GoogleAuth } = require('google-auth-library');

const PROJECT_ID = process.env.GCP_PROJECT_ID;
const LOCATION = process.env.GCP_LOCATION || 'us-central1';
const MODEL = process.env.GCP_MODEL || 'virtual-try-on-001';
const PORT = process.env.PORT || 8080;

const auth = new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/cloud-platform' });

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' })); // base64 images are large

app.post('/virtual-try-on', async (req, res) => {
  try {
    const { personImage, productImages, sampleCount, storageUri, seed, baseSteps } = req.body || {};

    if (!personImage?.base64) {
      return res.status(400).json({ message: 'personImage.base64 is required' });
    }
    if (!productImages?.length || !productImages[0]?.base64) {
      return res.status(400).json({ message: 'productImages[0].base64 is required' });
    }

    const client = await auth.getClient();
    const accessToken = (await client.getAccessToken()).token;

    const url = `https://${LOCATION}-aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${MODEL}:predict`;

    const payload = {
      instances: [
        {
          personImage: { image: { bytesBase64Encoded: personImage.base64 } },
          productImages: productImages.map((p) => ({ image: { bytesBase64Encoded: p.base64 } })),
        },
      ],
      parameters: {
        sampleCount: sampleCount ?? 1,
        ...(storageUri ? { storageUri } : {}),
        ...(seed !== undefined ? { seed } : {}),
        ...(baseSteps !== undefined ? { baseSteps } : {}),
      },
    };

    const vertexRes = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    const body = await vertexRes.json();

    if (!vertexRes.ok) {
      return res.status(vertexRes.status).json({
        message: body?.error?.message || 'Vertex AI request failed',
      });
    }

    const predictions = body?.predictions ?? [];
    return res.json({
      images: predictions.map((p) => ({
        base64: p.bytesBase64Encoded,
        mimeType: p.mimeType || 'image/png',
      })),
    });
  } catch (err) {
    console.error('virtual-try-on proxy error:', err);
    return res.status(500).json({ message: 'Internal error generating try-on image' });
  }
});

app.listen(PORT, () => console.log(`Virtual try-on proxy listening on :${PORT}`));
