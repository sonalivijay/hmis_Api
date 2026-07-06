import * as repo from './billing.repository.js';
import { sanitizePagination } from '../../utils/helper.js';
import { NotFoundError, BadRequestError } from '../../utils/ApiError.js';

/**
 * Generates a unique bill number in the format `BILL-YYYYMMDD-####`.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @returns {string} The generated bill number.
 */
function generateBillNumber() {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.floor(1000 + Math.random() * 9000);
    return `BILL-${date}-${random}`;
}

/**
 * Retrieves a paginated list of bills, optionally filtered by patient or status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} query - Validated query parameters.
 * @returns {Promise<object>} `{ bills, total, page, limit }`.
 */
export async function getBills(query) {
    const { page, limit, skip } = sanitizePagination(query);
    const where = {};
    if (query.patientId) {
        where.patientId = Number(query.patientId);
    }
    if (query.status) {
        where.status = query.status;
    }
    const { bills, total } = await repo.findAll({ skip, take: limit, where });
    return { bills, total, page, limit };
}

/**
 * Retrieves a single bill by its ID.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Bill ID.
 * @throws {NotFoundError} If no bill exists with the given ID.
 * @returns {Promise<object>} The bill.
 */
export async function getBillById(id) {
    const bill = await repo.findById(id);
    if (!bill) {
        throw new NotFoundError('Bill not found');
    }
    return bill;
}

/**
 * Creates a new bill, computing the total from its line items and deriving the payment status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} dto - Validated request body.
 * @param {Array<object>} dto.items - Bill line items.
 * @returns {Promise<object>} The created bill.
 */
export async function createBill(dto) {
    const totalAmount = dto.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const billData = {
        billNumber: generateBillNumber(),
        patientId: dto.patientId,
        totalAmount,
        paidAmount: dto.paidAmount ?? 0,
        status: dto.paidAmount >= totalAmount ? 'PAID' : dto.paidAmount > 0 ? 'PARTIAL' : 'PENDING',
        billDate: new Date()
    };
    const items = dto.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.quantity * item.unitPrice
    }));
    return repo.create(billData, items);
}

/**
 * Records a payment against a bill and updates its payment status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Bill ID.
 * @param {number} paidAmount - Additional amount being paid.
 * @throws {NotFoundError} If no bill exists with the given ID.
 * @throws {BadRequestError} If the payment would exceed the bill total.
 * @returns {Promise<object>} The updated bill.
 */
export async function recordPayment(id, paidAmount) {
    const bill = await repo.findById(id);
    if (!bill) {
        throw new NotFoundError('Bill not found');
    }

    const newPaid = Number(bill.paidAmount) + paidAmount;
    const total = Number(bill.totalAmount);
    if (newPaid > total) {
        throw new BadRequestError('Payment exceeds bill total');
    }

    const status = newPaid >= total ? 'PAID' : 'PARTIAL';
    return repo.updateById(id, { paidAmount: newPaid, status });
}
