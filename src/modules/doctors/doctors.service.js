import * as doctorsRepo from './doctors.repository.js';
import { sanitizePagination } from '../../utils/helper.js';
import { NotFoundError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of doctors, optionally filtered by specialization.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Validated query parameters.
 * @returns {Promise<object>} `{ doctors, total, page, limit }`.
 */
export async function getDoctors(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const { doctors, total } = await doctorsRepo.findAll({ skip, take: limit, specialization: query.specialization });
    return { doctors, total, page, limit };
}

/**
 * Retrieves a single doctor by their ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Doctor ID.
 * @throws {NotFoundError} If no doctor exists with the given ID.
 * @returns {Promise<object>} The doctor.
 */
export async function getDoctorById(id) {
    const doctor = await doctorsRepo.findById(id);
    if (!doctor) {
        throw new NotFoundError('Doctor not found');
    }
    return doctor;
}

/**
 * Creates a new doctor profile.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated request body.
 * @returns {Promise<object>} The created doctor.
 */
export async function createDoctor(dto) {
    return doctorsRepo.create(dto);
}

/**
 * Updates an existing doctor's profile.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Doctor ID.
 * @param {object} dto - Validated request body.
 * @throws {NotFoundError} If no doctor exists with the given ID.
 * @returns {Promise<object>} The updated doctor.
 */
export async function updateDoctor(id, dto) {
    const doctor = await doctorsRepo.findById(id);
    if (!doctor) {
        throw new NotFoundError('Doctor not found');
    }
    return doctorsRepo.updateById(id, dto);
}

/**
 * Deactivates a doctor, marking them unavailable for new appointments.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Doctor ID.
 * @throws {NotFoundError} If no doctor exists with the given ID.
 * @returns {Promise<object>} A confirmation message.
 */
export async function deactivateDoctor(id) {
    const doctor = await doctorsRepo.findById(id);
    if (!doctor) {
        throw new NotFoundError('Doctor not found');
    }
    await doctorsRepo.deactivateById(id);
    return { message: 'Doctor deactivated' };
}
