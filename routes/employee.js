const express = require('express');
const pool = require('../db');
const checkAuth = require('../middleware/auth');
const router = express.Router();

// إضافة موظف جديد (صلاحية شؤون ادارية أو مدير)
router.post('/', checkAuth(['شؤون ادارية','مدير عام']), async (req, res) => {
  const { full_name, national_id, passport_no, birth_date, hire_date, salary, allowances } = req.body;
  await pool.query(
    'INSERT INTO employees (full_name, national_id, passport_no, birth_date, hire_date, salary, allowances, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [full_name, national_id, passport_no, birth_date, hire_date, salary, allowances, req.user.id]
  );
  res.json({ message: 'Employee added' });
});

// عرض كل الموظفين (كل الصلاحيات)
router.get('/', checkAuth(), async (req, res) => {
  const q = await pool.query('SELECT * FROM employees');
  res.json(q.rows);
});

// تعديل موظف
router.put('/:id', checkAuth(['شؤون ادارية','مدير عام']), async (req, res) => {
  const { full_name, national_id, passport_no, birth_date, hire_date, salary, allowances } = req.body;
  await pool.query(
    'UPDATE employees SET full_name=$1, national_id=$2, passport_no=$3, birth_date=$4, hire_date=$5, salary=$6, allowances=$7 WHERE id=$8',
    [full_name, national_id, passport_no, birth_date, hire_date, salary, allowances, req.params.id]
  );
  res.json({ message: 'Employee updated' });
});

// حذف موظف
router.delete('/:id', checkAuth(['شؤون ادارية','مدير عام']), async (req, res) => {
  await pool.query('DELETE FROM employees WHERE id=$1', [req.params.id]);
  res.json({ message: 'Employee deleted' });
});

module.exports = router;
