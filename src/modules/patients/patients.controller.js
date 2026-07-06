import * as patientsService from './patients.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';

/**
 * Retrieves a paginated list of patients, optionally filtered by search term or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {string} [req.query.search]
 * @param {string|number} [req.query.status]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the paginated list of patients.
 */
export async function getPatients(req, res) {
    const { patients, total, page, limit } = await patientsService.getPatients(req.query);
    sendPaginated(res, patients, total, page, limit, 'Patients retrieved');
}

/**
 * Retrieves a single patient by ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no patient exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the patient.
 */
export async function getPatientById(req, res) {
    const patient = await patientsService.getPatientById(Number(req.params.id));
    sendSuccess(res, patient, 'Patient retrieved');
}

/**
 * Creates a new patient record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created patient.
 */
export async function createPatient(req, res) {
    const patient = await patientsService.createPatient(req.body);
    sendCreated(res, patient, 'Patient created');
}

/**
 * Updates an existing patient's details.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no patient exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the updated patient.
 */
export async function updatePatient(req, res) {
    const patient = await patientsService.updatePatient(Number(req.params.id), req.body);
    sendSuccess(res, patient, 'Patient updated');
}

/**
 * Deactivates (soft-deletes) a patient by ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no patient exists with the given ID.
 * @returns {Promise<void>} Sends 200 with a confirmation message.
 */
export async function deactivatePatient(req, res) {
    const result = await patientsService.deactivatePatient(Number(req.params.id));
    sendSuccess(res, result);
}
