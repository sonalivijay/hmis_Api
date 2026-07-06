import { sql } from '../../config/database.js';
import { callProcedure } from '../../utils/storedProcedure.js';
import { nestPrefixed } from '../../utils/sqlRowMapper.js';

/**
 * Attaches the matching bill items to each bill.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {Array<object>} bills - Bills to enrich.
 * @param {Array<object>} items - Bill items, each carrying a `billId`.
 * @returns {Array<object>} The bills, each with a `billItems` array attached.
 */
function groupItemsByBill(bills, items) {
    const itemsByBillId = new Map();
    for (const item of items) {
        const list = itemsByBillId.get(item.billId) ?? [];
        list.push(item);
        itemsByBillId.set(item.billId, list);
    }
    return bills.map((bill) => ({ ...bill, billItems: itemsByBillId.get(bill.id) ?? [] }));
}

/**
 * Retrieves a paginated list of bills, with patient details and bill items attached.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} root0 - Pagination and filter options.
 * @param {number} root0.skip - Number of records to skip.
 * @param {number} root0.take - Number of records to take.
 * @param {object} [root0.where] - Filter criteria (`patientId`, `status`).
 * @returns {Promise<object>} `{ bills, total }`.
 */
export async function findAll({ skip, take, where }) {
    const { patientId, status } = where ?? {};
    const { recordsets } = await callProcedure('sp_ListBills', {
        patientId: patientId ?? null,
        status: status ?? null,
        skip,
        take
    });
    const bills = recordsets[0].map((r) => nestPrefixed(r, ['patient']));
    return { bills: groupItemsByBill(bills, recordsets[2]), total: recordsets[1][0].total };
}

/**
 * Retrieves a single bill by ID, with patient details and bill items attached.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Bill ID.
 * @returns {Promise<object|null>} The bill, or `null` if not found.
 */
export async function findById(id) {
    const { recordsets } = await callProcedure('sp_GetBillById', { id });
    if (!recordsets[0][0]) {
        return null;
    }
    const bill = nestPrefixed(recordsets[0][0], ['patient']);
    return { ...bill, billItems: recordsets[1] };
}

/**
 * Creates a new bill with its line items.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {object} billData - Bill header data (`billNumber`, `patientId`, `totalAmount`, `paidAmount`, `status`).
 * @param {Array<object>} items - Bill line items (`description`, `quantity`, `unitPrice`, `totalPrice`).
 * @returns {Promise<object>} The created bill, with patient details and bill items attached.
 */
export async function create(billData, items) {
    const table = new sql.Table('dbo.BillItemTableType');
    table.columns.add('description', sql.NVarChar(200));
    table.columns.add('quantity', sql.Int);
    table.columns.add('unit_price', sql.Decimal(10, 2));
    table.columns.add('total_price', sql.Decimal(10, 2));
    for (const item of items) {
        table.rows.add(item.description, item.quantity, item.unitPrice, item.totalPrice);
    }

    const { recordset } = await callProcedure('sp_CreateBill', {
        billNumber: billData.billNumber,
        patientId: billData.patientId,
        totalAmount: billData.totalAmount,
        paidAmount: billData.paidAmount ?? 0,
        status: billData.status,
        items: table
    });
    return findById(recordset[0].id);
}

/**
 * Updates an existing bill's payment status.
 *
 * @author Harshan Kadam
 * @createdBy Harshan Kadam
 * @updatedBy Harshan Kadam
 * @param {number} id - Bill ID.
 * @param {object} data - Fields to update (`paidAmount`, `status`).
 * @returns {Promise<object|null>} The updated bill, or `null` if not found.
 */
export async function updateById(id, data) {
    const { recordset } = await callProcedure('sp_UpdateBill', {
        id,
        paidAmount: data.paidAmount ?? null,
        status: data.status ?? null
    });
    return recordset[0] ? findById(recordset[0].id) : null;
}
