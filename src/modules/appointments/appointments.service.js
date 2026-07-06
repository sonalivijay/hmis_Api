import * as repo from './appointments.repository.js';
import { sanitizePagination } from '../../utils/helper.js';
import { NotFoundError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of appointments, optionally filtered by patient, doctor, status, or date.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Validated query parameters.
 * @returns {Promise<object>} `{ appointments, total, page, limit }`.
 */
export async function getAppointments(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const where = {};
    if (query.patientId) {
        where.patientId = Number(query.patientId);
    }
    if (query.doctorId) {
        where.doctorId = Number(query.doctorId);
    }
    if (query.status) {
        where.status = query.status;
    }
    if (query.date) {
        where.appointmentDate = new Date(query.date);
    }
    const { appointments, total } = await repo.findAll({ skip, take: limit, where });
    return { appointments, total, page, limit };
}

/**
 * Retrieves a single appointment by its ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Appointment ID.
 * @throws {NotFoundError} If no appointment exists with the given ID.
 * @returns {Promise<object>} The appointment.
 */
export async function getAppointmentById(id) {
    const appointment = await repo.findById(id);
    if (!appointment) {
        throw new NotFoundError('Appointment not found');
    }
    return appointment;
}

/**
 * Creates a new appointment.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated request body.
 * @returns {Promise<object>} The created appointment.
 */
export async function createAppointment(dto) {
    return repo.create({ ...dto, appointmentDate: new Date(dto.appointmentDate) });
}

/**
 * Updates an existing appointment.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Appointment ID.
 * @param {object} dto - Validated request body.
 * @throws {NotFoundError} If no appointment exists with the given ID.
 * @returns {Promise<object>} The updated appointment.
 */
export async function updateAppointment(id, dto) {
    const appointment = await repo.findById(id);
    if (!appointment) {
        throw new NotFoundError('Appointment not found');
    }
    return repo.updateById(id, dto);
}
