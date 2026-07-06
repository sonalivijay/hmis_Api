import * as service from './pharmacy.service.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';

/**
 * Retrieves a paginated list of medicines, optionally filtered by search term or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.query
 * @param {string} [req.query.search]
 * @param {string|number} [req.query.status]
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 200 with the paginated list of medicines.
 */
export async function getMedicines(req, res) {
    const { medicines, total, page, limit } = await service.getMedicines(req.query);
    sendPaginated(res, medicines, total, page, limit, 'Medicines retrieved');
}

/**
 * Retrieves a single medicine by ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no medicine exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the medicine.
 */
export async function getMedicineById(req, res) {
    const medicine = await service.getMedicineById(Number(req.params.id));
    sendSuccess(res, medicine);
}

/**
 * Creates a new medicine record.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @returns {Promise<void>} Sends 201 with the created medicine.
 */
export async function createMedicine(req, res) {
    const medicine = await service.createMedicine(req.body);
    sendCreated(res, medicine, 'Medicine added');
}

/**
 * Updates an existing medicine's details.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no medicine exists with the given ID.
 * @returns {Promise<void>} Sends 200 with the updated medicine.
 */
export async function updateMedicine(req, res) {
    const medicine = await service.updateMedicine(Number(req.params.id), req.body);
    sendSuccess(res, medicine, 'Medicine updated');
}

/**
 * Dispenses a quantity of a medicine to a recipient and adjusts stock accordingly.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {import('express').Request} req - Express request.
 * @param {object} req.params
 * @param {string} req.params.id
 * @param {object} req.body
 * @param {number} req.body.quantity
 * @param {string} [req.body.dispensedTo]
 * @param {import('express').Response} res - Express response.
 * @throws {import('../../utils/ApiError.js').NotFoundError} If no medicine exists with the given ID.
 * @throws {import('../../utils/ApiError.js').BadRequestError} If the requested quantity exceeds available stock.
 * @returns {Promise<void>} Sends 200 with the dispensation result.
 */
export async function dispenseMedicine(req, res) {
    const result = await service.dispenseMedicine(Number(req.params.id), req.body.quantity, req.body.dispensedTo);
    sendSuccess(res, result, 'Medicine dispensed');
}
