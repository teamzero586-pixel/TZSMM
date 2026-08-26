function notFound(req, res, next) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'Route not found' });
  }
  res.status(404).render('errors/404', { title: 'Not Found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  // Log full detail server-side only.
  console.error(`[error] ${req.method} ${req.originalUrl}:`, err.message);
  if (process.env.NODE_ENV !== 'production') {
    console.error(err.stack);
  }

  const safeMessage =
    status === 500 ? 'Something went wrong. Please try again later.' : err.message;

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({ success: false, message: safeMessage });
  }

  res.status(status).render('errors/500', { title: 'Error', message: safeMessage });
}

module.exports = { notFound, errorHandler };
