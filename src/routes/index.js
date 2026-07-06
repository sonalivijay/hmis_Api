import { Router } from 'express';
import authRoutes from '../modules/auth/auth.route.js';
import usersRoutes from '../modules/users/users.route.js';
import patientsRoutes from '../modules/patients/patients.route.js';
import doctorsRoutes from '../modules/doctors/doctors.route.js';
import appointmentsRoutes from '../modules/appointments/appointments.route.js';
import opdRoutes from '../modules/opd/opd.route.js';
import ipdRoutes from '../modules/ipd/ipd.route.js';
import billingRoutes from '../modules/billing/billing.route.js';
import pharmacyRoutes from '../modules/pharmacy/pharmacy.route.js';
import laboratoryRoutes from '../modules/laboratory/laboratory.route.js';
import reportsRoutes from '../modules/reports/reports.route.js';

const router = Router();

router.get('/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/patients', patientsRoutes);
router.use('/doctors', doctorsRoutes);
router.use('/appointments', appointmentsRoutes);
router.use('/opd', opdRoutes);
router.use('/ipd', ipdRoutes);
router.use('/billing', billingRoutes);
router.use('/pharmacy', pharmacyRoutes);
router.use('/laboratory', laboratoryRoutes);
router.use('/reports', reportsRoutes);

export default router;
