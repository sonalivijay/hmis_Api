import * as repo from './opd.repository.js';
import { sanitizePagination } from '../../utils/helper.js';
import { NotFoundError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of OPD visits, optionally filtered by patient, doctor, or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Raw query-string parameters.
 * @param {string} [query.patientId]
 * @param {string} [query.doctorId]
 * @param {string} [query.status]
 * @returns {Promise<{visits: Array<object>, total: number, page: number, limit: number}>} Paginated visits.
 */
export async function getVisits(query) {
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
    const { visits, total } = await repo.findAll({ skip, take: limit, where });
    return { visits, total, page, limit };
}

/**
 * Retrieves a single OPD visit by id.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The visit id.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no visit exists with the given id.
 * @returns {Promise<object>} The visit.
 */
export async function getVisitById(id) {
    const visit = await repo.findById(id);
    if (!visit) {
        throw new NotFoundError('OPD visit not found');
    }
    return visit;
}

/**
 * Creates a new OPD visit record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated visit details.
 * @returns {Promise<object>} The created visit.
 */
export async function createVisit(dto) {
    return repo.create(dto);
}

/**
 * Updates an existing OPD visit.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - The visit id.
 * @param {object} dto - Fields to update.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no visit exists with the given id.
 * @returns {Promise<object|null>} The updated visit.
 */
export async function updateVisit(id, dto) {
    const visit = await repo.findById(id);
    if (!visit) {
        throw new NotFoundError('OPD visit not found');
    }
    return repo.updateById(id, dto);
}
