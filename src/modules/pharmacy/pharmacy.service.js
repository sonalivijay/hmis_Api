import * as repo from './pharmacy.repository.js';
import { sanitizePagination } from '../../utils/helper.js';
import { NotFoundError, BadRequestError } from '../../utils/ApiError.js';

/**
 * Retrieves a paginated list of medicines based on query filters.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Raw request query parameters.
 * @param {string} [query.search]
 * @param {string|number} [query.status]
 * @param {string|number} [query.page]
 * @param {string|number} [query.limit]
 * @returns {Promise<{medicines: Array<object>, total: number, page: number, limit: number}>}
 *   The paginated medicines.
 */
export async function getMedicines(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const where = {};
    if (query.status !== undefined) {
        where.status = Number(query.status);
    }
    if (query.search) {
        where.name = query.search;
    }
    const { medicines, total } = await repo.findAllMedicines({ skip, take: limit, where });
    return { medicines, total, page, limit };
}

/**
 * Retrieves a single medicine by ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Medicine ID.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no medicine exists with the given ID.
 * @returns {Promise<object>} The medicine record.
 */
export async function getMedicineById(id) {
    const medicine = await repo.findMedicineById(id);
    if (!medicine) {
        throw new NotFoundError('Medicine not found');
    }
    return medicine;
}

/**
 * Creates a new medicine record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated medicine data.
 * @returns {Promise<object>} The created medicine record.
 */
export async function createMedicine(dto) {
    return repo.createMedicine(dto);
}

/**
 * Updates an existing medicine's details.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Medicine ID.
 * @param {object} dto - Validated fields to update.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no medicine exists with the given ID.
 * @returns {Promise<object|null>} The updated medicine record.
 */
export async function updateMedicine(id, dto) {
    const medicine = await repo.findMedicineById(id);
    if (!medicine) {
        throw new NotFoundError('Medicine not found');
    }
    return repo.updateMedicine(id, dto);
}

/**
 * Dispenses a quantity of a medicine to a recipient and adjusts stock accordingly.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Medicine ID.
 * @param {number} quantity - Quantity to dispense.
 * @param {string} [dispensedTo] - Optional recipient name.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no medicine exists with the given ID.
 * @throws {import('../../utils/ApiError.js').BadRequestError} If the requested quantity exceeds available stock.
 * @returns {Promise<object>} The updated medicine record.
 */
export async function dispenseMedicine(id, quantity, dispensedTo) {
    const medicine = await repo.findMedicineById(id);
    if (!medicine) {
        throw new NotFoundError('Medicine not found');
    }
    if (medicine.stock < quantity) {
        throw new BadRequestError('Insufficient stock');
    }
    const [updated] = await repo.dispense(id, quantity, dispensedTo);
    return updated;
}
