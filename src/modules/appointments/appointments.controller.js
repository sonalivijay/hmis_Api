import * as service from './appointments.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';
import { NotFoundError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of appointments, optionally filtered by patient, doctor, status, or date.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the paginated list of appointments.
 */
export async function getAppointments(req, res) {
    const { appointments, total, page, limit } = await service.getAppointments(req.query);
    sendPaginated(res, appointments, total, page, limit, 'Appointments retrieved');
}

/**
 * Retrieves a single appointment by its ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {NotFoundError} If no appointment exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the appointment.
 */
export async function getAppointmentById(req, res) {
    const appointment = await service.getAppointmentById(Number(req.params.id));
    sendSuccess(res, appointment, 'Appointment retrieved');
}

/**
 * Creates a new appointment.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created appointment.
 */
export async function createAppointment(req, res) {
    const appointment = await service.createAppointment(req.body);
    sendCreated(res, appointment, 'Appointment created');
}

/**
 * Updates an existing appointment.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {NotFoundError} If no appointment exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the updated appointment.
 */
export async function updateAppointment(req, res) {
    const appointment = await service.updateAppointment(Number(req.params.id), req.body);
    sendSuccess(res, appointment, 'Appointment updated');
}
