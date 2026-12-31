import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'dolan',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true, // SUM/AVG/ROUND dikirim sebagai angka, bukan string
  dateStrings: true, // DATETIME dikirim sebagai "YYYY-MM-DD HH:mm:ss", bukan format UTC
});

export default pool;
