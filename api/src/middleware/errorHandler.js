export function errorHandler(err, req, res, next) {
  console.error('[API ERROR]:', err);

  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({
      data: null,
      pesan: 'Data masih dipakai di sesi game, hapus sesinya dulu',
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      data: null,
      pesan: 'Data yang sama sudah ada',
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      data: null,
      pesan: 'Format JSON pada request tidak valid',
    });
  }

  const status = err.statusCode || 500;
  // Jangan tampilkan pesan teknis ke frontend jika terjadi error server (500)
  const pesan = status >= 500 ? 'Terjadi kesalahan pada server' : (err.message || 'Permintaan tidak valid');

  res.status(status).json({
    data: null,
    pesan,
  });
}
