import express from 'express';

const app = express();
const port = process.env.SERVER_PORT || 3000;
const url = process.env.SERVER_URL || 'localhost';

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});


app.listen(port, (error) => {
    if (error) {
        console.error(error.message);
        return;
    }
    console.log(`server listening at http://${url}:${port}`);
});

