import * as patientsRepo from './patients.repository.js';
import { sanitizePagination } from '../../utils/helper.js';
import { NotFoundError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of patients based on query filters.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Raw request query parameters.
 * @param {string} [query.search]
 * @param {string|number} [query.status]
 * @param {string|number} [query.page]
 * @param {string|number} [query.limit]
 * @returns {Promise<{patients: Array<object>, total: number, page: number, limit: number}>}
 *   The paginated patients.
 */
export async function getPatients(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const status = query.status !== undefined ? Number(query.status) : undefined;
    const { patients, total } = await patientsRepo.findAll({ skip, take: limit, search: query.search, status });
    return { patients, total, page, limit };
}

/**
 * Retrieves a single patient by ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Patient ID.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no patient exists with the given ID.
 * @returns {Promise<object>} The patient record.
 */
export async function getPatientById(id) {
    const patient = await patientsRepo.findById(id);
    if (!patient) {
        throw new NotFoundError('Patient not found');
    }
    return patient;
}

/**
 * Creates a new patient record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated patient data.
 * @returns {Promise<object>} The created patient record.
 */
export async function createPatient(dto) {
    return patientsRepo.create(dto);
}

/**
 * Updates an existing patient's details.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Patient ID.
 * @param {object} dto - Validated fields to update.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no patient exists with the given ID.
 * @returns {Promise<object|null>} The updated patient record.
 */
export async function updatePatient(id, dto) {
    const patient = await patientsRepo.findById(id);
    if (!patient) {
        throw new NotFoundError('Patient not found');
    }
    return patientsRepo.updateById(id, dto);
}

/**
 * Deactivates a patient by ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Patient ID.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no patient exists with the given ID.
 * @returns {Promise<object>} `{ message }` confirming deactivation.
 */
export async function deactivatePatient(id) {
    const patient = await patientsRepo.findById(id);
    if (!patient) {
        throw new NotFoundError('Patient not found');
    }
    await patientsRepo.deactivateById(id);
    return { message: 'Patient deactivated' };
}
