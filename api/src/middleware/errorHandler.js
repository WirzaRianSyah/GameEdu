export function errorHandler(err, req, res, next) {
  console.error('[API ERROR]:', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    data: null,
    pesan: err.message || 'Terjadi kesalahan pada server',
  });
}