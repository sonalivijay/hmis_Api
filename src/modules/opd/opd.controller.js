import * as service from './opd.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';

/**
 * Retrieves a paginated list of OPD visits, optionally filtered by patient, doctor, or status.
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
 * @returns {Promise<void>} Sends 200 with a paginated list of visits.
 */
export async function getVisits(req, res) {
    const { visits, total, page, limit } = await service.getVisits(req.query);
    sendPaginated(res, visits, total, page, limit, 'OPD visits retrieved');
}

/**
 * Retrieves a single OPD visit by id.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no visit exists with the given id.
 * @returns {Promise<void>} Sends 200 with the visit.
 */
export async function getVisitById(req, res) {
    const visit = await service.getVisitById(Number(req.params.id));
    sendSuccess(res, visit);
}

/**
 * Creates a new OPD visit record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {number} req.body.patientId
 * @param {number} req.body.doctorId
 * @param {string} [req.body.chiefComplaint]
 * @param {string} [req.body.diagnosis]
 * @param {string} [req.body.prescription]
 * @param {string} [req.body.followUpDate]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created visit.
 */
export async function createVisit(req, res) {
    const visit = await service.createVisit(req.body);
    sendCreated(res, visit, 'OPD visit created');
}

/**
 * Updates an existing OPD visit.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no visit exists with the given id.
 * @returns {Promise<void>} Sends 200 with the updated visit.
 */
export async function updateVisit(req, res) {
    const visit = await service.updateVisit(Number(req.params.id), req.body);
    sendSuccess(res, visit, 'OPD visit updated');
}
