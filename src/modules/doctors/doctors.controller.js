import * as doctorsService from './doctors.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';
import { NotFoundError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of doctors, optionally filtered by specialization.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the paginated list of doctors.
 */
export async function getDoctors(req, res) {
    const { doctors, total, page, limit } = await doctorsService.getDoctors(req.query);
    sendPaginated(res, doctors, total, page, limit, 'Doctors retrieved');
}

/**
 * Retrieves a single doctor by their ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {NotFoundError} If no doctor exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the doctor.
 */
export async function getDoctorById(req, res) {
    const doctor = await doctorsService.getDoctorById(Number(req.params.id));
    sendSuccess(res, doctor, 'Doctor retrieved');
}

/**
 * Creates a new doctor profile.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created doctor.
 */
export async function createDoctor(req, res) {
    const doctor = await doctorsService.createDoctor(req.body);
    sendCreated(res, doctor, 'Doctor created');
}

/**
 * Updates an existing doctor's profile.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {NotFoundError} If no doctor exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the updated doctor.
 */
export async function updateDoctor(req, res) {
    const doctor = await doctorsService.updateDoctor(Number(req.params.id), req.body);
    sendSuccess(res, doctor, 'Doctor updated');
}

/**
 * Deactivates a doctor, marking them unavailable for new appointments.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {NotFoundError} If no doctor exists with the given ID.
 * @returns {Promise<void>} Sends 200 with a confirmation message.
 */
export async function deactivateDoctor(req, res) {
    const result = await doctorsService.deactivateDoctor(Number(req.params.id));
    sendSuccess(res, result);
}
