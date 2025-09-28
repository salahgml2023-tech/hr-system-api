const express = require('express');
const pool = require('../db');
const checkAuth = require('../middleware/auth');
const router = express.Router();

// إنشاء مسير راتب لموظف معين (مالية/مدير)
router.post('/', checkAuth(['مالية','مدير عام']), async (req, res) => {
  const { employee_id, pay_date, base_salary, allowances, deductions } = req.body;
  const net_salary = Number(base_salary) + Number(allowances) - Number(deductions || 0);
  await pool.query(
    'INSERT INTO payroll (employee_id, pay_date, base_salary, allowances, deductions, net_salary) VALUES ($1,$2,$3,$4,$5,$6)',
    [employee_id, pay_date, base_salary, allowances, deductions, net_salary]
  );
  res.json({ message: 'Payroll record created' });
});

// عرض مسيرات جميع الموظفين (كل الصلاحيات)
router.get('/', checkAuth(), async (req, res) => {
  const q = await pool.query(
    `SELECT p.id, e.full_name, p.pay_date, p.base_salary, p.allowances, p.deductions, p.net_salary
     FROM payroll p JOIN employees e ON p.employee_id = e.id`
  );
  res.json(q.rows);
});

module.exports = router;
