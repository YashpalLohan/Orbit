import express from 'express';

const app = express();
const port = Number(process.env.PORT ?? 4001);

app.get('/health', (_request, response) => response.json({ status: 'ok' }));
app.listen(port, () => console.info(`TeamFlow realtime service listening on ${port}`));
