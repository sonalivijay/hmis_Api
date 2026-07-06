import * as service from './ipd.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';

/**
 * Retrieves a paginated list of IPD admissions, optionally filtered by patient, doctor, or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {string} [req.query.patientId]
 * @param {string} [req.query.doctorId]
 * @param {string} [req.query.status]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with a paginated list of admissions.
 */
export async function getAdmissions(req, res) {
    const { admissions, total, page, limit } = await service.getAdmissions(req.query);
    sendPaginated(res, admissions, total, page, limit, 'IPD admissions retrieved');
}

/**
 * Retrieves a single IPD admission by id.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no admission exists with the given id.
 * @returns {Promise<void>} Sends 200 with the admission.
 */
export async function getAdmissionById(req, res) {
    const admission = await service.getAdmissionById(Number(req.params.id));
    sendSuccess(res, admission);
}

/**
 * Admits a patient by creating a new IPD admission record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {number} req.body.patientId
 * @param {number} req.body.doctorId
 * @param {string} [req.body.bedNumber]
 * @param {string} [req.body.ward]
 * @param {string} [req.body.diagnosis]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created admission.
 */
export async function createAdmission(req, res) {
    const admission = await service.createAdmission(req.body);
    sendCreated(res, admission, 'Patient admitted');
}

/**
 * Updates an existing IPD admission.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no admission exists with the given id.
 * @returns {Promise<void>} Sends 200 with the updated admission.
 */
export async function updateAdmission(req, res) {
    const admission = await service.updateAdmission(Number(req.params.id), req.body);
    sendSuccess(res, admission, 'Admission updated');
}

/**
 * Discharges a patient by marking their IPD admission as discharged.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no admission exists with the given id.
 * @returns {Promise<void>} Sends 200 with the discharged admission.
 */
export async function dischargePatient(req, res) {
    const admission = await service.dischargePatient(Number(req.params.id));
    sendSuccess(res, admission, 'Patient discharged');
}
