require('dotenv').config();

const http = require('http');
const app = require('./app');
const { setupSocket } = require('./socket');

const PORT = process.env.PORT || 3000;

const httpServer = http.createServer(app);
const io = setupSocket(httpServer);

app.set('io', io);

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  httpServer.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  httpServer.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  httpServer.close(() => {
    process.exit(1);
  });
});

module.exports = httpServer;
